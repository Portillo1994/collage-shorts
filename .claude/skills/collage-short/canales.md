# Un estilo por canal

Dentro de un canal se repite la forma de dibujar, la letra, la voz y la cámara. En cada video cambian el primer cuadro, la portada,
el lugar, el color dominante y el recurso visual. Repetir el estilo da identidad; repetir la misma plantilla con otro tema, no.

| Canal | Temas | Estilo | Ejemplo |
|---|---|---|---|
| Historia MX (@mxdocumentado) | mitos, prehistoria, palabras (Diccionario MX) | «Códice de noche» | `videos/nochebuena.json`, `videos/conejo-luna.json` |
| Historia MX (@mxdocumentado) | historia documentada | expediente / collage de papel | `videos/naves-cortes.json` |
| Frecuencia Lab (frecuencialabmx) | música electrónica: fiestas, DJs, géneros | neón de fiesta (abajo) | `videos/maccabi-house.json`, `videos/day-zero-disco.json`, `videos/time-warp.json` |
| Sin Darte Cuenta | — | neón propio; no comparte personajes con los otros canales | — |

## Frecuencia Lab: neón de fiesta

Sale de Maccabi House y Day Zero. Capas y parámetros: README → "Estilo neon" y "Fiesta y música electrónica".

**Fijo**
- Fondo `space` con `glow` distinto por escena; nunca papel ni madera. `"grain": 0.05`.
- Titular en mayúsculas arriba (`captions` `title`, `y: 236`, `size: 78`), blanco con la palabra clave en naranja.
- Etiquetas de datos (nombres, horas, lugares) en lima sobre placa negra. Lima es solo para datos y para detalles de ropa.
- Personas adultas; en `crowd`, `kids: false`. Quien vive la historia hace la pregunta al inicio y la cierra; puede cambiar en cada video, dentro del elenco.
- Todo late con el `bpm` **medido** de la pista; `beatRests` en el descanso.
- Un solo mundo: la cámara viaja (`travel-*`, `zoom-in`). El `cut` se reserva para el apagón y el golpe.
- Portada `cover`: antetítulo en lima y dos renglones, con la última frase en lima.
- Elenco propio (`src/lib/elenco.ts`, elegido por el usuario): Veterano, Plumón, Peludo (mascota: sale en todos) y Larguirucho (DJ); de público, la `BANDA`: Torre, Cubo, Cresta, Abuela, Hongo, Rizos, Visor y Trenzas. Abre con plano general lleno de gente. Dibujo plano y simple; nada de personajes por volumen con mucho detalle.

**Arco que funciona**
1. Pregunta de tú con el grupo reaccionando desde el cuadro 0.
2. Dato raro (reloj, calendario, cuenta atrás).
3. Quién la hace: DJ en la cabina, con su nombre.
4. Dónde: lugar reconocible de verdad.
5. Descanso y golpe: la música baja y regresa junto con la revelación (amanecer, globos, apagón).
6. Pregunta final que retoma la primera, con el mismo grupo.

**Cambia en cada video**
- Color dominante y escenario (Maccabi: frío, morado y amanecer; Day Zero: selva, rojo de fin del mundo).
- Vestuario según el lugar, el objeto del gancho y la revelación. No repitas globos ni meteoros.
- El reloj, la cabina de frente, el trío de amigos, el sol gigante y la hoja de calendario ya salieron: no los repitas. Tampoco el mundo-disco de `day-zero-disco`, ni el volante-puerta, la bodega que se tuerce y las placas 2000 / 2026 de `time-warp`.
- Antes de armarlo, elige UNA idea visual que explique el tema (en Day Zero, el lado A y el lado B de un disco) y pon la hoja de cuadros junto a la del video anterior: si se confunden, cámbialo.

**Cuidados**
- Sin estrobos: nada que parpadee más de 3 veces por segundo.
- DJs reales solo sugeridos (pelo, barba, audífonos), sin caricatura; clubes y marcas como texto, sin logos.
- Fechas, horarios y lugares del evento con fuente.
- La ropa y la gente no deben parecer de época: eso es de Historia MX.
