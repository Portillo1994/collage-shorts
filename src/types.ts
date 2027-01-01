// Esquema de un video. Todo el video se describe con un JSON en /videos.
// Coordenadas en píxeles sobre un lienzo de 1080x1920; x/y son el CENTRO del elemento.
// Tiempos dentro de una escena en SEGUNDOS desde que empieza la escena.

import type {CabinaProps} from './lib/cabina';
import type {InocentesProps} from './lib/inocentes';
import type {AjoProps} from './lib/ajolote';
import type {CanalProps} from './lib/canal';
import type {DjProps} from './lib/dj';
import type {WarpProps} from './lib/warp';
import type {Arm, Mouth, Who} from './lib/reparto';
import type {Body} from './lib/actuar';
import type {FaceName, HandName} from './lib/flex';

export type Enter =
  | 'pop' // escala con rebote
  | 'drop' // cae desde arriba con rebote
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'rise' // sube desde abajo revelándose con máscara
  | 'fade'
  | 'settle' // cae suave y se asienta con su sombra (expediente)
  | 'land' // ya está en cuadro desde el primer frame y se asienta (sin cuadros vacíos)
  | 'stamp' // sello que golpea: de grande a su tamaño, sin rebote
  | 'glide-up' // estilo Vox: entra desde abajo de la pantalla, suave, y se asienta girando un poco
  | 'glide-down' // desde arriba
  | 'glide-left' // desde la derecha hacia la izquierda
  | 'glide-right' // desde la izquierda hacia la derecha
  | 'snap' // estilo neon: 4 cuadros, se pasa un poco y se asienta
  | 'punch' // cifra que golpea: de 1.2 a 1 en 4 cuadros, visible desde el primero
  | 'none';

/** Curvas de cámara medidas en referencias del género (src/lib/moves.ts). */
export type CamEase = 'whip' | 'lift' | 'dive' | 'pull' | 'creep' | 'settle' | 'linear';

interface LayerBase {
  /** nombre para que la cámara la siga, la encuadre o la enfoque */
  id?: string;
  x: number;
  y: number;
  /** profundidad real: 0 = plano del sujeto, 400–6000 = lejos, −100 a −700 = pegado a la lente. No la mezcles con `parallax`. */
  depth?: number;
  /** opacidad por segundo, para fundir una pieza con otra (solo en escenas con `depth`) */
  opacity?: Array<{t: number; v: number}>;
  /** recorrido de la capa por el lienzo; un `person` camina a saltitos de títere */
  path?: Array<{t: number; x?: number; y?: number; ease?: CameraEase}>;
  /** quién la trae en la mano, por segundo: va pegada a la mano de `by` desde `from` hasta `to` y ahí se queda. Varias = se la pasan */
  held?: Array<{by: string; hand?: 'left' | 'right'; from: number; to?: number; dx?: number; dy?: number}>;
  rotate?: number; // grados
  z?: number; // orden de apilado
  at?: number; // segundo en que entra
  enter?: Enter;
  /** amplitud de balanceo continuo en grados (0 = quieto) */
  sway?: number;
  /** cuánto se mueve con la cámara: 1 = igual, >1 primer plano, <1 fondo */
  parallax?: number;
  /** caja de tracking con etiqueta tipo "reel.rotate 281.7°" */
  tracker?: {label: string; value?: 'rotate' | 'sway' | 'scale' | 'x' | 'y'};
  /** segundo en que sale (opcional) */
  exitAt?: number;
  /** cómo sale en exitAt: encoge (por defecto), se abre desvaneciéndose, o solo se desvanece */
  exit?: 'shrink' | 'expand' | 'fade';
  /** late: cambia de tamaño sin parar. amp 0.03 = 3 %; hz = latidos por segundo */
  pulse?: {amp: number; hz?: number};
  /** se dobla desde su base como si algo lo empujara (edificios, plantas, antenas) */
  lean?: {deg: number; period?: number; phase?: number};
  /** duración de la entrada glide-* en cuadros (16 por defecto: menos = más rápida) */
  enterDur?: number;
  /** glide-*: arranca ya avanzado (0–1), p. ej. 0.45 para que esté en cuadro desde el frame 0 */
  enterFrom?: number;
  /** viaje dentro de la escena: de (x, y) a `to`, desde el segundo `at` durante `dur` */
  move?: {to: [number, number]; at?: number; dur: number; scale?: number; rotate?: number; ease?: 'in' | 'out' | 'inout'};
  /** false = nunca se desenfoca al hacer zoom a otra parte */
  dof?: boolean;
}

export interface ImageLayer extends LayerBase {
  type: 'image';
  /** ruta dentro de /public (p. ej. "assets/catedral.png") */
  src: string;
  w: number;
  h?: number;
  /** borde blanco tipo sticker (para PNG con fondo transparente) */
  sticker?: boolean;
  /** bordes de papel rasgado (para fotos rectangulares) */
  torn?: boolean;
  /** blanco y negro con contraste, look fotocopia */
  bw?: boolean;
  seed?: number;
}

export interface PaperLayer extends LayerBase {
  type: 'paper';
  w: number;
  h: number;
  color: string;
  seed?: number;
  /** qué lados van rasgados; por defecto todos */
  tornSides?: Array<'top' | 'bottom' | 'left' | 'right'>;
  texture?: 'none' | 'newsprint' | 'lines' | 'halftone';
}

export interface MountainLayer extends LayerBase {
  type: 'mountain';
  w: number;
  h: number;
  color: string;
  /** color de la nieve en la punta (opcional) */
  snow?: string;
  peaks?: number;
  seed?: number;
  /** silueta de mujer acostada (Iztaccíhuatl) */
  shape?: 'peak' | 'sleeping';
  /** fumarola animada (Popocatépetl) */
  smoke?: boolean;
  /** posición horizontal del humo, 0-1 */
  smokeX?: number;
}

export interface SunLayer extends LayerBase {
  type: 'sun';
  size: number;
  color: string;
}

export interface StarburstLayer extends LayerBase {
  type: 'starburst';
  size: number;
  color: string;
  points?: number;
}

export interface BirdsLayer extends LayerBase {
  type: 'birds';
  count: number;
  spread: number; // px
  color?: string;
  size?: number;
}

export interface TextLayer extends LayerBase {
  type: 'label';
  text: string;
  /** tarjeta de máquina de escribir / etiqueta de museo */
  /** 'cita' = cursiva Playfair sin caja (pie de fuente en «Códice de noche») */
  variant?: 'tag' | 'stamp' | 'mono' | 'cita';
  color?: string;
  bg?: string;
  size?: number;
}

/** Dibujos hechos en código para fotos y recortes. */
export interface Art {
  kind: 'ship' | 'brigantine' | 'silhouette' | 'flag';
  /** barco en llamas */
  fire?: boolean;
  /** segundo (de la escena) en que se le quitan las velas */
  stripAt?: number;
  /** sin velas desde el inicio */
  stripped?: boolean;
}

/** Recorte de periódico o libro: papel envejecido, bordes de tijera, imagen impresa y texto real en columnas. */
export interface ClippingLayer extends LayerBase {
  type: 'clipping';
  w: number;
  h: number;
  /** ilustración dibujada impresa con trama (para "la versión popular", no para evidencia) */
  art?: Art;
  /** imagen en /public: grabado o trama ya preparados con scripts/prensa.py (tinta con transparencia), o un escaneo */
  src?: string;
  /** 'ink' = PNG de tinta que se imprime sobre el papel del recorte (por defecto); 'scan' = escaneo con su propio papel */
  imgMode?: 'ink' | 'scan';
  /** alto de la imagen dentro del recorte en px (por defecto toda el área si no hay texto) */
  imgH?: number;
  /** recorte del escaneo: [x, y, ancho, alto] en fracciones de la imagen original */
  crop?: [number, number, number, number];
  /** línea chica arriba (sección, lugar y fecha) */
  kicker?: string;
  headline?: string;
  /** texto real en columnas justificadas */
  body?: string;
  columns?: number;
  /** pie de imagen impreso */
  caption?: string;
  /** de dónde viene (va en letra chica abajo, para citar la fuente) */
  credit?: string;
  edge?: 'scissors' | 'torn';
  /** 0–1: amarillento, manchas y desgaste */
  age?: number;
  fold?: 'h' | 'v';
  tape?: boolean;
  pin?: boolean;
  /** cita grande en cursiva de imprenta; se subraya a mano en `underlineAt` */
  quote?: string;
  underlineAt?: number;
  /** círculo de plumón rojo hecho a mano (fracciones del recorte) */
  circle?: {x: number; y: number; rx: number; ry: number; at?: number};
  seed?: number;
}

/** Carpeta de expediente (manila) con etiqueta mecanografiada: apertura y cierre de la serie. */
export interface FolderLayer extends LayerBase {
  type: 'folder';
  w: number;
  h: number;
  label: string;
  sub?: string;
  stamp?: string;
}

export interface PhotoLayer extends LayerBase {
  type: 'photo';
  w: number;
  h: number;
  art?: Art;
  /** imagen propia en vez de dibujo (ruta en /public) */
  src?: string;
  /** pie de foto escrito a mano */
  caption?: string;
  /** dos tiras de cinta adhesiva en las esquinas */
  tape?: boolean;
  /** tachuela arriba al centro */
  pin?: boolean;
  /** recorte con borde blanco, sin marco de foto (para el gancho) */
  cutout?: boolean;
  seed?: number;
}

export interface NoteLayer extends LayerBase {
  type: 'note';
  w: number;
  h?: number;
  title?: string;
  lines: string[];
  /** segundo (de la escena) en que se palomea cada renglón */
  checks?: number[];
  tape?: boolean;
  pin?: boolean;
  /** escribir a máquina letra por letra */
  typing?: boolean;
  bg?: string;
}

export interface DocLayer extends LayerBase {
  type: 'doc';
  w: number;
  h: number;
  title: string;
  /** frase grande del documento (en cursiva) */
  quote: string;
  /** segundo en que se subraya en rojo la frase */
  underlineAt?: number;
  source?: string;
  tape?: boolean;
}

export interface MapLayer extends LayerBase {
  type: 'map';
  w: number;
  h: number;
  /** punto marcado, 0-1 dentro del mapa */
  mark?: {x: number; y: number; label: string; at?: number};
  /** ruta punteada que se dibuja, puntos 0-1 */
  route?: {points: Array<[number, number]>; at?: number; dur?: number};
}

export interface PinLayer extends LayerBase {
  type: 'pin';
  color?: string;
}

/** Hilo rojo entre dos puntos del lienzo; se dibuja solo. x/y se ignoran. */
export interface StringLayer extends LayerBase {
  type: 'string';
  from: [number, number];
  to: [number, number];
  dur?: number;
  sag?: number;
  color?: string;
}

/** Trazo a mano que se dibuja solo (subrayar, tachar, señalar). Coordenadas absolutas del lienzo; x/y se ignoran. */
export interface ScribbleLayer extends LayerBase {
  type: 'scribble';
  points: Array<[number, number]>;
  color?: string;
  width?: number;
  dur?: number;
}

/** Lámina: grabado o foto a PANTALLA COMPLETA (sin papel), preparada con scripts/lamina.py. */
export interface PlateLayer extends LayerBase {
  type: 'plate';
  src: string;
  /** tamaño en el lienzo; por defecto 1080×1920 (más ancho para hacer paneo) */
  w?: number;
  h?: number;
}

export interface TapeLayer extends LayerBase {
  type: 'tape';
  w?: number;
}

/** Clavos que vuelan de un punto a otro. */
export interface NailsLayer extends LayerBase {
  type: 'nails';
  from: [number, number];
  to: [number, number];
  count?: number;
  dur?: number;
}

/* ---- estilo "neon" (ciencia y tecnología): vectores planos con trama de puntos ---- */

/** Astro: esfera con luz, cráteres que giran, trama y filo brillante. */
export interface OrbLayer extends LayerBase {
  type: 'orb';
  size: number;
  /** mismo texto en dos escenas = mismos cráteres (para continuar un zoom) */
  seed?: string;
  /** [luz, medio, sombra] */
  colors?: [string, string, string];
  glow?: string;
  dotColor?: string;
  /** separación de los puntos de la trama en px */
  dot?: number;
  craters?: number;
  /** radianes por segundo */
  spin?: number;
  /** giro de la superficie en grados/s, como si la cámara la recorriera (≈20) */
  turn?: number;
}

/** Módulo de aterrizaje con llama. */
export interface LanderLayer extends LayerBase {
  type: 'lander';
  w: number;
  /** segundo de la escena en que se apaga el motor */
  flameOff?: number;
}

/** Computadora de los años 60 (panel con luces, cifras y teclado). */
export interface ComputerLayer extends LayerBase {
  type: 'computer';
  w: number;
  /** cifra fija de arriba a la izquierda */
  code?: string;
}

/** Memoria tejida: el cable atraviesa el anillo (1) o lo rodea (0). */
export interface RopeLayer extends LayerBase {
  type: 'rope';
  w: number;
  /** renglones del mismo largo, p. ej. ["101", "011"] */
  bits: string[];
  rowH?: number;
  dur?: number;
}

/** Celular genérico; con `fill` la pantalla se llena de computadoritas. */
export interface PhoneLayer extends LayerBase {
  type: 'phone';
  w: number;
  fill?: {at: number; dur: number};
}

/** Cifra grande que cuenta de `from` a `to` en `dur` segundos. */
export interface CounterLayer extends LayerBase {
  type: 'counter';
  to: number;
  /** texto fijo en vez de la cifra, p. ej. "×?" */
  text?: string;
  from?: number;
  dur?: number;
  prefix?: string;
  suffix?: string;
  label?: string;
  /** tamaño del renglón chico; si no, un tercio de `size` */
  labelSize?: number;
  size?: number;
  color?: string;
  /** false = sin caja oscura */
  box?: boolean;
}

/** Líneas de velocidad a pantalla completa. */
export interface StreaksLayer extends LayerBase {
  type: 'streaks';
  count?: number;
  dur?: number;
  dir?: 'up' | 'down';
}

/** Golpe: destello, anillo y esquirlas. `flat` = contra el suelo. */
export interface ImpactLayer extends LayerBase {
  type: 'impact';
  size?: number;
  colors?: string[];
  flat?: boolean;
  /** false = no sacude la cámara */
  kick?: boolean;
}

/** Descarga eléctrica: la punta baja en 3 cuadros, parpadea y se apaga. x/y = punto donde pega. */
export interface BoltLayer extends LayerBase {
  type: 'bolt';
  /** de dónde sale, relativo al punto donde pega, p. ej. [300, -1100] */
  from: [number, number];
  width?: number;
  color?: string;
  /** segundos que se queda encendido (por defecto 0.7) */
  hold?: number;
  /** si ya está pegando al empezar (sin caída ni sacudida) pon 0 */
  hitAt?: number;
  kick?: boolean;
}

/** Medidor vertical que se llena por pasos: cada paso enciende su marca, salta un ícono y golpea la cifra (×1, ×2…). */
export interface MeterLayer extends LayerBase {
  type: 'meter';
  h: number;
  steps: number;
  /** segundos entre pasos */
  stepDur?: number;
  prefix?: string;
  icon?: 'orb' | 'chip' | 'bolt';
  color?: string;
}

/** Partículas que giran alrededor de un centro. */
export interface SwirlLayer extends LayerBase {
  type: 'swirl';
  /** radio de adentro y de afuera */
  r0?: number;
  r1?: number;
  count?: number;
  /** vueltas por segundo en la orilla de adentro */
  speed?: number;
  /** caen hacia el centro */
  infall?: boolean;
  colors?: string[];
}

/** Haz de luz giratorio (faro). */
export interface BeamLayer extends LayerBase {
  type: 'beam';
  len?: number;
  /** segundos por vuelta (≈1.1) */
  period?: number;
  color?: string;
  double?: boolean;
}

/** Esquinas de visor sobre el sujeto. */
export interface BracketsLayer extends LayerBase {
  type: 'brackets';
  w: number;
  h: number;
}

/** reach = estira el brazo hacia algo; clap = aplaude; crossed = brazos cruzados; listen = mano al oído; startle = brinca del susto */
export type PersonPose = 'idle' | 'wave' | 'point' | 'point-up' | 'think' | 'cheer' | 'shrug' | 'worry' | 'hold' | 'hips' | 'reach' | 'clap' | 'crossed' | 'listen' | 'startle';
export type Side = 'left' | 'right' | 'front';
export type PersonFace = 'happy' | 'grin' | 'neutral' | 'talk' | 'surprised' | 'worried' | 'sad' | 'angry';

/** Cómo es una persona del estilo neon. */
export interface PersonLook {
  age?: 'kid' | 'adult' | 'old';
  skin?: string;
  hair?: 'short' | 'side' | 'curly' | 'afro' | 'long' | 'bob' | 'bun' | 'braid' | 'buzz' | 'bald';
  hairColor?: string;
  eyes?: string;
  lashes?: boolean;
  beard?: 'full' | 'mustache' | 'goatee';
  glasses?: 'round' | 'square';
  glassesColor?: string;
  outfit?: 'tee' | 'sweater' | 'shirt' | 'labcoat' | 'dress' | 'spacesuit';
  top?: string;
  /** corbata (solo con shirt): color */
  tie?: string;
  bottom?: string;
  shoes?: string;
  hat?: 'cap' | 'hardhat' | 'helmet' | 'tricorn' | 'santa' | 'beanie';
  hatColor?: string;
  /** bufanda (color) */
  scarf?: string;
  /** audífonos (color de la almohadilla) */
  headphones?: string;
  /** lentes de sol, sobre `glasses` */
  shades?: boolean;
  /** lo que carga; va con pose "hold" */
  prop?: 'phone' | 'flask' | 'book' | 'box';
}

/** Cambio de pose, gesto o mirada en el segundo `at`; lo que no se dice se queda igual. */
export interface PersonAct {
  at: number;
  pose?: PersonPose;
  face?: PersonFace;
  /** hacia dónde mira: [-1..1, -1..1] (izquierda/derecha, arriba/abajo) */
  look?: [number, number];
  /** ojos cerrados (sigue así hasta un acto con `false`) */
  shut?: boolean;
  /** se da la vuelta: true = de espaldas */
  back?: boolean;
  /** voltea hacia ese lado (tres cuartos); 'front' = vuelve a ver a cámara */
  side?: Side;
  /** con pose `reach`: la mano llega a ese punto del lienzo o a la capa con ese id */
  touch?: [number, number] | string;
}

/** Baile al pulso del video (`bpm`): groove = rodillas y hombros; jump = brinca con los brazos arriba; sway = de lado a lado; shiver = tiembla de frío. */
export type Dance = 'groove' | 'jump' | 'sway' | 'shiver';

/** Persona cabezona con trama de puntos. Respira y parpadea sola. */
export interface PersonLayer extends LayerBase {
  type: 'person';
  /** alto en px, de la coronilla a los pies */
  h: number;
  who: PersonLook;
  pose?: PersonPose;
  face?: PersonFace;
  look?: [number, number];
  acts?: PersonAct[];
  /** de espaldas a la cámara: para planos sobre el hombro */
  back?: boolean;
  /** voltea hacia ese lado (tres cuartos). Quien camina (`walk` + `move`) voltea solo; 'front' lo evita */
  side?: Side;
  /** camina en su lugar (combínalo con `move`); con un número, hasta ese segundo */
  walk?: boolean | number;
  dance?: Dance;
  /** cambios de baile: desde el segundo `at` */
  dances?: Array<{at: number; dance?: Dance}>;
  /** vaho al respirar (frío); con un número, hasta ese segundo */
  cold?: boolean | number;
}

/** Gente al fondo, distinta cada una. `y` = suelo de la fila de adelante. */
export interface CrowdLayer extends LayerBase {
  type: 'crowd';
  count: number;
  w: number;
  h: number;
  rows?: number;
  seed?: string;
  /** brillo 0–1 (0.55) */
  dim?: number;
  pose?: PersonPose;
  face?: PersonFace;
  look?: [number, number];
  /** desde este segundo se van apagando una por una, durante vanishDur */
  vanishAt?: number;
  vanishDur?: number;
  dance?: Dance;
  dances?: Array<{at: number; dance?: Dance}>;
  /** cuántos traen gorro, 0–1 */
  beanies?: number;
  /** false = solo adultos (fiestas) */
  kids?: boolean;
}

/** Siluetas pegadas a la lente que llenan el tercio de abajo; sirven en cualquier estilo. `y` = por donde se apoyan (≈1700–1850); con `depth` usa −150 a −350. */
export interface FrontLayer extends LayerBase {
  type: 'front';
  /** gente = nucas y hombros (sobre el hombro, público); plantas = magueyes; piedras; barandal */
  kind: 'gente' | 'plantas' | 'piedras' | 'barandal';
  w: number;
  count?: number;
  /** gente: se mueve con el pulso del video */
  beat?: boolean;
  /** gente: la mitad con un brazo arriba */
  arms?: boolean;
  /** color de la silueta y de su filo */
  color?: string;
  rim?: string;
}

/** Luz de la escena desde el segundo `t`. */
export interface LightKey {
  t: number;
  /** segundos que tarda en llegar (0.5) */
  dur?: number;
  /** cuánto se apaga lo que queda fuera del foco, 0–1 */
  dark?: number;
  /** centro del foco: punto del lienzo o id de una capa (sigue a la cámara); sin él, el centro de la pantalla */
  at?: [number, number] | string;
  /** radio del foco en px del lienzo (520) */
  r?: number;
  /** color de la luz del foco; sin él solo oscurece alrededor */
  color?: string;
  /** fuerza de ese color, 0–1 (0.17) */
  glow?: number;
  /** tiembla como vela o fogón */
  flicker?: boolean;
}

/** Plano con nombre: la cámara se acomoda sola al tamaño del personaje. */
export interface Shot {
  at: number;
  /** wide = cuerpo entero y lugar; medium = de la cintura arriba; close = cara; detail = un objeto o las manos (`to` punto) */
  shot: 'wide' | 'medium' | 'close' | 'detail';
  /** id de la capa o punto del lienzo */
  to?: [number, number] | string;
  /** 0 = corte seco (por defecto); con número, la cámara viaja esos segundos */
  dur?: number;
  /** aumento a mano (reemplaza el del plano) */
  amount?: number;
  /** corre al sujeto hacia un lado, px de pantalla (+ = derecha): deja aire hacia donde mira */
  side?: number;
  /** horizonte inclinado, grados */
  tilt?: number;
}

/** Mancha de puntos detrás del sujeto: lo separa del fondo y dirige la mirada. */
export interface HaloLayer extends LayerBase {
  type: 'halo';
  size: number;
  color?: string;
}

/** Luz que cae SOBRE lo que tiene debajo (llama, pantalla, descarga): aclara, no tapa. */
export interface LightLayer extends LayerBase {
  type: 'light';
  size: number;
  color?: string;
  /** 0–1 */
  power?: number;
  flicker?: boolean;
}

/** Órbita ovalada (exagerada) con la Tierra en un foco y la Luna girando: más rápida cuando está cerca. */
export interface OrbitLayer extends LayerBase {
  type: 'orbit';
  /** eje largo del óvalo en px */
  w: number;
  /** qué tan ovalada, 0–1 (0.55) */
  e?: number;
  /** grados: hacia dónde queda el punto más cercano (0 = derecha, 90 = abajo) */
  tilt?: number;
  /** vueltas desde el punto cercano: de `from` a `to` (0 = justo en el punto cercano, 0.5 = en el lejano) */
  from?: number;
  to?: number;
  dur?: number;
  moon?: number;
  earth?: number;
}

/** Almanaque de pared: las hojas vuelan mientras el año pasa de `from` a `to`. */
export interface CalendarLayer extends LayerBase {
  type: 'calendar';
  w: number;
  /** texto del encabezado, p. ej. "DICIEMBRE" */
  top: string;
  from: number;
  to: number;
  dur: number;
  /** segundos quieto antes de empezar */
  wait?: number;
}

/** Azoteas de barrio con tinacos, ventanas y serie de luces. `y` = suelo. */
export interface TownLayer extends LayerBase {
  type: 'town';
  /** ancho (1500 = tamaño natural) */
  w: number;
  /** pino de Navidad: dónde, en 0–1500 */
  tree?: number;
}

/** Piñata de siete picos que cuelga de una cuerda y se mece. */
export interface PinataLayer extends LayerBase {
  type: 'pinata';
  size: number;
}

/** Círculo punteado para comparar tamaños. */
export interface OutlineLayer extends LayerBase {
  type: 'outline';
  size: number;
  color?: string;
}

/** Fondo de objetos repetidos y apagados: da lugar y profundidad a una escena vacía. */
export interface FieldLayer extends Omit<LayerBase, 'opacity'> {
  type: 'field';
  item: 'ring' | 'chip' | 'key';
  cell?: number;
  opacity?: number;
}

/* ---- fiesta y música electrónica (src/components/Fiesta.tsx): laten con `bpm` del video ---- */

/** Cielo que amanece desde el horizonte, a pantalla completa. */
export interface DawnLayer extends LayerBase {
  type: 'dawn';
  dur?: number;
  /** 0–1: qué tan amanecido está al empezar */
  from?: number;
  /** cielo de fin del mundo, o amanecer de selva */
  tone?: 'doom' | 'jungle';
}
/** Escenario al aire libre: viga con luces, cubos de madera colgando y muro de piedra. `y` = piso. */
export interface StageLayer extends LayerBase {
  type: 'stage';
  w: number;
  /** una letra por cubo */
  blocks?: string;
  wall?: boolean;
  /** segundo en que los cubos suben y salen de cuadro */
  liftAt?: number;
  /** 0 noche, 1 día (apaga los haces y aclara el muro) */
  day?: number;
}
/** Piso plano de lado a lado, de `y` hacia abajo: tapa lo que sale de atrás del horizonte. */
export interface GroundLayer extends LayerBase {
  type: 'ground';
  color?: string;
  edge?: string;
}
/** Mesa de DJ. `y` = borde de arriba; pon a los DJs detrás. */
export interface BoothLayer extends LayerBase {
  type: 'booth';
  w: number;
}
/** Globo aerostático a rayas. */
export interface BalloonLayer extends LayerBase {
  type: 'balloon';
  size: number;
  colors?: string[];
}
/** Pirámide escalonada. `y` = suelo. */
export interface PyramidLayer extends LayerBase {
  type: 'pyramid';
  w: number;
  color?: string;
}
/** Casco de hacienda con luces adentro. `y` = suelo. */
export interface HaciendaLayer extends LayerBase {
  type: 'hacienda';
  w: number;
}
/** Ciudad genérica. `y` = suelo. */
export interface SkylineLayer extends LayerBase {
  type: 'skyline';
  w: number;
  city: 'telaviv' | 'nyc' | 'la';
}
/** Reloj que corre de `from` a `to` (horas; 30 = 6 de la mañana siguiente) y se aclara al llegar. */
export interface ClockLayer extends LayerBase {
  type: 'clock';
  size: number;
  from: number;
  to: number;
  dur: number;
  wait?: number;
  /** false = no amanece */
  day?: boolean;
  /** aclara y oscurece según la hora: para vueltas de un día o más */
  cycle?: boolean;
}
/** Anillos de color al ritmo; desde `warpAt` se deforman. */
export interface WavesLayer extends Omit<LayerBase, 'opacity'> {
  type: 'waves';
  size: number;
  warpAt?: number;
  opacity?: number;
}
export interface ConfettiLayer extends LayerBase {
  type: 'confetti';
  count?: number;
  /** cae sin parar; si no, es una sola explosión */
  loop?: boolean;
}
/** Tache grande («no fue aquí»). */
export interface CrossLayer extends LayerBase {
  type: 'cross';
  size: number;
  color?: string;
}

/* ---- selva, calendario maya y fin del mundo (src/components/Selva.tsx) ---- */

/** Selva alta con lianas y focos al ritmo. `y` = suelo. */
export interface JungleLayer extends LayerBase {
  type: 'jungle';
  lights?: boolean;
  /** 0 noche, 1 amanecer */
  day?: number;
  /** segundo en que empieza a aclarar */
  dayAt?: number;
}
/** Hojas grandes en primer plano por los dos lados. `y` = donde nacen; `flip` = cuelgan de arriba. */
export interface FrondsLayer extends LayerBase {
  type: 'fronds';
  size?: number;
  flip?: boolean;
  colors?: string[];
}
/** Mar con reflejo. `y` = horizonte. */
export interface SeaLayer extends LayerBase {
  type: 'sea';
  shineX?: number;
}
/** Rueda de calendario con números mayas (esquema). */
export interface WheelLayer extends LayerBase {
  type: 'wheel';
  size: number;
  /** segundo en que completa la vuelta */
  turnAt?: number;
  dur?: number;
}
/** Fecha en cuenta larga maya que rueda, p. ej. de [12,19,19,17,19] a [13,0,0,0,0]. */
export interface LongCountLayer extends LayerBase {
  type: 'longcount';
  size: number;
  from: number[];
  to: number[];
  rollAt: number;
}
/** Bolas de fuego cruzando el cielo. */
export interface MeteorsLayer extends LayerBase {
  type: 'meteors';
  count?: number;
}
/** Televisión con noticiero inventado. */
export interface TvLayer extends LayerBase {
  type: 'tv';
  w: number;
  text: string;
  ticker?: string;
}
/** Ojos que se abren en lo oscuro: [x, y, tamaño, segundo] respecto a la capa. */
export interface EyesLayer extends LayerBase {
  type: 'eyes';
  pairs: Array<[number, number, number, number]>;
}

/** Portada (npm run portada): antetítulo + titular a todo el ancho sobre una escena o un cuadro del video. */
/** pista de un valor: [segundo del VIDEO, valor, curva de llegada (`hold` = salta al llegar)] */
export type DiscoTrack = Array<[number, number, (CamEase | 'out' | 'in' | 'smooth' | 'back' | 'hold')?]>;
/** «El mundo es un disco»: planeta-vinilo que ocupa todo el lienzo y corre sin cortes entre escenas (src/components/Disco.tsx). x/y = 0. */
export interface DiscoLayer extends LayerBase {
  type: 'disco';
  /** segundo del video en que empieza la escena */
  t0: number;
  /** fx, fy, s, roll, ox, oy (cámara); spin; arm, lift, armOn; side (0 = A, 1 = B, 2 = A otra vez); doom, crack, light, dark, near (cuánto la alumbra la aguja en el apagón), edge; rim, party, front (público en primera fila), girl, girlK, pins; cal, calOn; burst; zero, lamps, orbit, orbitOn; rays; hands (el DJ de cuerpo completo sostiene el disco); phone; map; dosel, doselK, day */
  tracks: Record<string, DiscoTrack>;
  labels: Array<{t: number; fill: string; ink: string; bare?: boolean; still?: boolean; noHole?: boolean; lines: Array<{text: string; y: number; size: number; color?: string; jet?: boolean; count?: boolean}>}>;
  /** palabras grabadas en el surco: a = grados, r = radio, span = grados que ocupa */
  arcs?: Array<{text: string; a: number; r: number; size: number; span: number; color: string; from: number; to: number; side?: 'A' | 'B'}>;
  rings?: Array<{at: number; dur: number; color: string; out?: boolean}>;
  girl: {pose?: PersonPose; face?: PersonFace; look?: [number, number]; acts?: PersonAct[]; walk?: boolean | number; dance?: Dance; dances?: Array<{at: number; dance?: Dance}>};
  djActs?: PersonAct[];
  /** gestos de quien sostiene el disco (pista `hands`) */
  holdActs?: PersonAct[];
  phone?: {at: number[]; msgs: string[][]};
  mapAt?: number;
  mapLabel?: string;
}
export interface Cover {
  kicker?: string;
  /** px del antetítulo (40); súbelo si es el nombre que la gente busca */
  kickerSize?: number;
  /** renglones; cada uno se ajusta al mismo ancho. Trozos con color: [["LLEGÓ A LA ", null], ["LUNA", "#ff4a1f"]] */
  lines: Array<Array<[string, string | null]>>;
  /** idea falsa tachada arriba del titular */
  strike?: string;
  /** escena propia de la portada; si no hay, usa el segundo `at` del video */
  scene?: Scene;
  at?: number;
  /** "clean" (estilo cosmos): letra del video, sin mayúsculas forzadas; el trozo con color va encerrado a mano */
  style?: 'clean';
  /** "clean": px del titular desde arriba (300) y tope del tamaño de letra (210) */
  y?: number;
  max?: number;
}

/* ---- «Códice de noche» (src/components/Noche.tsx y Flor.tsx) ---- */

/** Luna o Sol con halo («Códice de noche»). */
export interface MoonLayer extends Omit<LayerBase, 'pulse'> {
  type: 'moon';
  size: number;
  kind?: 'moon' | 'sun';
  /** 0–1: brillo extra con rayos (antes de que le avienten el conejo) */
  bright?: number;
  /** segundo (de la escena) en que pierde brillo */
  dimAt?: number;
  /** segundo del golpe: destello y aparición de la mancha (si falta, coincide con dimAt) */
  hitAt?: number;
  /** cara animada para cuando es un personaje del relato; el golpe se la quita */
  face?: Array<{t: number; look?: [number, number]; mouth?: Mouth}>;
  /** PNG de la mancha (calca del conejo) y segundo en que aparece */
  markSrc?: string;
  markAt?: number;
  /** segundos en que resplandece: crece y abre los rayos un momento */
  pulse?: number[];
  /** segundos en que la mancha se enciende (al decir «conejo») */
  markGlow?: number[];
}

/** Personaje del reparto (src/lib/reparto.ts). OJO: x = centro, y = PIES. */
export interface NochePersonLayer extends LayerBase {
  type: 'person';
  who: Who;
  /** 1 = 900 px de alto; por defecto 0.76 */
  scale?: number;
  kid?: boolean;
  flip?: boolean;
  /** de espaldas a la cámara: para planos sobre el hombro */
  back?: boolean;
  /** lo pone el motor cuando alguien trae algo en la mano (`held`) */
  busy?: boolean;
  /** voltea hacia ese lado (tres cuartos). Quien camina (`path`) voltea solo; 'front' lo evita */
  side?: Side;
  /** color de la prenda principal (mexica-el y hoy) */
  tone?: string;
  /** cambios de pose por segundo de la escena; lo que no se define se hereda. look: [-1..1, -1..1] */
  poses?: Array<{t: number; armL?: Arm; armR?: Arm; look?: [number, number]; mouth?: Mouth; tilt?: number; back?: boolean; side?: Side; touch?: [number, number] | string;
    /** ---- solo con `rig: "flex"` ---- cara, postura y forma de cada mano */
    face?: FaceName; body?: Body; handL?: HandName; handR?: HandName;
    /** salta en `t` (número = altura, 70 por defecto) */
    hop?: boolean | number;
    /** algo lo aplasta en `t`: una palmada en la cabeza, un peso (1 = normal) */
    press?: boolean | number;
    /** < 1 llega más lento, > 1 más de golpe */
    speed?: number}>;
  /** tramos [desde, hasta] en que mueve la boca */
  talk?: Array<[number, number]>;
  /** muñeco flexible: columna, rodillas, dedos, cara con músculos y movimiento escalonado (src/lib/actuar.ts) */
  rig?: 'flex';
  /** con `rig: "flex"`: lo que dice, palabra por palabra (tiempos de Whisper, en segundos de la escena); la boca sigue cada sílaba */
  say?: Array<{word: string; start: number; end: number}>;
  /** lado de donde viene la luz (por defecto left) y color con que baña al dibujo, p. ej. "#ffb454" junto a una vela */
  light?: 'left' | 'right';
  glow?: string;
}

/** Pueblo mexica de noche: templo doble, casas, magueyes y suelo. Ocupa todo el lienzo; x lo recorre de lado. */
export interface NocheTownLayer extends LayerBase {
  type: 'town';
  /** altura del suelo (1390 por defecto) */
  ground?: number;
  temple?: boolean;
  /** dibuja solo esas piezas, para ponerlas a distinta profundidad (por defecto todas menos `pools`, la luz de las puertas en el suelo: la misma `depth` en `houses`, `ground` y `pools`, con `pools` encima) */
  parts?: Array<'temple' | 'houses' | 'ground' | 'plants' | 'pools'>;
  /** casas mexicas (por defecto) o de hoy: ventanas, tinacos y cables */
  era?: 'mexica' | 'hoy';
  /** color del suelo; siempre lleva surcos y piedras (por defecto morado oscuro) */
  floor?: string;
  /** pueblo más ancho que el lienzo, para mover la cámara de lado */
  wide?: boolean;
  /** luz de las puertas (0–1) por tiempo: bájala cuando la acción está en el cielo */
  lights?: Array<{t: number; v: number}>;
  templeX?: number;
}

/** Dios de estrellas (línea punteada = mito): toma un conejo, lo carga y lo avienta hasta `to`. x/y = pecho. */
export interface GodLayer extends LayerBase {
  type: 'god';
  size?: number;
  takeAt: number;
  throwAt: number;
  hitAt: number;
  to: [number, number];
}

/** Ajolote dibujado por volumen (src/lib/ajolote.ts): cada cuadro se redibuja completo. Ocupa todo el lienzo; x/y no se usan. */
export interface AjoloteLayer extends LayerBase, AjoProps {
  type: 'ajolote';
}
/** Canal de Xochimilco visto desde el agua (src/lib/canal.ts), en tres planos. x/y no se usan. */
export interface CanalLayer extends LayerBase, CanalProps {
  type: 'canal';
}

/** DJ neón dibujada por volumen, con cabina, público y cámara 3D propia (src/lib/dj.ts). Ocupa todo el lienzo; x/y no se usan. */
export interface DjLayer extends LayerBase, DjProps {
  type: 'dj';
}

/** Bodega que se tuerce entre dos noches (2000 y 2026), con raver de cuerpo completo, volante y público (src/lib/warp.ts). Ocupa todo el lienzo; `t0` = segundo del video en que empieza la escena. */
export interface WarpLayer extends LayerBase, WarpProps {
  type: 'warp';
  t0?: number;
}

/** «Inocente palomita» completo (historia de MX, lienzo entero): src/lib/inocentes.ts */
export interface InocentesLayer extends LayerBase, InocentesProps {
  type: 'inocentes';
}
/** La cabina de frente, con la gente de atrás y sus invitados: src/lib/cabina.ts */
export interface CabinaLayer extends LayerBase, CabinaProps {
  type: 'cabina';
  t0?: number;
}

/** Conejo de estrellas punteado que salta hasta `to` (coordenadas absolutas). */
export interface StarFigureLayer extends LayerBase {
  type: 'stars';
  size?: number;
  jumpAt?: number;
  jumpDur?: number;
  to?: [number, number];
  /** cuánto se abre el arco hacia un lado (px) */
  arc?: number;
}

/** Pieza real encendida: calca de códice, fósil o grabado (PNG transparente en /public). */
export interface GlowLayer extends LayerBase {
  type: 'glow';
  src: string;
  w: number;
  h?: number;
  halo?: string;
  /** [desde, hasta]: una luz recorre el contorno, enciende las piezas una por una */
  sweep?: [number, number];
  /** destello que sale de `at` (0–1 de la imagen) y se abre como onda; `r` = tamaño de la figura encendida */
  flash?: Array<{t: number; at: [number, number]; r: [number, number]}>;
}

type Keys = Array<{t: number; v: number}>;
/** Nochebuena (cuetlaxóchitl): hojas rojas (brácteas) y las flores verdaderas al centro. x/y = centro, size = diámetro. */
export interface FlowerLayer extends Omit<LayerBase, 'pulse'> {
  type: 'flower';
  size: number;
  tone?: 'roja' | 'cuero';
  /** 0 = rojas, 1 = verdes: cambia hoja por hoja */
  green?: Keys;
  /** 0–1: las hojas rojas se separan y queda sola la flor del centro */
  spread?: Keys;
  /** 0–1: se marchita */
  wilt?: Keys;
  /** 0–1: las flores del centro se abren y brillan */
  center?: Keys;
  scale?: Keys;
  /** segundos en que da un latido */
  pulse?: number[];
  /** [segundo del video en que empieza la escena, duración total]: el vaivén empata en cortes y bucle */
  clock?: [number, number];
  /** color del resplandor, o 'none' */
  halo?: string;
}
/** Utilería de noche. x/y = base (en 'ventana' y 'campo', el centro y la orilla de atrás). */
export interface PropLayer extends LayerBase {
  type: 'prop';
  kind: 'maceta' | 'tallo' | 'arbusto' | 'ventana' | 'destello' | 'mesa' | 'libro' | 'vela' | 'luz' | 'celda' | 'iglesia' | 'campo' | 'hoja' | 'florecita';
  scale?: number;
  /** libro: segundo en que empieza el dibujo y en que se colorea */
  drawAt?: number;
  tintAt?: number;
  /** campo: 0 = verde, 1 = todo rojo */
  red?: Keys;
  /** mesa: extremos izquierdo y derecho respecto a `x` (por defecto [-900, 900]) */
  span?: [number, number];
  /** lado de donde viene la luz (por defecto left) y color con que baña al dibujo, p. ej. "#ffb454" junto a una vela */
  light?: 'left' | 'right';
  glow?: string;
}
/** Palabra náhuatl grande que se abre en sus raíces. */
export interface RootsLayer extends LayerBase {
  type: 'roots';
  /** `until` = segundo en que esa parte se apaga */
  parts: Array<{text: string; gloss?: string; glossAt?: number; at?: number; until?: number; color?: string}>;
  /** líneas punteadas de la palabra a cada lectura posible */
  forks?: Array<{to: [number, number]; at: number; color?: string}>;
  splitAt?: number;
  size?: number;
}

export type Layer =
  | DiscoLayer
  | PersonLayer
  | DawnLayer
  | StageLayer
  | BoothLayer
  | GroundLayer
  | BalloonLayer
  | PyramidLayer
  | HaciendaLayer
  | SkylineLayer
  | ClockLayer
  | WavesLayer
  | ConfettiLayer
  | CrossLayer
  | JungleLayer
  | FrondsLayer
  | SeaLayer
  | WheelLayer
  | LongCountLayer
  | MeteorsLayer
  | TvLayer
  | EyesLayer
  | CrowdLayer
  | FrontLayer
  | HaloLayer
  | LightLayer
  | FieldLayer
  | OrbLayer
  | OrbitLayer
  | CalendarLayer
  | TownLayer
  | PinataLayer
  | OutlineLayer
  | LanderLayer
  | ComputerLayer
  | RopeLayer
  | PhoneLayer
  | CounterLayer
  | StreaksLayer
  | ImpactLayer
  | BracketsLayer
  | BoltLayer
  | MeterLayer
  | SwirlLayer
  | BeamLayer
  | FlowerLayer
  | PropLayer
  | RootsLayer
  | MoonLayer
  | NochePersonLayer
  | NocheTownLayer
  | StarFigureLayer
  | AjoloteLayer
  | CanalLayer
  | DjLayer
  | WarpLayer
  | CabinaLayer
  | InocentesLayer
  | GodLayer
  | GlowLayer
  | PhotoLayer
  | NoteLayer
  | DocLayer
  | MapLayer
  | PinLayer
  | StringLayer
  | ScribbleLayer
  | PlateLayer
  | TapeLayer
  | NailsLayer
  | ImageLayer
  | PaperLayer
  | MountainLayer
  | SunLayer
  | StarburstLayer
  | BirdsLayer
  | TextLayer
  | ClippingLayer
  | FolderLayer;

export interface Word {
  text: string;
  at: number;
  /** hasta cuándo se ve (por defecto, hasta el final de la escena) */
  until?: number;
  y: number;
  x?: number;
  size?: number;
  style?: 'extended' | 'outline' | 'script' | 'serif' | 'playfair';
  color?: string;
  /** texto pequeño debajo (p. ej. "animation.") */
  sub?: string;
  /** contador: el número sube desde este valor hasta "text" */
  countFrom?: number;
  /** palabras separadas para abrirse alrededor de un objeto: ["CLA","UDE"] */
  split?: [string, string];
  splitGap?: number;
  rotate?: number;
  z?: number;
}

export interface CamPose {
  x?: number;
  y?: number;
  /** punto del lienzo [x, y] que queda al centro de la pantalla (reemplaza x/y): para acercarse a un dato */
  focus?: [number, number];
  scale?: number;
  rotate?: number;
}
export type CameraEase = 'linear' | 'soft' | 'smooth' | 'in' | 'out' | 'snap' | 'settle';

/** Movimiento de cámara con nombre. Se suman entre sí: pueden encimarse. Guía: .claude/skills/collage-short/camara.md */
export interface CameraMove {
  move:
    | 'push-in' // la cámara avanza: lo cercano crece más que lo lejano
    | 'pull-out' // la cámara retrocede y revela
    | 'zoom-in' // solo la lente: todo crece parejo
    | 'zoom-out'
    | 'crash-zoom' // zoom de golpe
    | 'pan' // gira hacia un punto (izq/der/arriba/abajo)
    | 'whip' // giro rapidísimo con barrido
    | 'truck' // camina de lado: paralaje
    | 'crane' // grúa: sube (amount +) o baja (−)
    | 'orbit' // rodea al sujeto sin perderlo
    | 'dolly-zoom' // vértigo: el sujeto queda igual y el fondo cambia de tamaño
    | 'roll' // inclina el horizonte
    | 'follow' // sigue a una capa (`to` = id)
    | 'focus' // cambia el plano enfocado (`to` = id, o amount = profundidad)
    | 'shake'; // golpe
  /** segundo de la escena en que empieza */
  at?: number;
  dur?: number;
  /** cuánto: aumento (push/pull/zoom/crash/dolly-zoom, 1.25 = 25 %), px (truck/crane/orbit), grados (roll), fuerza (shake), profundidad (focus) */
  amount?: number;
  /** punto del lienzo o id de la capa que debe quedar al centro */
  to?: [number, number] | string;
  /** desplazamiento en px cuando no hay `to`; en follow, desfase respecto a la capa */
  by?: [number, number];
  /** follow: seguir solo en horizontal */
  axis?: 'x';
  ease?: CameraEase;
}

export interface Camera {
  from?: CamPose;
  to?: CamPose;
  /** con `keys`: pasa por los puntos sin frenar en cada uno */
  smooth?: boolean;
  /** encuadre inicial para `moves` (focus = punto o id de capa) */
  start?: {focus?: [number, number] | string; scale?: number; rotate?: number};
  moves?: CameraMove[];
  /** planos con nombre, cada uno desde su segundo; se suman a `moves` y nunca quedan quietos */
  shots?: Shot[];
  /** desenfoque de lo que está fuera del plano enfocado (0 = todo nítido; 1 si usas `focus`) */
  aperture?: number;
  /** varios puntos de cámara con su segundo: zooms hacia lo que nombra la voz */
  /** `ease` = curva con la que LLEGA a ese punto (con ease el zoom es geométrico) */
  keys?: Array<CamPose & {t: number; ease?: CamEase}>;
}

/** Simulación 3D de partículas (estilo "cosmos"). Los tiempos de cam, ev y bubble son `t0` + segundo de la escena:
 *  con las mismas claves y distinto `t0`, varias escenas forman una sola toma continua. */
export interface CosmosBg {
  type: 'cosmos';
  sim: 'galaxy' | 'valley' | 'atom' | 'earth' | 'shield' | 'primes' | 'lattice' | 'blocks';
  t0?: number;
  /** cámara: acimut y elevación (grados), distancia y objetivo; pasa suave por cada clave */
  cam: Array<{t: number; az: number; el: number; dist: number; target?: [number, number, number]; roll?: number}>;
  /** altura en px del centro de la cámara (1040 por defecto: los subtítulos van arriba) */
  centerY?: number;
  fov?: number;
  /** momentos de la simulación: galaxy {stop, starOn, starOff, wave, wave2, point, flare, blink, die, fast}, valley {build, almost, drop}, atom {break}, earth {hit}; cifrado (src/cosmos/cifrado.ts): shield {years, mind, mindOff, dim, reach, crack, alone, back}, primes {form, multiply, easy, mix, try1, try2, wave, solve, dive, from = segundo del escudo del que viene}, lattice {layers, secret, hide, dims, mind, path, found}, blocks {beam, near, stop} */
  ev?: Record<string, number>;
  /** cuadro fijo de portada: earth sin la franja de luz y con menos velo; valley con pelota sólida y más luz */
  poster?: boolean;
  /** galaxy: radio de la burbuja [tiempo, radio] y su centro */
  bubble?: Array<[number, number]>;
  bubbleAt?: [number, number, number];
  /** shield: cuánto está abierto el escudo [tiempo, 0–1] y brillo del escudo y el mensaje [tiempo, 0–1] */
  open?: Array<[number, number]>;
  gain?: Array<[number, number]>;
  /** galaxy: estrella que se apaga en ev.starOff */
  star?: [number, number, number];
  /** galaxy: punto violeta que nace en ev.point */
  point?: [number, number, number];
  pointSize?: number;
  texture?: string;
  /** etiquetas unidas con una línea a un punto de la simulación (center, sun, star, point, ball, high, low, cloud, earth, mexico); at/until en s de la escena */
  labels?: Array<{anchor: string; text: string; sub?: string; x: number; y: number; at?: number; until?: number; shade?: boolean; line?: boolean; snap?: boolean; gap?: number}>;
  /** entrada y salida a negro, o entrada desde un destello (s) */
  fadeIn?: number;
  fadeOut?: number;
  flashIn?: number;
  flashColor?: string;
}

export type Background =
  | CosmosBg
  | {type: 'paper'; color: string}
  | {type: 'newsprint'; color: string; ink?: string}
  | {type: 'sky'; top: string; bottom: string}
  /** espacio negro azulado con estrellas y resplandor (estilo neon) */
  | {type: 'space'; glow?: string; glowY?: number}
  /** cielo de noche con estrellas («Códice de noche») */
  | {
      type: 'night';
      top?: string;
      mid?: string;
      bottom?: string;
      stars?: number;
      /** misma semilla = mismas estrellas en dos escenas */
      seed?: string;
      /** cambios de cielo por segundo: colores y visibilidad de las estrellas (0–1) */
      mood?: Array<{t: number; top: string; mid: string; bottom: string; starlight?: number}>;
    }
  /** escritorio de madera con carpeta abierta (expediente) */
  | {type: 'desk'; folder?: boolean; label?: string; tone?: 'light' | 'dark'};

export interface CaptionWord {
  word: string;
  start: number; // s desde el inicio de la escena
  end: number;
  /** modo "title": aquí empieza otro titular (si alguna palabra lo trae, solo se corta donde se pide). Modo "phrase": corte extra antes de esta palabra */
  salto?: boolean;
}

export interface Scene {
  id: string;
  /** segundos; si hay "voice" y no pones duración, dura lo que el audio + voicePad */
  duration?: number;
  /** texto que se narra en esta escena (alimenta los subtítulos) */
  narration?: string;
  /** audio de la narración de ESTA escena, en /public (p. ej. "audio/s1.mp3") */
  voice?: string;
  /** segundos de aire después de la voz (por defecto 0.35) */
  voicePad?: number;
  /** tiempos exactos por palabra (si los tienes de la TTS o de Whisper); si no, se reparten solos */
  captionWords?: CaptionWord[];
  /** palabras de la narración que van en color de acento con círculo a mano */
  captionKeywords?: string[];
  /** captions "clean": cortes de frase a mano (mismas palabras que narration, un texto por pantalla) */
  captionLines?: string[];
  /** captions "clean": tamaño del texto en esta escena */
  captionSize?: number;
  /** sonidos puestos a mano: golpe musical, riser… ({at, file del paquete, vol}) */
  hits?: Array<{at: number; file: string; vol?: number; dur?: number}>;
  /** luz de la escena por segundo: apaga el cuadro y deja un foco donde está la historia */
  light?: LightKey[];
  /** cámara en mano: deriva suave y continua (0 = fija, 1 = normal) */
  handheld?: number;
  /** polvo flotando en la luz de la lámpara (por defecto sí en el escritorio oscuro) */
  dust?: boolean;
  /** Fondo de ambiente del paquete de sonido (p. ej. "waves"); suena toda la escena, muy bajo. */
  ambience?: string;
  bg: Background;
  layers?: Layer[];
  words?: Word[];
  camera?: Camera;
  /** cómo entra esta escena desde la anterior */
  /** push-*: los papeles de la escena anterior salen hacia ese lado mientras entran los nuevos (mesa continua, estilo Vox).
   *  Usa en el documento principal el `enter` 'glide-*' del mismo sentido (push-left → glide-left).
   *  pan-*: la escena anterior completa, con su fondo, sale mientras entra la nueva (paneo de cámara).
   *  fade: la escena anterior congelada se disuelve completa sobre la nueva (dura pushFrames). */
  /** travel-*: la cámara viaja sin corte a la escena nueva, hacia ese lado; la anterior sigue viva mientras sale.
   *  zoom-in: se clava en el punto `zoomAt` de la escena anterior y ahí dentro está la nueva.
   *  zoom-out: la escena anterior se encoge hasta caer en el punto `zoomAt` de la nueva. */
  transition?: 'travel-right' | 'travel-left' | 'travel-up' | 'travel-down' | 'zoom-in' | 'zoom-out' | 'tear' | 'cut' | 'fade' | 'rgb' | 'whip' | 'push-up' | 'push-down' | 'pan-left' | 'pan-right' | 'push-left' | 'push-right';
  /** punto de pantalla [x, y] del zoom-in / zoom-out */
  zoomAt?: [number, number];
  /** cuántas veces más grande es un mundo que el otro (10 por defecto) */
  zoomFactor?: number;
  /** duración del viaje en segundos (travel 0.3–0.43, zoom-in 0.93, zoom-out 0.75) */
  travelDur?: number;
  /** golpes de cámara: sacudida en px y zoom que regresa. `impact` y `bolt` ya traen el suyo */
  kicks?: Array<{at: number; shake?: number; zoom?: number; dur?: number}>;
  /** captions "words": dónde va el texto en esta escena [x, y] (centro) y estilo: flotante o etiqueta negra */
  captionAt?: [number, number];
  captionStyle?: 'float' | 'box';
  /** cuadros que tardan en salir los papeles anteriores con push-* (13 por defecto) */
  pushFrames?: number;
  /** color de la hoja que se rasga (por defecto crema) */
  tearColor?: string;
  /** momentos (s) con glitch de separación RGB */
  rgbAt?: number[];
  /** lo llena el motor cuando el video trae `bpm` */
  beat?: {bpm: number; t0: number; rests?: Array<[number, number]>};
  /** barra de búsqueda que se escribe sola (opcional, estilo "googleé esto") */
  prompt?: {text: string; at?: number; y?: number};
}

export interface Video {
  title: string;
  fps?: number;
  /** pulso de la música: baile, luces y escenario laten con él (el primer golpe cae en el segundo 0) */
  bpm?: number;
  /** tramos sin bombo, en tiempos: [[48, 64]] */
  beatRests?: Array<[number, number]>;
  scenes: Scene[];
  /** una sola pista de voz para todo el video (alternativa a "voice" por escena) */
  voiceover?: string;
  music?: string;
  musicVolume?: number;
  /** efectos de sonido automáticos (papel, whoosh, golpes). Por defecto: sí */
  sfx?: boolean;
  sfxVolume?: number;
  /**
   * Carpeta en public/sfx con foley real para este video (stamp, drop, pencil, typewriter, rip, swish, nails, fire, waves…).
   * Con paquete: menos golpes (sin golpe en cada palabra) y ambiente de fuego donde hay barcos en llamas.
   */
  sfxPack?: string;
  /** automatización de la música: multiplicador de volumen por segundo del video (lineal entre puntos) */
  musicKeys?: Array<{t: number; v: number}>;
  /** subtítulos palabra por palabra a partir de "narration" */
  captions?:
    | boolean
    | {
        /** "phrase": frase completa arriba, cada palabra se ilumina al sonar (canal). "pop": bloques cortos abajo.
         *  "words": 1–3 palabras a la vez DENTRO de la imagen, cursiva, en `captionAt` de cada escena (documental). */
        /** "title": titular ancho arriba, cada palabra aparece al sonar; `captionKeywords` en color (estilo neon) */
        /** "clean": frase completa arriba, blanca y sin fondo; se ilumina al sonar y la clave va encerrada (estilo cosmos) */
        mode?: 'phrase' | 'pop' | 'words' | 'title' | 'clean';
        y?: number;
        size?: number;
        /** modo clean: hasta qué altura (px) baja la sombra detrás de los subtítulos; 900 por defecto */
        shadow?: number;
        /** modo clean: sin hueco extra alrededor de las palabras clave antes de que se dibuje el óvalo */
        snug?: boolean;
        highlight?: string;
        /** 'noche': modo phrase sin tira de papel, letra crema sobre fondo oscuro */
        theme?: 'papel' | 'noche';
        /** modo phrase: dos renglones parejos, sin una palabra sola abajo (en 'noche' ya es así) */
        balance?: boolean;
      };
  cover?: Cover;
  /** varias portadas del mismo video: `npm run portada` saca una por clave */
  covers?: Record<string, Cover>;
  /** firma del canal, tenue, a la izquierda (imagen en /public o texto) */
  watermark?: {src?: string; text?: string; opacity?: number};
  /** dibuja las zonas que tapan los botones de TikTok/Reels/Shorts (solo para revisar) */
  safeZone?: boolean;
  /** grano de película encima de todo (0-1) */
  grain?: number;
  palette?: Partial<Palette>;
}

export interface Palette {
  ink: string;
  paper: string;
  cream: string;
  mustard: string;
  sky: string;
  accent: string;
}

/** `person` y `town` existen en dos estilos: los de «Códice de noche» llevan `who` como texto y no llevan `w`. */
export const isNochePerson = (l: Layer): l is NochePersonLayer => l.type === 'person' && typeof l.who === 'string';
export const isNocheTown = (l: Layer): l is NocheTownLayer => l.type === 'town' && !('w' in l);
