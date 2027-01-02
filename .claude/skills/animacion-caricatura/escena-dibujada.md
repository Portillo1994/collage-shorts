# Personaje dibujado dentro de un lugar con profundidad

Forma principal de mover a los personajes. Ejemplo: `videos/demo-festival.json` (22 s), código en `src/lib/caricaturaFestival.ts`. El lugar (cámara, orden de lejos a cerca, público, sonido) está explicado en [articulado.md](articulado.md); aquí va el personaje.

## Qué hojas usa
De espaldas `atras-1…8`, de frente `frente-1…8`, de lado `camina-1…8`, `lata-1…8`, `empuja-1…4`, `sube-1, 2, 4` y las 5 vistas `vista-1…5` (frente, 3/4, lado, 3/4 de espaldas, espaldas). Textos para pedirlas: [laminas.md](laminas.md), hojas A y D a H.

## Cómo se arma
- `heroe(t)` devuelve qué dibujo toca, si va volteado y dónde pisa (x, y, z). `dibuja()` lo pone ahí con `proy()`.
- **Tamaño (`TAM`)**: cada hoja sale a otra escala. Se iguala por la altura de pie y se confirma con el ancho entre orejas. Meta: 1290 unidades.
- **Pie que no patina**: el dibujo cambia según la distancia recorrida (`VUELTA`), no según el reloj. Con hojas de 8, unos 7 dibujos por segundo; con hojas de 24, unos 30. El avance y la cámara van a 30.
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

## Una historia completa con voz en off
Ejemplo: `videos/zamna-amnesia.json` (45 s, 128 BPM), código en `src/lib/caricaturaAmnesia.ts`. Es el molde de la serie de Zamna: cópialo para la siguiente noche.
- **Lista de tomas (`TOMAS`)**: cada una dice en qué segundo entra, la cámara al empezar y al terminar (`[x, z, alto, horizonte]`) y qué pasa. Se cambia de lugar o de plano sin tocar lo demás.
- **Actor de una línea (`Act`)**: hoja, dibujo, dónde pisa y desde cuándo; la función pone tamaño, pies, sombra, parpadeo, pulseras y lo que lleva en la mano.
- **El elenco interpreta a gente real**: garza = filósofo, caracol = DJ. Se cuenta la historia sin dibujar la cara de nadie.
- **Historia MX: la historia la actúan los personajes; el guajolote sale a cuadro y mueve el pico en pocos momentos clave** (regla del usuario: `.claude/skills/collage-short/canales.md` → «el que cuenta sale a cuadro, la historia la actúan los demás»; cómo, en `animar.md` → «Ojos y boca»). En Frecuencia Lab la voz es en off y **nadie mueve la boca**. De los personajes de un solo dibujo tienen la boca abierta: contador, gallo, turista, cono, polilla, puercoespín; `tlacuache/baila-4` también. No van en primer plano.
- **Lugares** (pintados y en capas, `src/lib/fondosAmnesia.ts`; cómo se piden y separan: `laminas.md` §3): el festival en la selva (`festival()`, con luces de fiesta o de limpieza), el patio de Ibiza (`ibiza()`, de día, de noche y con fiesta), la cabina de cerca (`deCerca()`) y el camino (`afuera()`).
- **Música**: pista de ElevenLabs a tempo exacto (mídelo) cortada en compases en `scripts/zamna-amnesia-audio.py`. Aunque se le pida un drop, la pista sale pareja: el drop se arma ahí (se quitan bajos y agudos en la subida, respiro, y entra todo con palmas, platillos y golpe grave).
- **Compás del drop**: `SOLO` y `elDrop()` en `caricaturaAmnesia.ts` abren 4 golpes para el DJ en el golpe 39; lo que sigue en `TOMAS` (y la voz) corre `SOLO.corre` después. Todo lo que late usa `golpes(t)`, así cambiar de tempo es cambiar `PULSO`. Haz que el video dure compases enteros para que el bucle caiga en el tiempo. Luces: `lucesDJ()`.
- **Hojas nuevas**: `garza/` (cuelga, martillo-1 y 2, juzga, blanco, rasca, libreta, listo) y `caracol/` (mezcla-1 y 2, disco, oye, encoge, una, baila-1 y 2). Los ojos del caracol se tapan a mano para parpadear (`OJOS_K`).
- **Subtítulos**: nada claro detrás del texto (y de 220 a 400): ni luna, ni sol, ni pared blanca. Cada página se corta por idea con `"salto": true`.

## Meter personajes en un lugar pintado sin rehacer el piso (molde: `src/lib/caricaturaPescado.ts`)
- Todo se mide en px de la pintura y la cámara es {x, y, k}; personajes y piso van en el mismo grupo, así nadie patina. Solo lo lejano (montes, cielo) corre menos.
- **Para que quede adentro:** lo que lo tapa (platos, escritorio) se dibuja otra vez encima de él. Como el objeto no se mueve, no hay que rellenar nada detrás.
- **Para que toque las cosas:** tabla con el punto de la mano en cada dibujo; el objeto sigue ese punto y la mano se recorta en círculo y va encima.
- Muros claros detrás del subtítulo: `techo()` oscurece la parte de arriba.
