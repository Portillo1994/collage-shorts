# Actuación: articulaciones, gestos y peso

Dos formas de mover a un personaje. Elige antes de pedir dibujos:

| Forma | Cómo se mueve | Úsala para | Código |
|---|---|---|---|
| **Recorte** (este estilo) | Cambia de dibujo; en código solo se mueven ojos, párpados, cabeza completa, aplastón e inclinación | Hablar, señalar, caminar, bailar por poses | `src/lib/caricatura.ts` |
| **Dibujado en código** | Codos, rodillas y columna se doblan de verdad en cada cuadro | Correr, cargar, caerse, movimiento continuo | `src/lib/peludo.ts`, `src/lib/actores.ts` (otro trazo) |

**Límite del recorte:** entre dos poses el brazo no se dobla, salta. Si un gesto necesita verse pasar (lanzar, abrazar, servir), pide 1 o 2 dibujos intermedios en la hoja C. Para acciones dentro de un lugar hay hojas propias: [escena-dibujada.md](escena-dibujada.md).

*(probado aquí)* = visto en la prueba del tlacuache. *(de Peludo)* = visto en videos dibujados en código; en este estilo sirve para describir los dibujos que se piden y para revisarlos.

**La medida es la prueba del tlacuache** (ver [SKILL.md](SKILL.md)): lo *(probado aquí)* manda; lo demás solo se usa si el guion lo necesita.

## Articulaciones
- **Brazo** *(de Peludo)*: el movimiento nace en el hombro; el codo llega después y se dobla solo hacia adelante; la mano llega al final. Al caminar, el hombro va unos 38° a cada lado y el codo se dobla de 12° a 28°; al correr, el codo va cerrado, de 62° a 88°.
- **Los dos brazos no son iguales** *(de Peludo)*: uno se mece 14 % menos y llega un poco tarde. Con simetría exacta se ve mecánico.
- **El brazo se detiene un instante en los extremos** y pasa rápido por abajo; nunca a velocidad pareja.
- **Pierna** *(de Peludo)*: el pie sale empujando con la punta, sube la rodilla, se adelanta de más y regresa un poco para apoyar.
- **Pie** *(de Peludo)*: apoya el talón con la punta arriba (unos 24°), baja la planta, rueda sobre los dedos (unos 46°) y se despega. Pie plano todo el tiempo = robot.
- **Columna:** el pecho se inclina primero y la espalda se curva después. Al cargar, el cuerpo se va al lado contrario del peso.
- **Muñeca, dedos, cola, orejas y pelo** *(de Peludo)*: llegan tarde, se pasan y regresan. En código, `inercia()`; en recorte, dibuja la cola y el pelo en otra posición en cada pose.

## Caminata
- 8 dibujos por ciclo: contacto, baja, paso, sube, y lo mismo con la otra pierna. Un ciclo por segundo a 120 BPM: cada pisada cae en el tiempo *(probado aquí)*.
- Brazo contrario a la pierna de adelante. El cuerpo baja justo después de apoyar y sube al pasar sobre la pierna.
- El mundo avanza **lo que mide el pie apoyado** en cada dibujo, no una velocidad fija: así no patina *(probado aquí)*. Mide `PASOS` en la hoja D de cada personaje, como en `caricatura.ts`.
- La forma de caminar cuenta quién es: cansado = cabeza adelante y pies que casi arrastran; seguridad = pecho afuera, pasos cortos y brazos separados.

## Cambio de pose *(probado aquí)*
1. 0.12 s antes se inclina unos 2° al lado contrario.
2. Entra el dibujo nuevo aplastado (7 %), se estira de más y asienta en unos 0.3 s. Se ancla en los **pies**, nunca en el centro.
3. La cabeza se cambia aparte del cuerpo, así puede hablar en cualquier pose.
4. Sostén 0.4–1.2 s. El remate se sostiene más.

## Gestos con las manos
| Intención | Cuerpo y manos |
|---|---|
| Explica, se queja | Palmas arriba a los lados, hombros subidos *(probado aquí)* |
| Ya me voy, ordena | Brazo recto señalando y la otra mano en la cintura *(probado aquí)* |
| Platica | Una palma abierta, el otro brazo suelto *(probado aquí)* |
| No pasas | Brazos cruzados; solo mueve los ojos y el pico o la boca *(probado aquí, paloma)* |
| Revisa la lista | Tabla en una mano, dedo sobre el papel, pupilas abajo; levanta la mirada al hablar *(probado aquí, paloma)* |
| Adelante, pasa | Pulgar hacia la puerta, cuerpo quieto *(probado aquí, paloma)* |
| Piensa | Mano en la barbilla, pupilas arriba y a un lado |
| Se niega, alto | Palma al frente, la otra mano en la cintura; la palma va por delante de quien recibe *(probado aquí, paloma)* |
| Secreto | Mano junto a la boca, cuerpo inclinado hacia el otro |
| Se rinde | Hombros caídos, brazos colgando, cabeza abajo |

- El gesto empieza un poco antes de la palabra importante y su punto más fuerte cae en ella.
- Un gesto por idea. Si cada palabra trae uno, ninguno se nota.
- Una mano que sube no cruza la cara. Las manos van por debajo de la mandíbula en las poses que hablan.

## Gestos de la cara
Este estilo casi no usa cejas: la emoción está en el **párpado recto**, la pupila y la boca.

| Emoción | Párpado | Pupila | Boca |
|---|---|---|---|
| Neutral, harto | A la mitad *(probado aquí)* | Al centro | Recta |
| Sospecha | Uno más bajo que el otro | A un lado | Chueca |
| Sorpresa | Abierto por completo | Más chica | O |
| Miedo | Abierto | Muy chica, temblando poco | Dientes apretados |
| Gusto que no admite | A la mitad | Hacia lo que le gusta | Sonrisa de un lado *(probado aquí)* |
| Tristeza | Inclinado hacia afuera | Abajo | Hacia abajo, chica |

- Con los dibujos actuales el código solo **cierra** el ojo y **mueve** la pupila. Un ojo más abierto que el del recorte necesita otra cabeza: pídela en la hoja B si el guion trae sorpresa o miedo.
- Parpadeo de 0.1 s, cada 2.3–4.2 s y distinto en cada quien. Parpadea también al cambiar de idea o de mirada *(probado aquí)*.
- **Reacción completa** *(probado aquí)*: ojos → 0.1 s → voltea el cuerpo → pausa → regresa → responde. Mover solo la pupila casi no se nota en el teléfono.

## Diálogo entre dos *(probado aquí, paloma y tlacuache)*
- Se miran de frente: uno de los dos se voltea (`scale(-1 1)`). El alto y corpulento un poco atrás.
- La cámara se carga hacia quien habla, sin sacar del cuadro a quien escucha; en la frase que cambia todo, quien habla se queda solo.
- Pausa de 0.4 a 0.5 s entre una línea y la respuesta seca. Quien escucha parpadea o baja la mirada, nada más.
- Quien va a bailar a escondidas primero voltea a ver si alguien lo mira.

## Baile
- Una pose por tiempo, con el aplastón más fuerte y la caída en el bombo: baja rápido, sube lento *(probado aquí)*.
- Cada quien con su retraso (hasta 0.05 de tiempo) y su amplitud (±12 %): un grupo idéntico parece copia *(de Peludo)*.
- El fondo baila con menos fuerza que el protagonista.

## Personajes de fondo *(probado aquí)*
Un solo dibujo alcanza: respira (0.7 %), parpadea con su reloj, sigue con la pupila a quien pasa y se aplasta 3.5 % con el bombo cuando hay fiesta.

## Hoja de actuación de cada protagonista
Antes de la hoja C escribe en su `FICHA.md`: cómo se para, cómo camina, **su gesto propio**, qué hace cuando escucha, cómo se enoja y qué nunca haría. De ahí salen las 8 poses; no uses las mismas para todos.

## Señales de que se ve mecánico
Los dos brazos en espejo · todo arranca y para junto · pie plano · codo recto · velocidad pareja · parpadeos a la vez · el cuerpo gira pero la cola no se entera · quien escucha está congelado.
