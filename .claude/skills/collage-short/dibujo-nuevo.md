# Dibujo por volumen (ajolote)

Personaje que se dibuja completo en cada cuadro, sin piezas recortadas: gira, se acerca a la lente, se estira y ondula.
Muestra: `scripts/demo-ajolote.py` → `videos/demo-ajolote.json`; sonido propio en `scripts/sonido-ajolote.py`.

- `src/lib/contorno.ts`: funde bolas y tubos en una silueta y saca la línea de tinta. Sirve para cualquier personaje nuevo.
- `src/lib/ajolote.ts`: esqueleto 3D con inercia (columna, 6 branquias, manos), cara, luz y tinta.
- `src/lib/canal.ts`: fondo del canal de Xochimilco en 3 planos (`kind`: `fondo`, `medio`, `frente`); `gust` sacude las plantas.

## Capa `ajolote`
Ocupa el lienzo; `acts` manda y cada campo se queda hasta que otro lo cambia (menos `stretch`, que vuelve a 0).

| Campo | Qué es |
|---|---|
| `to` | `[x, y, z]`; z + = hacia la cámara (−450 lejos, 760 casi en la lente) |
| `swim` | cuerpo `[giro, inclinación, ladeo]`; inclinación −56 = parado, 0 = nadando horizontal |
| `head` | cabeza, igual que `swim`; no pases de ±65 de giro |
| `look` | `luz`, `cam` o `[x, y]` |
| `face` | `calm` `curious` `focus` `aim` `gulp` `puffed` `shock` `shy` `laugh` `happy` `hic` |
| `handL` / `handR` | `rest` `open` `mouth` `belly` `wave` `reach` `up` |
| `stretch`, `beat`, `speed` | aplastar/estirar, fuerza de la cola, rapidez del viaje |

`light` = recorrido de la burbuja encendida; `eat` = segundo en que se la traga; `burps` = burbujas brillantes; `blinks` = parpadeos.

## Reglas
1. Antes de un movimiento fuerte: `stretch` negativo y hacia atrás 0.4–0.5 s; luego `stretch` positivo y `speed` 12–13.
2. Los ojos llegan primero: cambia `look` antes que `head`, y `head` antes que `to`.
3. Pon `blinks` a mano: en los giros de cabeza, nunca en el primer cuadro ni en un golpe.
4. La luz debajo de la barbilla, no encima de la nariz.
