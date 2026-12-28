import {isNochePerson, type Layer, type Scene} from '../types';
import {neonHand} from '../components/Person';
import {flexMotion} from './actuar';
import {layerXY} from './camera';
import {nocheMotion} from './cuerpo';

/** Mano de la persona `id` en el lienzo, en el segundo t. */
function handAt(scene: Scene, layers: Layer[], id: string, which: 'left' | 'right', t: number): [number, number] {
  const i = layers.findIndex((l) => l.id === id);
  const l = layers[i];
  if (l?.type !== 'person') throw new Error(`Escena «${scene.id}»: «held.by» necesita el id de una persona, y no hay ninguna con id "${id}".`);
  const seed = `${scene.id}-${i}`;
  if (isNochePerson(l)) return (l.rig === 'flex' ? flexMotion(l, t, seed) : nocheMotion(l, t, seed)).hand(which);
  const b = ((scene.beat?.t0 ?? 0) + t) * ((scene.beat?.bpm ?? 120) / 60);
  return neonHand(l, t, seed, which, b, !!scene.beat?.rests?.some(([a, z]) => b >= a - 0.02 && b < z - 0.02));
}

const soft = (k: number) => k * k * (3 - 2 * k);

/** Cambia los `touch` con id por su punto y pega a la mano lo que alguien trae (`held`). El orden de las capas no cambia. */
export function withHands(scene: Scene, t: number): Layer[] {
  const raw = scene.layers ?? [];
  const spot = (p?: [number, number] | string): [number, number] | undefined => {
    if (typeof p !== 'string') return p;
    // "nina/head": punto del cuerpo de un muñeco flexible (head, cheek, shoulder-left/right, hand-left/right)
    const [who, part] = p.split('/');
    const n = raw.findIndex((x) => x.id === who);
    const o = raw[n];
    if (part && o && isNochePerson(o) && o.rig === 'flex') return flexMotion(o, t, `${scene.id}-${n}`).joint(part);
    const l = raw.find((x) => x.id === p);
    if (!l) throw new Error(`Escena «${scene.id}»: «touch» apunta a "${p}", y no hay ninguna capa con ese id.`);
    return layerXY(l, t);
  };
  const carries = (id?: string) => !!id && raw.some((o) => o.held?.some((h) => h.by === id && t >= h.from && t < (h.to ?? Infinity)));
  const layers = raw.map((o) => {
    const l = o.type === 'person' && isNochePerson(o) && carries(o.id) ? {...o, busy: true} : o;
    if (l.type !== 'person') return l;
    if (isNochePerson(l)) return l.poses?.some((k) => typeof k.touch === 'string') ? {...l, poses: l.poses.map((k) => ({...k, touch: spot(k.touch)}))} : l;
    return l.acts?.some((k) => typeof k.touch === 'string') ? {...l, acts: l.acts.map((k) => ({...k, touch: spot(k.touch)}))} : l;
  });
  return layers.map((l) => {
    if (!l.held?.length) return l;
    let pos = layerXY(l, t);
    let depth = l.depth;
    for (const h of [...l.held].sort((a, b) => a.from - b.from)) {
      if (t < h.from) break;
      const [x, y] = handAt(scene, layers, h.by, h.hand ?? 'right', Math.min(t, h.to ?? t));
      // al tomarlo, viaja a la mano en 0.2 s
      const k = soft(Math.min(1, (t - h.from) / 0.2));
      pos = [pos[0] + (x + (h.dx ?? 0) - pos[0]) * k, pos[1] + (y + (h.dy ?? 0) - pos[1]) * k];
      depth ??= layers.find((o) => o.id === h.by)?.depth;
    }
    return {...l, path: undefined, x: pos[0], y: pos[1], depth} as Layer;
  });
}
