# Fuentes de «¿Y si el universo se acabara ahorita?»

- `tierra.jpg`: Blue Marble (Land Surface, Ocean Color and Sea Ice), NASA Goddard Space Flight Center. Reducida a 1024×512.
  Archivo: https://commons.wikimedia.org/wiki/File:Land_ocean_ice_2048.jpg
- Física (consultada en extractos de búsqueda, no en el artículo completo):
  - La burbuja crecería casi a la velocidad de la luz: https://www.scientificamerican.com/article/the-end-of-the-universe-could-begin-with-a-quantum-bubble/
  - Ninguna señal de la pared llega mucho antes que ella; si se frena un poco sí habría aviso: https://arxiv.org/html/2501.15848v5
  - Tiempo esperado muchísimo mayor que la edad del universo; las cifras varían mucho entre cálculos: https://www.quantamagazine.org/vacuum-of-space-to-decay-sooner-than-expected-but-still-not-soon-20240722/
  - No está confirmado que el vacío sea metaestable; depende sobre todo de la masa del quark top: https://arxiv.org/html/2412.09241v2

## Sonido
- Voz `public/audio/vacio.mp3`: «Jorge», ElevenLabs v4 vía Higgsfield, `stability 0.45`, una sola toma (trabajo `697a66dc-1270-424e-9958-9f7e39f6ca21`). Pausas recortadas a 0.28 s (cinco más largas) y +7.2 dB.
- Tiempos por palabra: `videos/vacio.words.json` (faster-whisper, revisados contra el guion).
- Música: partitura original de piano, violín, chelo y cuerdas en `scripts/vacio_partitura.py`, tocada con las muestras de FluidR3 GM (Frank Wen, licencia MIT). Tomas en `public/audio/fuente/vacio-{piano,violin,cuerdas}.mp3`.
- Mezcla `public/audio/vacio-musica.mp3`: `scripts/vacio-audio.py`. Sin efectos de sonido, a pedido del canal.
