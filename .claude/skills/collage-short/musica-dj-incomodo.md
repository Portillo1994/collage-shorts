# Música de «DJ incómodo»: en qué quedó

Pendiente: el usuario no ha elegido la música del video. No la elijas por él.

## Qué hay en `public/audio/fuente/`
- `dj-incomodo-track.mp3`: pista 3, puesta en el video **de forma provisional**.
- `dj-incomodo-track-2.mp3`: pista 2 (Fa menor, 122 BPM, primer golpe en 0.025 s). Es la que pidió completa y de la que salen el extended y las versiones.
- `dj-incomodo-toma-house.mp3` (128 BPM), `-tecno.mp3` (135 BPM, retumbe en La) y `-voz.mp3` («otra, otra, otra, otra más» en 15.5 s; «súbele, DJ» en 27.9 s).
- La pista 1 no está en el repo: trabajo `1c6bbe95-21a6-49bd-9536-103d3bdae57f` de Higgsfield.

## Cómo se rehace
Las capas (batería, bajo, melodía, voces) no están en git: sepáralas de la pista 2 con demucs (`htdemucs_ft`).
- Audio del video: `python3 scripts/dj-incomodo-audio.py [pista] [salida] [tiempo del drop]`. Drop en 224 para la pista 1 y en 192 para la 2 y la 3.
- Extended mix (6:20): `python3 scripts/dj-incomodo-extended.py <capas> out/dj-extended.wav`
- Versiones: `python3 scripts/dj-incomodo-versiones.py neon|house|tecno <capas> public/audio/fuente out/version-<cual>.wav`

`dj-incomodo-audio.py` lleva todo a 122.04 BPM, el pulso del video. Una versión a 128 o 135 cambiaría de tono: habría que estirarla sin tocar el tono, o mover los tiempos del video.

## Lo que pidió el usuario
- Mismo volumen que Maccabi House (ya está en `dj-incomodo-audio.py`): la música manda cuando nadie habla.
- Que sea pegajosa, pero no la misma pista de Maccabi.
- Solo electrónica: house o tecno. Nada de cumbia.
- Pruebas cortas antes que pistas completas, y decir el costo en créditos.

## Aviso del director (revisión con la pista provisional)
- En 21.0–22.0 s («y pausas la que estaba sonando») la música queda igual o más fuerte que la voz. Revísalo con la pista final.
