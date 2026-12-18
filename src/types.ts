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

/** Los cuatro sonidos de una pista electrónica (videos de música). */
export type Stem = 'kick' | 'bass' | 'perc' | 'synth';

/**
 * Club de papel visto desde el público, que reacciona al ritmo (usa `bpm` del video). Ocupa todo el lienzo; x/y se ignoran.
 * bombo → bocinas, bajo → piso y público, percusión → estrobos, sinte → láseres de celofán.
 */
export interface ClubLayer extends LayerBase {
  type: 'club';
  /** sonidos que están sonando en esta escena */
  stems: Stem[];
  /** live: normal · dead: la pista se muere (todo se apaga) · build: subida · drop: regreso con confeti */
  mood?: 'live' | 'dead' | 'build' | 'drop';
  /** duración de la escena (s), para la subida */
  dur?: number;
  /** sonido que se quita en esta escena: su grupo del público se apaga */
  cut?: Stem;
  /** sonido que regresa en esta escena: su grupo del público se prende */
  add?: Stem;
  /** todo el público iluminado de este color (drop completo) */
  unify?: string;
  /** el color sale del escenario hacia atrás (regreso) en vez de estar desde el primer cuadro */
  unifyWave?: boolean;
  /** 0–1: el público está «en la cabeza»: quieto, con el celular y globos de pensamiento */
  mind?: number;
  /** segundo en que el primero (el bailarín lima) se anima, con un foco encima; antes está quieto */
  firstAt?: number;
  /** segundo en que el baile se contagia desde el primero, en ola */
  spreadAt?: number;
  /** foco sobre el primero sin animación de entrada (0–1) */
  spot?: number;
  /** cada persona se ilumina de este color en cuanto empieza a bailar (en vez de los grupos por sonido) */
  moveLight?: string;
  /** etiqueta de papel con línea que señala una parte del club */
  callout?: {text: string; at: [number, number]; to: [number, number]; t?: number; color?: string};
}

/** Corazón de papel que late a su propio ritmo, con electrocardiograma. */
export interface HeartLayer extends LayerBase {
  type: 'heart';
  size: number;
  /** latidos por minuto del corazón (no de la música) */
  bpm: number;
  /** texto en la tira del electrocardiograma */
  label?: string;
}


/** Pista de baile vista desde arriba como secuenciador de 16 pasos (estilo risografía). Todo el lienzo. */
export interface FloorLayer extends LayerBase {
  type: 'floor';
  /** live: normal · drop: todos saltan y todas las baldosas se prenden */
  mood?: 'live' | 'drop';
  /** false: el piso no tiembla con el bombo */
  kick?: boolean;
  /** baldosa (0–15) del primero que baila (amarillo, con audífonos) */
  first?: number;
  /** segundo en que el primero empieza a bailar, con un círculo de luz */
  firstAt?: number;
  /** segundo en que el baile se contagia desde el primero, en ola */
  spreadAt?: number;
  /** 0–1: la gente está «en la cabeza»: quieta y con garabatos */
  mind?: number;
}

/** Número de BPM gigante en dos tintas, con un punto que late. x/y = centro del número. */
export interface BpmLayer extends LayerBase {
  type: 'bpm';
  size?: number;
  label?: string;
  /** tarjeta de papel detrás (para cuando hay algo moviéndose atrás) */
  card?: boolean;
}

/** Dos pulsos lado a lado (música contra corazón). */
export interface PulsesLayer extends LayerBase {
  type: 'pulses';
  left: {label: string; bpm: number; color: 'pink' | 'blue'};
  right: {label: string; bpm: number; color: 'pink' | 'blue'};
}

/**
 * «De la cabeza a los pies»: una persona gigante de papel (estilo risografía) que la cámara recorre de arriba abajo.
 * El mundo mide 1080 de ancho y ~4900 de alto (cabeza arriba, pies en y≈4800). Todo el lienzo.
 * La cámara se define por beats de la canción (no por segundos): si el tempo sube, baja más rápido.
 */
export interface BodyLayer extends LayerBase {
  type: 'body';
  /** puntos de cámara: b = beat global de la canción, x/y = punto del mundo al centro, s = zoom, punch = golpe de zoom por bombo */
  path: Array<{b: number; x: number; y: number; s: number; punch?: number}>;
  /** 0–1 cuánto baila, de [inicio, fin] de la escena */
  move?: [number, number];
  /** beats que tarda en ir de move[0] a move[1] (8 por defecto = dos compases) */
  moveBeats?: number;
  /** en vez de moveBeats: beats globales [inicio, fin] en que va de move[0] a move[1] (para secciones de varias escenas) */
  moveRange?: [number, number];
  /** en vez de blowAt: beat global en que el bombo saca volando los pensamientos */
  blowBeat?: number;
  /** 0–1: brazos arriba, pisotones y baldosas prendidas */
  drop?: number;
  /** papelitos de pensamientos alrededor de la cabeza */
  thoughts?: boolean;
  /** segundo (de la escena) en que el bombo saca volando los pensamientos */
  blowAt?: number;
  /** ondas del bombo que entran al oído */
  waves?: boolean;
  /** latidos por minuto del corazón estampado en la playera (72 por defecto) */
  heartBpm?: number;
  /** etiquetas MÚSICA / CORAZÓN junto al corazón; texto de la etiqueta del corazón */
  heartTag?: string;
  musicTag?: boolean;
  /** más gente bailando a los lados (se ve al alejar la cámara) */
  crowd?: boolean;
}

export interface ShepardLayer extends LayerBase {
  type: 'shepard';
  /** filas [beat global, u, g] cada 0.25 beats: u = octavas que lleva subidas la escalera (gira), g = nivel de la cámara en octavas */
  track: number[][];
  /** cámara: b = beat global, x/y = punto del mundo al centro, s = zoom, punch = golpe de zoom por bombo */
  cam: Array<{b: number; x: number; y: number; s: number; punch?: number}>;
  /** 0–1: se ven las copias del escalador una octava arriba y abajo */
  copies?: number;
  /** beats globales en que aparecen las copias (una por una desde el centro) */
  copiesAt?: number;
  /** 0–1: campana de volumen (las copias de las orillas se apagan) */
  bell?: number;
  /** centro de la campana en octavas sobre el nivel de la cámara (lo calcula el script para cuadrar con el audio) */
  bellAt?: number;
  /** etiquetas de frecuencia (Hz) junto a cada copia */
  freqs?: boolean;
  /** frecuencia del centro de la campana */
  freqC?: number;
  /** corchetes de octava (×2) */
  octave?: boolean;
  /** aros que señalan la copia que se apaga arriba y la que entra abajo */
  handoff?: boolean;
  /** oreja de papel a la izquierda */
  ear?: boolean;
  /** banderita de la cima que nunca se acerca */
  goal?: boolean;
  /** 0–1: drop (escalones encendidos y saltos) */
  drop?: number;
  /** título grande (letrero) que se escribe en el beat global `at`; `sub` = etiqueta chica abajo */
  title?: {text: string; at: number; sub?: string};
  /** texto de portada: renglones en cinta verde (los de `hi` en cinta violeta), centro en y */
  cover?: {lines: string[]; hi?: number[]; y?: number; size?: number};
}

export type Layer =
  | ShepardLayer
  | ClubLayer
  | BodyLayer
  | FloorLayer
  | BpmLayer
  | PulsesLayer
  | HeartLayer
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
  /** encabezado tipo reproductor (videos de música): título, BPM y los sonidos encendidos/tachados */
  player?: {
    title: string;
    kicker?: string;
    stems: Stem[];
    /** sonido que se tacha en esta escena y en qué segundo */
    cut?: {stem: Stem; at: number};
    /** sonido que regresa en esta escena (su etiqueta entra con un golpe) */
    add?: Stem;
    /** subida: los sonidos apagados se van llenando */
    build?: boolean;
    /** desplazamiento vertical del bloque (px), p. ej. para la portada */
    y?: number;
    /** solo las etiquetas de los sonidos, sin franja ni título (portada) */
    chipsOnly?: boolean;
    /** en vez de las etiquetas de sonidos: medidor del tempo entre estos BPM */
    meter?: {from: number; to: number};
  };
  /** texto de 2 renglones que aparece palabra por palabra en el beat (videos de música) */
  beatLines?: {
    lines: string[];
    /** palabras en color y negritas */
    hi?: string[];
    color?: string;
    /** segundo en que sale la primera palabra */
    at?: number;
    /** beats entre palabra y palabra (0.5 = corcheas) */
    step?: number;
    y?: number;
    /** riso: tira de papel crema, tinta azul y resaltado rosa. noche: cinta verde ácido, letra negra y resaltado violeta */
    style?: 'riso' | 'noche';
    /** segundo (de la escena) en que sale cada palabra, p. ej. de la voz; reemplaza `at`/`step` */
    times?: number[];
  };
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
  /** tempo de la música: sincroniza las capas `club`, el `player` y las `beatLines` */
  bpm?: number;
  /** mapa de tempo si la canción acelera: [{t: segundo, bpm}], en línea recta entre puntos */
  tempo?: Array<{t: number; bpm: number}>;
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
