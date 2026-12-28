# Dibujo por volumen (ajolote y DJ neón)

Personaje que se dibuja completo en cada cuadro, sin piezas recortadas: gira, se acerca a la lente, se estira y ondula.
Muestra: `scripts/demo-ajolote.py` → `videos/demo-ajolote.json`; sonido propio en `scripts/sonido-ajolote.py`.

- `src/lib/contorno.ts`: funde bolas y tubos en una silueta y saca la línea de tinta. Sirve para cualquier personaje nuevo.
- `src/lib/ajolote.ts`: esqueleto 3D con inercia (columna, 6 branquias, manos), cara, luz y tinta.
- `src/lib/volumen.ts`: vectores, marcos y resortes que comparten todos los personajes.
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

## Capa `dj` (neón, Frecuencia Lab)
`src/lib/dj.ts`; muestra: `scripts/demo-dj.py` → `videos/demo-dj.json`, música propia en `scripts/sonido-dj.py`.
Ocupa el lienzo y trae su propia cámara 3D: no la muevas con `camera` de la escena. Va sobre fondo `space`.

- `bpm`, `rests` (tiempos sin bombo), `dark` (se apaga la luz) y `drop` (segundo del golpe: láser, confeti y público con las manos arriba).
- `cam`: `yaw` (±48), `pitch`, `roll`, `zoom`, `to` y `dur` (0 = corte).
- `acts`: `hip` `body` `head` `look` `face` `handL` `handR` `groove` `nod` `jump` `stretch` `speed`; cada campo se queda, menos `stretch`.
- `face`: `vibe` `down` `sly` `wink` `focus` `gasp` `shout` `laugh` `happy`. Manos: `ear` `deck` `scratch` `knob` `fader` `high` `slam` `pump` `one` `point` `paz` `wide` `sway`.
- El golpe se arma así: 2 s encogida sobre la mezcla → silencio de un tiempo con aire y dedo arriba → manos al botón justo en `drop` (`slam` 0.13 s antes) → salto.
- `point` hacia la lente casi no se lee; para cerrar usa `paz` o `one`.
- El túnel de aros, el pelo morado con mechón rosa y la chamarra naranja son de esta DJ: en otro video cambia vestuario y escenario (reglas en `canales.md`).

## Capa `warp` (neón plano, elenco de Frecuencia Lab)
Tres archivos: `src/lib/elenco.ts` (dibujo de los personajes: formas planas, contorno grueso), `src/lib/raver.ts` (esqueleto 3D con resortes que solo le pasa la pose al dibujo) y `src/lib/warp.ts` (bodega, público, objetos, letreros). `elenco.ts` no lleva `import`: también lo usa `scripts/estilos-personaje.mjs` (hoja de estilos).

- **Elenco** (el usuario prefirió este estilo simple al personaje por volumen, que le pareció rebuscado): Veterano = protagonista (`joven` = él en el 2000), Plumón = amiga, Peludo = mascota del canal, Larguirucho = DJ. Una silueta clara cada quien, pocos colores planos, contorno `TINTA` de 8, una sola sombra por pieza.
- **Escena grande** (pedido del usuario: muchos personajes y planos abiertos, como `maccabi-house`): la `BANDA` de `elenco.ts` son ocho fiesteros armados con piezas (`fiestero(u, b, BANDA[i], ánimo, espalda)`); con `ropaDe` se repiten con otra ropa.
- Público por capas en `warp.ts`: siluetas al fondo (`GENTE`), tres filas a color que se tiñen del color del aire con la distancia (`FANS`) y gente de espaldas a contraluz (`DEESPALDAS`), que solo asoma con `zoom` < 0.72 y se dibuja sin cara ni fleco (`nuca`). El 2000 lleva cuatro fiesteros: el vacío cuenta la historia.
- Con la pantalla partida, cada mitad lleva un amigo distinto (el mismo dos veces parece gemelo).
- `animos` (`feliz`, `sorpresa`, `duda` + mirada) hace reaccionar a Plumón y Peludo; cámbialo con cada giro de la historia. `velo` = [desde, hasta] apaga el fondo para que mande el papel que trae en la mano.
- En los barridos solo se parte el mundo (`cuadroWarp(…, 'mundo')`); el elenco va una vez, encima, y los amigos se cruzan corriendo por detrás.
- Antes de renderizar, revisa que manos, papeles y placas no tapen una cara: es el defecto que más aparece con cuatro personajes.
- El brazo sale del hombro del DIBUJO, no del esqueleto: el torso plano no se angosta al girar.
Muestra: `scripts/time-warp-audio.py` (voz sobre los tiempos + techno propio) → `scripts/time-warp.py` → `videos/time-warp.json`.

- Un solo mundo para todo el video: la misma capa va en cada escena y `t0` dice en qué segundo empieza. Todos los tiempos son del VIDEO.
- `actos`: `pos` `giro` `torso` `cabeza` `mira` `cara` `izq` `der` `baile` (`paso` `pisa` `quieto`) `ritmo` `baja` `vel`; cada campo se queda. Manos: `suelta` `baila` `puño` `alto` `duda` `sien` `muestra` `dedo` `bolsa` `visera` `ofrece` `suelo`.
- `brincos` = [despega, segundos, altura]; `canas` = joven o de 45; `epoca` = año de cada mitad de la bodega (distintos = pantalla partida); `tuerce` = grados por marco.
- `tomas` = cámara (`to` con z alto = túnel de marcos; `curva` `entra`/`sale` para atravesar un objeto).
- `volante`, `boleto`, `disco`, `letreros` (placas dentro del mundo, letra lima) y `golpe`.
- La cabeza queda abajo de y≈560 para no chocar con el titular: revisa cada agachada y cada acercamiento.
- Titulares partidos a mano: `salto: true` en la palabra de `captionWords` donde empieza otro.
- Escenario de 2026 al fondo, alto y corrido a la derecha (`ESC`, `ZESC` en `warp.ts`): el DJ asoma sobre el público; centrado y bajo queda detrás del personaje.
- Planos abiertos con `zoom` 0.45–0.65 y `pitch` 11–17 (las filas se separan); cerrados 1–1.3, solo para gestos y objetos.
- Cambio de `epoca` con los marcos quietos = barrido de 0.18 s; con `tuerce` lo tapa el giro.
- Papeles en la mano (`muestra`, `ofrece`) lejos de la cara y cabeza a ±6: con ±20 tapan un ojo. Si cambias `muestra`, vuelve a medir `VOL`.
