# Personaje dibujado dentro de un lugar con profundidad

Forma principal de mover a los personajes. Ejemplo: `videos/demo-festival.json` (22 s), código en `src/lib/caricaturaFestival.ts`. El lugar (cámara, orden de lejos a cerca, público, sonido) está explicado en [articulado.md](articulado.md); aquí va el personaje.

## Qué hojas usa
De espaldas `atras-1…8`, de frente `frente-1…8`, de lado `camina-1…8`, `lata-1…8`, `empuja-1…4`, `sube-1, 2, 4` y las 5 vistas `vista-1…5` (frente, 3/4, lado, 3/4 de espaldas, espaldas). Textos para pedirlas: [laminas.md](laminas.md), hojas A y D a H.

## Cómo se arma
- `heroe(t)` devuelve qué dibujo toca, si va volteado y dónde pisa (x, y, z). `dibuja()` lo pone ahí con `proy()`.
- **Tamaño (`TAM`)**: cada hoja sale a otra escala. Se iguala por la altura de pie y se confirma con el ancho entre orejas. Meta: 1290 unidades.
- **Pie que no patina**: el dibujo cambia según la distancia recorrida (`VUELTA`), no según el reloj. Unos 7 dibujos por segundo; el avance y la cámara van a 30.
- **Caminata de espaldas**: el pie de atrás queda más cerca de la cámara, así que el dibujo baja un poco (`CERCA`: contacto 45, baja 20, paso 0, sube 25).
- **Giros**: 0.2 s de una vista intermedia (3/4 de espaldas o lado) entre dos direcciones.
- **Objeto en la mano**: puño vacío en el dibujo y el objeto detrás, en el centro del hueco (`PUNO`). Se asoma arriba y abajo de los dedos.
- **Agarrar algo del lugar**: primero la mano, luego el objeto. El personaje se para donde su mano dibujada cae sobre el objeto (`PARADO`).
- **Empujar**: el dibujo se ancla por las palmas. Lo que avanza la caja sale de cuánto se separa el pie apoyado de las palmas (`EMPUJE`).
- **Escalones**: el escalón mide lo que sube el pie en el dibujo; el cuerpo llega en 0.1 s.
- **Mano sobre la mesa**: el cuerpo va detrás y el brazo se vuelve a dibujar encima, recortado.
- **Que nada le estorbe**: revisa quién queda delante de la cámara o detrás de su cara en cada toma.

## Dos personajes que se tocan
Ejemplo: `videos/demo-entrada.json` (22 s), código en `src/lib/caricaturaEntrada.ts`; reutiliza el lugar del festival, que ya exporta escenario, suelo, gente de fondo y utilería.
- **Hojas de la paloma**: `atras-1…8`, `frente-1…8`, `pulsera-1…8` (detiene, señala, agarra la muñeca, revisa, sospecha, pone la pulsera, aprueba), `cadena-1…8` (ve el gancho, lo toma, abre, da el paso, cierra, palmadita) y `vista-1…5`.
- **Que las manos coincidan**: mide el centro del hueco de la mano (`MANO`) y coloca al otro para que su muñeca caiga ahí. Si queda una diferencia de altura de hasta 5 %, uno se encoge y el otro se estira (`sy`).
- **Orden**: cuerpo de quien agarra atrás, el otro encima, y otra vez solo la mano de quien agarra, recortada.
- **Jalón**: el que es jalado se inclina desde los pies (`inclina`); los pies no se mueven.
- **Objeto que cuelga (cadena)**: largo fijo; cuelga más entre más cerca está la mano, y se mece al moverse. El extremo sigue el hueco de la mano.
- **Detalle que sigue al personaje (pulseras)**: un punto, un ángulo y un grueso por dibujo (`MUNECA`). Revisa que no cambie de brazo al voltear.
- **Paso corto de lado**: se corre en el momento en que cambia el dibujo, con las piernas abiertas; así no patina.
