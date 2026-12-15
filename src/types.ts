// Esquema de un video. Todo el video se describe con un JSON en /videos.
// Coordenadas en píxeles sobre un lienzo de 1080x1920; x/y son el CENTRO del elemento.
// Tiempos dentro de una escena en SEGUNDOS desde que empieza la escena.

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
  | 'none';

interface LayerBase {
  x: number;
  y: number;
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
  /** duración de la entrada glide-* en cuadros (16 por defecto: menos = más rápida) */
  enterDur?: number;
  /** glide-*: arranca ya avanzado (0–1), p. ej. 0.45 para que esté en cuadro desde el frame 0 */
  enterFrom?: number;
  /** false = nunca se desenfoca al hacer zoom a otra parte */
  dof?: boolean;
  /** giro continuo en grados por segundo (globo, destello, anillo) */
  spin?: number;
  /** flota arriba y abajo con esta amplitud en px */
  float?: number;
  /** espejo horizontal (mano izquierda a partir de la derecha) */
  flipX?: boolean;
  /** recorrido por puntos (s de la escena): desplazamiento, giro y escala relativos a su lugar, con aceleración suave */
  move?: Array<{t: number; dx?: number; dy?: number; rot?: number; scale?: number}>;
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
  variant?: 'tag' | 'stamp' | 'mono';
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


/* ---------------------------------------------------------------- música (DJ) */

/** Disco de vinilo que gira; con `deck` va sobre una tornamesa con brazo. */
export interface VinylLayer extends LayerBase {
  type: 'vinyl';
  /** diámetro del disco en px */
  size: number;
  /** texto de la etiqueta del centro */
  label?: string;
  sub?: string;
  labelColor?: string;
  /** vueltas por minuto (33 por defecto) */
  rpm?: number;
  /** tornamesa (plato, brazo y perilla) alrededor del disco */
  deck?: boolean;
  /** segundo (de la escena) en que el brazo se levanta y el disco se va frenando */
  armUpAt?: number;
  /** segundo en que el brazo vuelve a bajar y el disco arranca */
  armDownAt?: number;
  /** arranca detenido (brazo arriba) */
  stopped?: boolean;
}

/** Claqueta de cine que se cierra de golpe en `clapAt`. */
export interface ClapperLayer extends LayerBase {
  type: 'clapper';
  w: number;
  /** renglones escritos con gis en la pizarra */
  lines?: string[];
  clapAt?: number;
}

/** Reloj de pared: la manecilla corre de `from` a `to` horas y pinta el tiempo transcurrido. */
export interface ClockLayer extends LayerBase {
  type: 'clock';
  size: number;
  from?: number;
  to: number;
  /** segundo en que empieza a correr y cuánto tarda (s) */
  runAt?: number;
  dur?: number;
  /** color del tiempo transcurrido */
  color?: string;
}

/** Mapa de papel con contornos reales (src/data/geo.json), alfileres y ruta que se dibuja. */
export interface GeoMapLayer extends LayerBase {
  type: 'geomap';
  region: 'europa' | 'mexico';
  w: number;
  h: number;
  /** países resaltados (código ISO de 3 letras, p. ej. "DEU") */
  highlight?: string[];
  /** colores: tierra, mar, países resaltados y ruta */
  land?: string;
  sea?: string;
  hlColor?: string;
  routeColor?: string;
  pins?: Array<{lon: number; lat: number; label: string; at?: number; side?: 'left' | 'right'; color?: string}>;
  route?: {from: [number, number]; to: [number, number]; at?: number; dur?: number; bend?: number};
}

/** Ecualizador de barras de papel que saltan al ritmo (bpm). */
export interface EqLayer extends LayerBase {
  type: 'eq';
  w: number;
  h: number;
  bars?: number;
  color?: string;
  bpm?: number;
}

/* ---------------------------------------------------------------- estatuas en el club (historia de los DJs) */

/** Pantalla con renglones de código que suben (vinilo con código → archivos). */
export interface CodeLayer extends LayerBase {
  type: 'code';
  w: number;
  h: number;
  /** renglones por segundo */
  speed?: number;
  accent?: string;
}

/** Línea de tiempo con marcas que aparecen una por una. */
export interface TimelineLayer extends LayerBase {
  type: 'timeline';
  w: number;
  marks: Array<{pos: number; label: string; at: number}>;
  color?: string;
  accent?: string;
}

/** Anillo fino con marcas de mira (detrás de una estatua); `glow` pinta un halo de color. */
export interface RingLayer extends LayerBase {
  type: 'ring';
  size: number;
  color?: string;
  glow?: string;
}

/** Pulsera de tela de un evento, vista en perspectiva (anillo): el broche se cierra en `closeAt`. */
export interface WristbandLayer extends LayerBase {
  type: 'wristband';
  /** ancho del anillo */
  w: number;
  /** texto tejido en la tela */
  text: string;
  /** segundo (de la escena) en que se aprieta el broche */
  closeAt?: number;
  /** tela, franjas y texto */
  colors?: [string, string, string];
}

export type Layer =
  | CodeLayer
  | TimelineLayer
  | RingLayer
  | WristbandLayer
  | VinylLayer
  | ClapperLayer
  | ClockLayer
  | GeoMapLayer
  | EqLayer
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
  style?: 'extended' | 'outline' | 'script' | 'serif' | 'playfair' | 'chrome' | 'gothic';
  /** tiembla (px) como aguja sobre el disco */
  tremble?: number;
  /** segundo (de la escena) en que la palabra se suelta y cae */
  fallAt?: number;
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
export interface Camera {
  from?: CamPose;
  to?: CamPose;
  /** varios puntos de cámara con su segundo: zooms hacia lo que nombra la voz */
  keys?: Array<CamPose & {t: number}>;
}

export type Background =
  | {type: 'paper'; color: string}
  | {type: 'newsprint'; color: string; ink?: string}
  | {type: 'sky'; top: string; bottom: string}
  /** papel negro con grano, letra a mano tenue, retícula de puntos y líneas de mira (estatuas en el club) */
  | {type: 'gallery'; glow?: string}
  /** escritorio de madera con carpeta abierta (expediente) */
  | {type: 'desk'; folder?: boolean; label?: string; tone?: 'light' | 'dark'}
  /** club en papel (música electrónica): neblina de color, láseres lentos, trama risográfica; colores = 3 tintas */
  | {
      type: 'club';
      bpm?: number;
      colors?: string[];
      /** «drop»: desde este segundo la neblina sube a rosa caliente y los láseres brillan más (cambio suave, sin destello) */
      heatAt?: number;
      /** amanecer: desde este segundo los láseres se apagan, el cielo se calienta y sale el sol detrás del club vacío */
      dawnAt?: number;
    };

export interface CaptionWord {
  word: string;
  start: number; // s desde el inicio de la escena
  end: number;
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
  /** sonidos puestos a mano: golpe musical, riser… ({at, file del paquete, vol}) */
  hits?: Array<{at: number; file: string; vol?: number; dur?: number}>;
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
   *  Usa en el documento principal el `enter` 'glide-*' del mismo sentido (push-left → glide-left). */
  transition?: 'tear' | 'cut' | 'rgb' | 'whip' | 'push-up' | 'push-down' | 'push-left' | 'push-right';
  /** captions "words": dónde va el texto en esta escena [x, y] (centro) y estilo: flotante o etiqueta negra */
  captionAt?: [number, number];
  captionStyle?: 'float' | 'box';
  /** cuadros que tardan en salir los papeles anteriores con push-* (13 por defecto) */
  pushFrames?: number;
  /** color de la hoja que se rasga (por defecto crema) */
  tearColor?: string;
  /** momentos (s) con glitch de separación RGB */
  rgbAt?: number[];
  /** barra de búsqueda que se escribe sola (opcional, estilo "googleé esto") */
  prompt?: {text: string; at?: number; y?: number};
}

/** Película vieja entrecortada (solo la imagen; los subtítulos quedan quietos). */
export interface OldFilm {
  /** la imagen avanza cada `step` cuadros (2 = 15 cps a 30 fps) */
  step?: number;
  /** baile del cuadro en px */
  weave?: number;
  /** parpadeo de brillo (0–0.12; suave, sin estrobo) */
  flicker?: number;
}

export interface Video {
  title: string;
  fps?: number;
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
        /** look de "phrase": 'paper' (canal de historia, serif) o 'club' (cinta blanca, sans negra, marcatextos fluorescente) */
        look?: 'paper' | 'club';
        /** "phrase": frase completa arriba, cada palabra se ilumina al sonar (canal). "pop": bloques cortos abajo.
         *  "words": 1–3 palabras a la vez DENTRO de la imagen, cursiva, en `captionAt` de cada escena (documental). */
        mode?: 'phrase' | 'pop' | 'words';
        y?: number;
        size?: number;
        highlight?: string;
      };
  /** dibuja las zonas que tapan los botones de TikTok/Reels/Shorts (solo para revisar) */
  safeZone?: boolean;
  /** película vieja entrecortada: saltos de cuadro, baile, parpadeo suave, rayas y polvo */
  oldFilm?: OldFilm;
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
