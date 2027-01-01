# Fuentes de «¿Tus mensajes privados seguirán siendo privados en 10 años?»

Todo el dibujo es simulación propia (`src/cosmos/cifrado.ts`); no hay imágenes de terceros. El tema llegó por un Reel de «alyxianews y danibons» (grabación cortada en el segundo 29.6): guion, escenas y datos son propios.

## Datos
- **El hallazgo** (leído en la fuente): cuatro artículos sobre retículas, noviembre de 2026; «The results were discovered by an internal research Claude model». El resumen del primero dice que los algoritmos son «galácticos» y «not practical for the parameter sets of ML-KEM and ML-DSA».
  https://github.com/anthropics/formal-math/tree/main/lattices
- **No afecta a los estándares del NIST** (leído en la fuente, 5 dic 2026): https://www.anthropic.com/news/joint-statement-cryptography
- **Más de 2¹⁰⁰⁰ operaciones contra la versión más chica** (ML-KEM-512 y ML-DSA-44): evaluación del Cryptography Incident Review Group, 21 especialistas; consultada en extractos de búsqueda de varias notas, no en el documento original.
  https://www.f5.com/company/blog/did-ai-break-post-quantum-encryption-cutting-through-the-noise-on-anthropics-research
- **Menos de un millón de cúbits y menos de una semana para RSA-2048**: estimación teórica de C. Gidney (Google), mayo de 2025; aún no existe una máquina así. Consultada en extractos. https://arxiv.org/abs/2505.15917
- La escena de los primos usa 29 × 43 = 1247 puntos de verdad: a 34 columnas sobra un renglón incompleto y a 26 le falta exactamente un punto. El cifrado real usa primos de unas 300 cifras.
- Límites: la red se dibuja en 3D aunque la real tiene cientos de dimensiones (el video lo dice en pantalla), y «red inmensa / red de hoy» es una analogía de tamaño, no está a escala.
- La noticia trata de Claude, y este video se hizo con ayuda de Claude: por eso el guion nombra a la empresa y dice el límite del hallazgo.

## Sonido
- Voz `public/audio/cifrado.mp3`: «Jorge», ElevenLabs v4 vía Higgsfield, `stability 0.60`, indicación `[serious, measured documentary narrator, low and restrained, unhurried]`, una sola toma (trabajo `5e188beb-a01b-4e72-a58a-ffa4583676fe`, 3.68 créditos). Sin mezclar en `public/audio/fuente/cifrado-voz.mp3`, con pausas recortadas a 0.3 s.
- Tiempos por palabra: `videos/cifrado.words.json` (faster-whisper, 115 de 115 palabras).
- Música: ambiente original sintetizado (`scripts/cifrado_ambiente.py`); sin muestras ni pistas de terceros. Mezcla: `scripts/vacio-audio.py cifrado`. Sin efectos de sonido, a pedido del canal.
