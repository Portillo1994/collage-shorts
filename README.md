# collage-shorts

Shorts verticales (1080×1920) estilo **collage de papel / Vox**, animados 100% en código con [Remotion](https://remotion.dev).
Cada video es un **JSON**: escenas, capas (papel rasgado, recortes de fotos, montañas, sol, estrella, pájaros, etiquetas),
palabras grandes animadas y transiciones. El motor lo convierte en MP4.

## Rápido

```bash
npm install
npm run studio                                  # editor visual en el navegador
npm run still  -- videos/volcanes.json 1.5 4    # cuadros sueltos para revisar (out/stills)
npm run still  -- videos/volcanes.json 4 --safe # igual, con las zonas que tapan TikTok/Reels/Shorts
npm run render -- videos/volcanes.json          # → out/volcanes.mp4
```

## Qué incluye

| Pieza | Archivo | Qué hace |
|---|---|---|
| Papel rasgado | `src/lib/torn.ts` | Bordes irregulares deterministas (misma semilla, mismo resultado) |
| Capas | `src/components/Layers.tsx` | `image` (sticker o rasgada, B/N), `paper`, `mountain` (con nieve y humo), `sun`, `starburst`, `birds`, `label` |
| Tracking | `src/components/Tracker.tsx` | Caja tipo After Effects con valor en vivo (`popo.sway -0.32°`) |
| Tipografía | `src/components/Words.tsx` | Palabras estampadas letra por letra, contorno, manuscrita que se escribe, palabra partida (`CLA … UDE`) |
| Efectos | `src/components/Effects.tsx` | Glitch RGB, papel que se rasga, barrido con blur, flash, barra de búsqueda que se escribe |
| Texturas | `src/components/Textures.tsx` | Grano animado, fibras de papel, periódico falso, halftone |
| Subtítulos | `src/components/Captions.tsx` | Palabra por palabra desde `narration`, con la palabra activa resaltada |
| Sonido | `src/components/Sfx.tsx` + `public/sfx` | Efectos automáticos: papel rasgado, whoosh, golpe en palabras, pop, glitch (hechos con ffmpeg) |
| Expediente | `src/components/Expediente.tsx` | `photo` (foto sepia con cinta/chincheta, o recorte con borde blanco), `note` (ficha de máquina de escribir con palomitas), `doc` (crónica con cita subrayada), `map`, `string` (hilo rojo), `nails`, fondo `desk` |
| Recortes | `src/components/Clipping.tsx` | `clipping`: recorte de periódico o libro con bordes de tijera, papel envejecido (doblez, manchas), letra de imprenta (IM Fell, Old Standard), texto en columnas, cita subrayada y círculo de plumón rojo |
| Códice de noche | `src/components/Noche.tsx` + `src/lib/reparto.ts` | Estilo nocturno: `person` (reparto por época), `moon`, `town`, `stars` (mito punteado), `glow` (códice encendido), fondo `night` |
| Zonas seguras | `src/components/SafeZone.tsx` | Guía de lo que tapan los botones y la descripción de la app |

Las fuentes (Unbounded, Caveat, IBM Plex Mono, DM Serif Display, Inter, Playfair Display, Courier Prime; licencia OFL) van en `public/fonts`: el render no necesita internet.

## Esquema del JSON

Coordenadas en px sobre 1080×1920, `x`/`y` = **centro** del elemento. Tiempos en **segundos** desde el inicio de la escena.
Tipos completos en `src/types.ts`.

```jsonc
{
  "title": "Mi short",
  "voiceover": "audio/voz.mp3",      // opcional, en /public
  "music": "audio/musica.mp3",       // opcional
  "scenes": [
    {
      "id": "gancho",
      "duration": 2.8,
      "bg": {"type": "sky", "top": "#2f6fc4", "bottom": "#a9cdf0"},   // o paper / newsprint
      "transition": "tear",            // tear | whip | rgb | cut
      "camera": {"from": {"scale": 1}, "to": {"scale": 1.08, "y": -20}},
      "rgbAt": [1.3],
      "layers": [
        {"type": "image", "src": "assets/catedral.png", "x": 540, "y": 1000, "w": 800, "sticker": true,
         "enter": "rise", "sway": 1, "tracker": {"label": "catedral.rotate"}},
        {"type": "paper", "x": 540, "y": 1790, "w": 1300, "h": 560, "color": "#e9e0cc", "tornSides": ["top"], "parallax": 1.3}
      ],
      "words": [
        {"text": "EDITORES", "at": 0.5, "until": 1.2, "y": 1500, "size": 150},
        {"text": "hecho a mano", "at": 1.3, "y": 400, "style": "script", "color": "#b8452a"}
      ]
    }
  ]
}
```

Entradas (`enter`): `pop`, `drop`, `rise`, `slide-up|down|left|right`, `glide-up|down|left|right` (estilo Vox: entra suave desde fuera de cuadro y se asienta), `fade`, `settle` (cae sobre la mesa), `land` (ya en cuadro desde el frame 0, para abrir escena), `stamp` (sello), `none`.
**Transición Vox (recomendada):** `"transition": "push-left"` (o `up|down|right`) en la escena nueva: los papeles de la anterior salen empujados
hacia ese lado mientras el documento principal entra con `"enter": "glide-left"` desde el otro, sobre la misma mesa y sin cuadros vacíos.
Varía el ritmo: `"pushFrames": 8` + `"enterDur": 10` en la capa = transición rápida (en un golpe de la voz); 17/21 = lenta (ubicar, cerrar).
Para un primer cuadro con movimiento: `"enter": "glide-up", "enterFrom": 0.72, "enterDur": 10` (ya está casi en cuadro en el frame 0).
Cámara con varios puntos: `"camera": {"keys": [{"t": 0, "scale": 1.1, "focus": [540, 960]}, {"t": 0.8, "scale": 2.6, "focus": [503, 914]}]}`.
`focus` = punto del lienzo que queda al centro: acércate 2–3× al dato que dice la voz hasta que se lea en el teléfono.
Fondo de expediente oscuro (recomendado): `"bg": {"type": "desk", "tone": "dark", "folder": false}` (madera con luz de lámpara).
**Control de cámara:** `"camera": {"start": {…}, "moves": [{"move": "push-in", "at": 0.2, "amount": 1.5, "to": "abuelo"}]}` con movimientos por nombre
(avance, retroceso, lateral, grúa, órbita, vértigo, seguimiento, enfoque, zoom de golpe, barrido, temblor) y `"depth"` por capa para profundidad real.
Guía completa: `.claude/skills/collage-short/camara.md`; muestra: `videos/camara-demo.json`.
`parallax` > 1 = primer plano (se mueve más con la cámara), < 1 = fondo.
**Profundidad de campo:** con zoom > 1.3 lo que queda lejos del `focus` y el escritorio se desenfocan solos (`"dof": false` en una capa para que nunca se desenfoque, p. ej. etiquetas).
**Cámara en mano:** `"handheld": 1` por escena (deriva lenta de pocos px; 0 = fija). En el escritorio oscuro flota **polvo** en la luz de la lámpara (`"dust": false` lo quita).
Recorte con ilustración impresa: `{"type": "clipping", "art": {"kind": "ship", "fire": true}, …}` dibuja el barco como grabado con trama y segunda tinta.
Úsalo solo para «la versión popular» y rotúlalo como ilustración: **nunca** como si fuera un documento de época.
Carpeta de la serie: `{"type": "folder", "w": 900, "h": 980, "label": "EXPEDIENTE Nº 01", "sub": "Las naves de Cortés", "stamp": "CASO CERRADO"}`.

## Voz, subtítulos y sonido (Shorts / Reels / TikTok)

- Pon un audio por escena en `public/audio/` y escríbelo en `"voice"`. **Si la escena no trae `duration`, dura exactamente lo que su voz** (+ `voicePad`, 0.35 s por defecto).
- `"narration"` es el texto de esa escena; con `"captions": true` en el video salen subtítulos palabra por palabra.
  Si tu TTS o Whisper te da tiempos por palabra, ponlos en `"captionWords"` y quedan exactos; si no, se reparten solos.
- `"music"` va en loop debajo; baja sola a 0.12 cuando hay voz. `"musicKeys": [{"t": 25.45, "v": 1.2}, {"t": 25.65, "v": 0}, …]` automatiza su volumen
  (multiplicador por segundo del video): úsalo para que suba hacia el clímax y baje un poco (≈0.7, no a cero) bajo la frase clave.
- Golpes puestos a mano por escena: `"hits": [{"at": 2.06, "file": "hit"}, {"at": 0.01, "file": "riser", "vol": 0.8}]` (archivos del `sfxPack`).
  El `riser` del ejemplo tiene su clímax a los 2.05 s: colócalo en golpe − 2.05.
- Los efectos de sonido son automáticos (`"sfx": false` para quitarlos, `"sfxVolume"` para ajustarlos).
- **Foley real (recomendado):** `"sfxPack": "<carpeta>"` usa `public/sfx/<carpeta>/` con `stamp`, `drop`, `pencil`, `typewriter`,
  `rip`, `swish`, `nails`, `fire` y los ambientes que pidas por escena (`"ambience": "waves"`). Suena solo lo que importa
  (sellos, palomitas, papeles que caen, transiciones; nada en cada palabra) y hay fuego bajito donde hay barcos en llamas.
  Bájalos de Epidemic Sound con Higgsfield (`search_sound_effects` → `download_sound_effect`, una descarga por video) y
  nivélalos **debajo de la voz**: impactos con pico −15 a −24 dBFS, texturas a −40 LUFS, ambientes a −45 LUFS
  (la voz entra a ≈ −27 LUFS). No se suben a git; los IDs quedan en `public/sfx/<carpeta>.sonidos.json`.

### Una sola toma de voz (recomendado para Historia de México)

Ejemplo completo: `videos/naves-cortes.json`, armado por `scripts/naves-cortes.py` desde los tiempos de Whisper.

1. Genera **una toma con todo el texto** (no frase por frase) y guárdala en `public/audio/<slug>.mp3`; ponla en `"voiceover"`.
2. Transcribe con faster-whisper (`word_timestamps`) y corrige la ortografía de los nombres.
   Acorta los silencios con `python3 scripts/recortar-pausas.py <voz.mp3> <words.json> <salida.mp3> <salida.json> --pausa 0.26 --largas 6.2:0.5`
   (deja más larga solo la pausa dramática; reajusta los tiempos por palabra).
3. Corta las escenas al inicio de cada frase (−0.2 s) con `"duration"` y pon sus palabras en `"captionWords"` (tiempos relativos a la escena).
4. `"captions": {"mode": "phrase", "y": 400}`: frase completa arriba en tira de papel, cada palabra se enciende al sonar;
   `"captionKeywords"` por escena van en terracota con un círculo a mano.

### Versión documental: tomas cortas y palabras dentro de la imagen

Ejemplo: `videos/naves-cortes-doc.json`, armado por `scripts/naves-cortes-doc.py` (misma voz que `naves-cortes`).

- **Tomas de 1–2 s:** cada idea se parte en varias escenas con `transition: "cut"`; el mismo documento se repite con
  `enter: "none"` y otro encuadre (lejos → nombre → cara). Solo la primera toma de cada idea entra con `push-<lado>`.
- **Láminas a pantalla completa** (capa `plate`, `src`, `w`, `h`): detalle de un grabado recortado y entonado con
  `python3 scripts/lamina.py <escaneo> public/assets/<video>/lamina-x.jpg --caja u0 v0 u1 v1` (`--color` para mapas).
  Hazla un poco más grande que el lienzo (≈1130×2010) y deja la cámara en ≥ 1.04 para que el pulso de mano no enseñe orillas.
- **Palabras en la imagen:** `"captions": {"mode": "words", "size": 115}`; de 1 a 3 palabras a la vez, cursiva, cada palabra
  aparece al sonar y las de `captionKeywords` van en ocre. Colócalas por toma con `"captionAt": [x, y]` donde no tapen el dato
  (`"captionStyle": "box"` = caja negra).
- **Trazos a mano** (capa `scribble`, `points` absolutos, `at`, `dur`, `color`, `width`): subrayar o tachar una frase al sonar.

**Volumen final:** mide con `ffmpeg -i out/<slug>.mp4 -af ebur128=peak=true -f null -` y lleva a ≈ −14 LUFS con pico real < −1 dB.
Si la ganancia sola no alcanza sin pasar −1 dB (la voz tiene picos altos), usa ganancia + un limitador solo de picos:
`ffmpeg -i out/<slug>.mp4 -c:v copy -af "aresample=192000,volume=<-14 − medido>dB,alimiter=limit=0.79:attack=1:release=40:level=0,aresample=48000" -c:a aac -b:a 192k out/<slug>-final.mp4`.
Nunca compresión: aplana la entonación.

**Zonas seguras (1080×1920):** arriba 220 px, abajo 400 px, y a la derecha 150 px entre y=720 y y=1520.
Nada importante ahí. Los subtítulos van en y≈1330; con subtítulos, pon las palabras grandes arriba de y≈1150.

## «Códice de noche» (mitos, prehistoria y palabras del náhuatl)

Ejemplos: `videos/conejo-luna.json` (video) y `videos/reparto-noche.json` (lámina con todos los personajes).

- **Personas:** `{"type": "person", "who": "mexica-ella", "x": 270, "y": 1640, "poses": [{"t": 0.45, "armR": "up", "look": [0.7, -0.8]}], "talk": [[0.2, 2.6]]}`.
  `y` son los **pies**. `who`: `prehistoria`, `mexica-ella`, `mexica-el`, `mexica-mayor`, `fraile`, `virreinato-ella`, `revolucion-ella`, `revolucion-el`, `hoy`, `hoy-ella`.
  `kid: true` lo hace niño; parpadean, respiran y mueven la boca solos.
- **Regla de línea:** continua = lo que está documentado; punteada (`stars`) = lo que cuenta el mito o se supone.
- La luz sale de algo de la época (Luna, fogón, códice). Máximo dos colores vivos por escena, sin rosa ni cian de synthwave.
- Subtítulos: `"captions": {"mode": "phrase", "theme": "noche", "y": 335}`.
- **Relato en una toma:** pon los lugares uno junto a otro en el mismo mundo y lleva la cámara (`pan` + `truck`); `town` con `x` da otro barrio.
- **Dios de estrellas** (`god`): toma (`takeAt`), carga y lanza (`throwAt`) al conejo hasta `to` (`hitAt`, ~0.28 s después). Deja aire entre la mano y el blanco.
- **Sol y Luna con cara:** `face` (mirada y boca por tiempo), `pulse` (resplandece), `hitAt` (golpe: se aplasta, le duele y el conejo se vuelve la marca), `dimAt` (pierde brillo) y `markGlow` (enciende la marca).
- **Pieza real viva** (`glow`): `sweep` pasa una luz por el contorno y `flash` enciende una figura, sin mover la cámara. `town.lights` baja las puertas cuando la acción está en el cielo.
- **Cielo por momento:** `mood` en el fondo `night` cambia colores y estrellas; `opacity: [{t, v}]` en cualquier capa la aparece o la quita.
- **Señalar:** brazo `"point"` (índice y pulgar) o `"pointHigh"` (niños, algo alto). `"up"` es solo para saludar o pedir la palabra.
- **Cambio de escena:** `"transition": "fade"` con `pushFrames` 16–18 y la misma forma encimada en las dos escenas (Luna → códice → Luna).
- **Palabra que se abre** (`roots`): `parts` con su glosa y segundo (`at`), `splitAt` la separa. Glosa `"¿?"` si el origen se discute.
- **Nochebuena** (`flower`): `green` (rojo ↔ verde, avanza por cada hoja), `spread` (se separan), `wilt` (se marchita), `center` (se abren las flores), `pulse` (latido).
- **Utilería** (`prop`): `maceta`, `tallo`, `arbusto`, `ventana`, `mesa`, `libro` (`drawAt`, `tintAt`), `vela`, `destello` (las luces de la `ventana` pintando lo que está delante), `iglesia`, `campo` (`red`). Ejemplo: `videos/nochebuena.json`, generado por `scripts/nochebuena.py`.
- **Luz con origen:** decide de dónde viene y dilo en cada `person` y `prop`: `"light": "right", "glow": "#ffb454"` (la sombra de puntos cae al lado contrario y el color baña la pieza).
  La `vela` solo ilumina la mesa; su resplandor en la pared es otro `prop` `luz` en la misma x/y con `z` menor que la gente, para no lavarles la cara.
  `town` con `"parts": ["pools"]` pone la luz de las puertas en el suelo (la misma `depth` en `houses`, `ground` y `pools`, o se despega de las puertas); `"floor": "#2c2152"` da un suelo con surcos y piedras.
- **Lugar reconocible:** `celda` = cuarto de piedra con vigas y ventana (sin estrellas: `"stars": 0` en el fondo); `mesa` trae pared y piso, con las patas apoyadas 440 px abajo: la gente se para de ahí hacia abajo.
  `town` con `"era": "hoy"` dibuja casas actuales (tinacos, cables); no uses las mexicas para el presente. `plants` llena un suelo vacío.
- No mezcles épocas ni culturas en una escena. Para calcar una pieza real mira `scripts/calca-borgia.py`.

## Escaneos reales (dominio público)

Para historia usa las fuentes reales en vez de inventarlas: portadas de crónicas, códices, grabados antiguos
(Wikimedia Commons, Hemeroteca Nacional Digital de México). **No inventes periódicos con fecha y nombre que parezcan reales.**

1. Baja de Commons la miniatura estándar (`.../thumb/.../1920px-<archivo>`, o `1280px-`): el original completo da 429.
2. `python3 scripts/prensa.py escaneo.jpg public/assets/<video>/nombre.jpg` (grabados) o `--trama` (fotos, trama de puntos).
3. Úsalo en una capa `clipping` (`src`, `credit` con la fuente, `circle` para marcar el dato) y anota la fuente en
   `public/assets/<video>/FUENTES.md`.

## Imágenes recortadas

1. Genera la imagen (Higgsfield, vidIQ) o usa una foto de dominio público.
2. Quítale el fondo (Higgsfield `remove_background`, o `rembg` local) → PNG transparente.
3. Guárdala en `public/assets/` y úsala con `"sticker": true` (borde blanco) o `"torn": true` (foto rectangular rasgada).

## Con Claude

Este repo trae la skill `.claude/skills/collage-short`: pídele a Claude *"haz un collage short de la leyenda de X"*
y sigue el flujo guion → JSON → imágenes → cuadros de prueba → render.
