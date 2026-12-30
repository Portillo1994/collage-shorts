# collage-shorts

Motor de Shorts verticales estilo collage de papel (tipo Vox) en Remotion. Cada video = un JSON en `videos/`.

- Tipos del JSON: `src/types.ts` (fuente de verdad). Lienzo 1080×1920, `x`/`y` = centro, tiempos en segundos.
- Revisar sin renderizar todo: `npm run still -- videos/<v>.json <seg> <seg> …` y mirar los PNG de `out/stills/`.
- Render: `npm run render -- videos/<v>.json`. Videos completos estilo Vox: sin capas de interfaz (chat, timeline, comentarios).
- Revisa zonas seguras con `--safe` en `npm run still`: nada importante arriba de y=220, abajo de y=1520 ni a la derecha de x=930 (entre y=720 y 1520).
- Voz: un audio por escena en `"voice"` y sin `duration` → la escena dura lo que la voz. `"captions": true` usa `"narration"`.
- Voz en una sola toma (`"voiceover"`) + `captionWords` de Whisper + `captions.mode: "phrase"`: ver `videos/naves-cortes.json` y `scripts/naves-cortes.py`.
- Cámara: movimientos con nombre (`camera.moves`) y profundidad (`depth`); reglas en `.claude/skills/collage-short/camara.md`.
- Estilo nocturno «Códice de noche» (personas por época, mitos, prehistoria): README → esa sección y `videos/conejo-luna.json`.
- Personajes que actúan (estilo noche): `"rig": "flex"` en la capa `person`; guía en `.claude/skills/collage-short/actuacion.md`.
- Personaje dibujado por volumen (gira en 3D, contorno nuevo cada cuadro): capas `ajolote` y `canal`; guía en `.claude/skills/collage-short/dibujo-nuevo.md`. En neón, capa `dj` (DJ, cabina, público y cámara 3D) capa `warp` (bodega y elenco plano de Frecuencia Lab: `src/lib/elenco.ts`) y capa `paralello` (mundo que se recorre y da la vuelta).
- Peludo que actúa (camina, corre, salta, se cae, carga, aplaude, duerme): `src/lib/peludo.ts` (cuerpo que se dobla, cara y `marcha()`; `inercia()` simula el rebote de muñecas, dedos, cola y cuernos: pásala siempre en `vivo`, sin ella las extremidades se ven mecánicas), poses clave en `src/lib/peludoPrueba.ts`, capa `peludo`; ver `videos/demo-peludo.json` y `scripts/demo-peludo-audio.py`.
- Personaje con cuadros dibujados por el usuario (lámina 4×2, fondo gris): `scripts/cuadros-peludo.py` la recorta a `public/assets/peludo/camina-1…8.png`; se anima con `"cuadros"` en la capa `peludo` (`src/lib/peludoCuadros.ts`), ver `videos/demo-peludo-cuadros.json`.
- Personaje dentro de una escena pintada: `scripts/escena-capas.py` separa la imagen en lejos/medio/tapa/frente (las zonas que tapan al personaje, `TAPA`, y las del cielo se marcan a mano para cada escena) y `"escena"` en la capa `peludo` la recorre (`src/lib/peludoEscena.ts`: tamaño según dónde pisa, pies en cada escalón, luz común encima de todo); ver `videos/demo-peludo-escena.json`.
- Película completa dentro de fondos pintados (Universo Paralello): `scripts/escenas-paralello.py` separa los fondos en capas y saca el lugar de cada foco (`src/lib/escenasParalello.json`); `src/lib/paralelloPintado.ts` lleva las tomas (cámara, luz, actores, transiciones) y `src/lib/actores.ts` el cuerpo natural de todo el elenco (`POSE`, `GESTOS`, `anda()`, `baila()`, rebote calculado solo; manos medidas en largos de brazo, así la misma pose sirve a un niño y a un adulto). Se activa con `"pintado": true` en la capa `paralello`; ver `videos/universo-paralello-pintado.json` (lo escribe `scripts/universo-paralello.py`).
- Historia MX «Papel vivo»: capa `inocentes` (video completo en `src/lib/inocentes.ts`), elenco en `src/lib/historia.ts` y utilería en `src/lib/escenario.ts`; hojas de cuadros en 1 s con `node scripts/vista.mjs videos/inocentes.json 0 1.8 4 [--guia]`.
- **Personajes de Historia MX: solo los del mapa del usuario** (`public/assets/personajes-mx/mapa.png`): `guerrero`, `mapache`, `juez`, `sacerdote`, `oso`, `revolucionario`, `flor`, `mama` y `nino` (estos dos con poses y caras, de `mapa-familia.png`). No inventes ni redibujes personajes; si falta uno, pídeselo al usuario y él lo genera. `scripts/personajes-mx.py` los saca de la lámina en SVG (`public/assets/personajes-mx/<nombre>.svg` y sus vistas `-frente`, `-tres`, `-perfil`, `-espalda`).
- Secuencias animadas que dibuja el usuario (lámina 4×2, 8 cuadros, fondo gris): van en `public/assets/personajes-mx/secuencias/` y `scripts/secuencias-mx.py` las recorta a `public/assets/personajes-mx/cuadros/`. Úsalas antes que los títeres: no cortes ni gires piezas de un personaje. El dibujo cambia 8–12 veces por segundo, pero el desplazamiento y la cámara avanzan en todos los cuadros (60 fps); `mama-camina` va 1–7 y salta el 8 (brazo al revés).
- Títeres con los dibujos del mapa dentro de fondos pintados: capa `chipil` (`src/lib/chipil.ts`: `FICHA` dice dónde se corta y gira cada pose, `titere()` la mueve); `scripts/chipil-capas.py` separa fondos y personajes, `scripts/chipil.py` escribe el JSON y `scripts/chipil-audio.py` la música y los efectos. Portada: `node scripts/vista.mjs videos/chipil.json --portada`.
- Volumen final ≈ −14 LUFS, pico real < −1 dB: lo hace solo `npm run render` (README → "Volumen final").
- Actuación (voltear `side`, guía en `.claude/skills/collage-short/giro.md`; `touch`, objetos en la mano `held`), planos (`camera.shots`), capa `front` y luz de escena (`light`): README → "Actuación, planos, primer plano y luz". Antes de renderizar: `python3 scripts/revisa-guion.py videos/<v>.json`.
- Crítica de un video terminado: agente `director`; sus hojas y medidas salen de `python3 scripts/revisa-video.py <mp4> <carpeta> <json>`.
- Antes de terminar un cambio de código: `npx tsc --noEmit`.
- En la nube de Claude Code los scripts usan el Chromium de `/opt/pw-browsers` solos (ver `scripts/_common.mjs`).
- Las fuentes son locales (`public/fonts`); no uses Google Fonts remotas: el proxy rompe el TLS del navegador.
- Imágenes de usuario/IA en `public/assets/`. `out/` no se sube a git.
- Estilo: original e inspirado en el género collage; no copies marcas, logos ni escenas de otros creadores.
- Ciencia y tecnología: estilo neon (fondo `space`, `captions.mode: "title"`, `src/components/Neon.tsx`); ver `videos/apolo-celular.json` y README → "Estilo neon". Portada: `npm run portada -- videos/<v>.json`. Personas: capa `person` (`src/components/Person.tsx`), ver `videos/demo-personas.json`.
- Música electrónica: `bpm` del video = medido (todo late con él), capas de `src/components/Fiesta.tsx`; ver `videos/maccabi-house.json` y README → "Fiesta y música electrónica".
- Para crear un video nuevo sigue la skill `.claude/skills/collage-short/SKILL.md`.
- Estilo de cada canal (Historia MX, Frecuencia Lab, Sin Darte Cuenta), qué se repite y qué cambia: `.claude/skills/collage-short/canales.md`.
