# collage-shorts

Motor de Shorts verticales estilo collage de papel (tipo Vox) en Remotion. Cada video = un JSON en `videos/`.

- Tipos del JSON: `src/types.ts` (fuente de verdad). Lienzo 1080×1920, `x`/`y` = centro, tiempos en segundos.
- Revisar sin renderizar todo: `npm run still -- videos/<v>.json <seg> <seg> …` y mirar los PNG de `out/stills/`.
- Render: `npm run render -- videos/<v>.json`. Videos completos estilo Vox: sin capas de interfaz (chat, timeline, comentarios).
- Revisa zonas seguras con `--safe` en `npm run still`: nada importante arriba de y=220, abajo de y=1520 ni a la derecha de x=930 (entre y=720 y 1520).
- Voz: un audio por escena en `"voice"` y sin `duration` → la escena dura lo que la voz. `"captions": true` usa `"narration"`.
- Voz en una sola toma (`"voiceover"`) + `captionWords` de Whisper + `captions.mode: "phrase"`: ver `videos/naves-cortes.json` y `scripts/naves-cortes.py`.
- Formato "vuelo" (una sola toma, cámara que vuela entre piezas con profundidad, imagen que se rompe, texto cinético): JSON con `"formato": "vuelo"`, tipos `VideoVuelo` en `src/types.ts`, código en `src/vuelo/`, ejemplo corto `scripts/lucha.py` → `videos/lucha.json`; completo, con varios cielos (`skies`), luces (`light`), piezas que saltan (`enter.scale`) y pedazos que caen (`shatter.fall`): `scripts/historia-lucha.py` y `scripts/luchadoras.py`. `render` y `still` lo detectan solos.
- Portadas: siempre con una pregunta que haga entrar, y sobrias: una sola imagen a media luz y la letra del video; nada de rayos, contornos gruesos ni colores al máximo. Sin créditos y con piezas del video; ejemplo `scripts/portadas-luchadoras.mjs`.
- Volumen final ≈ −14 LUFS, pico real < −1 dB (README → "Volumen final").
- Música bajo la voz (y alargarla por compases): `python3 scripts/musica.py <voz> <música> <salida> [segundos]`.
- Cambiar solo el sonido de un video "vuelo" sin renderizar la imagen: `python3 scripts/mezclar.py videos/<v>.json out/mezcla.wav` y pegarlo al MP4 con ffmpeg (`-c:v copy`). Todo video lleva música de fondo que se note, no solo percusión.
- Antes de terminar un cambio de código: `npx tsc --noEmit`.
- En la nube de Claude Code los scripts usan el Chromium de `/opt/pw-browsers` solos (ver `scripts/_common.mjs`).
- Las fuentes son locales (`public/fonts`); no uses Google Fonts remotas: el proxy rompe el TLS del navegador.
- Imágenes de usuario/IA en `public/assets/`. `out/` no se sube a git.
- Estilo: original e inspirado en el género collage; no copies marcas, logos ni escenas de otros creadores.
- Para crear un video nuevo sigue la skill `.claude/skills/collage-short/SKILL.md`.
