# Música de «DJ incómodo»: en qué quedó

**Elegida por el usuario:** `dj-incomodo-track-rap.mp3` (house oscuro con rap original, 130 BPM exactos, 5:45, una sola toma de ElevenLabs Music v2.5; trabajo `807bc910-5bd1-458e-a82d-56ca2502db1c` de Higgsfield, 50.14 créditos).
El video abre con su drop 2 (tiempo 128) y regresa con el 4 (tiempo 448); los drops no llevan voz, así no pelean con la narración.

## Qué hay en `public/audio/fuente/`
- `dj-incomodo-track.mp3`: pista 3, fue la provisional.
- `dj-incomodo-track-2.mp3`: pista 2 (Fa menor, 122 BPM, primer golpe en 0.025 s). Es la que pidió completa y de la que salen el extended y las versiones.
- `dj-incomodo-toma-house.mp3` (128 BPM), `-tecno.mp3` (135 BPM, retumbe en La) y `-voz.mp3` («otra, otra, otra, otra más» en 15.5 s; «súbele, DJ» en 27.9 s).
- La pista 1 no está en el repo: trabajo `1c6bbe95-21a6-49bd-9536-103d3bdae57f` de Higgsfield.

## Cómo se rehace
Las capas (batería, bajo, melodía, voces) no están en git: sepáralas de la pista 2 con demucs (`htdemucs_ft`).
- Audio del video (pista final): `python3 scripts/dj-incomodo-audio.py`, sin argumentos.
- Con otra pista: `python3 scripts/dj-incomodo-audio.py pista salida drop [inicio] [bpm]`. Drop en 224 para la pista 1 y en 192 para la 2 y la 3.
- Extended mix (6:20): `python3 scripts/dj-incomodo-extended.py <capas> out/dj-extended.wav`
- Versiones: `python3 scripts/dj-incomodo-versiones.py neon|house|tecno <capas> public/audio/fuente out/version-<cual>.wav`

`dj-incomodo-audio.py` lleva todo a 122.04 BPM, el pulso del video. Si le das los bpm de la pista, la frena sin cambiarle el tono.

## Versión extendida: lo que no sirvió
- Armarla con bucles y sintetizadores propios: «muy artificial».
- Alargarla por pedazos con ACE-Step (repaint): se oyen los cortes y la bajada de volumen en cada unión.
- Describir el estilo sin referencia: salió puro bombo y bajo, sin melodía.
- **Sí sirvió:** una sola toma larga (hasta 600 s) con cada sección descrita por minuto, a partir de medir la forma, el pulso y el balance de una canción de referencia. Nunca su melodía, letra ni voces.

## Lo que pidió el usuario
- Mismo volumen que Maccabi House (ya está en `dj-incomodo-audio.py`): la música manda cuando nadie habla.
- Que sea pegajosa, pero no la misma pista de Maccabi.
- Solo electrónica: house o tecno. Nada de cumbia.
- Nada de pruebas cortas: no se pueden alargar sin que se note. Toma completa, con el costo por delante.

## Aviso del director
- En 21.0–22.0 s («y pausas la que estaba sonando») el frenón le ganaba a la voz: ya va por debajo.
