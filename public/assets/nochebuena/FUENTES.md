# Nochebuena / cuetlaxóchitl: fuentes

Todas consultadas con el buscador el 24-dic-2026; la red de la sesión no dejó abrir las páginas completas. Ninguna edición de Sahagún se cotejó directamente.

| Lo que dice el video | Tipo | Fuente |
|---|---|---|
| Lo rojo son hojas modificadas (brácteas); las flores son las pequeñas del centro | Documentado | UNAM Global: https://unamglobal.unam.mx/global_revista/la-nochebuena-orgullo-mexicano-y-un-emblema-navideno-mundial/ · CONABIO: http://www.conabio.gob.mx/malezasdemexico/euphorbiaceae/euphorbia-pulcherrima/fichas/ficha.htm |
| Se pone roja en invierno | Documentado | UNAM Global (misma nota) |
| Se llama cuetlaxóchitl; xóchitl = flor | Documentado | Gaceta UNAM: https://www.gaceta.unam.mx/nochebuena-la-flor-que-mexico-le-regalo-a-la-navidad/ · Wiktionary: https://en.wiktionary.org/wiki/cuetlaxochitl |
| «que se marchita» | En discusión | Gaceta UNAM, Wiktionary (cuetlahui) |
| «de cuero» | En discusión | INAH: https://inah.gob.mx/foto-del-dia/cuetlaxochitl-de-las-fiestas-mexicas-al-nacimiento-de-jesus (cuetlaxtli) |
| Sahagún habló de sus hojas muy coloradas (Historia general, libro XI) | Cita secundaria | https://vamonosalbable.blogspot.com/2011/12/cuetlaxochitl-la-flor-del-renacimiento.html · https://www.canarias7.es/canarias/gran-canaria/jose-luiz-yanez-flor-pascua-navidad-canarias-20241220172531-nt.html |

- Hay dos redacciones distintas de la frase de Sahagún; el video solo usa lo que comparten («hojas», «muy coloradas») y no la pone entre comillas.
- Tercera lectura, fuera del video: *cuitlaxochitl*, de cuitlatl (https://nahuatl.wired-humanities.org/content/cuitlaxochitl).
- Fuera del video por falta de fecha o prueba: frailes de Taxco, Poinsett y cuándo empezó a decirse «nochebuena».
- Todo el dibujo es recreación en código (`src/components/Flor.tsx`). La maceta, el hábito y el libro del fraile no reproducen piezas reales.
- Pronunciación: «kue-tla-SHÓ-chitl», «SHÓ-chitl».
- El dibujo del libro es inventado; en pantalla dice «dibujo recreado».
- Con la lectura de cuetlaxtli la raíz sería «cuetlax-»; el video parte la palabra en «cuetla | xóchitl» solo para mostrar las dos mitades.
- «Nochebuena» = noche del 24 de diciembre: el video junta la fecha y el color de las hojas, sin afirmar que uno sea la causa documentada del nombre.

## Audio
- Voz `public/audio/nochebuena.mp3`: «Jorge», ElevenLabs v4 vía Higgsfield, `stability 0.45`, una sola toma (trabajo `bccd2f7d-9607-41c6-a1c0-3e21d017c620`). +6.7 dB y 0.45 s de pausa añadidos después de «cuero». Se quitó «Esta noche,» (1 s) para que el cierre no caduque.
- En el texto enviado a la voz, las palabras nahuas van como suenan: «cuetlashóchitl», «shóchitl». Tiempos por palabra (Whisper): `scripts/nochebuena-voz.json`.
- Música `public/audio/nochebuena-musica.mp3`: ElevenLabs Music v2.5 vía Higgsfield, instrumental, 41 s (trabajo `b88f4c27-f65f-4e73-ae2a-a1e46699375c`). −22.5 dB, corte de graves en 70 Hz y −4 dB en 2.5 kHz.
