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

### Música electrónica, todo en código: `videos/solomun.json`

Armado por `scripts/solomun.py`. Sin fotos del artista: tornamesa, claqueta, reloj, ecualizador y mapas reales dibujados en código.

- **Piezas nuevas** (`src/components/Dj.tsx`): `vinyl` (disco que gira; `deck: true` = tornamesa con brazo, `armUpAt` frena el
  disco y levanta el brazo, `armDownAt` + `stopped` lo arranca), `clapper` (claqueta que cierra en `clapAt`), `clock` (corre de
  `from` a `to` horas desde `runAt` y pinta el tiempo), `eq` (barras al ritmo de `bpm`) y `geomap` (`region` europa|mexico,
  `highlight` con códigos ISO, `pins` en lon/lat, `route` que se dibuja). Para apuntar cámara y sellos a un alfiler usa `P(mapa, lon, lat)`
  de `scripts/solomun.py` (misma proyección). Los contornos salen de Natural Earth: `scripts/geo-recortes.py` (instrucciones dentro).
- **Tiempos sin Whisper** (si Hugging Face no está disponible): `python3 scripts/alinear-por-pausas.py voz.mp3 videos/<slug>.guion.txt
  salida.json`, con un renglón del guion por tramo de voz entre pausas; luego `recortar-pausas.py` como siempre.
- **Efectos** (y una base deep house que ya no se usa en el video): `python3 scripts/solomun-audio.py --dur <duración>` escribe la base (122 BPM, entra filtrada,
  baja sin cortar en la frase clave) y el paquete `public/sfx/solomun/` (swish, stamp, hit, riser, scratch, needle, drop, pencil).
  `public/sfx/*/` no se sube: vuelve a correr el script en cada máquina antes de renderizar.

### Estilo electrónica: «flyer de rave» (música electrónica)

El collage tipo Vox, pero con la estética propia del género: los flyers fotocopiados e impresos en risografía de las fiestas.
Ejemplo: `videos/solomun.json` (todo el estilo vive en las constantes de arriba de `scripts/solomun.py`).

- **Fondo `{"type": "club", "bpm": 122}`** (`src/components/Club.tsx`): noche profunda, neblina de color que respira con el pulso,
  láseres que barren despacio, trama de semitono y recortes de flyer en las orillas. Nunca el escritorio de madera.
- **Tres tintas, no más:** rosa fluorescente `#ff3d8b` (sellos, rutas, alfileres, discos), ácido `#e6ff3a` (palabras grandes,
  país resaltado, marcatextos) y azul `#2f6bff` (solo para un objeto especial, p. ej. el disco del sello). Papel fotocopia
  `#f3f2ee`, gris `#cfcdc6` y negro `#111014`.
- **Letra:** golpes en Unbounded; datos (fechas, lugares) en etiquetas de máquina de escribir; subtítulos con
  `"captions": {"mode": "phrase", "look": "club", "highlight": "#e6ff3a"}` (cinta blanca, sans negra, marcatextos ácido en la palabra clave).
- **Objetos del género, dibujados:** tornamesa (`vinyl` + `deck`), disco suelto, ecualizador (`eq`), reloj de duración del set (`clock`),
  mapa de gira (`geomap` con `land`, `sea`, `hlColor`, `routeColor`). Nombres de clubes y sellos como texto plano, **nunca su logo**.
  Para invitar a un evento, la pulsera de tela (`wristband`, con `text` y `closeAt`: el broche se aprieta en esa palabra).
- **Primer cuadro = portada:** la pregunta del gancho ya completa en el cuadro 0 (palabras con `"at": -1`) y la misma
  tornamesa en el último cuadro, en la misma posición, para que el video haga loop.
- **El «drop»:** en el dato más fuerte, golpe de cámara (acercamiento de ~0.1 s) + `"heatAt"` en el fondo `club`
  (la neblina se calienta a rosa en medio segundo y se queda así). Uno o dos por video, no más.
- **Zooms a pantalla completa:** la cámara entra a un objeto hasta llenar la pantalla (etiqueta del disco ≈ escala 10, reloj ≈ 2)
  y la escena siguiente arranca igual de cerca y se aleja (`transition: "cut"`): un corte invisible. Mantén el mismo `focus` en los dos
  puntos del zoom para que el objeto no se salga de cuadro; el motor agrega desenfoque de movimiento cuando la cámara acelera.
- **El cierre de la noche:** `"dawnAt"` en el fondo `club` apaga los láseres y sale el sol detrás del club vacío.
- **Una idea por escena** y no repitas el mismo objeto más de 3–4 veces: alterna tornamesa, mapas, reloj, pulsera.
- **Sin destellos ni estrobos** (más de 3 por segundo puede provocar crisis en personas fotosensibles): la luz solo respira.
- **Sin música en el render:** la canción se pone al publicar desde la biblioteca de la app (TikTok, Reels, Shorts), que sí tiene
  licencia para temas del artista. Así el video entra a la página del sonido y puedes cambiar la canción en cada red.
  Déjala unos 15–20 dB debajo de la voz y haz que el drop caiga en el golpe más fuerte del video.

**Volumen final:** mide con `ffmpeg -i out/<slug>.mp4 -af ebur128=peak=true -f null -` y lleva a ≈ −14 LUFS con pico real < −1 dB.
Si la ganancia sola no alcanza sin pasar −1 dB (la voz tiene picos altos), usa ganancia + un limitador solo de picos:
`ffmpeg -i out/<slug>.mp4 -c:v copy -af "aresample=192000,volume=<-14 − medido>dB,alimiter=limit=0.79:attack=1:release=40:level=0,aresample=48000" -c:a aac -b:a 192k out/<slug>-final.mp4`.
Nunca compresión: aplana la entonación.

**Zonas seguras (1080×1920):** arriba 220 px, abajo 400 px, y a la derecha 150 px entre y=720 y y=1520.
Nada importante ahí. Los subtítulos van en y≈1330; con subtítulos, pon las palabras grandes arriba de y≈1150.

### Estilo «estatuas en el club»: `videos/historia-djs.json`

Póster collage con estatuas de mármol sobre papel negro (historia de los DJs). Se genera con `python3 scripts/historia-djs.py`.

- **Piezas recortadas con IA:** `public/assets/historia-djs/*.png`, hechas en Higgsfield (gpt_image_2_6) con `background: transparent`,
  así salen ya recortadas (sin quitar fondo). Prompt base: «classical marble … black and white, subtle halftone print dots,
  isolated cut-out object on transparent background, no text, no logo». Busto y estatua en 2k; el resto en 1k.
- **Fondo `gallery`:** papel negro con grano, letra a mano casi invisible, retícula de puntos, líneas de mira y un halo violeta que respira.
- **Palabras:** `style: "chrome"` (metal líquido con brillo que corre) y `style: "gothic"` (UnifrakturMaguntia, local en `public/fonts`).
  `tremble` hace temblar una palabra (SCRATCH) y `fallAt` la suelta para que caiga (WARE·HOUSE).
- **Movimiento por pieza:** `spin` (°/s), `float` (px), `flipX` y `move: [{t, dx, dy, rot, scale}]` para recorridos
  (el jinete que cabalga, la mano que baja y frena el disco, el vinilo que entra a la laptop).
- **Capas nuevas:** `timeline` (marcas que aparecen), `ring` (anillo de mira con halo) y `code` (pantalla con código que sube).
- Un solo acento violeta (`#8b5cff`, lila `#b9a3ff` en subtítulos); sin estrobos; zooms a pantalla completa entre escenas
  (dentro del disco, a la cara de la estatua) y cierre en el mismo encuadre de la portada.
- Película vieja entrecortada: `"oldFilm": {"step": 2, "weave": 3, "flicker": 0.07}` (en el video). La imagen avanza a 15 cps,
  el cuadro baila, el brillo parpadea suave (sin estrobo) y hay rayas y polvo; los subtítulos quedan quietos encima.
- Música: techno original a 128 BPM hecho en código (`python3 scripts/historia-djs-musica.py` → `public/audio/historia-djs-musica.mp3`),
  con la forma del guion (ácido desde Grasso, break en 2001, regreso en «Hoy…»), a −36 LUFS y con hueco de 1.8–3.5 kHz para la voz.
- Voz: `alinear-por-pausas.py` → `recortar-pausas.py --pausa 0.24` → `ffmpeg -af atempo=1.1` (y los tiempos de palabras ÷ 1.1).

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
