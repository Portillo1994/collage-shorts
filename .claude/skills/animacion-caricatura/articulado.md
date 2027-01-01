# Cuerpo articulado y escena con profundidad

Úsalo cuando el personaje camina por el lugar, da la espalda, sube, empuja o agarra algo. La forma principal es otra, dibujo por dibujo: [escena-dibujada.md](escena-dibujada.md). Ejemplo de este cuerpo: `videos/demo-movimiento.json`.

## Cuerpo: `src/lib/articulado.ts`
- **Piezas de lámina:** cabeza en 5 vistas y 4 manos, sacadas con `scripts/piezas-lamina.py` (hojas A y C). Ropa, brazos, piernas, tenis y cola se dibujan en código, calcados de la hoja A.
- **Esqueleto 3D:** una sola `Postura` sirve de frente, de lado o de espaldas. `rumbo`: 0 mira a la cámara, 90 derecha, 180 de espaldas, 270 izquierda. `cara` va aparte: la cabeza voltea antes que el cuerpo.
- **Manos con meta:** `m` = punto del mundo (lata, caja, mesa); `l` = punto respecto al cuerpo. El codo se resuelve solo. Lo que carga va en `trae`.
- **Pies que no patinan:** la caminata avanza con la distancia recorrida (`dist`), no con el tiempo. En escaleras, `pies` fija cada pie en su escalón.
- Brazos, cabeza y tronco a 15 dibujos por segundo; el recorrido y la cámara, a 30.
- Hoy solo está hecho el tlacuache. Otro personaje necesita sus hojas A y C, sus cabezas y manos, y su ropa calcada (`TORSO`, `COL`, medidas).

## Tres formas de mover (comparadas en `videos/demo-movimiento.json`)
| Forma | Gana en | Pierde en |
|---|---|---|
| Dibujo por dibujo (hojas D y C) | Se ve más natural; caminata, baile y gestos repetidos | Solo hace lo que está dibujado; cada vista o acción nueva es otra hoja |
| Esqueleto (`articulado`) | Toca, carga, sube y da la espalda en cualquier ángulo | Tieso: zancada corta y rodillas con pico |
| Esqueleto elástico (`elastico: true`) | Lo mismo, con zancada, altura y rodillas copiadas de la hoja D; un cuadro por cada 1/30 s; se echa atrás, se pasa y asienta (`resorte()`) | Pide medir la hoja D del personaje |

**El usuario eligió dibujo por dibujo** (30 dic 2026: «Me gustó el 2»). Es la forma principal; las acciones dentro de la escena también se piden dibujadas (hojas E a H en [laminas.md](laminas.md)). El lugar con profundidad se conserva: el dibujo se coloca con `proy()` igual que el cuerpo articulado. El esqueleto elástico queda para lo que no valga una hoja. Las manos al bailar van a los lados y por debajo de la mandíbula: con el cuerpo en tres cuartos, llevarlas al frente tapa la cara.

## Escena: `src/lib/caricaturaFestival.ts`
- Cada cosa tiene `x`, `z` y altura en el piso; `proy()` la pone en pantalla y se dibuja de lejos a cerca. Por eso el personaje pasa detrás del mostrador, la caja o la mesa sin trucos.
- La cámara avanza con él. Pon gente u objetos que pasen junto a ella al inicio, pero que salgan de cuadro en menos de 3 s: a esa distancia estorban.
- La línea de las cosas lejanas se adelgaza, con mínimo de 2.4 px.
- El camino se marca en el piso y lleva la vista al destino.
- **Interacción que se cree:** se acerca → voltea → toca → la cosa responde un instante después → suelta. La caja no se mueve al primer empujón.
- **Público de espaldas sin dibujos de espaldas:** silueta oscura con filo de la luz del escenario, en dos filas; la de enfrente tapa los pies de la de atrás.
- **Sonido:** los pasos salen de la animación (`pasosFestival()`), y cada contacto suena.

## Errores ya vistos
- Un objeto en la mano se pierde detrás del puño: que sobresalga más de medio puño y se dibuje sobre el antebrazo.
- El tenis en diagonal se afila si se proyecta tal cual: se le pone largo mínimo y giro limitado.
- El golpe musical entró 13 dB arriba de lo anterior: deja unos 3 LU de diferencia.
