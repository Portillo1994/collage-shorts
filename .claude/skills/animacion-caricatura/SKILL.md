---
name: animacion-caricatura
description: Produce un Short animado con personajes de caricatura para adultos (línea negra delgada, color plano, ojos blancos con pupila de punto), del guion al MP4 y los textos por red. Crea el elenco y las hojas de poses con GPT Image 2.6 Sunburst en Higgsfield y las anima en este repo. Úsalo cuando pidan un video, un personaje o una animación en el estilo de caricatura del canal. No es para collage de papel, neón ni «Códice de noche».
---

# Animación de caricatura

Un video sale de cuatro piezas: guion con chiste, elenco original, pocas poses muy buenas y sonido que manda el ritmo.

- Trazo, color y originalidad: [estilo.md](estilo.md)
- Pedir personajes, hojas y fondos en Higgsfield: [laminas.md](laminas.md)
- Articulaciones, gestos, caras, caminata y baile: [actuacion.md](actuacion.md)
- Animar, cámara, voz y sonido: [animar.md](animar.md)
- Personaje que camina, da la espalda, agarra, empuja y sube dentro de un lugar (dibujo por dibujo, **la forma elegida**): [escena-dibujada.md](escena-dibujada.md)
- El lugar con profundidad, y el cuerpo articulado para lo que no valga una hoja: [articulado.md](articulado.md)
- Canal, voz y qué no repetir: `../collage-short/canales.md`

**Estado:** cada regla marcada *(por probar)* todavía no se ha usado en un video terminado. Al probarla, quita la marca o corrígela.

## Reglas que no cambian
1. **El estilo es el de la lámina del usuario.** No se mezcla con contorno grueso, volumen, neón ni papel.
2. **Todo personaje es original.** Pasa la revisión de parecidos de [estilo.md](estilo.md) antes de hacerle hojas.
3. **Costo antes de gastar:** cotiza con `estimate_image_cost` o `estimate_audio_cost` y di el total con tope.
4. **Nada se publica** sin que el usuario lo pida.
5. Lo que se repite en todos los videos es el elenco y el trazo; cambian lugar, color dominante, chiste y primer cuadro.

## Diseño definitivo: `videos/zamna-amnesia.json`
El usuario lo aprobó el 31 dic 2026 como diseño definitivo del canal. Todo video nuevo de Frecuencia Lab parte de este: elenco propio dibujo por dibujo, lugares pintados en capas con la cámara abierta, voz en off sin mover la boca, subtítulos arriba, música de ElevenLabs de principio a fin, drop con el DJ tocando y pocos efectos grabados. Cómo está hecho: «Una historia completa con voz en off» en [escena-dibujada.md](escena-dibujada.md). El trazo y la actuación se miden contra la prueba del tlacuache (abajo); en fondos y sonido manda Amnesia.

## La medida del trazo: `videos/demo-tlacuache.json`
El usuario la aprobó el 30 dic 2026: «me encantó, es 100 % lo que busco, no más, no menos». Míralo en `referencia-animacion.webp` y copia su receta; no le agregues ni le quites efectos sin que lo pida.

- **Dibujo:** recortes de lámina tal cual, línea delgada, color plano. Fondo en código con línea más delgada (4–5 px), pocos colores y sin textura ni grano.
- **Movimiento:** personaje a 15 dibujos por segundo, cámara a 30; de pose a pose con aplastón corto; sin dibujos intermedios, sin desenfoque y sin deformar el recorte.
- **Actuación seca:** cara de harto, pausas largas, una reacción clara (voltea a la puerta) y remate corto («Bueno… una más»).
- **Cámara:** sigue la caminata, se acerca al hablar (1.22–1.3), se abre con la sorpresa (1.02) y late suave en el baile. Sin sacudidas.
- **Luz:** tinte morado de noche y una sola luz de color, detrás de los personajes.
- **Fondo vivo:** pocos personajes, un dibujo cada uno.
- **Texto:** subtítulos arriba, tamaño 66, una palabra clave en color.
- **Sonido:** voz de Jorge; para música y efectos sigue «Voz, música y sonido» de [animar.md](animar.md).

Antes de entregar otro video, pon sus cuadros junto a la referencia: deben parecer del mismo programa.

## Etapas
Las marcadas con ✋ esperan el visto bueno del usuario. Las demás siguen solas.

| # | Etapa | Sale | Pasa cuando |
|---|---|---|---|
| 1 | Investigación y guion ✋ | `videos/<v>.GUION.md` | Una sola pregunta, 35–45 s, fuentes leídas, un chiste visual por escena |
| 2 | Reparto | Tabla quién sale, qué quiere, cómo reacciona | 2 a 4 personajes del elenco; nadie está de adorno |
| 3 | Voz y música ✋ (costo) | Voz en una toma, tiempos por palabra, BPM medido | Se entiende cada nombre; ningún golpe tapa la voz |
| 4 | Animática ✋ | Video de baja calidad: poses quietas, cámara y voz | Se entiende sin sonido y ningún plano pasa de 3 s |
| 5 | Dibujos que falten ✋ (costo) | Hojas en `public/assets/elenco/<quien>/` | `recorta-lamina.py` sin avisos graves |
| 6 | Animación | Poses, bocas, parpadeos, rebotes, fondos, luz | Hojas de cuadros revisadas por escena |
| 7 | Sonido final | Efectos en los contactos, mezcla | ≈ −14 LUFS y pico < −1 dB |
| 8 | Crítica | Informe del agente `director` | 8 o más; si no, corrige y repite |
| 9 | Entrega | MP4, copia ligera, 3 portadas (9:16 y 3:4), textos por red | Todo visto por Claude antes de enviarse |

La animática (etapa 4) existe para cambiar el guion o los planos cuando todavía no cuesta: en Universo Paralello los planos y los fondos se rehicieron con el video ya terminado.

## Calidad profesional: lo que se decide antes de animar
- **Biblia del personaje** (`public/assets/elenco/<quien>/FICHA.md`): qué quiere, qué le molesta, cómo se para, cómo camina, su gesto propio, qué nunca haría, colores exactos y altura contra los demás.
- **Guion de color:** un color dominante por escena; el golpe de la historia es el cuadro con más contraste.
- **Variedad de planos:** mínimo 3 tamaños, y el lugar visto desde dos lados. Nadie pasa más de 3 s de espaldas.
- **Chiste con remate:** preparación, pausa, remate, reacción. La pausa es lo que lo hace gracioso.
- **Primer cuadro:** algo ya está pasando y la pregunta está en pantalla.
- **Cierre:** regresa al cuadro 0 para que se repita sin corte.

## Comandos
```
python3 scripts/recorta-lamina.py <lámina> <carpeta> --nombres a,b,c   # lámina → PNG sin fondo, misma escala, pies alineados
node scripts/vista.mjs videos/<v>.json 0 1.5 3 --guia                  # hoja de cuadros en ~1 s
python3 scripts/revisa-guion.py videos/<v>.json                        # planos largos, texto que caduca
npx tsc --noEmit
npm run -s render -- videos/<v>.json                                   # 7–8 min: en segundo plano
python3 scripts/revisa-video.py <mp4> <carpeta temporal> videos/<v>.json
npm run -s portada -- videos/<v>.json
```

## Costos de referencia (30 dic 2026; vuelve a cotizar)
| Pieza | Créditos de Higgsfield |
|---|---|
| Una hoja en 4K, calidad alta | 3.25 |
| Un movimiento de 24 dibujos (2 hojas) | 6.5 |
| Personaje nuevo completo (4 hojas) | 13, más repeticiones |
| Voz de un Short (una toma) | ≈ 3.5 |
| Música de 30 s | ≈ 4.4 |

Con el elenco ya hecho, un video cuesta la voz, la música y las hojas de lo que falte. Lo caro es el elenco, y se paga una vez.

## Después de cada video
Anota aquí, en una línea, lo que el usuario pidió cambiar y lo que el director marcó como grave.
- *Prueba del tlacuache:* costó 0.69 de voz; la música se hizo en código, gratis. El usuario lo aprobó tal cual.
- *Prueba de la paloma:* 13 créditos en sus 4 hojas; voces y música sin costo. Pendiente la opinión del usuario.
- *Prueba del festival:* 0 créditos. Pedida para que los personajes vivan dentro de la escena (espaldas, caminata, objetos). Preguntó si había otra forma de mover.
- *Comparación de movimiento:* entre esqueleto, dibujo por dibujo y esqueleto elástico, eligió **dibujo por dibujo**.
- *Festival dibujo por dibujo:* 13 créditos (4 hojas del tlacuache: espaldas, frente, lata, empuja y sube). Se le explicó la diferencia con video de IA y confirmó: «Seguimos dibujo por dibujo».
- *Entrada del festival:* 13 créditos (4 hojas de la paloma: espaldas, frente, revisa pulsera, abre cadena). Las 32 poses salieron bien a la primera. Pendiente su opinión.
- *Universo Paralello:* los movimientos mecánicos se notan primero en brazos y pies; cada lugar necesita su propio fondo; el golpe musical no debe subir de volumen sobre la voz; los personajes van dentro del fondo, no encima; varios parpadeos a la vez delatan el truco.
- *Amnesia (serie Zamna, 1):* 9.72 créditos (voz y dos hojas). Indicación del usuario: los personajes actúan y la voz va solo en off. El director dio 7.1 y luego 7.8; lo grave fue que no se veía la acción que contaba la voz (la gente entrando), que faltaba el año y que el chiste salía antes que la palabra. Regla: cada verbo de la voz se ve en pantalla, en su segundo.
- *Amnesia, versiones 2 a 4:* 42.37 créditos, 52.09 con la primera (5 fondos, 2 láminas y 3 canciones de 6.54). Pidió lugares más ricos y en capas con la cámara más abierta, efectos que no suenen a caricatura, música desde el segundo 0, el drop cuando sale el DJ y otra canción a 128 BPM. Aprobada como diseño definitivo.
