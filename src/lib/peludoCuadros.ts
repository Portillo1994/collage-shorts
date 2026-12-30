/**
 * Caminata de Peludo con cuadros ya dibujados (camina-1…8.png, de scripts/cuadros-peludo.py): primero la dibujada en
 * código y luego las dos juntas. Dura 14 s, da un paso doble por segundo (120 BPM) y termina donde empieza.
 */
import {C, TINTA, ci, cl, g, n} from './elenco';
import {FELIZ, inercia, peludo, zancada} from './peludo';
import {DEFS, PISO, fondo, frente, poseEn, type PeludoProps} from './peludoPrueba';

export const DURA_C = 14;
export const CORTE = 6;
const POSES = ['Contacto', 'Baja', 'Paso', 'Sube', 'Contacto', 'Baja', 'Paso', 'Sube'];
// cuánto recorre el pie apoyado entre un cuadro y el siguiente (medido en la lámina a 2000 px)
const PASOS = [17, 73, 68, 47, 17, 73, 68, 47];
const VUELTA = PASOS.reduce((a, b) => a + b, 0);
/** recorrido en vueltas del ciclo (q): en medio de cada cuadro el pie apoyado queda en su lugar */
const lugar = (q: number) => {
  const u = q * 8 - 0.5;
  const i = Math.floor(u);
  const j = ((i % 8) + 8) % 8;
  return ((i - j) / 8) * VUELTA + PASOS.slice(0, j).reduce((a, b) => a + b, 0) + PASOS[j] * (u - i);
};
const recorrido = (t: number) => { let s = 0; for (let k = -3; k <= 3; k++) s += lugar(t + k * 0.03); return s / 7; };

// la caminata en código, tomada de la prueba grande: de 8 a 9 s ya va a paso parejo
const vivoEn = (() => { let v: ReturnType<typeof inercia> | null = null; return (t: number) => (v ??= inercia((q) => poseEn(8 + (((q % 1) + 1) % 1)), (q) => q * zancada(0) * 0.94, 1))(t); })();

const chapa = (y: number, nom: string, sub: string, e = 1) => {
  const w = nom.length * 39 + 96;
  return g(`translate(540 ${y}) scale(${n(e * 100) / 100})`, `<rect x="${n(-w / 2)}" y="-44" width="${n(w)}" height="88" rx="44" fill="${C.lima}" stroke="${TINTA}" stroke-width="8"/><text y="18" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="48" fill="${TINTA}">${nom}</text>`)
    + (sub && `<text x="540" y="${y + 96}" text-anchor="middle" font-family="Inter" font-weight="700" font-size="38" fill="#fff" stroke="${TINTA}" stroke-width="9" paint-order="stroke">${sub}</text>`);
};

export function drawCuadros(l: PeludoProps, t0: number, id: string, src: (a: string) => string) {
  const t = ((t0 % DURA_C) + DURA_C) % DURA_C;
  const late = Math.pow(1 - ((t * 2) % 1), 2);
  const i = Math.floor((t % 1) * 8 + 1e-6) % 8;
  const sombra = (w: number) => `<ellipse cx="0" cy="4" rx="${w}" ry="22" fill="#0d0628" opacity=".62"/>`;
  /** el mundo pasa por detrás y el personaje camina en su lugar; z = acercamiento */
  const toma = (cam: number, L: number, z: number, quien: string) => {
    const m = fondo(t, cam, late, L);
    const zoom = (q: number, s: string) => g(`translate(540 ${PISO}) scale(${n(q * 1000) / 1000}) translate(0 ${-PISO})`, s);
    return zoom(1 + (z - 1) * 0.25, m.cielo) + zoom(z, m.resto + g(`translate(0 ${PISO})`, quien) + frente(cam, L));
  };
  const mios = (z: number, alto: number) => {
    const s = alto / 550;
    return toma(recorrido(t) * s, VUELTA * s * DURA_C, z, sombra(200 * s) + g(`scale(${n(s * 1000) / 1000}) translate(-250 -582)`, `<image href="${src(`${l.cuadros}/camina-${i + 1}.png`)}" width="500" height="600"/>`));
  };
  const enCodigo = (z: number, alto: number) => {
    const s = alto / 596;
    const v = zancada(0) * 0.94 * s;
    const q = 8 + (t % 1);
    const p = poseEn(q);
    return toma(v * t, v * DURA_C, z, sombra(200 * s) + g(`scale(${n(s * 1000) / 1000})`, peludo(`${id}p`, p, {...FELIZ, lid: Math.max(FELIZ.lid, cl(1 - Math.abs((t % 3.5) - 1.6) / 0.1))}, {t: q, vivo: vivoEn(t)})));
  };
  const puntos = (y: number) => POSES.map((_, j) => ci(540 + (j - 3.5) * 34, y, j === i ? 10 : 6.5, j === i ? C.lima : '#8f7bd6')).join('');
  const pop = (a: number) => 1 + 0.12 * Math.max(0, 1 - Math.abs(t - a) / 0.16);
  if (t < CORTE) return DEFS + enCodigo(1.12, 740) + chapa(292, 'NUEVO EN CÓDIGO', `${i + 1}. ${POSES[i]}`) + puntos(424);
  // dos ventanas del mismo tamaño
  const ventana = (y: number, piso: number, dentro: string) => `<svg x="0" y="${y}" width="1080" height="960" viewBox="0 ${PISO - piso} 1080 960" overflow="hidden">${dentro}</svg>`;
  return DEFS + ventana(0, 868, mios(1, 540)) + ventana(960, 760, enCodigo(1, 540)) + `<rect y="954" width="1080" height="12" fill="${TINTA}"/>`
    + chapa(226, 'TUS CUADROS', '', pop(CORTE)) + chapa(1050, 'NUEVO EN CÓDIGO', '', pop(CORTE));
}
