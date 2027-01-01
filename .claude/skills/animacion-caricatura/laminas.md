# Láminas en Higgsfield

Modelo `gpt_image_2_6` (GPT Image 2.6 Sunburst), elegido por el usuario. Una lámina en 4K sale en 1–3 minutos.

`params`: `use_case: "characters"`, `aspect_ratio: "16:9"`, `resolution: "4k"`, `quality: "high"`, `background: "transparent"`, `output_format: "png"`, `count: 1`, `medias: [{role: "image_references", value: <media_id>}]`.

- **Fondo transparente siempre:** con fondo blanco no se distingue una camiseta blanca del aire.
- **Subir la referencia:** `media_upload` → `curl -X PUT` con `Content-Type: image/png` **y** `If-None-Match: *` → `media_confirm`.
- Prompts en inglés, sin nombres de series ni personajes.
- La respuesta puede tardar: espera con `jobs_wait`; no reenvíes el mismo pedido.

## 24 dibujos por movimiento (pedido por el usuario el 1 ene 2027)
«Para que no se vea tan cortada, pide 24 fotogramas en lugar de 8.» Vale para **todo movimiento nuevo** (caminar, correr, agarrar, entregar, voltear). Las vistas, las bocas y las poses sueltas siguen igual. Las hojas de 8 ya hechas (tlacuache, paloma) siguen sirviendo. **Probado con la carrera del corredor** (`public/assets/elenco-historia/corredor/corre-1…24`, `scripts/corredor-24.py`): escala, peso y piernas salieron bien a la primera.

- **Cómo se pide:** 24 dibujos en **2 láminas 16:9 de 12** (6 columnas × 2 filas): del 1 al 12 y del 13 al 24. Son 6.5 créditos. Las 24 en una sola lámina quedan de unos 460 px de alto: solo para personajes que se ven chicos, al fondo.
- **Que las dos láminas casen:** la segunda lleva de referencia la hoja A **y** la primera lámina, y empieza: `Frames 13 to 24 of the SAME movement. Frame 13 comes immediately after frame 12 of the attached sheet: same scale, same baseline, same size of head.`
- **Común:** `A clean grid of 6 columns by 2 rows, 12 consecutive frames of ONE continuous movement at 24 drawings, read left to right, top to bottom. Each frame changes only slightly from the previous one. Evenly spaced in-betweens, no repeated frames, no jumps.`
- **Numera las poses clave y pide los intermedios.** En un ciclo de dos pasos: contacto 1 y 13, baja 4 y 16, paso 7 y 19, sube 10 y 22; el 24 enlaza con el 1. Di en cada clave qué pierna (`NEAR` / `FAR`) y qué brazo va adelante.
- **En una acción** (no ciclo): anticipa 1–6, acción 7–12, se pasa 13–15, asienta 16–24. Dibujos juntos al arrancar y al frenar, separados en medio.
- **No pidas después «los intermedios» de una hoja ya hecha:** el modelo copia las claves casi igual (de 36 dibujos sirvieron 4). Pide desde el principio las dos láminas seguidas, 1–12 y 13–24, cada dibujo con su pose escrita: así salió `corredor-llega`. Si ya tienes una hoja y faltan dibujos, pide 12 poses **nuevas** («the sheet is ONLY the design reference, do NOT copy its poses») que sigan la acción, cada una descrita: las tres hojas pedidas así salieron sin repetir nada (pelícano, soldado y jesuita).
- **Los brazos fallan en la segunda lámina:** aunque se le dijo que el brazo cercano seguía adelante, lo dibujó atrás en los 12. Como el torso es igual, se combinó: torso y brazos de la primera (en orden inverso, 10→5) con las piernas de la segunda. Antes de pedir otra lámina, prueba eso.
- **Alinea por la lámina, no por el recorte:** `recorta-lamina.py` pega todos los pies al piso y borra el brinco. Usa una marca fija de la cabeza para x y el pie más bajo de cada renglón para el piso. La piel sale 5–10 % distinta entre láminas: iguálala.
- **Control:** compara la altura de la cabeza dibujo por dibujo (cambios parejos, sin saltos de más de 4 %), iguala la escala y míralas en bucle antes de armar la escena. Busca piernas cambiadas, dibujos repetidos y brincos de tamaño; un dibujo malo se corrige con una edición de ese dibujo.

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
| E. Caminata de espaldas | 8 cuadros vistos por detrás, mismo orden que la D |
| F. Caminata de frente | 8 cuadros vistos por delante, mismo orden que la D |
| G. Agarra y suelta | 8 cuadros en 3/4: ve, estira el brazo, agarra, trae al pecho, bebe, baja, toma vuelo hacia atrás, lanza. **Mano cerrada vacía**: el objeto se dibuja aparte |
| H. Empuja y sube | 4 cuadros empujando de lado y 4 subiendo un escalón de espaldas. **Sin caja ni escalera** |

- **D a H describen hojas de 8 (las del tlacuache y la paloma). Un movimiento nuevo lleva 24 dibujos:** usa estas poses como claves y pide los intermedios (arriba).
- E, F, G y H son para actuar dentro de un lugar. Los textos listos están abajo, en «Hojas de escena».
- En la D, nombra en cada cuadro qué pierna va adelante: en la prueba de Peludo, sin decirlo, el modelo cambió las piernas en 4 de 8 cuadros. Con `NEAR leg` / `FAR leg` (la cercana y la lejana a quien mira) y el brazo contrario descritos en cada cuadro, los 8 salieron bien.
- En la C, las 8 poses salen de la `FICHA.md` y del guion ([actuacion.md](actuacion.md)); las del tlacuache son ejemplo, no plantilla.
- Un cuadro malo se corrige con una edición de ese cuadro, no repitiendo la hoja.

### Hojas de escena: textos listos (probadas con el tlacuache)
Lo que falló y cómo se arregló sin repetir la hoja: una nariz de más (se copió ese pedazo de otro dibujo de la misma hoja), una mancha blanca (se borró) y dos escalones con la misma pierna (de espaldas se voltea el dibujo). La cabeza sale a otra escala en cada hoja: iguala con `TAM`. En la F, `SCREEN-LEFT` y `SCREEN-RIGHT` funcionan mejor que «su izquierda».

Van después de «The exact same character as the reference…» y antes del bloque de estilo. Referencia: hoja A.

**Común:** `A clean grid of 4 columns by 2 rows, 8 frames of ONE continuous movement read left to right, top to bottom. Same scale in all frames, feet on the same baseline in each row, wide empty space, nothing touching, feet fully visible. No motion lines, no action marks, no props.`

- **E:** `Walk cycle seen EXACTLY FROM BEHIND, walking straight away from the viewer; face never visible. LEFT and RIGHT are the character's own, and from behind they match the viewer's left and right. 1 contact: LEFT foot far ahead (smaller, higher), RIGHT foot behind on its toes with the sole starting to show, right arm forward. 2 down: weight on LEFT, body lowest, RIGHT heel up, full sole visible. 3 passing: RIGHT knee bent under the body, RIGHT foot off the ground, body upright. 4 up: body highest on LEFT toes, RIGHT leg reaching forward, hidden in part by the body. 5 to 8: the same four with LEFT and RIGHT swapped. Hips tilt toward the free leg, head sways slightly, tail swings to the opposite side of the free leg.`
- **F:** `Walk cycle seen EXACTLY FROM THE FRONT, walking straight toward the viewer, bored eyes to camera. NEAR THE VIEWER means larger and lower. 1 contact: his RIGHT foot (viewer's left) ahead with the toe up, his LEFT foot behind on its toes, left arm forward. 2 down: weight on his RIGHT, body lowest. 3 passing: his LEFT knee bent forward, foot off the ground. 4 up: body highest, his LEFT leg reaching to the viewer. 5 to 8: the same four with the legs swapped.`
- **G:** `Three-quarter view facing right. 1 looks at something at waist height to the right. 2 leans and stretches the near arm, hand open. 3 hand closes in an empty grip. 4 brings the grip to the chest. 5 head tilted back, eyes closed, empty grip at the mouth as if drinking. 6 lowers the hand, satisfied, half-closed eyes. 7 winds up: arm over his own shoulder, looking to the right, not at the hand. 8 releases behind him: arm stretched back, hand open, still looking right.`
- **H:** `Frames 1 to 4, side view facing right: pushing something heavy that is NOT drawn, both palms flat on the same invisible vertical plane, body leaning, head down; 1 effort without moving, 2 near leg steps, 3 passing, 4 far leg steps. Frames 5 to 8, seen from behind: climbing stairs that are NOT drawn; 5 LEFT foot up on a higher step, 6 weight rises onto it, 7 RIGHT foot up on the next step, 8 weight rises onto it.`

### Hojas de oficio (probadas con la paloma)
Lo que cada personaje hace en su trabajo, en 8 dibujos seguidos. Mismo encabezado y bloque de estilo que la G, más: `The guest / rope / hook is NOT drawn: wherever he holds it, his hand is closed in an empty round grip with a visible gap between fingers and thumb`, `Beak closed`, `Hands and arms stay below the shirt collar and never overlap the face`, `both feet flat in the same place in every drawing`.
- **Revisa la pulsera:** 1 descruza los brazos · 2 sube el brazo · 3 señala hacia abajo · 4 agarra la muñeca · 5 se agacha a revisar, ojos casi cerrados · 6 levanta la mirada con sospecha · 7 el otro puño presiona sobre la muñeca · 8 derecho, ojos cerrados, aprueba.
- **Abre la cadena:** 1 mira abajo · 2 estira la mano · 3 agarra el gancho · 4 lo levanta frente a la panza · 5 da un paso atrás y lo lleva al otro lado · 6 lo sostiene abajo y con la otra mano da el paso · 7 lo regresa · 8 palmadita al poste.
- En las caminatas de un personaje sin cuello: `The big round body rocks clearly from side to side over the supporting leg`.

## 2b. Actuación completa de 24 dibujos *(probada en `videos/zamna-amnesia.json`; aprobada por el usuario el 1 ene 2027)*
Cada movimiento importante se dibuja entero: 2 láminas de 12 (6×2), 6.5 créditos. Gente del fondo: 6 dibujos por persona en una lámina compartida (con 4 se ve mecánico).
- **Lámina 1:** referencia = el personaje aprobado. `6 columns by 2 rows, 12 drawings of ONE continuous action`, con la pose de **cada** dibujo escrita. No pidas «intermedios»: el modelo repite la misma pose.
- **Lámina 2:** referencia = el `job_id` de la 1. `Frames 13 to 24 that continue the attached sheet. The poses below are NEW`, otra vez una por una.
- **Dos personajes que se tocan:** los dos en el mismo dibujo, 4×2. Así las manos coinciden de verdad.
- El objeto que se mueve (palanca, cadena, letrero) va en código y sigue al puño; se anota el centro del puño en cada dibujo.
- **Recorte:** `scripts/hojas-24.py` (ver su encabezado). Junta cada dibujo por piezas conectadas, no por celda: los dibujos se salen de su celda y se cortaban narices y colas.
- **Siempre hay algo que arreglar** en 1 o 2 dibujos de cada 12: pierna que no cambia, mano de otro color, cola de más. Los arreglos van en un script (`scripts/actua-amnesia.py`), no a mano. Un dibujo malo se quita: con 23 no se nota.
- **Caminata:** pide los 12 pasos nombrando `NEAR leg` / `FAR leg`. Aun así hubo que repetir esa lámina. Lo que funcionó: dos láminas de medio paso cada una, describiendo las piernas y brazos por **capa** (`FRONT-LAYER` / `BACK-LAYER`) y dónde está el pie que pisa; el orden final se arma mezclando las dos. En las poses de paso el modelo dibuja un brazo de más: se borra en el script.
- **Costo real del video completo (45 s):** 20 láminas = 65 créditos, para 8 actuaciones, con la caminata y la gente del fondo repetidas.

## 3. Lugares pintados *(probado en `videos/zamna-amnesia.json`: 5 escenas y 2 láminas, todas a la primera)*
El usuario pide lugares con detalle, en capas y con la cámara abierta: los decorados dibujados en código se ven «muy sencillos».
- **Qué se pide:** una imagen por lugar en 1:1 4K (2880×2880, 3.25 créditos; un camino largo, en 16:9), sin personajes, vista de frente, el edificio completo, cielo liso arriba (ahí va el subtítulo), **piso vacío** y una pared lisa donde irá un letrero. Los textos y letreros van en código.
- **Mismo mundo:** genera primero un lugar y dalo como referencia para los demás, junto con el elenco. De día y de noche: la misma imagen como referencia y «same framing».
- **Objetos sueltos:** lámina 16:9 transparente 5×2 (mesa, bocina, planta, barda, puesto…) más dos o tres piezas para el frente (hojas, lianas, rama).
- **Capas:** `scripts/fondos-amnesia.py` separa lejos / edificio / mesa / barda. El contorno se marca a mano a ±7 px y el corte cae solo en la línea negra. Lo que queda detrás se rellena: color liso si casi no se ve; si se ve, una loma o copas de árbol con su línea negra. Nunca un corte recto ni un reflejo.
- **En el mundo:** `src/lib/fondosAmnesia.ts`: `plano` (lámina parada en z), `lejos` (cielo y cerros, se mueven menos), `cosa` (objeto con sombra), `marco` (hojas pegadas a la lente), pisos en código que siguen la perspectiva (`losetas`, `tierra`, `claro`) y `penumbra` cuando el subtítulo cae sobre algo claro.
- **Cámara:** personaje de 600 a 800 px de alto en casi todas las tomas; acercamiento solo donde importa un gesto o un objeto.
- Las láminas de Tulum (escenario, selva, palmeras, barra, carpa, faroles) sirven para las otras noches de Zamna: cambia luz, color y el puesto, y pide solo el escenario nuevo.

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
