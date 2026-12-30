# Láminas en Higgsfield

Modelo `gpt_image_2_6` (GPT Image 2.6 Sunburst), elegido por el usuario. Una lámina en 4K sale en 1–3 minutos.

`params`: `use_case: "characters"`, `aspect_ratio: "16:9"`, `resolution: "4k"`, `quality: "high"`, `background: "transparent"`, `output_format: "png"`, `count: 1`, `medias: [{role: "image_references", value: <media_id>}]`.

- **Fondo transparente siempre:** con fondo blanco no se distingue una camiseta blanca del aire.
- **Subir la referencia:** `media_upload` → `curl -X PUT` con `Content-Type: image/png` **y** `If-None-Match: *` → `media_confirm`.
- Prompts en inglés, sin nombres de series ni personajes.
- La respuesta puede tardar: espera con `jobs_wait`; no reenvíes el mismo pedido.

## Bloque de estilo (cópialo igual en todos los prompts)
> STYLE TO MATCH EXACTLY: hand-inked, thin black outline of perfectly even weight, about 0.9% of the character height, same weight outside and inside; flat solid fills with no gradients, no texture, no cel shading, no highlights; slightly muted but frank colors; plain round white eyeballs that touch or overlap, tiny solid black dot pupils, straight flat eyelids that carry the attitude; simple, very distinct silhouettes; thin noodle arms and skinny legs, simple hands with four fingers; deadpan late-night cartoon attitude, loose slouched posture. NOT comic-book style, NO thick outlines, NO sticker border. No text, no letters, no logos, no ground shadow, no background.

Pide también lo que la primera lámina hizo mal: `no stripes on clothes`, `no fur or fabric texture`, `no tiny loose parts such as curly cables`.

## 1. Personajes nuevos (10 por lámina, 5×2)
- Referencia: `referencia-elenco.webp`, y al inicio: `Use the attached image ONLY as the drawing-style reference; do not reproduce, reuse or echo any of its characters.`
- Cada personaje en una frase: especie o edad, forma del cuerpo, prenda, un accesorio, actitud. El oficio dentro de la fiesta da el chiste.
- `a clean grid of 5 columns by 2 rows, same scale, wide empty space, nothing touching, feet fully visible`.
- Después: revisión de parecidos de [estilo.md](estilo.md).

## 2. Hojas de un personaje aprobado (probado con el tlacuache y la paloma: las 8 salieron bien a la primera)
Referencia de la hoja A: su recorte aprobado. De las hojas B, C y D: el `job_id` de la hoja A como `image_references`, sin volver a subir nada. Inicio: `The exact same character as the reference: same proportions, colors, clothes and line weight.`

| Hoja | Contenido |
|---|---|
| A. Vistas | frente, 3/4, lado, 3/4 de espaldas, espaldas. Aquí se limpia el diseño: sin cables, telas lisas, sin degradados |
| B. Bocas | la misma cabeza 8 veces en 3/4, solo cambia la mandíbula: cerrada (M, B, P), E/I/S, A, O, U, F/V, L/N, sonrisa |
| C. Poses | 8 de cuerpo entero en 3/4: habla, explica, señala, escucha y un baile de 4. Boca cerrada y brazos por debajo de la mandíbula, para poder cambiar la cabeza |
| D. Caminata | 8 cuadros de lado, en orden: contacto, baja, paso, sube, y lo mismo con la otra pierna |

- En la D, nombra en cada cuadro qué pierna va adelante: en la prueba de Peludo, sin decirlo, el modelo cambió las piernas en 4 de 8 cuadros. Con `NEAR leg` / `FAR leg` (la cercana y la lejana a quien mira) y el brazo contrario descritos en cada cuadro, los 8 salieron bien.
- En la C, las 8 poses salen de la `FICHA.md` y del guion ([actuacion.md](actuacion.md)); las del tlacuache son ejemplo, no plantilla.
- Un cuadro malo se corrige con una edición de ese cuadro, no repitiendo la hoja.

## 3. Fondos *(por probar en este estilo)*
Uno por lugar, 16:9 en 4K, sin personajes: línea más delgada que la del elenco, colores más apagados y un piso despejado donde se paren. Luego se separan en capas como en `scripts/escenas-paralello.py`. Pide el lugar visto desde dos lados si la escena dura más de 5 s.

## 4. Recorte y control
```
python3 scripts/recorta-lamina.py <lámina> <carpeta temporal> --nombres …
python3 scripts/ojos-lamina.py src/lib/<quien>.json public/assets/elenco/<quien> <recortes.png …>     # WebP + dónde están ojos, pupila y párpado
python3 scripts/ojos-lamina.py src/lib/<quien>.json <carpeta temporal> <cabezas de la hoja B .png …>
python3 scripts/cabezas-lamina.py src/lib/<quien>.json <cabezas> <poses> <corte y> <escala> habla,explica,senala public/assets/elenco/<quien>
```
**Cabeza metida en el cuello de la ropa** (paloma: su pecho sigue debajo de la camisa y el pico cae sobre ella): en vez de `cabezas-lamina.py`, usa
```
python3 scripts/pico-lamina.py src/lib/<quien>.json <cabezas> <poses> guardia,lista public/assets/elenco/<quien>
```
Calcula sola la escala y el lugar con los ojos. Orden de dibujo: `boca-X` → `<pose>-cuerpo` → `pico-X`. Ejemplo en `src/lib/caricaturaPaloma.ts`.

En la hoja C pide también `no motion lines, no action marks`: en el baile de la paloma salieron rayitas de movimiento y hubo que borrarlas.

`<corte y>` es dónde empieza el cuello de la camisa en la pose; `<escala>`, el ancho de la cabeza en la pose entre el de la hoja B (tlacuache: 398 y 0.655).

Mira `revision.png` (sobre magenta) y busca: líneas rotas, dedos de más, colores que cambian entre poses, piezas sueltas. Si avisa que la línea está fuera de rango o que toca la orilla, no uses ese dibujo.
