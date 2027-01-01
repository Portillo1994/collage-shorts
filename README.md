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

## Actuación, planos, primer plano y luz (todos los estilos)

Muestrario: `videos/demo-actuacion.json`. Antes de renderizar: `python3 scripts/revisa-guion.py videos/<v>.json`
(encuadres de más de 3 s, personas en la misma pose, letreros que repiten el subtítulo, texto que caduca, voz o archivos que faltan).

- **Solo, sin escribir nada:** las personas cambian el peso de pierna, giran la cara y se inclinan hacia donde miran, toman impulso antes de cada pose y caen después; las de noche mueven los pies al caminar. Los suelos llevan surcos y piedras.
- **Poses neón** (`acts`): `reach` (estira el brazo), `clap`, `crossed`, `listen`, `startle` (brinca), `"back": true` (se da la vuelta).
- **Brazos de noche** (`poses`): `reach`, `open` (palma), `chin` (piensa), `chest` (mano al pecho); boca `worry`; `"back": true`.
- **Voltear:** `"side": "left" | "right" | "front"` en la persona o en una pose/acto: gira en tres cuartos, primero la cabeza (con cabello, orejas y sombrero) y luego el cuerpo. Quien camina voltea solo, y aun de frente la cabeza gira un poco hacia donde mira (`look`). Dos que platican van una `right` y otra `left`. Cómo funciona: `.claude/skills/collage-short/giro.md`.
- **Tocar:** pose `reach` + `"touch": [x, y]` o el id de una capa; la mano llega al punto si le alcanza el brazo (~185 px a escala 0.74).
- **Traer algo en la mano:** en el objeto, `"held": [{"by": "ella", "hand": "right", "from": 0, "to": 2.7}, {"by": "abuelo", "hand": "left", "from": 2.7}]`. Sirve con cualquier capa; varias entradas = se lo pasan. Utilería lista: `prop` `hoja` y `florecita`. Ejemplo: `scripts/nochebuena-v9.py`.
- **Planos:** `camera.shots`, ver `.claude/skills/collage-short/camara.md` (2b).
- **Primer plano:** `{"type": "front", "kind": "gente|plantas|piedras|barandal", "x": 540, "y": 1800, "w": 1500, "z": 30}`; con `gente`, `arms` y `beat`. Llena el tercio de abajo.
- **Luz de escena:** `"light": [{"t": 0, "dark": 0}, {"t": 2.1, "dur": 0.4, "dark": 0.7, "at": "abuelo", "r": 420, "color": "#ffb454", "flicker": true}]`: apaga el cuadro y deja un foco que sigue a la capa. El subtítulo no se apaga. No lo uses en escenas `disco`, que traen su luz.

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

**Volumen final:** `npm run render` ya lo deja en −14 LUFS con pico real < −1 dB (`scripts/volumen.mjs`; `--sin-volumen` lo evita y `node scripts/volumen.mjs out/x.mp4` arregla un MP4 suelto). A mano: mide con `ffmpeg -i out/<slug>.mp4 -af ebur128=peak=true -f null -` y lleva a ≈ −14 LUFS con pico real < −1 dB.
Si la ganancia sola no alcanza sin pasar −1 dB (la voz tiene picos altos), usa ganancia + un limitador solo de picos:
`ffmpeg -i out/<slug>.mp4 -c:v copy -af "aresample=192000,volume=<-14 − medido>dB,alimiter=limit=0.79:attack=1:release=40:level=0,aresample=48000" -c:a aac -b:a 192k out/<slug>-final.mp4`.
Nunca compresión: aplana la entonación.

**Zonas seguras (1080×1920):** arriba 220 px, abajo 400 px, y a la derecha 150 px entre y=720 y y=1520.
Nada importante ahí. Los subtítulos van en y≈1330; con subtítulos, pon las palabras grandes arriba de y≈1150.

### Estilo neon (ciencia y tecnología)

Ejemplo: `videos/apolo-celular.json`. Vectores planos dibujados en código (`src/components/Neon.tsx`), sin imágenes generadas:
negro azulado, naranja, azul eléctrico y lima, sombra de trama de puntos y objetos que nunca se quedan quietos.

- Fondo `{"type": "space", "glow": "#2b3dff", "glowY": 1000}` (estrellas + resplandor del color de la escena).
- Titular: `"captions": {"mode": "title", "y": 236, "size": 78}`; cada palabra aparece al sonar y `captionKeywords` va en naranja.
- Capas: `orb` (luna/planeta con cráteres), `lander`, `computer`, `rope` (cable que se teje entre anillos, `bits`), `phone`
  (`fill` lo llena), `counter` (cifra que sube, `from`/`to`/`dur`), `streaks` (líneas de velocidad), `impact` (destello, anillo y
  esquirlas; `flat` contra el suelo) y `brackets` (visor).
- `"move": {"to": [x, y], "at": 0, "dur": 2, "scale": 1.3, "ease": "out"}` funciona en cualquier capa.
#### Cámara: un solo mundo, sin cortes

Muestrario: `videos/demo-camara.json`. Las curvas (`src/lib/moves.ts`) salen de medir una referencia cuadro por cuadro (30 fps).

| Movimiento | JSON | Medida |
|---|---|---|
| Barrido a otro lugar | escena con `"transition": "travel-right\|left\|up\|down"` | 1450 px en 0.27–0.3 s de lado; 2300 px en 0.33 s abajo; 0.43 s arriba. Sin desenfoque |
| Clavado (zoom adentro) | `"transition": "zoom-in", "zoomAt": [x, y], "zoomFactor": 9` | ×14.5 en 0.93 s: entra rápido, tarda en asentarse |
| Alejarse (zoom afuera) | `"transition": "zoom-out", "zoomAt": [x, y]` | ×0.22 en 0.6 s: arranca lento y suelta |
| Gancho que se asienta | `camera.keys` `{"t": 0, "scale": 1.1}, {"t": 0.75, "scale": 1, "ease": "settle"}` | de ×1.09 a ×1 en 0.75 s, ya en movimiento desde el cuadro 0 |
| Acercamiento que acelera | `camera.keys` con `"ease": "creep"` | de 0.25 % a 1.7 % por cuadro en 1 s |
| Golpe de cámara | `"kicks": [{"at": 2.2, "shake": 14, "zoom": 0.04}]` | ±20–30 px alternando cada cuadro, decae en 0.8 s, zoom de 3 % que regresa |
| Recorrer la superficie | `orb` con `"turn": 20` | 20°/s que baja a 8°/s |

`zoomAt` es el punto de pantalla donde un mundo cabe dentro del otro: elígelo con sentido (la pantalla de la computadora, la Tierra a lo lejos).
En `zoom-in` es un punto de la escena anterior; en `zoom-out`, de la nueva. Tras un viaje los objetos van con `enter: "none"`: ya estaban ahí.

Animaciones: `enter: "snap"` (salta en 4 cuadros y se pasa un poco), `enter: "punch"` (cifra de 1.2 a 1), `exit: "expand"` (visor que se abre al irse),
`pulse` (latido), `lean` (se dobla desde la base) y las capas `bolt` (rayo: cae en 3 cuadros, parpadea, se apaga), `meter` (se llena por pasos de 0.2 s
con ícono y ×1…×N), `swirl` (partículas en órbita, `infall`) y `beam` (faro). `impact` ya trae su sacudida (`"kick": false` la quita).

- Para un objeto nuevo: dibújalo en SVG en `Neon.tsx` con filo blanco, dos o tres colores planos y `dotsPath()` como sombra.
- Pon `"grain": 0.05`.

#### Luz, profundidad y tamaño

- El sujeto ocupa 60–80 % del ancho y puede salirse de cuadro; el titular tiene su propia franja oscura, así que los objetos pueden pasar por detrás.
- `field` (`item`: `ring`, `chip`, `key`): objetos repetidos y apagados detrás; que sean del tema de la escena. Dale `exitAt` antes de un `zoom-out`.
- `halo`: mancha de puntos detrás del sujeto. `light`: luz que cae **sobre** lo de abajo (llama en el suelo, pantalla), con `flicker`.
- `counter` con `"text": "×?"` para plantear la incógnita que el video resuelve.

#### Cielo, calendario y barrio

Ejemplo: `videos/luna-navidad.json`, que se arma con `scripts/luna-navidad.py` (cada golpe va amarrado a una palabra; con los tiempos de la voz
en `videos/luna-navidad.words.json` se vuelve a armar solo). Dibujos en `src/components/Cielo.tsx`:

- `orbit`: óvalo exagerado con la Tierra en un foco; `from`/`to` en vueltas (0 = punto cercano) y `tilt` = hacia dónde queda ese punto. Corre más cerca de la Tierra.
- `calendar`: almanaque cuyas hojas vuelan de `from` a `to` en `dur` segundos (`top` = encabezado, `wait` = espera).
- `town`: azoteas con tinacos, ventanas y serie de luces (`y` = suelo, `tree` = dónde va el pino). `pinata`: siete picos, se mece.
- `outline`: círculo punteado para comparar tamaños reales. Sombreros nuevos de `who.hat`: `santa`, `tricorn`.

#### Personas

`{"type": "person", "x", "y", "h", "who": {…}, "pose", "face", "look", "acts": [{"at": 1.5, "pose": "cheer", "face": "grin"}]}`. Muestrario: `videos/demo-personas.json`.
Son muñecos cabezones propios (`src/components/Person.tsx`): respiran y parpadean solos. `y` es el centro; los pies quedan en `y + h/2`.

- `who`: `age` (kid, adult, old), `skin`, `hair` (short, side, curly, afro, long, bob, bun, braid, buzz, bald), `beard`, `glasses`, `outfit`
  (tee, sweater, shirt, labcoat, dress, spacesuit), `top`, `bottom`, `shoes`, `tie`, `hat` (cap, hardhat, helmet, tricorn, santa), `lashes`, `prop` (phone, flask, book, box).
- `pose`: idle, wave, point, point-up, think, cheer, shrug, worry, hold, hips. `face`: happy, grin, neutral, talk, surprised, worried, sad, angry.
- `walk`: camina (con `move`); un número dice hasta qué segundo.
- `{"type": "crowd", "count": 21, "rows": 3, "w": 1500, "h": 520}`: gente al azar, apagada al fondo; `vanishAt` la va desapareciendo.

#### Fiesta y música electrónica

Ejemplo: `videos/maccabi-house.json` (lo arma `scripts/maccabi-house.py`; la voz y la música las acomoda `scripts/maccabi-audio.py`). Capas en `src/components/Fiesta.tsx`.

- `"bpm": 122.04` en el video: luces, cabina, ciudades y baile laten con la música. Usa el BPM **medido** y recorta la pista para que el primer golpe caiga en 0. `"beatRests": [[48, 64]]` = tiempos sin bombo: nada pega.
- Personas y `crowd`: `"dance": "groove" | "jump" | "sway" | "shiver"`, con cambios en `"dances": [{"at", "dance"}]`. `"cold": true` = vaho. Vestuario nuevo: `hat: "beanie"`, `scarf`, `headphones`, `shades`; en `crowd`, `beanies: 0.4` = cuántos llevan gorro.
- Lugares: `stage` (`blocks` = una letra por cubo, `day`, `liftAt`), `booth`, `ground`, `pyramid`, `hacienda`, `skyline` (`telaviv`, `nyc`, `la`).
- Momentos: `dawn` (amanece desde el horizonte), `clock` (`from`/`to` en horas; 30 = 6 a. m.), `balloon`, `waves` (`warpAt` = se deforman), `confetti`, `cross`.

**El mundo es un disco** (`videos/day-zero-disco.json`, `scripts/day-zero-disco.py`, `src/components/Disco.tsx`): todo el video es UNA capa `disco`, un planeta-vinilo
con gente y casas en la orilla. Sus pistas (`tracks`) usan segundos del video y cada escena solo cambia `t0`, así que la toma no se corta: la cámara, el giro, la aguja,
las grietas, el volteo al lado B, el mapa, las manos y la selva cenital son claves `[segundo, valor, curva]`. `--sonido` vuelve a hacer el crujido y la caída de la aguja.

#### Sonido

`"sfxPack": "neon"`, `"music": "sfx/neon/cama.mp3"`: paquete propio, sintetizado con `scripts/sonido-neon.py` (sin licencias de terceros).
Los barridos, zooms, golpes, impactos, medidor, contador y motor suenan solos según el JSON; lo demás se pone con `hits`.
En la referencia la cama no se calla nunca y queda ~10 dB debajo de la voz.

#### Portada

`npm run portada -- videos/<v>.json` → `out/portadas/<v>.png`. En el JSON: `"cover": {"kicker", "strike", "lines", "scene", "at"}`.
Antetítulo en lima, dos renglones que se ajustan solos al ancho y un objeto grande. El titular dice el dato que sorprende, no repite la pregunta;
`strike` tacha la idea falsa. Todo el texto cae dentro del recorte 3:4 de la cuadrícula del perfil. `"watermark": {"src" | "text"}` pone la firma en el video.
Varias opciones: `"covers": {"clave": {…}}` saca una por clave (`npm run portada -- videos/<v>.json [clave …]`), una tras otra; no las corras en paralelo porque chocan en la caché.
Con ffmpeg también deja el recorte 3:4 (`-3x4.png`). En estilo cosmos usa `"style": "clean"` (letra del video, palabra amarilla encerrada) y `poster: true` en el fondo; ver `PORTADAS` en `scripts/vacio.py`.

**Selva, calendario maya y fin del mundo** (`src/components/Selva.tsx`, ejemplo `videos/day-zero.json`): `jungle` (`lights`, `day`, `dayAt`), `fronds` (hojas en primer plano), `sea`, `wheel` (rueda con números mayas, `turnAt`), `longcount` (cuenta larga que rueda de `from` a `to`), `meteors`, `tv` (noticiero inventado), `eyes` (todo negro con ojos que se abren). Además `dawn` con `tone: "doom" | "jungle"`, `clock` con `cycle` para vueltas de 24 horas y `crowd` con `kids: false`.

## Estilo cosmos (ciencia y tecnología)

Simulación 3D de partículas sobre negro, en una toma continua. Ejemplo: `videos/vacio.json`, armado por `scripts/vacio.py`.

- Fondo de la escena: `"bg": {"type": "cosmos", "sim": "galaxy|valley|atom|earth|shield|primes|lattice|blocks", "cam": [...], "ev": {...}}`. El dibujo está en `src/cosmos/`.
- **Cámara:** `cam` son claves `{t, az, el, dist, target}` y pasa suave por cada una. Con las mismas claves y distinto `t0`,
  varias escenas forman una sola toma; si la última clave es igual a la primera, el video se repite sin corte.
- **Momentos** (`ev`): galaxy `starOn`, `starOff`, `stop`, `wave`, `wave2`, `point`, `flare`, `blink`, `die`, `fast` · valley `build`, `almost`, `drop` · atom `break` · earth `hit`.
- **Burbuja** (galaxy): `bubble: [[tiempo, radio], …]` y `bubbleAt`. Las estrellas que toca se apagan en violeta.
- **Cifrado** (`videos/cifrado.json`, `scripts/cifrado.py`, dibujo en `src/cosmos/cifrado.ts`): sims `shield` (mensajes en un escudo que se arma, se agrieta y se abre), `primes` (29 × 43 puntos:
  se multiplican, se revuelven, prueban rectángulos y las ondas cuánticas los ordenan), `lattice` (red infinita con un secreto y el atajo de la IA) y `blocks` (red inmensa contra la de hoy).
  Un color por idea: dorado = secreto, azul = protección, violeta = IA, rojo = intento fallido.
- **Sonido:** `scripts/vacio-audio.py <video>` mezcla voz y ambiente; los acordes de cada video van en `scripts/<video>_ambiente.py`.
- **Etiquetas:** `labels` con `anchor` (un punto de la simulación) y posición fija `x`, `y`; la línea sigue al objeto. `shade: true` le pone sombra si el fondo está lleno.
- **Subtítulos:** `"captions": {"mode": "clean", "y": 345}`, arriba, con la palabra clave encerrada; `captionLines` corta las frases a mano y `captionKeywords` son las claves.
- Usa `"grain": 0`. Cada elemento es una simulación o esquema, no una imagen real: que el guion lo deje claro.

## «Códice de noche» (mitos, prehistoria y palabras del náhuatl)

Ejemplos: `videos/conejo-luna.json` (video) y `videos/reparto-noche.json` (lámina con todos los personajes).

- `person` y `town` existen en dos estilos: aquí `who` es un texto y `town` no lleva `w`; en el estilo neon `who` es un objeto y `town` lleva `w`.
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
