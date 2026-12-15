# Benito Juárez: 12 escenas verticales (Higgsfield)

Imágenes 1520×2688 (9:16) generadas con GPT Image 2.6 en Higgsfield, con dos cuadros
del video de referencia como guía de estilo. Sin texto en la imagen: los subtítulos y rótulos
se agregan en Remotion.

## Estilo del video de referencia

- **Fondo:** papel artesanal crema con fibras y motas visibles.
- **Figuras:** recortes de foto antigua en blanco y negro con trama de medios tonos, borde
  blanco de papel, orillas un poco rasgadas y sombra corta.
- **Color:** un solo acento, azul petróleo apagado (~#1E5A6E), en un gran círculo de papel
  detrás del sujeto y en trazos de marcador a mano (arcos, flechas, subrayados, líneas
  punteadas). Verde salvia solo en fragmentos de mapa antiguo.
- **Detalles:** tiras de cinta adhesiva translúcida, mapas rotos, capas de papel con
  profundidad, luz suave de estudio, aspecto de stop-motion.
- **Movimiento en la referencia:** acercamientos lentos, paneos que siguen una cadena de
  objetos, manos que colocan piezas, objetos que entran deslizándose.
- **Subtítulos de la referencia:** mayúsculas monoespaciadas con contorno, abajo (en este
  canal van en el tercio superior).

## Escenas

| # | Archivo | Momento | Qué se ve |
|---|---|---|---|
| 1 | escena-01.jpg | Gancho | Retrato de Juárez ante el círculo, mapa de México |
| 2 | escena-02.jpg | 1806, San Pablo Guelatao | Niño zapoteco pastor con ovejas, laguna, sierra |
| 3 | escena-03.jpg | 1818, a los 12 años | Camina solo hacia la ciudad de Oaxaca |
| 4 | escena-04.jpg | Taller del encuadernador | Le dan un libro; prensa de encuadernar |
| 5 | escena-05.jpg | Abogado (1834) | Juárez joven, balanza, libros de leyes, pluma |
| 6 | escena-06.jpg | Gobernador de Oaxaca (1847) | Palacio de gobierno, Juárez en la escalinata |
| 7 | escena-07.jpg | Exilio en Nueva Orleans (1853–1855) | Manos que enrollan puros, barco de vapor |
| 8 | escena-08.jpg | Leyes de Reforma | Firma con pluma; iglesia y gobierno separados |
| 9 | escena-09.jpg | Gobierno itinerante | Carruaje negro cruzando el desierto, ruta en el mapa |
| 10 | escena-10.jpg | Intervención francesa | Corona imperial, soldados franceses, barcos |
| 11 | escena-11.jpg | 1867, la República restaurada | Corona rota en el suelo, Juárez ante Palacio Nacional |
| 12 | escena-12.jpg | Legado / cierre | Retrato en marco oval rodeado de objetos de su vida |

## Trabajos de Higgsfield

1 e574033c · 2 f7cec1e7 · 3 b3d95163 · 4 0e94c4a8 · 5 ea27bea3 · 6 bfaaa9e1 ·
7 1864a98f · 8 89844061 · 9 cd113385 · 10 54f2b3ae · 11 e0d49301 · 12 6db66732

## Piezas para animar en código

Para mover los elementos (no solo la cámara), cada lámina usada se separó en `escena-NN-fondo.jpg` (la lámina sin la pieza)
y recortes PNG sin fondo. Las dos versiones se generaron en Higgsfield (GPT Image 2.6) con la lámina como referencia:
«remove ONLY …, keep everything else pixel-identical» para el fondo e «isolate ONLY … on a flat pure white background»
para la pieza; el fondo blanco se quita con relleno desde los bordes.

| Lámina | Piezas | Movimiento |
|---|---|---|
| 01 | `retrato.png` | sube y se asienta; sacudida en «odiaba»; se inclina de «héroe» a «enemigo» |
| 02 | `nino-pastor.png`, `oveja-1..3.png` | las ovejas entran, pastan, se van con el hacendado y se dispersan en «rompió» |
| 03 | `nino-camino.png` | sube por el camino y se hace chico |
| 05 | `balanza.png` | se mece y queda nivelada en «iguales» |
| 06 | `gente.png` (+ soldados de `assets/juarez`) | la gente sube desde abajo; las tropas cruzan |
| 08 | `mano-pluma.png` | la mano escribe la firma (trazo `scribble`) |
| 09 | `carruaje.png`, `rueda-*.png` | el carruaje cruza con las ruedas girando; un punto recorre la ruta |
| 11 | `corona.png` | cae y rebota |
| 12 | `obj-*.png` | los objetos entran uno por uno |

Motor: `move` (claves dx/dy/rotate/scale), `spin` y `bob` en cualquier capa (`src/types.ts`). Guion de escenas: `scripts/benito-juarez.py`.
