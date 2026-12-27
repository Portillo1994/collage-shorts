---
name: collage-short
description: Crea un Short/Reel/TikTok vertical de 30–60 s estilo collage de papel (tipo Vox) en este repo, del guion al MP4. Escribe el JSON de escenas en videos/, consigue imágenes recortadas si hacen falta, revisa cuadros y renderiza. Úsalo cuando pidan un "collage short", "estilo Vox" o un video nuevo con este motor.
---

# Collage short

Antes de elegir estilo, mira a qué canal va el video: [canales.md](canales.md).

## 1. Guion (antes de tocar código)
- Gancho en los primeros 1.5 s: pregunta en segunda persona o dato chocante.
- Duración objetivo 35–45 s (máx. 60). 8–12 escenas de 3–5 s, **una frase de narración por escena**.
- Una idea por escena; **2–3 palabras grandes** por escena (no frases largas): refuerzan, no repiten, la narración.
- Cierre con pregunta o "parte 2" para comentarios.
- Narración a ~2.5 palabras/s. Pon el texto de cada escena en `"narration"`.
- Si la skill `shorts-1-guion` está disponible, úsala para investigar y escribir el guion.

## 2. Dirección visual por escena
Para cada escena decide: fondo (`sky`, `paper`, `newsprint`), 1 sujeto principal grande,
2–4 elementos de apoyo (sol, estrella, pájaros, tiras de papel), palabras y transición.
Reglas del estilo:
- Paleta corta: tinta `#1f1c18`, papel `#e9e0cc`/`#efe6d2`, mostaza `#c99a2e`, cielo `#2f6fc4`, acento `#e8643c`.
- Siempre algo en primer plano (tira de papel rasgado con `parallax` > 1) y algo al fondo (`parallax` < 1).
- Alterna transiciones: `tear` → `whip` → `tear`…; glitch `rgbAt` solo en golpes de texto.
- Usa `tracker` en 1–2 objetos por escena como máximo.
- Palabras: `extended` para golpes, `script` para matices, `outline` para contraste. Tamaño 100–210.
- **Zonas seguras**: nada importante arriba de y=220, abajo de y=1520, ni a la derecha de x=930 entre y=720 y 1520.
- Con subtítulos (`"captions": true`, salen en y≈1330), las palabras grandes van arriba de y≈1150.

- **Cámara:** elige un movimiento con motivo para cada escena siguiendo [camara.md](camara.md) (planos con `depth` + `moves`).

- **Actuación** (README, "Actuación, planos, primer plano y luz"): quien aparece hace algo con el objeto o con otro personaje, no solo señala; cambia de pose o reacciona al menos cada 3 s. Quien platica voltea hacia el otro (`side`, ver [giro.md](giro.md)), y el objeto del tema pasa por sus manos (`held`, `touch`).
- **Planos:** mínimo 3 tamaños por video con `camera.shots` y uno de espaldas o sobre el hombro. Ninguno pasa de 3 s.
- **Tercio de abajo:** suelo con textura o una capa `front`. **Luz:** en el golpe de la historia, `light` apaga el cuadro y deja el foco en quien importa.
- Un texto a la vez: el letrero da un dato nuevo, no repite el subtítulo.

## 3. Imágenes (solo si el tema lo pide)
- Pregunta antes de gastar créditos. Muestra el costo (Higgsfield `estimate_image_cost`).
- Prompt de imagen: "isolated [sujeto], vintage photograph, high contrast, plain white background, full object visible".
- Quita el fondo (`remove_background`), descarga el PNG a `public/assets/<nombre>.png`.
- Usa `"sticker": true` para recortes; `"torn": true` para fotos rectangulares; `"bw": true` para look fotocopia.
- Fotos reales: solo dominio público o propias. Nada de marcas o logos de terceros.

## 4. Voz y música
- Pregunta antes de gastar créditos (vidIQ `vidiq_voiceover_generate`, Higgsfield `generate_audio`) y muestra el precio.
- Genera **un audio por escena** (`public/audio/<slug>-<n>.mp3`) y ponlo en `"voice"`; quita `"duration"` de esas escenas
  para que duren lo que su voz. Si la herramienta da tiempos por palabra, ponlos en `"captionWords"`.
- Activa `"captions": true`. Música opcional en `"music"` (sin derechos o generada).
- Efectos: no uses los sintéticos (suenan genéricos). Arma un `sfxPack` con foley real de Epidemic Sound (Higgsfield
  `search_sound_effects` → `download_sound_effect`, una descarga por video), nivelado debajo de la voz (ver README) y
  guarda los IDs en `public/sfx/<slug>.sonidos.json`. Ambiente por escena con `"ambience"`. Mide: efectos ≈ 20 dB bajo la voz.

### Historia de México / estilo expediente (una sola toma)
- Voz «Jorge» (Higgsfield `generate_audio`, `elevenlabs_v4`, `voice_id f3097370-6b7c-4318-ba00-ac2ec97d9548`, `voice_type element`,
  `stability 0.45`), **una sola toma** con todo el texto, abriendo con `[calm, curious documentary narrator, steady pace]`;
  MAYÚSCULAS en máx. una palabra por frase y números escritos con letra. Verifica con faster-whisper y guarda los tiempos.
- Si el video ya estaba animado sin voz, no lo rehagas: `scripts/nochebuena.py` («voz») estira los tiempos de cada escena
  con `RELOJ` (pares segundo del guion → segundo de la voz). Revisa cuadros en cada palabra clave antes del render.
- Música de ElevenLabs: pide ritmo continuo desde el primer compás («sin pausas, sin acordes largos»). Un prompt por secciones
  («0–6 s…, 6–16 s…») salió con huecos casi mudos. Mide el nivel segundo a segundo antes de usarla.
- Copia `scripts/naves-cortes.py`: escenas cortadas al inicio de cada frase, `captionWords` de Whisper, `captions.mode: "phrase"`.
- Piezas: fondo `desk`, `photo` (arte dibujado `ship|brigantine|silhouette`, sin imágenes generadas), `note` con `checks`,
  `doc` con cita subrayada, `map` con pin y ruta, `string` (hilo rojo, coordenadas absolutas), `nails`, sellos `label` + `enter: "stamp"`.
- Evidencia real: portadas, códices y grabados de dominio público como `clipping` (README, "Escaneos reales"),
  con `credit` y un `circle` de plumón sobre el dato que dice la voz. Nunca periódicos inventados que parezcan reales.
- Gancho tipo Vox (título en cuadro desde el frame 0, cámara 1.2 → 1 en 0.7 s) y cierre que regresa a la imagen del inicio (loop).
- Palabras grandes entre y≈600 y 1450; los subtítulos ocupan y≈300–500.
- Reglas de producción (revisión de productor):
  - Movimiento Vox, mesa continua: cada escena entra con `transition: "push-<lado>"` y su documento principal con `enter: "glide-<lado>"`
    en `at: 0` (alterna los lados); notas con `glide-up`, recortes extra con `glide-left|right`. No hay cuadros vacíos porque
    los papeles anteriores siguen en cuadro mientras salen.
  - Ritmo variado: transiciones rápidas (`pushFrames` 8, `enterDur` 10) en los golpes de la narración y lentas (17/21)
    al ubicar o cerrar; un **corte seco** (`cut`, otra escena con encuadre más cerrado) justo en la frase clave.
  - Primer cuadro con movimiento: el documento del gancho entra con `glide-up`, `enterFrom: 0.72`, `enterDur: 10` y la cámara de 1.55 a 1.3.
  - Notas de máquina grandes (las de `note` ya van 30 % más grandes): máx. ~26 caracteres por línea con `w` 800.
  - Fondo oscuro (`desk` con `tone: "dark"`) para que los papeles resalten; nada de beige sobre beige.
  - Acércate 2–3× con `focus` al dato que nombra la voz (nombre, fecha, pie de grabado) y dibuja el `circle` ya acercado.
  - Un cambio visual cada 1.5–2 s (acercamiento, otro papel, círculo, sello).
  - Cama musical baja (≈ −45 LUFS, EQ con hueco en 2.5 kHz) en `music` con `musicVolume: 1`.
  - Música con estructura (`musicKeys`): sube poco a poco y **baja suave (≈ −3 dB, nunca a cero)** bajo la frase clave;
    un silencio total se oye como error de edición;
    `riser` que termina en el sello del gancho y otro antes de «Caso cerrado», con `hit` en ambos (`hits` por escena).
  - Gancho: imagen **real** del protagonista (grabado o retrato de dominio público) + nota con la frase popular + sello MITO
    en la palabra clave, y una frase de testigo («un soldado que estaba ahí escribió otra cosa»).
    Nada de dibujos hechos en código en el gancho (al canal no le gustan); la escena que desmiente regresa a esa misma nota con FALSO.
  - Evidencia real en **todas** las escenas; coloca cada escaneo con `clip()` de `scripts/naves-cortes.py` y apunta cámara,
    círculos y etiquetas con `pt(u, v)` (fracciones del escaneo), no a ojo.
  - `handheld: 1` en todas las escenas; la profundidad de campo y el polvo salen solos en el escritorio oscuro.
  - Acorta pausas con `scripts/recortar-pausas.py` (≈0.26 s) y deja 2–3 pausas dramáticas un poco más largas.
  - Identidad de serie: etiqueta «EXPEDIENTE Nº XX» en el gancho y carpeta `folder` con CASO CERRADO al final.
    **Sin avance del siguiente capítulo** (preferencia del canal): el video termina en «Caso cerrado».
  - Variante documental (más cortes, como los reels de archivo): parte cada idea en tomas de 1–2 s con cortes secos,
    mete 3–5 láminas `plate` a pantalla completa y usa `captions.mode: "words"` con `captionAt` por toma, más `scribble`
    para subrayar/tachar. Plantilla: `scripts/naves-cortes-doc.py` (README, "Versión documental").

### Ciencia y tecnología / estilo neon
- Copia `videos/apolo-celular.json` (README, "Estilo neon"). Nada de papel ni escaneos: vectores con trama de puntos sobre negro azulado.
- Voz: la misma configuración del canal en todos los nichos (la de «Historia de México» de arriba: `elevenlabs_v4`, «Jorge», `stability 0.45`,
  indicación de narrador documental, una sola toma, `recortar-pausas.py --pausa 0.26`, sin acelerar). En v4 la voz va dentro de `dialogue: [{text, voice_type, voice_id}]`.
- Gancho: pregunta con una comparación medible, voz desde el cuadro 0 y el objeto principal enorme y en movimiento.
  La cámara cambia de lugar 2 o 3 veces en los primeros 4 s: un lugar por cada parte de la pregunta.
- Una sola idea visual por escena, y que **demuestre** el dato (algo que se llena, se teje, cae, se compara), más una cifra `counter`.
- Colores: naranja = protagonista y palabra clave, azul = lo moderno o la energía, lima = solo datos y cifras.
- **Nunca cortes:** todo el video es un solo mundo y la cámara viaja (`travel-*`, `zoom-in`, `zoom-out`; tabla en README, "Cámara").
  Alterna: 1 barrido, 1 clavado, 1 alejamiento por video, y que el zoom signifique algo (entrar a la pantalla, salir hasta la Tierra).
  Los objetos de la escena nueva van con `enter: "none"`; lo que aparece después usa `snap` o `punch`.
- Ritmo medido: viaje (0.3–0.9 s) → cámara casi quieta 1–1.5 s mientras el objeto demuestra el dato → golpe → viaje.
- Gancho: `settle` desde ×1.1. Sacudida (`kicks`, `impact`) solo en el dato fuerte y en el cierre.
- Ninguna escena vacía: sujeto a 60–80 % del ancho, `field` del tema detrás y `light` donde haya fuego o pantalla.
- Personas: siempre con la capa `person` (y `crowd` al fondo), README → "Personas". Dales reacción con `acts` en el dato fuerte y varía edad,
  piel, pelo y ropa. No repitas los personajes de otros canales; una persona real solo se sugiere, sin caricaturizarla.
- Sonido: `"sfxPack": "neon"` y `"music": "sfx/neon/cama.mp3"`. Portada: `cover` + `npm run portada` (README, "Portada").
- Ritmo de voz: 3.5–4 palabras por segundo.
- El titular ocupa y≈236–490: caras, cifras y puntos clave empiezan en y≈560. Datos con fuente verificada.
- No copies escenas, logos ni marca de agua de otros canales; dibuja objetos nuevos en `Neon.tsx`.

### «Códice de noche» (mitos, prehistoria, palabras del náhuatl)
- Sigue la sección del README y copia `videos/conejo-luna.json`. Personas con `person`; mito con `stars`; pieza real con `glow`.
- Confirma con fuentes la ropa y los objetos de la época antes de usar un personaje, y anótalo en `FUENTES.md`.
- Revisa también los cortes en el MP4 (no solo cuadros sueltos): brillo de la Luna, paneos y bucle.
- Antes de entregar, pide la crítica al agente `director` (`.claude/agents/director.md`; dale el MP4, el JSON, una carpeta temporal y, si la hay, la versión y las notas anteriores): califica cámara, luces, escenografía, personajes, ritmo y voz. Comprueba lo grave antes de cambiar nada y respeta la regla 14 de `camara.md`.
- Quien hace la acción del relato debe verse haciéndola: el video se tiene que entender sin voz.

## 5. JSON
- Crea `videos/<slug>.json` siguiendo `src/types.ts` y el ejemplo `videos/volcanes.json`.
- Regístralo en `videos/index.ts` para verlo en el Studio.

## 6. Revisar y renderizar
1. `npx tsc --noEmit` y `python3 scripts/revisa-guion.py videos/<slug>.json`; atiende los avisos.
2. `npm run still -- videos/<slug>.json <segundos…> --safe` con 1 segundo por escena (a mitad de cada una) y míralos.
   Corrige textos cortados, elementos fuera de cuadro y textos encimados.
3. `npm run render -- videos/<slug>.json`. Sin capas de interfaz: son videos completos, no demos "meta".
4. Volumen: `npm run render` lo ajusta e imprime la medida; confirma ≈ −14 LUFS y pico real < −1 dB.
5. Revisa 3–4 cuadros del MP4 en las transiciones con ffmpeg.
6. En cualquier estilo, antes de entregar manda el MP4 al agente `director` (dale el JSON, una carpeta temporal y, si la hay, la versión anterior con sus notas). Comprueba lo grave, corrígelo, y entrega el archivo con sus notas y su tabla de actuación.

Si salen personas, escribe su actuación desde el JSON: cada una hace algo del relato, voltea en 3/4 (`side` en `acts`, `giro.md`) hacia quien habla o lo que importa, y el público mezcla bailes y se mira entre sí (en el disco, `frontActs`; ver `scripts/day-zero-corto.py`).
