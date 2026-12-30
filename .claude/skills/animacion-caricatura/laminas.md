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

## 1. Personajes nuevos (8 por lámina, 4×2)
- Referencia: `referencia-elenco.webp`, y al inicio: `Use the attached image ONLY as the drawing-style reference; do not reproduce, reuse or echo any of its characters.`
- Cada personaje en una frase: especie o edad, forma del cuerpo, prenda, un accesorio, actitud. El oficio dentro de la fiesta da el chiste.
- `a clean grid of 4 columns by 2 rows, same scale, wide empty space, nothing touching, feet fully visible`.
- Después: revisión de parecidos de [estilo.md](estilo.md).

## 2. Hojas de un personaje aprobado *(por probar)*
Referencias: su recorte aprobado y, desde la segunda hoja, también la primera. Inicio: `The exact same character as the reference: same proportions, colors, clothes and line weight.`

| Hoja | Contenido |
|---|---|
| A. Vistas | frente, 3/4, lado, 3/4 de espaldas, espaldas · y 3 cabezas en acercamiento |
| B. Cara y manos | 8 bocas (cerrada, A, E/I, O, U, F/V, L, sonrisa), 4 párpados, 6 manos |
| C. Poses | las 8 que pide el guion: escucha, señala, baila ×2, sorpresa, fastidio, carga, remate |
| D. Caminata | 8 cuadros de lado, en orden: contacto, baja, paso, sube, y lo mismo con la otra pierna |

- En la D, nombra en cada cuadro qué pierna va adelante: en la prueba de Peludo el modelo cambió las piernas en 4 de 8 cuadros.
- Un cuadro malo se corrige con una edición de ese cuadro, no repitiendo la hoja.

## 3. Fondos *(por probar en este estilo)*
Uno por lugar, 16:9 en 4K, sin personajes: línea más delgada que la del elenco, colores más apagados y un piso despejado donde se paren. Luego se separan en capas como en `scripts/escenas-paralello.py`. Pide el lugar visto desde dos lados si la escena dura más de 5 s.

## 4. Recorte y control
```
python3 scripts/recorta-lamina.py <lámina> public/assets/elenco/<quien>/<hoja> --nombres …
```
Mira `revision.png` (sobre magenta) y busca: líneas rotas, dedos de más, colores que cambian entre poses, piezas sueltas. Si avisa que la línea está fuera de rango o que toca la orilla, no uses ese dibujo.
