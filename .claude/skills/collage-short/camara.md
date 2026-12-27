# Control de cámara

Fuente de verdad: `CameraMove` en `src/types.ts`; cálculo en `src/lib/camera.ts`. Muestra de todos: `videos/camara-demo.json`.

## 1. Primero, planos con profundidad
La cámara solo se siente real si las capas están a distinta distancia. Pon `"depth"` en cada capa:

| Plano | `depth` |
|---|---|
| Pegado a la lente (hojas, borde de mesa) | −250 a −560 |
| Sujeto (personaje, documento) | 0 |
| Casas, muebles, gente de fondo | 300 a 900 |
| Templo, montañas | 1200 a 2500 |
| Luna, Sol, nubes | 4000 |

- Con la cámara quieta todo queda donde lo pusiste; `depth` solo cambia lo que pasa al moverla.
- No mezcles `depth` con `parallax` (el sistema anterior) en la misma escena.
- Lo que se toca entre sí (conejo que choca con la Luna) va al **mismo** `depth`, o se separa al mover la cámara.
- El escenario `town` se divide con `"parts": ["temple"]` y se ensancha con `"wide": true`.

## 2. Movimientos
`"camera": {"start": {"focus": [540, 1080], "scale": 1.2}, "moves": [{"move": "push-in", "at": 0.2, "dur": 2, "amount": 1.5, "to": "abuelo"}]}`

| `move` | Qué cuenta | `amount` |
|---|---|---|
| `push-in` | importa lo que dice o siente | aumento, 1.1–1.8 |
| `pull-out` | revela dónde estamos, soledad, cierre | 1.2–2.3 |
| `truck` | presenta un lugar, se siente la profundidad | px, ±120–460 |
| `crane` | del detalle al paisaje, grandeza | px, + sube / − baja |
| `orbit` | presenta a un personaje u objeto | px, ±300–560 |
| `follow` | acompaña una acción (`to` = id; `by` = aire) | — |
| `dolly-zoom` | vértigo: algo cambió | < 1 el fondo crece (0.42), > 1 se aleja (1.7) |
| `focus` | decide qué se mira (`to` = id) | profundidad si no hay `to` |
| `crash-zoom` | sorpresa, dato chocante | 1.5–2.2 |
| `whip` | salta de una cosa a otra, con barrido | — |
| `shake` | golpe | 0.6–1.3 |
| `pan` / `zoom-in` / `zoom-out` | giro o lente, sin profundidad | — / 1.05–1.3 |
| `roll` | tensión, algo está mal | grados, 2–5 |

- `to` acepta `[x, y]` o el `id` de una capa (en un `person` apunta a la cara). `by` = desplazamiento en px.
- Se suman: `truck` + `push-in` a la vez = diagonal. Encímalos 0.3–0.6 s para que no haya frenadas.
- `ease`: `soft`, `smooth` (normal), `linear` (deriva), `in`, `out`, `snap`, `settle` (se pasa un poco y regresa).
- Con `keys`, `"smooth": true` pasa por los puntos sin frenar en cada uno.
- Para que algo camine: `"path": [{"t": 0, "x": -60}, {"t": 3, "x": 1240}]` en la capa.

## 2b. Planos con nombre (`shots`)
`"camera": {"shots": [{"at": 0, "shot": "wide", "to": "abuelo"}, {"at": 1.4, "shot": "close", "to": "nina", "side": 60}, {"at": 3, "shot": "medium", "to": "abuelo", "dur": 0.6, "tilt": -2}]}`

- `wide` cuerpo entero y lugar · `medium` cintura arriba · `close` cara · `detail` manos u objeto (`to` = punto). El tamaño se calcula solo con el alto del personaje y la cara queda debajo del subtítulo.
- `dur` 0 = corte seco; con segundos, la cámara viaja. `side` deja aire hacia donde mira, `tilt` inclina, `amount` = aumento a mano. Cada plano se acerca despacio solo.
- Ningún encuadre dura más de 3 s y cada video usa al menos 3 tamaños. Reemplazan a `start`/`keys`; se suman a `moves`.
- Sobre el hombro: un `person` grande con `"back": true` en una orilla (o `front` de `gente`) y al otro lado quien habla.

## 3. Reglas
1. Un motivo por movimiento: si no revela, acerca, sigue o golpea, usa solo una deriva lenta (`push-in` 1.05 lineal).
2. Movimiento desde el cuadro 0 y ninguna escena totalmente quieta.
3. Varía: no repitas el mismo movimiento en dos escenas seguidas.
4. Los fuertes (`crash-zoom`, `whip`, `dolly-zoom`, `shake`) son 1 o 2 por video, en el golpe de la historia.
5. `shake` empieza justo en el impacto; `crash-zoom` ~0.1 s antes de la palabra.
6. Mientras se lee un dato, la cámara casi no se mueve (menos de ~40 px por segundo).
7. Loop: el último encuadre debe ser el mismo que el `start` de la primera escena.
8. Revisa los subtítulos y zonas seguras al **final** de cada movimiento, y los cortes en el MP4.

9. Nada de cortes entre dos encuadres casi iguales: o es la misma toma, o cambia mucho el tamaño, o se enciman formas iguales.
10. Una cosa a la vez: primero ocurre el cambio (se apaga la Luna) y luego se mueve la cámara; si van juntos, el cambio no se nota.
11. Un golpe necesita preparación (~0.3 s), viaje corto (8–10 cuadros) con distancia real, y reacción. Si el objeto ya toca el blanco al soltarlo, no hay golpe.
    El que recibe también actúa: se mueve, se deforma y le duele ~0.6 s; el objeto se transforma, no desaparece.
12. Para cambiar de escena usa `fade` de cuadro completo; fundir capa por capa vuelve transparentes a los personajes.
13. Mide los cortes en el MP4: el salto de brillo entre cuadros seguidos y la diferencia entre el último cuadro y el primero.

14. **Gusto del canal:** cámara dinámica y constante (viajes, órbitas, acercamientos en la palabra clave). Si una crítica pide suavizar, corrige solo ese momento; no bajes la cámara de todo el video. Ejemplo: `viaje()` en `scripts/nochebuena.py`.

## 4. Recetas
- **Gancho:** `start` cerrado + `zoom-out` 0.8 s, y luego deriva.
- **Persecución:** `follow` + `shake` en el choque + `zoom-in` corto (`camara-demo.json`).
- **Revelación de un documento:** `push-in` lento con `aperture: 1`, `focus` del objeto al papel.
- **Cambio de época o noticia fuerte:** `dolly-zoom` 0.42 sobre la cara.
- **Final:** `crane` + `pull-out`, o regreso al primer encuadre si hay loop.
