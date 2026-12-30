/**
 * «Chípil» completo (Historia MX): los personajes del mapa del usuario como títeres de papel dentro de fondos pintados.
 * Cada figura es su dibujo tal cual, recortado en piezas (cabeza, cola, brazo, pies) que giran sobre su articulación.
 * Idea visual: el abrazo que ya no cabe. Tiempos en segundos de la voz (videos/chipil.words.json); assets de scripts/chipil-capas.py.
 */
import medidas from './chipil.medidas.json';

export interface ChipilProps { nada?: never }
export const FIN = 39.6;
const TINTA = '#1b1512';
type P = [number, number];
type Src = (a: string) => string;

const n = (v: number) => Math.round(v * 10) / 10;
const cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, q: number) => a + (b - a) * q;
/** 0→1 suave entre a y b */
const s = (t: number, a: number, b: number) => { const q = cl((t - a) / (b - a)); return q * q * (3 - 2 * q); };
/** 0→1 que llega rápido y se pasa tantito */
const brota = (t: number, a: number, d = 0.42) => { const q = (t - a) / d; return q <= 0 ? 0 : q >= 1.6 ? 1 : 1 - Math.exp(-5.2 * q) * Math.cos(q * 6.4); };
/** golpe que se apaga: 1 en a, rebota hasta 0 */
const rebota = (t: number, a: number, d = 0.5, f = 3) => (t < a ? 0 : Math.exp((-4 * (t - a)) / d) * Math.cos(((t - a) / d) * Math.PI * f * 0.5));
const seno = (t: number, hz: number, f = 0) => Math.sin((t * hz + f) * Math.PI * 2);
const azar = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const g = (tr: string, c: string, extra = '') => `<g${tr ? ` transform="${tr}"` : ''}${extra}>${c}</g>`;
const op = (o: number, c: string) => (o <= 0.004 ? '' : o >= 0.996 ? c : `<g opacity="${n(o * 100) / 100}">${c}</g>`);

// ───────── personajes ─────────
type Pose = keyof typeof medidas;
/** piezas de cada dibujo: contorno en fracciones del dibujo y punto donde gira */
interface Pieza { p: P[]; eje: P }
interface Ficha { cabeza?: Pieza; cola?: Pieza; brazo?: Pieza; pies?: Pieza[]; cara?: [number, number, number]; flor?: [number, number, number, number] }
const MAMA_CABEZA: Pieza = {p: [[0, 0], [1, 0], [1, .365], [.7, .365], [.685, .402], [.562, .402], [.55, .372], [0, .385]], eje: [.62, .39]};
const FICHA: Partial<Record<Pose, Ficha>> = {
  mama: {cabeza: MAMA_CABEZA, cola: {p: [[0, .42], [.31, .42], [.32, .5], [.28, .6], [.262, .7], [.2, .73], [0, .72]], eje: [.27, .64]}, cara: [.065, .935, 0]},
  'mama-sinbrazo': {cabeza: MAMA_CABEZA, cola: {p: [[0, .42], [.31, .42], [.32, .5], [.28, .6], [.262, .7], [.2, .73], [0, .72]], eje: [.27, .64]}, cara: [.065, .935, 0]},
  'mama-camina': {
    cabeza: {p: [[0, 0], [1, 0], [1, .37], [.66, .37], [.65, .408], [.54, .408], [.53, .378], [0, .378]], eje: [.6, .395]}, cara: [.08, .845, 0],
    cola: {p: [[0, .41], [.3, .41], [.31, .5], [.27, .6], [.256, .7], [.2, .73], [0, .72]], eje: [.26, .63]},
    pies: [{p: [[.13, .87], [.25, .862], [.31, .895], [.42, .918], [.42, 1], [.13, 1]], eje: [.34, .82]}, {p: [[.69, .905], [.79, .895], [.83, .878], [.94, .872], [1, .875], [1, 1], [.69, 1]], eje: [.76, .82]}],
  },
  'mama-ofrece': {cabeza: {p: [[0, 0], [1, 0], [1, .365], [.56, .365], [.55, .402], [.465, .402], [.45, .375], [0, .378]], eje: [.51, .39]}, cola: {p: [[0, .41], [.245, .41], [.25, .5], [.22, .6], [.205, .7], [.16, .73], [0, .72]], eje: [.21, .63]}},
  'mama-sentada': {},
  nino: {
    cabeza: {p: [[.08, 0], [1, 0], [1, .45], [.53, .47], [.5, .488], [.43, .488], [.41, .46], [.25, .41], [.1, .355]], eje: [.465, .48]}, cara: [.13, .87, .475],
    cola: {p: [[.76, .5], [1, .5], [1, .78], [.73, .78], [.73, .72]], eje: [.73, .73]},
    brazo: {p: [[0, .36], [.235, .36], [.235, .45], [.222, .565], [.1, .565], [0, .5]], eje: [.215, .55]},
  },
  'nino-corre': {
    cabeza: {p: [[.08, 0], [1, 0], [1, .5], [.5, .52], [.475, .546], [.4, .546], [.38, .505], [.27, .47], [.08, .45]], eje: [.43, .53]}, cara: [.1, .87, .53],
    cola: {p: [[.78, .51], [1, .51], [1, .77], [.715, .77], [.72, .69], [.78, .66]], eje: [.72, .72]},
    pies: [{p: [[0, .8], [.21, .825], [.3, .87], [.28, 1], [0, 1]], eje: [.33, .8]}, {p: [[.69, .775], [.95, .775], [.95, .975], [.76, .975], [.68, .865]], eje: [.62, .8]}],
  },
  'nino-brazos': {cola: {p: [[.78, .52], [1, .52], [1, .8], [.7, .8], [.68, .7]], eje: [.69, .74]}},
  'nino-enojado': {
    cabeza: {p: [[0, 0], [1, 0], [1, .47], [.52, .478], [.47, .507], [.375, .507], [.35, .478], [0, .46]], eje: [.42, .5]},
    cola: {p: [[.73, .485], [1, .485], [1, .8], [.63, .8], [.63, .71], [.72, .66]], eje: [.65, .74]},
  },
  'nino-perfil': {cabeza: {p: [[0, 0], [1, 0], [1, .5], [.6, .503], [.52, .522], [.38, .522], [.34, .503], [0, .49]], eje: [.45, .51]}, cola: {p: [[.7, .52], [1, .52], [1, .8], [.615, .8], [.615, .7]], eje: [.63, .75]}},
  'nino-frente': {cabeza: {p: [[0, 0], [1, 0], [1, .468], [.58, .478], [.56, .507], [.44, .507], [.42, .478], [0, .468]], eje: [.5, .5]}},
  flor: {
    cabeza: {p: [[0, 0], [1, 0], [1, .385], [.842, .385], [.838, .43], [.825, .455], [.79, .475], [.72, .512], [.66, .49], [.56, .476], [.42, .476], [.33, .492], [.3, .53], [.2, .51], [0, .45]], eje: [.49, .48]},
    brazo: {p: [[.842, .386], [1, .386], [1, .55], [.9, .573], [.79, .557], [.782, .5], [.79, .475], [.825, .455], [.838, .43]], eje: [.86, .56]}, flor: [.494, .31, .25, .136],
  },
  'flor-frente': {cabeza: {p: [[0, 0], [1, 0], [1, .57], [.7, .57], [.655, .505], [.55, .503], [.5, .52], [.45, .503], [.345, .505], [.3, .57], [0, .57]], eje: [.5, .51]}, flor: [.507, .34, .282, .153]},
  sacerdote: {brazo: {p: [[0, .32], [.055, .335], [.092, .395], [.118, .41], [.134, .45], [.134, .5], [.09, .555], [0, .5]], eje: [.125, .53]}},
};
interface Act { x: number; y: number; h: number; e?: number; rot?: number; sx?: number; sy?: number; cabeza?: number; cola?: number; brazo?: number; pies?: [number, number]; cara?: string; sombra?: number; sube?: number }

let cuenta = 0;
/** hueco de la cabeza en el cuerpo: el cuello se queda debajo, para que no se abra al girar */
const cuello = (q: Pieza): P[] => q.p.map(([u, v]) => (Math.abs(v - q.eje[1]) < .025 && Math.abs(u - q.eje[0]) < .13 ? [u, v - .055] : [u, v]));
/** un personaje parado en (x, y); e: −1 lo voltea, sube: qué tan despegado va del piso */
function titere(src: Src, id: string, pose: Pose, a: Act, abraza?: {giro: number; medio: string}) {
  const h = a.h, w = h * medidas[pose], f = FICHA[pose] ?? {};
  if (pose === 'flor-frente') { const c = cl(a.cabeza ?? 0, -3, 3); a = {...a, cabeza: c, rot: (a.rot ?? 0) + ((a.cabeza ?? 0) - c) * .7}; } // más giro abre el hombro
  const k = `${id}t${cuenta++}`;
  const url = (q: string) => src(`assets/chipil/${q}.webp`);
  const img = `<image href="${url(pose)}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none"/>`;
  const ruta = (p: P[]) => `M${p.map(([u, v]) => `${n(u * w)} ${n(v * h)}`).join('L')}Z`;
  const pieza = (q: Pieza, giro: number, nom: string, dentro = img) => `<clipPath id="${k}${nom}"><path d="${ruta(q.p)}"/></clipPath>` + g(`rotate(${n(giro)} ${n(q.eje[0] * w)} ${n(q.eje[1] * h)})`, `<g clip-path="url(#${k}${nom})">${dentro}</g>`);
  const sueltas = [f.cabeza, f.cola, f.brazo, ...(f.pies ?? [])].filter(Boolean) as Pieza[];
  const cuerpo = sueltas.length ? `<clipPath id="${k}c"><path clip-rule="evenodd" d="M${n(-w)} ${n(-h)}H${n(2 * w)}V${n(2 * h)}H${n(-w)}Z${sueltas.map((q) => ruta(q === f.cabeza ? cuello(q) : q.p)).join('')}"/></clipPath><g clip-path="url(#${k}c)">${img}</g>` : img;
  let o = '';
  if (f.cola) o += pieza(f.cola, a.cola ?? 0, 'k');
  (f.pies ?? []).forEach((q, i) => { o += pieza(q, a.pies?.[i] ?? 0, `p${i}`); });
  o += cuerpo;
  if (f.cabeza) {
    if (a.cara && f.cara) {
      const m = medidas[a.cara as Pose], cw = f.cara[1] * w, ch = cw / m;
      const x0 = f.cara[0] * w, y0 = f.cara[2] ? f.cara[2] * h - ch : 0;
      // las caras de la mamá traen un pedazo de cuello: se usa el del cuerpo
      const corte = a.cara.startsWith('mama') ? `<clipPath id="${k}q"><path d="M${n(x0 - 9)} ${n(y0 - 9)}H${n(x0 + cw + 9)}V${n(y0 + ch)}H${n(x0 + cw * .74)}V${n(y0 + ch * .915)}H${n(x0 + cw * .5)}V${n(y0 + ch + 9)}H${n(x0 - 9)}Z"/></clipPath>` : '';
      o += corte + g(`rotate(${n(a.cabeza ?? 0)} ${n(f.cabeza.eje[0] * w)} ${n(f.cabeza.eje[1] * h)})`, `<image href="${url(a.cara)}" x="${n(x0)}" y="${n(y0)}" width="${n(cw)}" height="${n(ch)}"${corte ? ` clip-path="url(#${k}q)"` : ''}/>`);
    } else {
      let cab = img;
      if (a.cara && f.flor) {
        const [cx, cy, rx, ry] = [f.flor[0] * w, f.flor[1] * h, f.flor[2] * w, f.flor[3] * h];
        cab += `<clipPath id="${k}f"><ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx * .94)}" ry="${n(ry * .94)}"/></clipPath><g clip-path="url(#${k}f)"><rect x="${n(cx - rx)}" y="${n(cy - ry)}" width="${n(rx * 2)}" height="${n(ry * 2)}" fill="#fde84f"/><image href="${url(a.cara)}" x="${n(cx - rx * 1.03)}" y="${n(cy - ry * 1.03)}" width="${n(rx * 2.06)}" height="${n(ry * 2.06)}" preserveAspectRatio="none"/></g>`;
      }
      o += pieza(f.cabeza, a.cabeza ?? 0, 'h', cab);
    }
  }
  if (f.brazo) o += pieza(f.brazo, a.brazo ?? 0, 'b');
  const caja = (c: string) => g(`translate(${n(a.x)} ${n(a.y - (a.sube ?? 0))}) rotate(${n(a.rot ?? 0)}) scale(${n((a.e ?? 1) * (a.sx ?? 1) * 1000) / 1000} ${n((a.sy ?? 1) * 1000) / 1000}) translate(${n(-w / 2)} ${n(-h)})`, c);
  const lejos = 1 - cl((a.sube ?? 0) / 420) * 0.6;
  const som = `<ellipse cx="${n(a.x + 14)}" cy="${n(a.y - 4)}" rx="${n(w * .4 * lejos)}" ry="${n(h * .024 * lejos)}" fill="#160c22" opacity="${n((a.sombra ?? .42) * lejos * 100) / 100}"/>`;
  if (!abraza) return som + caja(o);
  // el brazo de la mamá pasa por encima de quien abraza
  const br = `<image href="${url('mama-brazo')}" width="${n(w)}" height="${n(h)}" preserveAspectRatio="none"/>`;
  return som + caja(o) + abraza.medio + caja(g(`translate(${n(.51 * w)} ${n(.49 * h)}) rotate(${n(abraza.giro)}) scale(1.2) translate(${n(-.51 * w)} ${n(-.49 * h)})`, br));
}
/** estira y aplasta sin cambiar el volumen */
const goma = (v: number) => ({sy: 1 + v, sx: 1 - v * 0.75});

// ───────── mundo ─────────
interface Cam { x: number; y: number; z: number }
const AN = 1253, AL = 2228; // fondo un poco más grande que el cuadro
const cam = (c: Cam, d: number, dentro: string) => { const z = 1 + (c.z - 1) * mix(.55, 1, cl(d)) + Math.max(0, d - 1) * (c.z - 1) * .5; return g(`translate(540 960) scale(${n(z * 1000) / 1000}) translate(${n(-540 - c.x * d)} ${n(-960 - c.y * d)})`, dentro); };
const pinta = (src: Src, q: string, w = AN, h = AL, x = -(AN - 1080) / 2, y = -(AL - 1920) / 2) => `<image href="${src(`assets/chipil/fondos/${q}.webp`)}" x="${n(x)}" y="${n(y)}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
/** velo de color sobre todo, para que personajes y pintura compartan la misma luz */
const tinte = (c: string, o: number, modo = 'multiply') => `<rect x="-300" y="-300" width="1700" height="2600" fill="${c}" opacity="${o}" style="mix-blend-mode:${modo}"/>`;
const DEFS = (id: string) => `<defs><radialGradient id="${id}nie"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}luz"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffc65c" stop-opacity=".4"/><stop offset="1" stop-color="#ff9d2e" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}vin" cx=".5" cy=".52" r=".72"><stop offset=".58" stop-color="#12081f" stop-opacity="0"/><stop offset="1" stop-color="#12081f" stop-opacity=".4"/></radialGradient>
<linearGradient id="${id}alto" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#160d24" stop-opacity=".2"/><stop offset="1" stop-color="#160d24" stop-opacity="0"/></linearGradient></defs>`;
const niebla = (id: string, t: number, y: number, o: number, c = 0) => op(o, [0, 1, 2, 3].map((i) => `<ellipse cx="${n(((i * 430 + t * (14 + i * 5) + c) % 1900) - 380)}" cy="${n(y + seno(t, .07, i * .3) * 14 + (i % 2) * 40)}" rx="${420 + i * 40}" ry="${70 + (i % 2) * 34}" fill="url(#${id}nie)"/>`).join(''));
const motas = (t: number, cuantas: number, color: string, sem = 0) => Array.from({length: cuantas}, (_, i) => { const a = azar(i + sem), b = azar(i + sem + 50), v = 12 + azar(i + 90) * 26; const y = 1700 - ((b * 1500 + t * v) % 1500); return `<circle cx="${n(a * 1160 - 40 + seno(t, .12, a) * 40)}" cy="${n(y)}" r="${n(2.2 + azar(i + 30) * 4.5)}" fill="${color}" opacity="${n((.35 + .35 * seno(t, .3, b)) * 100) / 100}"/>`; }).join('');
const luz = (id: string, x: number, y: number, r: number, o = 1) => op(o, `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#${id}luz)" style="mix-blend-mode:screen"/>`);
const letra = (t: string, x: number, y: number, tam: number, c = '#fff7e6', giro = 0, esc = 1, o = 1) => op(o, g(`translate(${n(x)} ${n(y)}) rotate(${n(giro)}) scale(${n(esc * 1000) / 1000})`, `<text text-anchor="middle" y="${n(tam * .36)}" font-family="Unbounded" font-weight="800" font-size="${tam}" fill="${c}" stroke="${TINTA}" stroke-width="${n(tam * .2)}" stroke-linejoin="round" paint-order="stroke">${t}</text>`));
/** palabra letra por letra; f(i) mueve cada una */
const ANCHO: Record<string, number> = {C: .84, H: .87, 'Í': .4, P: .8, I: .4, L: .68, T: .76, Z: .8};
const palabra = (q: string, x: number, y: number, tam: number, c: string | ((i: number) => string), f: (i: number) => {x?: number; y?: number; r?: number; s?: number; o?: number}) => {
  const L = [...q], A = L.map((a) => (ANCHO[a] ?? .8) * tam);
  let u = x - A.reduce((a, b) => a + b, 0) / 2;
  return L.map((a, i) => { const m = f(i), cx = u + A[i] / 2; u += A[i]; return letra(a, cx + (m.x ?? 0), y + (m.y ?? 0), tam, typeof c === 'string' ? c : c(i), m.r ?? 0, m.s ?? 1, m.o ?? 1); }).join('');
};
/** placa de papel con la fuente del dato */
const placa = (t: number, a: number, b: number, txt: string, y = 1440, x = 500) => {
  const e = brota(t, a, .4) * (1 - s(t, b - .2, b)), w = txt.length * 19.5 + 70;
  return e <= .01 ? '' : g(`translate(${x} ${n(y + (1 - Math.min(1, e)) * 60)}) rotate(-1.2)`, op(cl(e), `<path d="M${-w / 2} -38L${w / 2 - 8} -42L${w / 2} 36L${-w / 2 + 6} 40Z" fill="#160c22" opacity=".35" transform="translate(7 10)"/><path d="M${-w / 2} -38L${w / 2 - 8} -42L${w / 2} 36L${-w / 2 + 6} 40Z" fill="#fff4d8" stroke="${TINTA}" stroke-width="5"/><text text-anchor="middle" y="12" font-family="Inter" font-weight="700" font-size="34" fill="${TINTA}">${txt}</text>`));
};
/** rayitas de sorpresa */
const rayos = (t: number, a: number, x: number, y: number, r: number, c = '#fff7e6') => { const q = (t - a) / .4; return q <= 0 || q >= 1 ? '' : Array.from({length: 9}, (_, i) => { const w = (i / 9) * Math.PI * 2 + .3; const r0 = r * (.55 + q * .5), r1 = r0 + r * .32 * (1 - q); return `<path d="M${n(x + Math.cos(w) * r0)} ${n(y + Math.sin(w) * r0)}L${n(x + Math.cos(w) * r1)} ${n(y + Math.sin(w) * r1)}" stroke="${c}" stroke-width="${n(16 * (1 - q) + 3)}" stroke-linecap="round"/>`; }).join(''); };
const polvo = (t: number, a: number, x: number, y: number, r = 1) => { const q = (t - a) / .5; return q <= 0 || q >= 1 ? '' : op(.75 * (1 - q), [-1, -.45, .45, 1].map((d) => `<circle cx="${n(x + d * (50 + q * 90) * r)}" cy="${n(y - 14 - q * 26 * (1.3 - Math.abs(d)))}" r="${n((16 + q * 26) * r)}" fill="#fff1d6"/>`).join('')); };

/** gotas que saltan del agua */
const salpica = (t: number, a: number, x: number, y: number, f = 1) => { const q = (t - a) / .6; return q <= 0 || q >= 1 ? '' : Array.from({length: 11}, (_, i) => { const d = i / 5 - 1, al = (170 + azar(i + 7) * 190) * f; return `<ellipse cx="${n(x + d * (70 + q * 230) * f)}" cy="${n(y - Math.sin(q * Math.PI) * al * (1.15 - Math.abs(d) * .7))}" rx="${n((9 + azar(i) * 9) * (1 - q * .6))}" ry="${n((15 + azar(i) * 12) * (1 - q * .6))}" fill="#c9f3ea" stroke="${TINTA}" stroke-width="4"/>`; }).join(''); };

interface C { t: number; id: string; src: Src }
/** paso de caminata: 0→1 por zancada doble */
const camina = (f: number) => ({pies: [seno(f, 1) * 16, -seno(f, 1) * 16] as [number, number], sube: Math.abs(seno(f, 1)) * 16, rot: seno(f, 1) * 1.6});

// ───────── escenas ─────────
/** 1. Hoy: el niño chillón que no se despega; la Flor lo diagnostica */
function calle({t, id, src}: C) {
  const abre = s(t, 2.42, 2.95);
  const c: Cam = {x: mix(-150 + Math.min(t, 2.6) * 84, 0, abre), y: mix(150, 0, abre), z: mix(1.2 - t * .02, 1.02, abre) + rebota(t, 3.53, .4) * .02};
  const para = s(t, 2.3, 2.7), av = Math.min(t, 2.6), f = av * 1.7;
  const mx = mix(480, 720, av / 2.6) + abre * 135, paso = camina(f);
  const jala = seno(t, 2.6) * (1 - para * .6);
  const mama = titere(src, id, 'mama-camina', {x: mx, y: 1560, h: mix(860, 730, abre), ...(para < .9 ? paso : {}), rot: paso.rot * (1 - para) - jala * 1.2, cabeza: -4 + seno(t, .9) * 2.5 - (t > .72 ? 3 * s(t, .7, 1.1) : 0), cola: seno(t, 1.7) * 7, cara: t > .85 ? 'mama-cara-preocupada' : undefined});
  const f2 = t * 2.6;
  // cuando ella se detiene, él se queda jalándola
  const nino = t > 2.7 ? titere(src, id, 'nino', {x: mx - 235, y: 1590, h: 480, e: -1, sube: Math.abs(seno(t, 1.6)) * 22, rot: seno(t, 1.6) * 3, cabeza: seno(t, 3.2) * 4, brazo: seno(t, 3.2) * 16, cola: seno(t, 2.4) * 14, cara: 'nino-cara-preocupado'}) : titere(src, id, 'nino-corre', {x: mx - mix(300, 235, abre), y: 1590, h: mix(585, 480, abre), e: -1, pies: [seno(f2, 1) * 16, -seno(f2, 1) * 14], sube: Math.abs(seno(f2, 1)) * 26, rot: -6 + seno(f2, 1) * 4, cabeza: seno(t, 5.2) * 5 + 6, cola: seno(t, 2.4) * 14, cara: 'nino-cara-preocupado'});
  // lágrimas de chillón
  const cabX = mx - mix(300, 235, abre) + 40, cabY = 1590 - mix(430, 350, abre);
  const gotas = Array.from({length: 8}, (_, i) => { const q = (t * 1.5 + i / 8) % 1, d = i % 2 ? 1 : -1; return g(`translate(${n(cabX + d * (105 + q * 130))} ${n(cabY - Math.sin(q * Math.PI) * 120 + q * 90)}) rotate(${d * (30 + q * 70)}) scale(${n((1 - q * .5) * 100) / 100})`, `<path d="M0 -24C16 -4 17 14 0 17C-17 14 -16 -4 0 -24Z" fill="#7fd4f0" stroke="${TINTA}" stroke-width="5"/>`); }).join('');
  const ent = brota(t, 2.55, .5), fy = mix(2950, 1800, ent);
  const flor = t < 2.5 ? '' : titere(src, id, 'flor', {x: 205, y: fy, h: 1010, rot: mix(9, -2, ent) + seno(t, .5) * 1, cabeza: seno(t, .8) * 3 + rebota(t, 3.53, .5) * 6, brazo: seno(t, 1.9) * 9, cara: t < 3.5 ? 'flor-cara-sorpresa' : 'flor-cara-rie', sombra: 0, ...goma(rebota(t, 2.85, .5) * .05)});
  const golpe = brota(t, 3.5, .36);
  return cam(c, .45, pinta(src, 'calle')) + cam(c, .5, niebla(id, t, 900, .35)) + cam(c, 1, pinta(src, 'calle-medio') + nino + mama + gotas) + tinte('#ffb85c', .16, 'soft-light') + motas(t, 16, '#fff2c4')
    + flor + (t < 3.5 ? '' : g('translate(0 0)', palabra('CHÍPIL', 590, 620, 142, '#ffd23f', (i) => ({s: brota(t, 3.5 + i * .025, .34), r: (i % 2 ? 4 : -4) + seno(t, 1.1, i * .15) * 2, y: seno(t, 1.1, i * .17) * 7}))) + rayos(t, 3.53, 590, 620, 420)) + op(cl(golpe) * 0, '');
}
/** 2. La palabra se asoma al lago y su reflejo es tzípitl */
function lago({t, id, src}: C) {
  const c: Cam = {x: (t - 5.6) * 26, y: mix(-40, 10, s(t, 4.3, 7)), z: 1.05 + s(t, 6, 6.6) * .06};
  const cae = s(t, 5.35, 5.95), sale = 6.24, X = 640, Y = 620, AG = 1165;
  const onda = (a: number, k = 1) => [0, .16, .32].map((d) => { const q = (t - a - d) / 1; return q <= 0 || q >= 1 ? '' : `<ellipse cx="${X}" cy="${AG}" rx="${n(q * 520 * k)}" ry="${n(q * 74 * k)}" fill="none" stroke="#e9fff6" stroke-width="${n(9 * (1 - q) + 1)}" opacity="${n((1 - q) * 90) / 100}"/>`; }).join('');
  const vieja = t > 6.05 ? '' : palabra('CHÍPIL', X, Y, 138, '#fff7e6', (i) => { const q = s(t, 5.3 + i * .05, 5.75 + i * .05); return {y: seno(t, .8, i * .15) * 8 * (1 - q) + q * q * (AG - Y + 40), r: q * (i % 2 ? 40 : -40), s: brota(t, 4.35 + i * .03, .35) * (1 - q * .45), o: 1 - s(q, .82, 1)}; });
  const nueva = t < sale ? '' : palabra('TZÍPITL', X, Y + 20, 140, '#ffd23f', (i) => { const q = brota(t, sale + i * .035, .5); return {y: (1 - q) * 520 + seno(t, .7, i * .14) * 7, r: (1 - q) * (i % 2 ? 50 : -50), s: Math.max(.05, cl(q, 0, 1.15))}; });
  const espejo = t < sale + .2 ? '' : op(.4 * s(t, sale + .2, sale + .6), g(`translate(0 ${AG + 60}) scale(1 -.7)`, palabra('TZÍPITL', X, 0, 128, '#d8fff2', (i) => ({x: seno(t, 1.2, i * .2) * 9}))));
  const flor = titere(src, id, 'flor-frente', {x: mix(-300, 245, brota(t, 4.32, .5)), y: 1560, h: 740, sube: Math.max(0, seno(cl((t - sale) / .5), .5)) * 90, rot: seno(t, .6) * 1.5, cabeza: mix(6, -5, s(t, 5.2, 5.6)) + seno(t, .9) * 2.5 + rebota(t, sale, .6) * -8, cara: t < 5.9 ? 'flor-cara-calma' : t < 6.35 ? 'flor-cara-sorpresa' : 'flor-cara-rie', ...goma(rebota(t, sale + .5, .4) * -.06)});
  return cam(c, .5, pinta(src, 'lago') + espejo) + cam(c, .6, niebla(id, t, 860, .55) + onda(5.75) + onda(sale, 1.15) + (cae > .7 && t < 7 ? salpica(t, 5.8, X, AG, 1) + salpica(t, sale, X, AG, 1.5) : ''))
    + cam(c, .8, vieja + nueva + rayos(t, sale + .12, X, Y + 20, 430, '#fff2b0')) + cam(c, 1, pinta(src, 'lago-medio') + flor) + tinte('#4fd0b8', .16, 'soft-light') + motas(t, 18, '#f4ffd8', 7) + (t > 6.3 ? placa(t, 6.45, 8, 'náhuatl clásico', 1440, 660) : '');
}
/** pluma de ave que escribe */
const pluma = (x: number, y: number, r: number) => g(`translate(${n(x)} ${n(y)}) rotate(${n(r)})`, `<path d="M0 0L16 -60C10 -190 60 -330 150 -420C190 -300 150 -150 40 -62L10 -4Z" fill="#fff7e6" stroke="${TINTA}" stroke-width="9" stroke-linejoin="round"/><path d="M10 -30C40 -170 90 -300 145 -400M50 -150L100 -190M36 -100L90 -120M70 -220L118 -262" fill="none" stroke="${TINTA}" stroke-width="5" stroke-linecap="round"/><path d="M0 0L16 -60L26 -44Z" fill="${TINTA}"/>`);
/** 3. Molina, 1571 */
function celda({t, id, src}: C) {
  const cerca = t >= 9.86;
  if (!cerca) {
    const fray = s(t, 8.72, 9.1), c: Cam = {x: mix(40 - (t - 7) * 24, -20, fray), y: mix(30, 62, fray), z: mix(1.03 + (t - 7) * .025, 1.36, fray) + Math.max(0, t - 9.1) * .03};
    const ent = brota(t, 7.02, .5), dedo = t > 8.7 ? seno(t, 2.4) * 5 : 0;
    const fraile = titere(src, id, 'sacerdote', {x: mix(1500, 520, ent), y: 1570, h: 900, rot: (1 - ent) * 8 + seno(t, .55) * 1.1 + rebota(t, 8.76, .5) * 2, brazo: dedo, ...goma(rebota(t, 7.35, .5) * .05 + seno(t, 2.1) * .006)});
    const rayo = `<path d="M330 760L170 1240L900 1720L1080 1560Z" fill="#ffd58a" opacity="${n((.17 + seno(t, .15) * .03) * 100) / 100}" style="mix-blend-mode:screen"/>`;
    return cam(c, .8, pinta(src, 'celda') + rayo) + cam(c, 1, fraile) + motas(t, 34, '#ffe2a0', 21) + tinte('#ff9a4a', .18, 'soft-light')
      + op(1 - s(t, 8.55, 8.75), g('rotate(-4 300 660)', letra('1571', 330, 600, 160, '#ffd23f', 0, brota(t, 7.24, .36)))) + rayos(t, 7.3, 330, 600, 330) + placa(t, 8.76, 9.95, 'Fray Alonso de Molina', 1450);
  }
  // la página
  const u = t - 9.86, z = 1.05 + u * .05;
  const esc = 'Tzipitl.', q = cl((t - 10.05) / .75), k = `${id}pg`;
  const px = 205 + q * 540, cot = t > 10.95 ? s(t, 10.95, 11.35) : 0;
  const renglon = (y: number, a: number, b: number, w = 640) => `<path d="M215 ${y}h${n(w * s(t, a, b))}" stroke="#7a4a2c" stroke-width="9" stroke-linecap="round" stroke-dasharray="54 16 88 18 36 15 70 20" opacity=".75"/>`;
  const pag = `<path d="M-40 760L1110 690L1190 2060L-80 2100Z" fill="#5b2a1c" stroke="${TINTA}" stroke-width="12"/><path d="M40 730Q540 660 1060 700L1110 1980Q560 1930 -10 2010Z" fill="#fff0cd" stroke="${TINTA}" stroke-width="10"/><path d="M40 730Q540 660 1060 700L1064 800Q540 760 34 830Z" fill="#e8cf9b" opacity=".6"/>`
    + [820, 880].map((y) => renglon(y, 9, 9.1, 690)).join('')
    + `<clipPath id="${k}"><rect x="150" y="900" width="${n(px - 136)}" height="260"/></clipPath><g clip-path="url(#${k})"><text x="205" y="1085" font-family="IM Fell English" font-size="178" fill="#3a1c12">${esc}</text></g>`
    + `<path d="M205 1125Q430 1108 ${n(205 + 530 * cot)} 1120" stroke="#d6402b" stroke-width="13" fill="none" stroke-linecap="round" opacity="${cot ? 1 : 0}"/>`
    + [1210, 1275, 1340, 1405, 1580, 1645, 1710, 1775].map((y, i) => renglon(y, 9, 9.1, [660, 700, 640, 420, 680, 700, 650, 690][i])).join('');
  const pl = t < 10.85 ? pluma(px, 1085 + seno(t, 7) * 16, 14 + seno(t, 7) * 5) : pluma(mix(745, 900, s(t, 10.85, 11.3)), mix(1085, 1010, s(t, 10.85, 11.3)), mix(14, 34, s(t, 10.85, 11.3)));
  return g('translate(540 960) scale(1.35) translate(-540 -760)', pinta(src, 'celda')) + tinte('#2a1020', .35) + g(`translate(540 1060) scale(${n(z * 1000) / 1000}) rotate(${n(-2 + u)}) translate(-540 -1060)`, pag + pl) + luz(id, 60, 700, 760, .55) + motas(t, 20, '#ffe2a0', 21) + placa(t, 10.1, 11.7, 'Molina, 1571 · recreación', 1450, 480);
}
/** 4. El mismo abrazo, tres veces: la panza lo va empujando */
function patio({t, id, src}: C) {
  const [e1, e2, e3] = [13.33, 14.09, 14.56];
  const c: Cam = {x: mix(-30, 60, s(t, 11.3, 15.3)), y: mix(60, 20, s(t, 13, 14.5)), z: mix(1.12, 1.03, s(t, 12.9, 14))};
  const et = t < e1 ? 0 : t < e2 ? 1 : t < e3 ? 2 : 3;
  const pop = rebota(t, [0, e1, e2, e3][et], .45) * (et ? .05 : 0);
  const pose: Pose = (['mama-piensa', 'mama-ofrece', 'mama', 'mama'] as Pose[])[et];
  const mh = 900, mx = 330 + (et === 1 ? 62 : et ? 14 : 0);
  const mama = titere(src, id, pose, {x: mx, y: 1500, h: mh, rot: seno(t, .5) * 1 - (et ? 1 : 0), cabeza: et ? 5 + seno(t, .8) * 2.5 : 0, cola: seno(t, .9) * 8, cara: et >= 2 ? (et === 3 ? 'mama-cara-susto' : undefined) : undefined, ...goma(pop), sx: (1 - pop * .75) * (et === 3 ? 1.12 : 1)});
  // llega corriendo, abraza, y cada panza lo saca un poco más
  const lleg = s(t, 11.42, 12.02);
  const X = [540, 640, 730, 800];
  let x = mix(1230, X[0], lleg);
  if (et) x = mix(X[et - 1], X[et], brota(t, [0, e1, e2, e3][et], .34));
  const salto = et ? Math.max(0, Math.sin(cl((t - [0, e1, e2, e3][et]) / .3) * Math.PI)) * (50 + et * 25) : 0;
  const triste = t > 12.42;
  const nh = 520;
  let nino: string;
  if (t < 11.98) nino = titere(src, id, 'nino-corre', {x, y: 1524, h: nh, pies: [seno(t, 2.8) * 16, -seno(t, 2.8) * 14], sube: Math.abs(seno(t, 2.8)) * 26, cabeza: -5, cola: seno(t, 2.4) * 14, rot: -5});
  else if (t < 12.42) nino = titere(src, id, 'nino-brazos', {x: 505, y: 1524, h: nh, rot: -5 + seno(t, 1.4) * 2, cola: seno(t, 1.8) * 12, ...goma(rebota(t, 12, .4) * -.09)});
  else if (!et) nino = titere(src, id, triste ? 'nino' : 'nino-perfil', {x: x + (triste ? 10 : 0), y: 1524, h: nh, rot: -5 + seno(t, 1.2) * 1.5, cabeza: triste ? 6 + seno(t, 5) * 1.6 : -6, cola: seno(t, 1.4) * 10, brazo: -10, cara: triste ? 'nino-cara-preocupado' : undefined, ...goma(rebota(t, triste ? 12.42 : 12, .4) * -.09)});
  else nino = titere(src, id, et === 3 ? 'nino-enojado' : 'nino', {x, y: 1524, h: nh, sube: salto, rot: salto * .13, cabeza: et === 3 ? seno(t, .9) * 3 : -8, cola: seno(t, 1.6) * 12, brazo: seno(t, 3) * 16, cara: et === 3 ? undefined : 'nino-cara-asombro', ...goma(rebota(t, [0, e1, e2, e3][et] + .3, .35) * -.1)});
  const golpes = [e1, e2, e3].map((a, i) => rayos(t, a, mx + 150 + i * 14, 1020, 190 + i * 40, '#fff2b0') + polvo(t, a + .28, X[i + 1], 1520)).join('');
  return cam(c, .45, pinta(src, 'patio')) + cam(c, .55, niebla(id, t, 1010, .4)) + cam(c, 1, pinta(src, 'patio-medio') + golpes + mama + nino) + tinte('#ff8a5c', .18, 'soft-light') + motas(t, 18, '#ffe9b8', 33);
}
/** 5. La oreja en la panza y la patadita */
function casa({t, id, src}: C) {
  const cerca = s(t, 18.35, 18.75), patada = 17.02;
  const c: Cam = {x: mix(0, 330, cerca) - (t - 15.4) * 5, y: mix(0, 205, cerca), z: mix(1.04, 1.75, cerca) + (t - 15.4) * .006};
  const mama = titere(src, id, 'mama-sentada', {x: 355, y: 1520, h: 830, rot: seno(t, .45) * .8, ...goma(rebota(t, patada, .4) * .035 + seno(t, .5) * .006)});
  const susto = t > patada + .04, huye = brota(t, patada + .04, .4), enoja = t > 18.32;
  const x = mix(640, 740, susto ? huye : 0) + 90 * cerca, sube = Math.max(0, Math.sin(cl((t - patada - .04) / .36) * Math.PI)) * 130;
  const nino = !susto
    ? titere(src, id, 'nino-perfil', {x, y: 1540, h: 520, rot: -7, cabeza: -9 + seno(t, .7) * 2, cola: seno(t, .9) * 12, ...goma(seno(t, .8) * .006)})
    : enoja
      ? titere(src, id, 'nino-enojado', {x, y: 1540, h: 520, e: t > 18.7 ? -1 : 1, rot: seno(t, .6) * 1.2, cabeza: (t > 19.05 ? seno(t, 2.2) * 5 : 0) + 3, cola: seno(t, 1.9) * 15, ...goma(rebota(t, t > 18.7 ? 18.7 : 18.32, .35) * .08)})
      : titere(src, id, 'nino', {x, y: 1540, h: 520, sube, rot: sube * .09, cabeza: t < 17.75 ? 5 : -5 + seno(t, 1) * 3, cola: seno(t, 2.6) * 16, brazo: seno(t, 2.8) * 14, cara: t < 17.75 ? 'nino-cara-asombro' : 'nino-cara-piensa', ...goma(rebota(t, patada + .4, .4) * -.1)});
  const K = [.845 * AN - (AN - 1080) / 2, .2 * AL - (AL - 1920) / 2];
  const fuego = .75 + seno(t, 1.3) * .08 + seno(t, 2.1, .3) * .07;
  const golpe = rayos(t, patada, 505, 1180, 170, '#ffe27a') + rayos(t, patada + .22, 505, 1180, 210, '#ffe27a');
  return cam(c, .8, pinta(src, 'casa') + g(`rotate(${n(seno(t, .33) * 1.7)} ${n(K[0])} ${n(K[1])})`, pinta(src, 'casa-cuna')) + luz(id, 165, 1090, 420, fuego)) + cam(c, 1, mama + golpe + nino) + tinte('#c04a8c', .15, 'soft-light') + luz(id, 40, 1300, 900, fuego * .32) + motas(t, 18, '#ffc07a', 44);
}
/** 6. La palabra corre de 1571 a hoy y se le cae la «t» */
function camino({t, id, src}: C) {
  const W = 5528, H = 1920, fin = 24.75;
  const av = (() => { const q = cl((t - 19.95) / (fin - 19.95)); return q < .12 ? q * q / .24 : q > .86 ? 1 - (1 - q) * (1 - q) / .28 : mix(.06, .93, (q - .12) / .74); })();
  const X = mix(0, W - 1080, av), corre = t < fin - .15;
  const f = av * 13, z = 1.02 + s(t, 24.3, 25) * .05;
  const nino = titere(src, id, corre ? 'nino-corre' : 'nino-brazos', {x: corre ? mix(400, 250, s(t, 24.1, 24.6)) : 250, y: 1600, h: 560, e: -1, pies: [seno(f, 1) * 17, -seno(f, 1) * 15], sube: corre ? Math.abs(seno(f, 1)) * 34 : Math.abs(seno(t, 1.4)) * 22, rot: corre ? 5 : seno(t, 1.4) * 2, cabeza: seno(f, 1) * 3, cola: seno(f, 1, .2) * 13});
  // la flor espera en la calle de hoy
  const fx = 5080 - X + 170, cae = brota(t, 24.98, .4);
  const flor = fx > 1500 ? '' : titere(src, id, 'flor-frente', {x: fx - 150, y: 1600, h: 860, rot: seno(t, .5) * 1.2, cabeza: seno(t, .8) * 3 + rebota(t, 25, .4) * 7, cara: t < 24.6 ? 'flor-cara-calma' : t < 25.02 ? 'flor-cara-sorpresa' : 'flor-cara-triste', ...goma(rebota(t, 25, .4) * -.07)});
  const cam1 = 22.62, cam2 = 23.3, salto = (i: number) => -Math.abs(seno(f * .5, 1, i * .07)) * 34;
  const wx = 500, wy = 720;
  let w = '';
  if (t < cam2) w = palabra('TZÍPITL', wx, wy, 128, (i) => (i === 5 && t > cam1 ? '#ff6b57' : '#fff7e6'), (i) => { const q = brota(t, 20.05 + i * .04, .36); const tira = i === 5 ? cl((t - cam1) / .62) : 0; return {s: q, y: salto(i) + tira * tira * 900 - Math.sin(tira * Math.PI) * 60, x: -tira * 420, r: tira * -320 + seno(t, 1.3, i * .2) * 3}; });
  else { const q = s(t, 24.55, 25.02); w = palabra('CHÍPIL', mix(wx, fx - 150, q), mix(wy, 640, q) - Math.sin(q * Math.PI) * 120, 138 - q * 30, '#ffd23f', (i) => ({s: .72 + .28 * brota(t, cam2 + i * .02, .34), y: salto(i) * (1 - q) + rebota(t, 25.02, .4) * 14, r: seno(t, 1.2, i * .17) * 3})) + rayos(t, cam2 + .02, wx, wy, 430, '#fff2b0'); }
  const cuentaAnios = g(`translate(265 905) rotate(-3) scale(${n((t < 24.6 ? brota(t, 20.05, .4) * (1 - s(t, 21.05, 21.25)) : brota(t, 24.7, .36)) * 1000) / 1000})`, `<path d="M-132 -56L128 -60L134 54L-128 58Z" fill="#160c22" opacity=".35" transform="translate(8 11)"/><path d="M-132 -56L128 -60L134 54L-128 58Z" fill="#fff4d8" stroke="${TINTA}" stroke-width="7"/><text text-anchor="middle" y="28" font-family="Unbounded" font-weight="800" font-size="74" fill="${t > 24.6 ? '#d6402b' : TINTA}">${t > 24.6 ? 'HOY' : '1571'}</text>`);
  const marco = (d: string) => g(`translate(540 960) scale(${n(z * 1000) / 1000}) translate(-540 -960)`, d);
  const mundo = marco(pinta(src, 'camino', W, H, -X + (X - (W - 1080) / 2) * .035, 0) + niebla(id, t, 1130, .35, -X * .4) + pinta(src, 'camino-medio', W, H, -X, 0) + (corre ? polvo(t, Math.floor(t * 3.2) / 3.2, 250, 1600, .7) : '') + flor + nino);
  return mundo + tinte('#ff9a70', .14, 'soft-light') + motas(t, 16, '#fff0c4', 55) + w + cuentaAnios;
}
const lluvia = (t: number, k: number, o: number) => Array.from({length: k}, (_, i) => { const a = azar(i + 200), b = azar(i + 300); const y = ((b * 900 + t * (900 + a * 500)) % 900) + 360; return `<path d="M${n(210 + a * 660)} ${n(y)}l-6 ${n(30 + b * 34)}" stroke="#d4ecff" stroke-width="3" opacity="${o}"/>`; }).join('');
/** 7. El adulto chípil */
function sala({t, id, src}: C) {
  const cerca = s(t, 26.75, 27.9), k = `${id}ven`;
  const c: Cam = {x: 0, y: mix(0, 60, cerca), z: mix(1.03, 1.42, cerca) + s(t, 28.6, 30) * .06};
  const cae = brota(t, 25.55, .42), suspiro = s(t, 25.95, 26.2) - s(t, 26.2, 26.6);
  const mira = s(t, 28.72, 29.1);
  // primero mira la lluvia de espaldas; en «el adulto» voltea
  const volt = 26.6, gira = Math.abs(Math.cos(s(t, volt - .1, volt + .1) * Math.PI)) * .7 + .3;
  const flor = t < volt ? titere(src, id, 'flor-espalda', {x: 540, y: 1700, h: 900, sube: (1 - Math.min(1, cae)) * 260, rot: seno(t, .28) * 1.3 - 2 * s(t, 26, 26.6), sy: 1 + rebota(t, 25.72, .45) * -.09 + suspiro * .035, sx: gira}) : titere(src, id, 'flor-frente', {x: 540, y: 1700, h: 900, rot: seno(t, .28) * 1.3, cabeza: mix(9, -7, mira) * s(t, 25.8, 26.4) + seno(t, .5) * 2, cara: 'flor-cara-triste', sy: .98 + rebota(t, volt + .14, .4) * -.05, sx: gira});
  // una lágrima
  const q = cl((t - 28.05) / 1.1), lag = q <= 0 || q >= 1 ? '' : op(1 - s(q, .85, 1), g(`translate(${n(694 + q * 6)} ${n(1118 + q * q * 200)}) scale(${n(s(q, 0, .25) * 100) / 100})`, `<path d="M0 -30C18 -6 22 16 0 20C-22 16 -18 -6 0 -30Z" fill="#7fd4f0" stroke="${TINTA}" stroke-width="5"/>`));
  return cam(c, .5, pinta(src, 'sala') + `<clipPath id="${k}"><path d="M200 330H855V1070H200Z"/></clipPath><g clip-path="url(#${k})">${lluvia(t, 46, .4)}</g>`) + cam(c, 1, pinta(src, 'sala-medio') + luz(id, 1010, 990, 430, .7 + seno(t, .4) * .05) + flor + lag) + tinte('#8aa4e0', .2) + luz(id, 1080, 1000, 620, .22) + `<rect width="1080" height="1920" fill="url(#${id}vin)"/>`;
}
/** 8. Dos épocas, el mismo gesto */
function dos({t, id, src}: C) {
  const misma = s(t, 32.56, 32.74), junta = s(t, 34.5, 35.2), abre = s(t, 30.05, 30.5), k = `${id}d`;
  const f = t * 1.15, salto = (d: number) => Math.abs(seno(f, .5, d)) * 34;
  const nx = mix(-120, 290, brota(t, 30.1, .5)) + junta * 70, fx = mix(1240, 785, brota(t, 30.2, .5)) - junta * 60;
  const lado = seno(f, .5) * 5;
  const nino = titere(src, id, 'nino', {x: nx, y: 1660, h: 700, brazo: seno(f, 1) * 16, cabeza: lado * .8, cara: t < 34.5 ? 'nino-cara-preocupado' : 'nino-cara-asombro', sube: salto(0), rot: lado, cola: seno(t, 1.4) * 12, ...goma(-Math.max(0, .1 - salto(0) / 250) * .4)});
  const flor = titere(src, id, 'flor', {x: fx, y: 1660, h: 860, sube: salto(0), rot: lado, cabeza: lado * .8, brazo: seno(f, 1) * 14, cara: t < 34.5 ? 'flor-cara-triste' : 'flor-cara-sorpresa', ...goma(-Math.max(0, .1 - salto(0) / 250) * .4)});
  const c: Cam = {x: 0, y: 20, z: 1.05 + (t - 30) * .008 + misma * .09};
  const izq = cam({...c, x: 0}, .45, g(`translate(${n(-250 * abre)} 0)`, pinta(src, 'patio'))) + cam(c, 1, g(`translate(${n(-250 * abre)} 0)`, pinta(src, 'patio-medio'))) + tinte('#ff8a5c', .18, 'soft-light');
  const der = cam(c, .5, g('translate(250 0)', pinta(src, 'sala')) + g('translate(250 0)', lluvia(t, 40, .35))) + cam(c, 1, g('translate(250 0)', pinta(src, 'sala-medio'))) + tinte('#6f8fd8', .2);
  const b = 540 + (1 - abre) * 700, corte = `${n(b + 46)} -10L${n(b - 46)} 1930`;
  const anos = t < 30.55 ? '' : letra('1571', 270, 625, 104, '#fff7e6', -4, brota(t, 30.55, .36)) + letra('HOY', 800, 625, 104, '#fff7e6', 4, brota(t, 31.3, .36));
  return izq + `<clipPath id="${k}"><path d="M${corte}H1200V-10Z"/></clipPath><g clip-path="url(#${k})">${der}</g><path d="M${corte}" stroke="#fff4d8" stroke-width="20"/><path d="M${corte}" stroke="${TINTA}" stroke-width="5" transform="translate(12 0)"/><path d="M${corte}" stroke="${TINTA}" stroke-width="5" transform="translate(-12 0)"/>` + rayos(t, 32.8, 540, 640, 440) + rayos(t, 34.6, 540, 1230, 280, '#ffd23f') + nino + flor + op(1 - misma, anos) + (t < 32.76 ? '' : palabra('CHÍPIL', 540, 640, 150, '#ffd23f', (i) => ({s: brota(t, 32.76 + i * .03, .36), r: seno(t, 1.1, i * .17) * 3, y: seno(t, 1.1, i * .17) * 7}))) + motas(t, 14, '#fff0c4', 66);
}
/** 9. El abrazo vuelve a caber */
function noche({t, id, src}: C) {
  const lleg = s(t, 35.72, 36.28), ab = brota(t, 36.24, .5);
  const c: Cam = {x: mix(0, 18, s(t, 36.3, 39.9)), y: mix(20, 60, s(t, 36.2, 39.9)), z: mix(1.02, 1.17, s(t, 36.2, 39.6))};
  const mece = seno(t, .42) * 1.6;
  const nx = mix(1150, 532, lleg);
  const nino = lleg < .97
    ? titere(src, id, 'nino-corre', {x: nx, y: 1545, h: 520, pies: [seno(t, 2.8) * 16, -seno(t, 2.8) * 14], sube: Math.abs(seno(t, 2.8)) * 24, rot: -5, cola: seno(t, 2.4) * 14})
    : titere(src, id, 'nino', {x: 528, y: 1552, h: 485, rot: -7 + mece, cabeza: -7 - mece, cola: seno(t, .8) * 12, brazo: -16, cara: 'nino-cara-contento', sombra: .3, ...goma(rebota(t, 36.28, .5) * -.08)});
  const mama = titere(src, id, 'mama-sinbrazo', {x: 335, y: 1530, h: 930, rot: 2 * ab + mece * .8, cabeza: 9 * ab + mece, cola: seno(t, .6) * 9, cara: t > 36.2 ? 'mama-cara-carino' : undefined, ...goma(rebota(t, 36.28, .5) * -.04 + seno(t, .4) * .005)}, {giro: mix(-24, 31, brota(t, 36.02, .45)), medio: nino});
  const fe = brota(t, 37.3, .55), junto = s(t, 38.2, 38.6);
  const flor = t < 37.2 ? '' : titere(src, id, 'flor-frente', {x: mix(1330, 862, fe) - junto * 14, y: 1470, h: 650, rot: (1 - fe) * 8 - 4 - junto * 3 + mece * .6, cabeza: -5 - junto * 4 + seno(t, .7) * 2, cara: t < 38.15 ? 'flor-cara-sorpresa' : 'flor-cara-feliz'});
  const luci = Array.from({length: 16}, (_, i) => { const a = azar(i + 400), b = azar(i + 500), o = Math.max(0, seno(t, .22 + a * .2, b)); return luz(id, a * 1080 + seno(t, .11, b) * 90, 980 + b * 620 + seno(t, .17, a) * 60, 46, o) + op(o, `<circle cx="${n(a * 1080 + seno(t, .11, b) * 90)}" cy="${n(980 + b * 620 + seno(t, .17, a) * 60)}" r="6" fill="#fff3b0"/>`); }).join('');
  return cam(c, .4, pinta(src, 'noche') + luz(id, 540, 270, 560, .3 + seno(t, .2) * .05)) + cam(c, .5, niebla(id, t, 1080, .4)) + cam(c, 1, pinta(src, 'noche-medio') + luz(id, 150, 1300, 420, .4) + rayos(t, 36.3, 470, 1100, 420, '#ffd23f') + flor + mama) + tinte('#7cc0d4', .16) + luz(id, 500, 1180, 720, .15 * s(t, 36.2, 37)) + luci + cam(c, 1.5, g('translate(60 40)', pinta(src, 'noche-frente'))) ;
}

const ESCENAS: [number, (c: C) => string][] = [[0, calle], [4.3, lago], [7.0, celda], [11.34, patio], [15.32, casa], [19.86, camino], [25.46, sala], [30.02, dos], [35.72, noche]];
const ACERCA = [3]; // entradas que se acercan: la página se vuelve el patio
const DP = .3; // lo que tarda el empujón entre escenas

export function drawChipil(_l: ChipilProps, t0: number, id: string, src: Src) {
  cuenta = 0;
  const t = cl(t0, 0, FIN - .001);
  let i = ESCENAS.length - 1;
  while (i && t < ESCENAS[i][0] - DP / 2) i--;
  const una = (j: number, w = t) => ESCENAS[j][1]({t: w, id: `${id}e${j}`, src}).replace(/^/, DEFS(`${id}e${j}`));
  let cuadro: string;
  const marco = (x: number, c: string) => `<svg x="${n(x)}" y="0" width="1080" height="1920" viewBox="0 0 1080 1920" overflow="hidden">${c}</svg>`;
  const a = ESCENAS[i][0] - DP / 2;
  const cierra = FIN - .3;
  if (t > cierra) {
    // el final empuja hacia el primer cuadro: el video da la vuelta sin corte
    const q = s(t, cierra, FIN);
    cuadro = marco(-q * 1080, una(i)) + marco((1 - q) * 1080, una(0, 0));
  } else if (i && t < a + DP && ACERCA.includes(i)) {
    const q = s(t, a, a + DP), z = (k: number, c: string) => g(`translate(540 1060) scale(${n(k * 1000) / 1000}) translate(-540 -1060)`, c);
    cuadro = z(1 + q * 1.1, una(i - 1)) + op(s(q, .3, .75), z(1.3 - q * .3, una(i)));
  } else if (i && t < a + DP) {
    // la cámara barre al lugar siguiente: los dos fondos viajan juntos
    const q = s(t, a, a + DP), d = i % 2 ? 1 : -1;
    cuadro = marco(-d * q * 1080, una(i - 1)) + marco(d * (1 - q) * 1080, una(i)) + `<rect x="${n(d * (1 - q) * 1080 + (d > 0 ? -9 : 1071))}" width="18" height="1920" fill="#fff4d8"/>`;
  } else cuadro = una(i);
  const v = `${id}z`;
  return DEFS(v) + cuadro + `<rect width="1080" height="1920" fill="url(#${v}vin)" opacity=".7"/><rect width="1080" height="620" fill="url(#${v}alto)"/>`;
}

/** portada 1080×1920; lo importante cabe en el recorte 3:4 del centro (y 240–1680) */
export function portadaChipil(src: Src) {
  cuenta = 0;
  const id = 'por';
  return DEFS(id) + pinta(src, 'patio') + niebla(id, 3, 1010, .4) + pinta(src, 'patio-medio') + tinte('#ff8a5c', .18, 'soft-light') + luz(id, 560, 900, 760, .5)
    + titere(src, id, 'mama', {x: 250, y: 1720, h: 1080, cabeza: 6, cola: 4, cara: 'mama-cara-preocupada'}) + titere(src, id, 'nino-enojado', {x: 760, y: 1740, h: 800, cabeza: 3, cola: -6})
    + g('translate(24 30) rotate(-3 540 480) scale(.94)', letra('¿QUÉ ES ANDAR', 520, 325, 74, '#fff7e6') + palabra('CHÍPIL', 520, 535, 205, '#ffd23f', (i) => ({r: i % 2 ? 4 : -4, y: i % 2 ? 8 : -6})) + letra('?', 985, 535, 190, '#fff7e6', 8));
}
