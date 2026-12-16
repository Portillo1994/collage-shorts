# «¿Los mayas eran pacíficos?» — 12 escenas en capas (paper cut / parallax)

Short vertical 9:16, ~42 s, español de México. Nicho: historia, mitos.
Pueblo y época: **mayas del periodo Clásico (250–900 d. C.)**, tierras bajas (Petén, Usumacinta, Motagua).

> Las imágenes adjuntas son de la **caída de Tenochtitlan (mexicas, 1521)**, no de los mayas.
> Se usan solo como **referencia de color y textura** (mural pintado a mano: ocres, rojo terracota,
> contorno café oscuro, papel crema). No se copian sus composiciones ni sus personajes (son obras
> de otros autores) y no se suben como referencia a la IA. Toda la iconografía es maya clásica.

## Sistema de capas

Cada escena se arma con 3–4 PNG independientes que se mueven a distinta velocidad:

| Capa | Qué es | Formato | `parallax` |
|---|---|---|---|
| **F** fondo | escenario sin personas, centro despejado | PNG opaco 9:16, 2k | 0.4–0.6 |
| **M** plano medio | edificio, estela u objeto recortado | PNG transparente | 0.8–0.9 |
| **S** sujeto | personaje recortado, cuerpo completo | PNG transparente | 1.0 |
| **P** primer plano | hojas, humo o lanzas (compartidos) | PNG transparente | 1.3–1.6 |

Textos grandes, glifos legibles, fechas y tiras de papel se dibujan **en código** (Remotion), nunca en la imagen.

### Paleta (de la referencia «Número 5»)

| Color | Hex | Uso |
|---|---|---|
| Papel crema | `#e9decd` | luces, telas, textos chicos |
| Cobre quemado | `#a8633d` | cielos, tierra, grecas, líneas de acento |
| Tinta carbón | `#28241d` | contornos, sombras, títulos grandes |
| Azul maya / jade | acentos | plumas, jade, pintura mural (poco) |

Títulos como la referencia: encabezado chico espaciado (crema) + palabra grande en carbón (Unbounded 800), filete cobre.

### Sufijo de estilo (se agrega a todos los prompts)

```
Limited palette: warm cream paper #e9decd as the dominant light tone, burnt copper #a8633d for sky, earth and
accents, charcoal ink #28241d for contour lines and deep shadows, with small touches of Maya blue and jade green.
Original hand-painted watercolor and gouache illustration on cream paper, inspired by Mexican muralism, bold
charcoal contour lines, flat color planes, visible paper grain, highly detailed so it holds up to close camera zooms.
Classic Maya (250-900 AD) lowland iconography only, no Aztec elements. No text, no letters, no logos, no frame.
```
- Fondos: `wide background plate, no people, clear empty center; scenery continues past every edge with extra margin
  for camera pans; small crisp details spread across the image as zoom targets`.
- Recortes: `single isolated figure on a fully transparent background, full body, clean crisp edges, no ground,
  no shadow, finely detailed face and hands so it holds up to close camera zooms`.
- Sacrificio y muerte con sobriedad: siluetas y gestos, **sin sangre**.

### Hecho para zooms y movimientos de cámara

- **4k**: fondos 3:4 (2480×3312) y recortes 2:3 (~2300×3500). En el lienzo 1080×1920 aguantan zoom de **2×** sin pixelarse.
- **Margen**: el fondo va a 1500 px de ancho (≈ 210 px de sobra por lado) para paneos laterales e inclinaciones de ±1.5°.
- **Puntos de zoom** pedidos en cada prompt (cara, manos, objeto clave, Venus, templo lejano) para llegar con `camera.keys` + `focus`.
- **Parallax**: fondo 0.55, sujeto 1.0, hojas/humo/lanzas 1.5. Así el zoom separa los planos.
- Receta por escena (probada en `videos/mayas-guerra-e01.json`): abre cerrado en el detalle (2×) → se aleja al plano
  general (1×) → empuja hacia el objeto que nombra la voz (1.5–1.9×), con `handheld: 0.6`.
- Límite práctico: un punto del fondo a *d* px del borde de la imagen solo puede quedar a *d × zoom* px del borde de la pantalla.

### Candados (iguales en todo el video)
- Rey guerrero: tocado alto con máscara de jaguar y plumas de quetzal verdes, orejeras de jade, capa de piel de jaguar, lanza con punta de pedernal, escudo flexible.
- Cautivo: semidesnudo, atado con cuerda, tiras de papel/tela en las orejas (marca de cautivo maya), arrodillado.
- Arco de color: E1–E3 cobre dorado y sereno → E4–E5 sepia/papel → E6–E11 rojo y humo → E12 regresa al cuadro dorado de E1, ahora con humo.

## Guion (≈ 112 palabras, una frase por escena)

| # | Narración | Palabras grandes |
|---|---|---|
| 1 | ¿Te dijeron que los mayas solo miraban las estrellas? | ¿PACÍFICOS? |
| 2 | Durante décadas, algunos investigadores los imaginaron como sabios en paz. | SABIOS EN PAZ |
| 3 | Astrónomos, matemáticos, filósofos… y sin guerras. | SIN GUERRAS |
| 4 | El problema: nadie podía leer lo que ellos mismos escribieron. | ILEGIBLE |
| 5 | Entre los años cincuenta y sesenta, por fin se descifraron sus glifos. | DESCIFRADO |
| 6 | Y las estelas no hablaban de estrellas: hablaban de reyes. | REYES |
| 7 | Reyes que presumían batallas… y prisioneros. | CAUTIVOS |
| 8 | En Bonampak, los murales pintan una batalla y a los cautivos ante su señor. | BONAMPAK |
| 9 | En setecientos treinta y ocho, Quiriguá capturó al rey de Copán… y lo sacrificó. | 738 |
| 10 | Tikal y Calakmul se enfrentaron durante más de un siglo. | TIKAL vs CALAKMUL |
| 11 | Hasta un glifo con una estrella marcaba sus grandes guerras. | GUERRA ESTRELLA |
| 12 | Sí, miraban el cielo… ¿pero sabías para qué? | ¿PARA QUÉ? |

Fuentes: desciframiento fonético (Yuri Knorozov, 1952) y lectura histórica de las estelas (Tatiana Proskouriakoff, 1960);
murales de Bonampak, Estructura 1, cuarto 2 (c. 790 d. C.); Quiriguá, estela/altar con la captura de Waxaklajuun Ub'aah K'awiil
de Copán (738 d. C.); rivalidad Tikal–Kaanu'l/Calakmul (s. VI–VIII); glifo «guerra estrella» (estrella sobre tierra).
La visión «pacífica» se asocia sobre todo a J. Eric S. Thompson (mediados del s. XX); no se retrata a ninguna persona real.

## Las 12 escenas

### E1 · Gancho — el astrónomo en la escalinata (0–3.5 s)
- **F1** `Classic Maya city at dusk seen from a plaza, steep limestone pyramid temple with roof comb on the right, starry violet-gold sky with Venus bright, jungle canopy on the horizon, golden calm light`
- **S1** `Classic Maya priest-astronomer seen from behind three-quarter view, standing and looking up at the sky, white cotton cape, modest feather headdress, jade ear spools, holding a folded bark-paper codex`
- **P1 (compartido)** `foreground frame of large tropical jungle leaves and ferns, dark green and ochre, filling the bottom and side edges`
- Movimiento: cámara 1.25 → 1.0; S1 sube con `glide-up`; estrellas en código titilan. Texto: ¿PACÍFICOS? (outline).

### E2 · La versión romántica (3.5–7 s)
- **F2** `1950s archaeologist study, wooden desk with old maps of the Maya region, oil lamp, rolled papers, sepia light, empty chair, no people`
- **S2** `framed idealized romantic painting of serene Maya sages under the stars, pastel and soft, on an easel, slightly naive style`
- **P-papeles** se hacen en código (tiras de papel rasgado).
- Movimiento: `push-left`; S2 entra con `glide-right`; zoom al cuadro. Texto: SABIOS EN PAZ (script).

### E3 · Astrónomos y matemáticos (7–10.5 s)
- **F3** `round Maya observatory tower on a stepped platform at night, Venus rising, jungle silhouettes, deep blue sky`
- **S3** `seated Maya scribe painting a bark-paper screenfold codex with a fine brush, bar-and-dot numbers suggested as abstract marks, conch-shell inkpot`
- **P1** hojas (compartido).
- Movimiento: zoom lento al códice; números maya (barra y punto) en código. Texto: SIN GUERRAS (extended), luego un tachón rojo `scribble`.

### E4 · Nadie podía leerlos (10.5–14 s)
- **F4** `misty rainforest clearing, roots and vines, soft grey-green fog, shafts of light, no people`
- **M4** `ancient carved limestone stela partly covered by moss and strangler-fig roots, carved surface eroded and unreadable`
- **P1** hojas.
- Movimiento: `push-right`; M4 `glide-left`; niebla en código. Texto: ILEGIBLE (outline).

### E5 · El desciframiento (14–17.5 s)
- **F5** `cream archival paper covered with a grid of hand-drawn Maya-style glyph blocks, abstract and non-legible, pencil notes in margins, sepia`
- **S5** `pair of hands in a 1950s shirt cuff holding a pencil over a notebook with glyph sketches, no face`
- Movimiento: lupa y retícula en código; fechas 1952 / 1960 se sellan con `stamp`. Texto: DESCIFRADO.

### E6 · Las estelas hablan de reyes (17.5–21 s)
- **F6** `Classic Maya ceremonial plaza with a row of tall carved stelae and round altars, red-orange late afternoon sky, smoke in the distance`
- **M6** `tall carved stela showing a Classic Maya ruler in full regalia standing over a small bound captive, crisp carving, warm limestone`
- **P2 (compartido)** `drifting copal incense smoke wisps, translucent grey-white`
- Movimiento: `cut` seco a M6 encuadrado; zoom al rey. Texto: REYES (extended, rojo).

### E7 · Batallas y prisioneros (21–24.5 s)
- **F7** `jungle battlefield edge at dawn, trampled ground, distant smoke columns, red-ochre sky`
- **S7** `Classic Maya warrior king striding, tall jaguar-mask headdress with green quetzal feathers, jaguar-pelt cape, jade ear spools, flint-tipped spear, flexible cloth shield`
- **S7b** `kneeling Maya captive, bound wrists with rope, stripped of regalia, cloth strips through the earlobes, head bowed, dignified`
- **P3 (compartido)** `row of dark silhouetted spears and feathered war banners crossing the foreground`
- Movimiento: S7 `glide-right`, S7b `glide-up` sobre «prisioneros». Texto: CAUTIVOS (stamp).

### E8 · Bonampak (24.5–28.5 s)
- **F8** `interior of a small Maya temple room with vaulted ceiling, walls covered with an original painted mural of a jungle battle in Maya blue and red, warm torchlight`
- **S8** `Maya lord standing on a stepped platform in jaguar tunic holding a spear, receiving captives, seen in profile`
- reutiliza **S7b** (cautivo, escalado y en hilera ×3 en código, con distinto `seed`).
- Movimiento: travelling lateral por el muro; zoom a la hilera de cautivos. Texto: BONAMPAK + rótulo «c. 790 d. C.».

### E9 · Quiriguá vs Copán, 738 (28.5–32 s)
- **F9** `very tall sandstone stela towering in a forest clearing, blood-red sunset sky, birds flying, no people`
- **S9** `victorious Classic Maya ruler raising a ceremonial flint axe, seen as a strong dark silhouette with feather headdress outline`
- **S9b** `captured Maya king kneeling with his elaborate royal headdress, wrists bound, head bowed, seen from the side`
- Movimiento: S9 entra lento; al decir «sacrificó» corte a negro de 4 cuadros (sin mostrar el golpe). Texto: 738 (rgbAt).

### E10 · Tikal vs Calakmul (32–35.5 s)
- **F10** `high aerial view of endless jungle, a steep temple city far on the left and a massive pyramid city far on the right, smoke rising between them, red-gold haze`
- **S10** `group of Classic Maya warriors marching to the right with spears, shields and feather banners, side view` (se refleja en código para el bando contrario)
- **P3** lanzas.
- Movimiento: dos ejércitos se acercan desde los lados; línea punteada de mapa en código. Texto: TIKAL vs CALAKMUL.

### E11 · La guerra estrella (35.5–39 s)
- **F11** `night view from the top of a Maya temple over the jungle, huge bright Venus in a deep blue starry sky`
- **S11** `Maya warrior and priest on the temple top, the priest pointing at the bright star, the warrior holding a spear, silhouettes with rim light`
- **P2** humo.
- Movimiento: zoom a Venus; el glifo «estrella sobre tierra» se dibuja en código trazo a trazo. Texto: GUERRA ESTRELLA.

### E12 · Cierre en bucle (39–42 s)
- Reutiliza **F1 + S1 + P1**, agrega **P2** (humo) y **S7b** pequeño al pie de la escalinata. Sin imágenes nuevas.
- Movimiento: cámara regresa al encuadre de E1 (1.0 → 1.2). Texto: ¿PARA QUÉ? y pregunta al espectador.

## Lista de imágenes a generar (27)

| Fondos (11) | Recortes (13) | Compartidos (3) |
|---|---|---|
| F1–F11 | S1, S2, S3, M4, S5, M6, S7, S7b, S8, S9, S9b, S10, S11 | P1 hojas, P2 humo, P3 lanzas |

Modelo: GPT Image 2.6 (Higgsfield), **4k**, calidad media. Fondos 3:4 opacos; recortes con fondo transparente nativo
(no hace falta `remove_background`). Costo cotizado: **2.75 créditos por imagen**. Hechas: F1, S1, P1 (E1).
Faltan 24 → **66 créditos** (≈ 80 con algunas repeticiones). Destino: `public/assets/mayas-guerra/`.

## Variante B: muñeco artesanal de madera tallada (3D)

Prueba: `videos/mayas-guerra-e01-madera.json` (capas `madera-*` en `public/assets/mayas-guerra/`).

- **Personajes**: Nano Banana 2.1, 4k, 2:3, sobre gris liso → recorte (Higgsfield `remove_background` falló; se recortó
  con rembg `isnet-general-use`). 3 créditos c/u.
- **Fondos**: diorama de madera tallada y pintada, GPT Image 2.6, 4k, 3:4, opaco (se guarda en JPG q92). 2.75 créditos.
- **Primeros planos**: hojas/humo/lanzas talladas, GPT Image 2.6, 4k, fondo transparente nativo. 2.75 créditos.
- Vestuario: **maya clásico** pintado con motivos de arte popular (grecas, florecitas, puntos), no bordado moderno.

Sufijo de personaje:
```
Original 3D animated character made as a Mexican hand-carved, hand-painted wooden folk-art doll that has come to life.
Stylized caricature anatomy: slightly oversized head, elongated body, thin limbs, exaggerated but harmonious proportions.
Carved face with a prominent nose, big expressive eyes, defined eyebrows, very marked expression. Subtle carved wood grain,
artisanal brushwork, small natural imperfections, chipped aged paint, visible marionette joints at shoulders and knees.
Classic Maya attire carved and painted in folk-art style. Palette anchored in cream #e9decd, burnt copper #a8633d and
charcoal #28241d with vibrant accents of jade green, Maya blue and marigold. High-quality 3D modeling, detailed materials,
warm cinematic lighting. Fantastic Mexican folk-tale aesthetic. It must look like a handmade wooden doll, not a real person.
Isolated on a plain flat light grey background, full figure visible head to feet, no ground shadow, no text.
```
Sufijo de fondo: `... built as a handmade Mexican folk-art diorama of carved and hand-painted wood ... cut-out wooden clouds
layered in depth ... subtle wood grain, chipped aged paint ... High-quality 3D render, warm cinematic lighting ...`

Costo de las 24 capas restantes en este estilo: 11 fondos × 2.75 + 10 personajes × 3 + 3 primeros planos × 2.75
= **68.5 créditos** (≈ 80 con repeticiones).

## Variante C (elegida): madera 2D dibujada en código, con articulaciones

Sin imágenes generadas ni créditos: todo está en `src/components/Madera.tsx`.

- **`puppet`**: muñeco plano de madera con clavijas en hombros, codos, cadera y rodillas, y cabeza grande que gira en el cuello.
  - Vestuarios (`look`): `astronomo`, `rey` (tocado de jaguar, capa de jaguar, lanza), `cautivo` (tiras de papel en las orejas,
    cuerda en las muñecas), `guerrero` (chaleco acolchado, lanza, escudo), `senor` (túnica de jaguar, plumas).
  - Poses con nombre: `idle`, `point-up`, `hold-codex`, `write`, `spear-stand`, `spear-attack`, `raise-axe`, `strike`,
    `present`, `proud`, `kneel`, `bound`, `march`, o ángulos a mano por articulación
    (`torso`, `neck`, `shoulderF/B`, `elbowF/B`, `hipF/B`, `kneeF/B`, `cape`, `x`, `y`).
  - `poses: [{t, pose, ease}]` cambia de pose con suavidad; `walk` hace caminar; `talk` mueve la boca; parpadea y respira solo.
  - Expresiones: `smile`, `wonder`, `serious`, `fierce`, `sad`, `proud`. `facing: -1` lo voltea. `silhouette` lo pone a contraluz.
- **`wood`**: escenario tallado: `backdrop` (tablas pintadas; `dusk`, `night`, `blood`, `paper`), `star`, `cloud`, `temple`,
  `jungle` (`far`/`near`), `plaza`, `leaves` (`left`/`right`/`both`), `stela`.
- Pruebas: `videos/mayas-guerra-e01-codigo.json` (escena 1) y `videos/mayas-guerra-munecos.json` (catálogo de poses).

## Video completo (sin voz) — `videos/mayas-guerra.json`

Se genera con `python3 scripts/mayas-guerra.py videos/mayas-guerra.json` (edita el script, no el JSON).
44 s, 12 escenas, subtítulos de la narración arriba (`captions.mode: "phrase"`), sin créditos gastados.

| # | s | Escena en código | Cámara |
|---|---|---|---|
| 1 | 4.0 | astronomo señala a Venus en la plaza; LOS MAYAS ¿PACÍFICOS? | cara 2.1× → general → sube al cielo |
| 2 | 3.6 | cuadro romántico (marco de madera) con dos sabios bajo la noche; SABIOS EN PAZ | 1.25× → 1× → empuja a los sabios |
| 3 | 3.4 | astrónomo escribe en el códice; numerales 7, 13, 19 en barra y punto; SIN GUERRAS tachado | códice 1.5× → general |
| 4 | 3.4 | estela cubierta de musgo y lianas en la niebla; ILEGIBLE | de la estela 1.6× → se aleja |
| 5 | 3.6 | rejilla de glifos que se iluminan uno a uno bajo una lupa; sellos 1952 / 1960 | sigue a la lupa |
| 6 | 3.4 | corte seco: plaza de estelas con reyes tallados, humo; REYES (glitch) | zoom al rey de la estela central |
| 7 | 3.4 | rey con lanza entra caminando; entra un cautivo atado; lanzas con estandartes | del rey al cautivo |
| 8 | 4.0 | muro azul de Bonampak: tres cautivos de rodillas en la escalinata, el señor arriba; c. 790 d. C. | travelling por la escalinata hasta el señor |
| 9 | 4.2 | estela de Quiriguá, cautivo de rodillas, el rey alza el hacha → negro (sin mostrar el golpe); 738 | estela → general → hacha |
| 10 | 3.6 | mapa: ruta Tikal → Calakmul se dibuja, lanzas cruzadas; guerreros marchando; MÁS DE UN SIGLO | Tikal → Calakmul → mapa completo |
| 11 | 3.6 | noche, Venus; siluetas; tarjeta con el glifo «estrella sobre tierra» que se dibuja; GUERRA ESTRELLA | Venus → general → glifo |
| 12 | 3.8 | regreso a la plaza del inicio con humo y un cautivo; ¿PARA QUÉ? | se cierra en la cara (bucle con la escena 1) |

## Voz y música

- Voz: una sola toma (ElevenLabs v4 en Higgsfield, 3.68 créditos) → `public/audio/mayas-guerra-toma.mp3`.
  Tiempos por palabra con `scripts/mayas-guerra-alinear.py` (texto + pausas; Whisper no puede bajar su modelo por el proxy)
  y pausas acortadas con `scripts/recortar-pausas.py` → `public/audio/mayas-guerra.mp3` + `videos/mayas-guerra.words.json`.
- Música: ElevenLabs Music v2.5, 50 s instrumental (7.27 créditos) → `public/audio/mayas-guerra-musica.mp3`,
  `musicVolume` 0.08 (≈ 14 dB bajo la voz) y sube al final.
- `scripts/mayas-guerra.py` corta cada escena 0.2 s antes de su frase y estira sus tiempos a la voz con anclas por palabra
  (REYES en «reyes», CAUTIVOS en «prisioneros», negro en «sacrificó»…).
- Final: `out/mayas-guerra-final.mp4` a −14 LUFS, pico real < −1 dB (README → «Volumen final»).
