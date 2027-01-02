# Un estilo por canal

Dentro de un canal se repite la forma de dibujar, la letra, la voz y la cámara. En cada video cambian el primer cuadro, la portada,
el lugar, el color dominante y el recurso visual. Repetir el estilo da identidad; repetir la misma plantilla con otro tema, no.

| Canal | Temas | Estilo | Ejemplo |
|---|---|---|---|
| Historia MX (@mxdocumentado) | mitos, prehistoria, palabras (Diccionario MX) | «Códice de noche» | `videos/nochebuena.json`, `videos/conejo-luna.json` |
| Historia MX (@mxdocumentado) | historia documentada | expediente / collage de papel | `videos/naves-cortes.json` |
| Historia MX (@mxdocumentado) | historias contadas por un personaje | **caricatura dibujo por dibujo con narrador a cuadro** (regla, abajo): skill `animacion-caricatura` | `videos/pescado-moctezuma.json` |
| Historia MX (@mxdocumentado) | tradiciones y costumbres con humor | «Papel vivo»: elenco con textiles (abajo) | `videos/inocentes.json` |
| Frecuencia Lab (frecuencialabmx) | música electrónica: fiestas, DJs, géneros | **caricatura dibujo por dibujo** (definitivo): skill `animacion-caricatura` | `videos/zamna-amnesia.json` |
| Frecuencia Lab, videos anteriores | — | neón de fiesta (abajo); solo si el usuario lo pide | `videos/maccabi-house.json`, `videos/day-zero-disco.json`, `videos/time-warp.json`, `videos/black-coffee.json`, `videos/universo-paralello.json` |
| Sin Darte Cuenta | — | neón propio; no comparte personajes con los otros canales | — |

## Frecuencia Lab: neón de fiesta

> **Ya no es el estilo por defecto del canal.** El 31 dic 2026 el usuario aprobó `videos/zamna-amnesia.json` como diseño definitivo: los videos nuevos de Frecuencia Lab se hacen con la skill `animacion-caricatura`. Lo de abajo queda para retomar los videos en neón; el arco y los cuidados (sin estrobos, fechas con fuente, sin logos) siguen valiendo.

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
- El reloj, la cabina de frente, el trío de amigos, el sol gigante y la hoja de calendario ya salieron: no los repitas. Tampoco el mundo-disco de `day-zero-disco`, ni el volante-puerta, la bodega que se tuerce y las placas 2000 / 2026 de `time-warp`. De `black-coffee` no repitas el video que regresa con el plato ni las dos versiones en luz roja y dorada. De `universo-paralello` no repitas la fila que carga las bocinas, el papel con sello NO, la vista general con escenarios numerados ni el letrero montaña/playa.
- Historias de un festival o un viaje: capa `paralello` (`src/lib/paralello.ts`), un mundo que se recorre a la derecha y da la vuelta para que el final sea el cuadro 0. En `elenco.ts`, `anda` y `brazos: ['carga', 'carga']` hacen caminar y cargar a la banda. Vista rápida: `node scripts/vista.mjs videos/universo-paralello.json 0 5 10 --guia`.
- Si la historia cambia de lugar, cada lugar lleva su propio cielo (forma, hora y color; no el mismo dibujo repintado): `CIELOS` en `src/lib/paralello.ts`, con una orilla de papel que pasa con la cámara. Lo pidió el usuario. La arena y el velo del titular también toman el tono de ese cielo: `tono` y `VELOS` en la misma capa, con `captions.scrim: false`.
- Peludo y Swarup desde cualquier ángulo: `peludoGira` y `swarupGira` en `src/lib/giros.ts` (0 = frente, 90 = de lado, 180 = de espaldas); hojas con `node scripts/vista.mjs --giros`. Hojas aprobadas por el usuario: úsalas cuando caminen, lleguen a un lugar o volteen (`viaje` en `src/lib/paralello.ts`); lo que cargan gira con ellos (`cajaGira`).
- El resto del elenco también gira: `fiesteroGira`, `plumonGira`, `largoGira`, `veteranoGira` y `hermanoGira` (Alok y los gemelos) en `src/lib/girosElenco.ts`; una sola base (`cuerpo`) y una ficha por personaje. Hojas: `node scripts/vista.mjs --giros [nombre]`. Nadie se queda plano de frente toda la escena.
- Profundidad (la pidió el usuario): en `src/lib/paralello.ts` hay carriles de gente (`CARRIL`), piso con franjas que se abren y corren más rápido abajo (`hondo`, `surcos`), bruma en el horizonte (`bruma`), polvo a varias distancias (`motas`) y siluetas borrosas junto a la cámara (`pegado`). La cámara siempre respira.
- Luz: una tabla por lugar (`LUCES`: bruma, polvo, filo, sombra y focos). La luz entra por la izquierda, del mismo lado que el sombreado de los personajes; el sol o la luna van a la izquierda y la sombra cae a la derecha. Focos que barren despacio, nunca estrobos.
- No repitas la misma mesa de DJ en todo el video (lo pidió el usuario): una por época o lugar, con los platos a la misma altura (`mesa` en `src/lib/paralello.ts`: telar, concha, tabla de surf y luces).
- Cambio de lugar sin corte seco: entra una hoja de papel rasgado en 0.3 s (`drawParalello` en la misma capa). El corte queda para el apagón.
- Psytrance: 138 BPM, bombo corto y tres notas de bajo secas e iguales por tiempo, oscuro, casi mono y con pocos elementos. ElevenLabs no entrega ese bajo (tres intentos: solo bombo largo); se hace en código (`scripts/universo-paralello-audio.py`) y del track generado se usa solo la atmósfera.
- Noticias con personas reales: capa `cabina` (`src/lib/cabina.ts`, elenco en `src/lib/invitados.ts`: caricatura por ropa y pelo, sin fotos ni logos). Antes de dibujar a alguien real, busca cómo se mueve y trabaja (Black Coffee toca solo con la mano derecha). Lo no confirmado lleva «según…» en la voz y en una placa, se cuentan las dos versiones y las fuentes van en `FUENTES.md`. El guion y los tiempos salen de `scripts/black-coffee-audio.py` y `scripts/black-coffee.py`.
- Antes de armarlo, elige UNA idea visual que explique el tema (en Day Zero, el lado A y el lado B de un disco) y pon la hoja de cuadros junto a la del video anterior: si se confunden, cámbialo.

**Cuidados**
- Sin estrobos: nada que parpadee más de 3 veces por segundo.
- DJs reales solo sugeridos (pelo, barba, audífonos), sin caricatura; clubes y marcas como texto, sin logos.
- Fechas, horarios y lugares del evento con fuente.
- La ropa y la gente no deben parecer de época: eso es de Historia MX.

## Historia MX: el que cuenta sale a cuadro (regla del usuario, 1 ene 2027)

Molde: `videos/pescado-moctezuma.json`. «Me gustó mucho esta forma: que un personaje esté en primera escena contando, en lugar de la voz en off.»

- **Un personaje cuenta la historia en primer plano y mueve la boca con la voz.** Por defecto el guajolote (`public/assets/elenco-historia/guajolote/`, 32 dibujos: los del habla ya están pagados). La voz en off ya no es la forma por defecto en los videos de caricatura del canal.
- Sale hablando desde la primera escena y regresa en cada parte: quien ve el video debe saber en los primeros segundos quién le habla. En el molde tardaba 7.7 s en aparecer; en los siguientes, antes.
- La voz solo se queda sin boca cuando la imagen necesita el cuadro completo (una carrera, un objeto de cerca, otra época). Que sean tomas cortas entre una aparición y otra.
- Abre y cierra hablándole a la cámara; en medio mira lo que cuenta, se asusta o se burla. Cuando reacciona, se calla.
- **Que explique, no que actúe** (usuario, 2 ene 2027, en `refranes`: «No me gusta que se vea mucha actuación del pavo, le quita lo explicativo»). De pie, a un lado, mueve el pico y cambia de ala cuando entra algo nuevo. Nada de caídas, carreras ni pleitos suyos. Lo que se mueve y ocupa la pantalla es lo que explica: cartas con dibujo, notas «Quiere decir», pasos, comparaciones y citas con su fuente. Una idea por toma: si el dibujo ya lo dice, no lleva nota; una nota necesita al menos 1.5 s sola. La cámara sí se mueve (otro encuadre del lugar en cada toma y acercamiento lento). Molde: `src/lib/caricaturaRefranes.ts`.
- Se escribe para que él lo diga: preguntas, dudas y opinión en primera persona («no encontré a nadie que lo viera»). Lo que no esté probado se dice como duda.
- De cerca cuando habla (cabeza y pecho grandes), sin nadie que le pase por enfrente. Los demás personajes no mueven la boca.
- Cómo se hace: `.claude/skills/animacion-caricatura/animar.md` → «Ojos y boca» (bocas desde la voz, parpadeos y ladeo).
- Si cuenta otro personaje, se necesita su lámina de habla (dos vistas, 4 aberturas; 3.25 créditos la del guajolote).

## Historia MX: «Papel vivo»

Sale de `inocentes` (Día de los Inocentes). Mismo trazo que el elenco de Frecuencia Lab, pero de día y sin neón.

**Fijo**
- Elenco en `src/lib/historia.ts` (hoja: `node scripts/vista.mjs --elenco`): Inocente (bajito, suéter tejido), Bromista (alto, bigotón) y Palomita (mascota). Los dos cambian de traje según la época; la cara es la misma.
- **Nivel de detalle (pedido por el usuario; la primera versión salió «muy plana»):** tela con patrón, costuras, bolsas, cierres, parches, mechones, iris de color, dientes, sombra en brazos y piernas. Lo mismo en fachadas y utilería.
- Escenarios y objetos en `src/lib/escenario.ts`: fachadas, iglesia, casas medievales, charola de hojalata, juguetes, gallina, burro. Reúsalos antes de dibujar otros.
- Un velo claro sobre las casas del fondo para que los personajes se separen.
- Subtítulos `phrase` + `papel` + `balance`, en `y` 356. La fuente del dato va en una placa de papel abajo (y ≈ 1440).

**Cambia en cada video**
- Colores dominantes, lugar y la idea visual. De `inocentes` no repitas: el calendario que se deshoja, la gallina con moños, el mundo que da la vuelta ni la charola con siluetas punteadas.

**Cuidados**
- Violencia solo sugerida: en Belén se apagan ventanas y queda un caballito meciéndose.
