# Plan — «Las Poquianchis» (collage tipo Vox, 9:16)

Estado: **plan** (sin guion final, imágenes ni voz todavía). Slug propuesto: `poquianchis`.

## 1. Lo que tomamos de la referencia (Pinterest «Pedro Páramo»)

Inspiración, no copia: no repetimos la composición del pin, solo su lenguaje.

| En la referencia | Cómo lo traducimos |
|---|---|
| Fotos en blanco y negro y sepia, de bordes rasgados, encimadas | `clipping` con `torn: true` y `bw: true`, en tono sepia, sobre `desk` con `tone: "dark"` |
| Cita en serif itálica, arriba a la izquierda | `note`/`doc` con una frase corta del expediente o de una crónica de 1964 (citada con fuente) |
| Banda mostaza con letra condensada tipo cartel («¿LA ILUSIÓN? ESO CUESTA CARO») | palabras `extended` sobre tira de papel mostaza `#c99a2e`: «NOVENTA Y UN CUERPOS», «CUARENTA AÑOS» |
| Letrero de carretera inclinado («COMALA») | letrero de lámina «SAN FRANCISCO DEL RINCÓN» (recorte) |
| Puerta de madera, sombrero, rosa roja seca, caballo | recortes de objetos: puerta con candado, rosa seca, rebozo, pala, maleta de cartón |
| Grabados de calavera, cruz, encaje negro (2.º pin) | grabados de **José Guadalupe Posada** (dominio público), cruz de hierro, tira de encaje como borde |
| Cementerio con niebla (3.er pin) | cierre: cruces de madera en la loma, al atardecer |

Paleta del video: tinta `#1f1c18`, papel `#e9e0cc`, sepia `#8a6a45`, mostaza `#c99a2e`, **rojo seco `#7a1f1a`**
(sustituye al naranja de acento: hilo, círculos y sellos). Sin azul cielo: el tono es de expediente y tierra.

## 2. Hechos (verificados en al menos dos fuentes) y dudas

- Hermanas **González Valenzuela**, nacidas en El Salto, Jalisco: **Delfina** (la mayor, líder), **María de Jesús**,
  **Carmen** y **Luisa** (algunas fuentes dicen María Guadalupe → en el video: «cuatro hermanas», sin nombrar a la menor).
- Burdeles en Guanajuato y Jalisco; reclutaban muchachas de pueblos pobres con ofertas falsas de trabajo.
- En **1962** Guanajuato cerró los burdeles; ellas siguieron en el rancho **Loma del Ángel**, cerca de San Francisco del Rincón.
- **Enero de 1964**: la denuncia de una joven que escapó (**Catalina Ortega**, en León) y la detención de la enganchadora
  **Josefina Gutiérrez** destaparon el caso. Fecha de llegada al rancho: 12 o 14 de enero (fuentes no coinciden → decir «enero de 1964»).
- Restos de mujeres, hombres y recién nacidos. Cifra más citada: **91** víctimas confirmadas; estimaciones de 150+.
  → En voz: «al menos noventa y un», nunca la cifra alta como dato.
- Sentencia: **40 años**, la pena máxima de entonces.
- Delfina murió en la cárcel de Irapuato el **17 de octubre de 1968** tras un golpe en la cabeza (versión difundida:
  una cubeta de cemento cayó durante una obra).
- Apodo: venía de un hombre apodado «Poquianchi», dueño anterior de un local que ellas compraron (fuente: Telediario).
  Dato menos firme → usarlo como «se dice que…» o dejarlo fuera.
- Pop: la película *Las Poquianchis* (Felipe Cazals, 1976) y la novela *Las muertas* (Ibargüengoitia, 1977).
  Mencionarlas solo de palabra; sus portadas y carteles tienen derechos.

Antes de grabar: contrastar cifras y fechas con el capítulo de la UNAM
(transgresionycrimen.historicas.unam.mx, «Caso Las Poquianchis», Bailón Vásquez) y con la Hemeroteca Nacional Digital.

## 3. Guion (borrador, ~110 palabras ≈ 44 s a 2.5 palabras/s)

Tono: expediente sobrio. El centro son las víctimas, no el morbo. Sin detalles gráficos.

| # | Narración | Palabras en pantalla | Visual principal |
|---|---|---|---|
| 1 Gancho | En enero de mil novecientos sesenta y cuatro, la policía excavó un rancho en Guanajuato… y encontró al menos NOVENTA y un cuerpos. | `91` + sello EXPEDIENTE | Foto real del rancho/excavación (prensa 1964, cita) entra `glide-up`; cámara 1.55→1.3; pala recortada en primer plano |
| 2 | El rancho era de cuatro hermanas. | CUATRO HERMANAS | Cuatro siluetas de espaldas con rebozo (Higgsfield), una tras otra con `glide` |
| 3 | En el Bajío las llamaban: las Poquianchis. | LAS POQUIANCHIS (banda mostaza) | Título tipo cartel; grabado de Posada al fondo (parallax < 1) |
| 4 | Tenían burdeles en Guanajuato y Jalisco. | BURDELES | `map` antiguo de Guanajuato/Jalisco con pins: El Salto → San Francisco del Rincón → León |
| 5 | Y los llenaban con un engaño: trabajo de sirvienta en la ciudad. | ENGAÑO | Maleta de cartón + anuncio de «se solicita muchacha» (dibujado, sin fecha ni periódico real) |
| 6 | En mil novecientos sesenta y dos el estado cerró los burdeles. Ellas no. | ELLAS NO (corte seco) | `doc` «decreto 1962» (genérico, sin imitar un documento oficial) tachado con `scribble` |
| 7 | Se encerraron en un rancho: Loma del Ángel. Las que enfermaban, desaparecían. | LOMA DEL ÁNGEL | Letrero de lámina + puerta con candado; `focus` al letrero |
| 8 | Hasta que una muchacha escapó y llegó a la policía de León. | ESCAPÓ | Huaraches/pies corriendo en tierra (recorte), hilo rojo `string` del rancho a León en el mapa |
| 9 | Las cuatro fueron sentenciadas a cuarenta años, la pena máxima. | CUARENTA AÑOS | Foto real de prensa de la detención/juicio (cita) + sello CULPABLES |
| 10 | Delfina, la mayor, murió en la cárcel en mil novecientos sesenta y ocho. | 1968 | Rejas + cubeta metálica recortada; círculo rojo sobre el nombre en el recorte |
| 11 Cierre | De muchas víctimas nunca se supo ni el nombre. Caso cerrado. | SIN NOMBRE · CASO CERRADO | Vuelve a la loma del gancho (loop) con cruces de madera y rosa seca; `folder` CASO CERRADO |

Variante de gancho en segunda persona (probar la que retenga más):
«¿Sabías que el caso con más víctimas en la historia de México lo cometieron cuatro hermanas?»

## 4. Imágenes reales (evidencia)

Regla del repo: solo dominio público, licencia libre o cita con crédito. Cada una se registra en
`public/assets/poquianchis/FUENTES.md` y se pasa por `scripts/prensa.py` (`--trama` para fotos).

| Imagen | Dónde | Estado de derechos |
|---|---|---|
| Portadas/notas de prensa de enero 1964 (rancho, detención, juicio) | Hemeroteca Nacional Digital de México (hndm.unam.mx), *Time*, «Sisters of Shame», 1964 | Con derechos. Usarlas como **cita** (art. 148 LFDA): fragmento recortado, `credit` visible, no como imagen principal de todas las escenas |
| Grabados de calaveras de José Guadalupe Posada | Wikimedia Commons | **Dominio público** (murió en 1913) |
| Mapa antiguo de Guanajuato y Jalisco (s. XIX) | Wikimedia Commons / Mapoteca Orozco y Berra | Dominio público (verificar ficha) |
| Fotos actuales de San Francisco del Rincón / Purísima del Rincón | Wikimedia Commons | CC BY-SA → crédito en `credit` |
| Fotos rurales del Bajío de los años 50-60 | Mediateca INAH (Fondo Casasola) | Revisar condiciones de uso de cada ficha |

No usar: el cartel de la película de 1976, la portada de *Las muertas*, ni periódicos inventados con nombre y fecha.
Los rostros de las hermanas solo aparecen si es foto de prensa real citada; **nunca** generados con IA.

Pendiente técnico: la API de Commons respondió 429 desde la nube; bajar las miniaturas `1280px-` una por una
con pausa (README, «Escaneos reales»).

## 5. Imágenes para generar en Higgsfield (recortes de apoyo)

Plantilla de la skill: `isolated [sujeto], vintage photograph, sepia, high contrast, plain white background, full object visible`
→ `remove_background` → `public/assets/poquianchis/<nombre>.png` con `sticker: true`.
Nada de personas reconocibles; siluetas y objetos.

1. `rancho` — small adobe ranch house on a bare hill, Mexican Bajío 1960s, dusk, vintage photograph, sepia (esta va con fondo, `torn: true`)
2. `siluetas` — four women seen from behind wearing rebozos, standing in a row, 1960s rural Mexico, vintage photograph
3. `puerta` — old weathered wooden door with iron padlock, isolated
4. `letrero` — bent metal road sign reading "SAN FRANCISCO DEL RINCÓN", rusted, isolated
5. `pala` — old shovel stuck in dry dirt, isolated
6. `maleta` — worn cardboard suitcase tied with rope, 1960s, isolated
7. `huaraches` — pair of worn leather huaraches, isolated
8. `rosa` — dried dark red rose, isolated
9. `rebozo` — folded dark rebozo shawl, isolated
10. `rejas` — prison cell bars, 1960s Mexican jail, vintage photograph
11. `cubeta` — dented metal bucket with dried cement, isolated
12. `cruces` — simple wooden crosses on a dry hill at dusk, fog, vintage photograph (cierre)
13. `veladora` — lit votive candle in glass, isolated
14. `encaje` — strip of black lace, isolated (borde decorativo)

Costo: antes de generar, `estimate_image_cost` por lote (14 imágenes + 14 recortes de fondo) y esperar tu visto bueno.

## 6. Dirección técnica (motor)

- Plantilla: copiar `scripts/naves-cortes.py` → `scripts/poquianchis.py` (expediente, una sola toma).
  Si quieres más ritmo tipo reel de archivo: `scripts/naves-cortes-doc.py` (tomas de 1–2 s, láminas `plate`).
- Fondo `desk` oscuro, `handheld: 1`, transiciones `push-<lado>` alternadas; corte seco en «Ellas no» (esc. 6).
- Hilo rojo `string` en el mapa (esc. 4 → 8): El Salto → Loma del Ángel → León.
- Sellos `label` + `enter: "stamp"`: EXPEDIENTE Nº XX (gancho), CULPABLES (esc. 9), CASO CERRADO (cierre).
- Cambio visual cada 1.5–2 s; `focus` 2–3× sobre el dato que dice la voz.
- Zonas seguras: palabras entre y≈600 y 1450; subtítulos y≈300–500; revisar con `npm run still -- … --safe`.

## 7. Voz, música y sonido

- Voz «Jorge» (Higgsfield `generate_audio`, `elevenlabs_v4`), una toma, `[calm, curious documentary narrator, steady pace]`,
  números con letra, MAYÚSCULA en una palabra por frase. Whisper para `captionWords`, `captions.mode: "phrase"`.
- Cama musical grave (guitarra de pueblo desafinada o drone), baja ≈ −3 dB bajo «noventa y un cuerpos» y «Ellas no».
- Foley real (Epidemic vía Higgsfield): viento en loma, pala en tierra, puerta que rechina, candado, máquina de escribir, sello.
- Volumen final ≈ −14 LUFS, pico real < −1 dB.

## 8. Cuidado editorial y plataformas

- Respeto a las víctimas: sin descripciones de violencia, sin fotos de restos.
- Palabras que bajan alcance: en subtítulos usar «trata», «burdel», «víctimas»; evitar términos sexuales explícitos.
- Descripción con fuentes (UNAM, Milenio, Hemeroteca) y aviso «basado en hechos reales; cifras según la investigación de 1964».

## 9. Pasos y aprobaciones

1. Aprobar guion (o pedir ajustes) — **sin costo**.
2. Reunir imágenes reales + `FUENTES.md` — sin costo.
3. Generar los 14 recortes en Higgsfield — **cotizo y espero tu sí**.
4. Voz en una toma — **cotizo y espero tu sí**.
5. `scripts/poquianchis.py` → `videos/poquianchis.json`, stills con `--safe`, render, volumen.
6. Empaque (título, portada, descripción) con `shorts-4-empaque`.

## Fuentes consultadas

- Milenio, «Cronología: Las Poquianchis» — milenio.com/policia/cronologia-las-poquianchis-que-paso-hermanas-gonzalez-valenzuela
- Wikipedia (EN), «Delfina and María de Jesús González» — en.wikipedia.org/wiki/Las_Poquianchis
- El Financiero, «Cómo murió Delfina González Valenzuela» (2025)
- Telediario, «Las Poquianchis: significado del apodo»
- UNAM IIH, Bailón Vásquez, «Caso Las Poquianchis» (PDF)
- *Time*, «Mexico: Sisters of Shame» (1964)
- México Desconocido, «Las Poquianchis, las mujeres más despiadadas del siglo XX»
