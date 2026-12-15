# Estilo editorial (motion graphics de papel)

Análisis de la muestra «Editorial Motion Graphics» del selector Faceless Channel de Higgsfield
(30 s, 600×338, 24 fps, 8 cortes) y cómo se reproduce con este motor en vertical.
Solo se toma el lenguaje visual; los temas, escenas y personajes de cada video son nuestros.

## Lo que se ve, toma por toma

| Tiempo | Toma | Recursos |
|---|---|---|
| 0–3 s | Estudio: caballete, banco, modelo sentada sobre una tarima de duelas rasgada | Disco carmesí detrás del sujeto · flecha curva de dos puntas que se dibuja entre caballete y modelo · recortes con borde blanco |
| 3–6.5 s | Primer plano del pintor; el boceto se llena de color con la brocha | Clip animado (IA) · el color entra como pincelada carmesí y luego aparece la pintura completa |
| 6.5–10 s | Plano general: el pintor descuelga el cuadro y sale de cuadro caminando | Figura recortada que camina (clip IA) · caballete vacío · dos rayas de plumón bajo el caballete |
| 10–13 s | Pared con cuadrícula; hojas con la imagen en trama caen y se apilan frente al disco | Pila de hojas que crece · llave «}» carmesí que mide la pila |
| 13–16.5 s | Macro de la pila (profundidad de campo) | Llave grande + letra a mano («m») que se escribe |
| 16.5–20 s | Mano gigante en blanco y negro sella con un sello de madera; cinta carmesí sale debajo | Mano recortada (escala exagerada) que entra de lado · cinta que se desenrolla |
| 20–23 s | Pared de museo con tachuelas rojas y cordón; la mano quita la pintura del marco | Marco barroco recortado · mano que se lleva la imagen |
| 23–30 s | Marco vacío; multitud de espaldas en blanco y negro llena la parte de abajo | La multitud crece por capas · círculo a mano alrededor del marco · el disco carmesí se rellena a garabatos · rayas abajo |

## Reglas del estilo

- **Paleta**: papel crema con fibras y motitas (`#E8DFCC`), tinta casi negra (`#1E1A16`), **un solo acento carmesí** (`#8E1B3C`)
  en el disco, la ropa de la figura principal y todo lo dibujado a mano. Lo demás va en blanco y negro con trama.
- **Escenario**: pared y piso del mismo papel, con línea de horizonte suave; a veces cuadrícula tenue (papel milimétrico).
- **Recortes**: figuras y objetos con borde blanco tipo sticker y sombra corta; el sujeto principal va a color (carmesí),
  los secundarios en blanco y negro.
- **Disco carmesí** detrás del sujeto como ancla de la composición; al final puede «rellenarse» a garabatos.
- **Plumón**: flechas curvas, llaves, círculos que se pasan de largo, rayas de subrayado, letra a mano. Siempre se dibujan
  en pantalla (0.4–0.7 s), nunca aparecen de golpe.
- **Subtítulos**: 1–3 palabras en mayúsculas, letra de máquina, tinta sobre etiqueta crema con sombra; cambian de golpe.
- **Cámara**: acercamientos lentos y cortes secos; nada de transiciones vistosas.
- **Escala**: objetos de distinta escala en el mismo plano (mano gigante, multitud diminuta).

## Cómo se hace aquí

| Recurso | Pieza del motor |
|---|---|
| Pared, piso, cuadrícula | `"bg": {"type": "editorial", "floor": 1250, "grid": true}` |
| Disco carmesí | capa `sun` con `"color": "#8E1B3C"` |
| Recortes con borde blanco | `image` con `"sticker": true` (PNG sin fondo) y `"bw": true` para los secundarios |
| Fotos o grabados | `image` con `"torn": true, "bw": true` |
| Plumón | capa `mark` con `kind`: `arrow` (`flip`, `bend`, `both`), `brace` (+ `text`), `circle`, `underline`, `fill`, `cross`, `text` |
| Pila de hojas | capa `stack` (`count`, `every`, `src`, `gap`, `tilt`) |
| Personajes que se mueven (pintar, caminar) | genera el clip con IA y ponlo con la capa `video` (`sticker`, `bw`, `loop`) |
| Subtítulos de etiqueta | `"captions": {"mode": "tag"}` (+ `captionKeywords` en carmesí, `captionAt` por escena) |

Ejemplo completo: `videos/editorial-demo.json` (`npm run still -- videos/editorial-demo.json 2.2 7.9 14.5`).

Para los recortes generados con IA, pide al modelo: «isolated [sujeto], vintage engraving / halftone photograph,
black and white, [prenda] in deep crimson, plain white background, full figure visible» y quita el fondo antes de usarlos.
