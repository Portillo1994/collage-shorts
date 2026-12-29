# Actuación: muñeco flexible

`"rig": "flex"` en una capa `person` del estilo noche. Sin eso, el personaje se dibuja como siempre (los videos viejos no cambian).
Código: `src/lib/actuar.ts` (movimiento) y `src/lib/flex.ts` (esqueleto, manos, cara, boca). Muestra: `scripts/demo-flex.py` → `videos/demo-flex.json`.
Todavía no existe para el estilo neón (`src/components/Person.tsx`).

## Qué hace solo
- Columna que se curva, rodillas y codos; se estira y se aplasta sin perder volumen.
- Escalonado: ojos → cabeza y cadera → pecho → brazo → antebrazo → dedos → ropa y pelo. Toma impulso antes y se pasa un poco al llegar.
- Nunca se congela: respira, cambia el peso, parpadea al cambiar de mirada.
- Al caminar (`path`), los pies quedan clavados en el suelo.

## Qué se pide en `poses`
| Campo | Valores |
|---|---|
| `body` | `stand` `lean` `recoil` `proud` `slump` `crouch` `tiptoe` `laugh` `shrink` `hip` (hacia donde mira) |
| `face` | `calm` `happy` `laugh` `wow` `surprised` `doubt` `worried` `sad` `scared` `angry` `sly` `tender` |
| `armL` / `armR` | los de siempre + `mouth` `cheek` `belly` `wide` |
| `handL` / `handR` | `relax` `open` `stop` `spread` `point` `fist` `grab` `cup` (si falta, la que va con el brazo) |
| `touch` | punto, id o parte de otro: `"nina/head"`, `/cheek`, `/shoulder-left`, `/hand-right`; la mano la sigue |
| `hop`, `press` | salta en `t`; algo lo aplasta en `t` (palmada) |
| `speed` | < 1 más lento, > 1 más de golpe |

`"say": [{"word", "start", "end"}]` (tiempos de Whisper, en segundos de la escena): la boca sigue cada sílaba y el cuerpo acompaña el énfasis.

## Reglas de dirección
1. Un cambio de pose, mirada o gesto cada 0.5–1 s; que `body` y `face` cambien juntos.
2. Quien escucha también actúa: reacciona 0.1–0.3 s después.
3. Contacto: la mano llega en `t` + ~0.25 s; ahí va el `press` del otro.
4. Una mano que va a tocar algo alto sube primero (`pointHigh`) y luego baja; en línea recta cruza la cara y parece golpe.
5. Quien toca va con `z` mayor (entero) que quien es tocado.
6. Con `lean` la cabeza avanza ~100 px: deja ese aire en el encuadre.
7. Un objeto en la mano (`held`) no debe tapar la boca de quien habla: bájalo con `touch`.
