// Esquema de un video. Todo el video se describe con un JSON en /videos.
// Coordenadas en píxeles sobre un lienzo de 1080x1920; x/y son el CENTRO del elemento.
// Tiempos dentro de una escena en SEGUNDOS desde que empieza la escena.

import type {Arm, Mouth, Who} from './lib/reparto';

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

/** Luna o Sol con halo («Códice de noche»). */
export interface MoonLayer extends LayerBase {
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
export interface PersonLayer extends LayerBase {
  type: 'person';
  who: Who;
  /** 1 = 900 px de alto; por defecto 0.76 */
  scale?: number;
  kid?: boolean;
  flip?: boolean;
  /** color de la prenda principal (mexica-el y hoy) */
  tone?: string;
  /** cambios de pose por segundo de la escena; lo que no se define se hereda. look: [-1..1, -1..1] */
  poses?: Array<{t: number; armL?: Arm; armR?: Arm; look?: [number, number]; mouth?: Mouth; tilt?: number}>;
  /** tramos [desde, hasta] en que mueve la boca */
  talk?: Array<[number, number]>;
  /** lado de donde viene la luz (por defecto left) y color con que baña al dibujo, p. ej. "#ffb454" junto a una vela */
  light?: 'left' | 'right';
  glow?: string;
}

/** Pueblo mexica de noche: templo doble, casas, magueyes y suelo. Ocupa todo el lienzo; x lo recorre de lado. */
export interface TownLayer extends LayerBase {
  type: 'town';
  /** altura del suelo (1390 por defecto) */
  ground?: number;
  temple?: boolean;
  /** dibuja solo esas piezas, para ponerlas a distinta profundidad (por defecto todas menos `pools`, la luz de las puertas en el suelo: la misma `depth` en `houses`, `ground` y `pools`, con `pools` encima) */
  parts?: Array<'temple' | 'houses' | 'ground' | 'plants' | 'pools'>;
  /** casas mexicas (por defecto) o de hoy: ventanas, tinacos y cables */
  era?: 'mexica' | 'hoy';
  /** color del suelo; al darlo se dibujan también surcos y piedras (por defecto liso y casi negro) */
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
export interface FlowerLayer extends LayerBase {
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
  kind: 'maceta' | 'tallo' | 'arbusto' | 'ventana' | 'destello' | 'mesa' | 'libro' | 'vela' | 'luz' | 'celda' | 'iglesia' | 'campo';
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
  | FlowerLayer
  | PropLayer
  | RootsLayer
  | MoonLayer
  | PersonLayer
  | TownLayer
  | StarFigureLayer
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
  /** desenfoque de lo que está fuera del plano enfocado (0 = todo nítido; 1 si usas `focus`) */
  aperture?: number;
  /** varios puntos de cámara con su segundo: zooms hacia lo que nombra la voz */
  keys?: Array<CamPose & {t: number}>;
}

export type Background =
  | {type: 'paper'; color: string}
  | {type: 'newsprint'; color: string; ink?: string}
  | {type: 'sky'; top: string; bottom: string}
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
   *  Usa en el documento principal el `enter` 'glide-*' del mismo sentido (push-left → glide-left).
   *  pan-*: la escena anterior completa, con su fondo, sale mientras entra la nueva (paneo de cámara). */
  /** fade = la escena anterior congelada se disuelve completa sobre la nueva (dura pushFrames) */
  transition?: 'tear' | 'cut' | 'fade' | 'rgb' | 'whip' | 'push-up' | 'push-down' | 'pan-left' | 'pan-right' | 'push-left' | 'push-right';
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
        /** "phrase": frase completa arriba, cada palabra se ilumina al sonar (canal). "pop": bloques cortos abajo.
         *  "words": 1–3 palabras a la vez DENTRO de la imagen, cursiva, en `captionAt` de cada escena (documental). */
        mode?: 'phrase' | 'pop' | 'words';
        y?: number;
        size?: number;
        highlight?: string;
        /** 'noche': modo phrase sin tira de papel, letra crema sobre fondo oscuro */
        theme?: 'papel' | 'noche';
      };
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
