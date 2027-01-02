# Animar

Ejemplo que funciona: `src/lib/caricatura.ts` + `videos/demo-tlacuache.json` (camina, habla, voltea y baila en 12 s; capa `caricatura`). Sonido: `scripts/demo-tlacuache-audio.py`.
Diálogo de dos: `src/lib/caricaturaPaloma.ts` + `videos/demo-paloma.json` (20 s) y `scripts/demo-paloma-audio.py`. Una escena nueva = un archivo propio y una línea en `src/lib/caricaturas.ts`; en el JSON, `"escena"` en la capa.

Este estilo se anima con pocos dibujos y buena actuación. Lo que se ve barato no es tener pocos cuadros, es que todo se mueva a la vez y a la misma velocidad.

## Movimiento
Reglas generales; los valores de codos, pies, gestos y caras están en [actuacion.md](actuacion.md).
1. **De pose a pose.** Sostén cada pose 0.4–1.2 s y cambia en 2–4 cuadros: anticipa hacia el lado contrario, pásate un poco, asienta.
2. **Personaje a 15 dibujos por segundo, cámara a 30.** Cada dibujo dura 2 cuadros; la cámara, la luz y los fondos van fluidos. La caminata cambia de dibujo 8 veces por vuelta y el mundo avanza lo que mide el pie apoyado.
   **Con hojas de 24 dibujos** (todo movimiento nuevo, ver [laminas.md](laminas.md)): un dibujo por cuadro, a 30 por segundo; no lo redondees a 15. Un ciclo al caminar dura 0.8 s; al correr, unos 0.65 (se salta algún dibujo). Si la acción debe durar más, sostén la pose final, no alargues cada dibujo. El avance sigue saliendo de la distancia (`VUELTA`), para que el pie no patine.
3. **Nada arranca junto:** ojos → cabeza → pecho → brazo → mano → ropa, pelo y cola, con 1–2 cuadros entre uno y otro.
4. **Arrastre en todo lo que cuelga.** Usa la idea de `inercia()` (`src/lib/peludo.ts`): el rebote sale del movimiento, no de un seno.
5. **Nadie es estatua ni gelatina.** En una pausa solo respira, parpadea y mueve la mirada.
6. **Cada uno con su reloj:** semillas distintas para parpadeo y respiración; nunca dos parpadeos juntos.
7. **Peso:** pies clavados al piso, sombra de contacto y aplastón al caer. Lo que se carga cambia la postura.
8. **Quien escucha también actúa,** 0.1–0.3 s después.

## Con actuaciones de 24 dibujos
Molde: `src/lib/caricaturaAmnesia.ts`, datos en `src/lib/actuaAmnesia.json`.
- `actuacion('palanca', t, [1.0, 1], [1.5, 9], …)`: en tal segundo, tal dibujo; entre claves pasan los de en medio. Así el gesto cae con la voz y se sostiene donde importa.
- `vuelta('baile', t, 24, 8)`: bucle al compás; el dibujo 1 cae en el golpe.
- Camina: el dibujo se elige por la **distancia** recorrida (`anda(dist)`), no por el tiempo. Así el pie no patina.
- Lo que aún resbale entre un dibujo y otro lo ponen las piernas: se mide el talón que pisa en cada dibujo (`APOYO`) y `ladea()` las inclina unos grados desde la cadera; el cuerpo avanza parejo y el pie queda clavado.
- Lo que el personaje lleva puesto (pulseras, fecha) va en **todos** sus dibujos: muñeca medida por dibujo (`scripts/munecas-amnesia.py`). Si falta en uno, parpadea.
- Una pose quieta de más de 1 s lleva parpadeo y mirada (`quieto()`).
- Varias personas haciendo bucle: cada una con su desfase y distinto número de dibujos.
- Los párpados ya vienen dibujados: no agregues parpadeo encima.
- Una actuación sirve en varias tomas: al revés (abrir y cerrar la cadena), por pedazos o con otro encuadre.

## Ojos y boca
- Los ojos se mueven en código encima del recorte con los datos de `ojos-lamina.py`: así miran y parpadean sin pedir más hojas. Mover solo la pupila casi no se nota en el teléfono: si la reacción importa, voltea al personaje entero (0.1 s después de los ojos).
- Un personaje que narra (guajolote, `videos/pescado-moctezuma.json`): una sola lámina con la cabeza en dos vistas y 4 aberturas cada una; `habla_guajolote()` en `scripts/hojas-historia.py` pega solo la cabeza nueva sobre el cuerpo de siempre, para que no brinque. Las formas salen solas de las palabras y del volumen de la voz (`scripts/pescado-moctezuma.py` → `src/lib/bocasPescado.json`), cada una dura 2 dibujos o más, y `cuenta()` mezcla hablar con voltear. Si otro pasa por enfrente mientras habla, que pase por detrás. Con solo el pico se ve tieso: `vivo()` agrega parpadeos y un ladeo de 2.4° con aplastado en las sílabas fuertes (los ladeos seguidos se suman; si se reemplazan, la cabeza brinca). Mide la voz cada 20 ms: los tiempos de Whisper fallan hasta 0.3 s en nombres largos. Encuadre de cintura arriba cuando empieza a hablar.
- **Hablar en cualquier postura sin pedir bocas nuevas:** cuerpo sin cabeza (`sin_cabeza()` en `scripts/hojas-refranes.py`) y encima la cabeza que habla del elenco, puesta y girada en el cuello (`habla()` en `src/lib/caricaturaRefranes.ts`). Sirve sentado, acostado o gesticulando con las alas.
- La boca sigue los tiempos por palabra de Whisper con las 8 formas de la hoja B; máximo 8 cambios por segundo y cerrada en M, B, P. La cabeza completa se cambia sobre el cuerpo sin cabeza (`<pose>-cuerpo.webp`).
- La mirada llega antes que el cuerpo y apunta a lo que nombra la voz.

## Cámara y planos
- Reglas en `../collage-short/camara.md`. Un motivo por movimiento; ningún encuadre de más de 3 s.
- La cámara no puede salirse del dibujo: limita el zoom según el tamaño del fondo.
- Personajes **entre** las capas del fondo, con algo delante y el pie en su sombra. Misma luz de color para personaje y fondo.

- La luz de una puerta o un foco va detrás del personaje: encima lava sus líneas negras.

## Voz, música y sonido
- Voz del canal en una sola toma (`../collage-short/SKILL.md`, «Voz»); escribe como suena lo que se pronuncie mal («Paralelo»).
- Segundo personaje: una voz distinta. Para probar sin gastar sirve Piper `es_MX-ald-medium` (libre), bajada 12 % de tono; falla con frases de una palabra. Para publicar, pregunta si se cambia por una de ElevenLabs.
- Titular que estorba al baile: `captions.hold` (segundos que se queda tras la última palabra).
- Tiempos por palabra con Whisper. La imagen llega con la palabra, nunca más de 0.2 s antes.
- Música con BPM medido; los cambios de plano caen en el tiempo. El golpe musical queda al volumen de la voz.
- **Efectos (corregido por el usuario el 31 dic 2026: «suenan muy de caricatura»):** nada de golpes, silbidos ni pasos sintéticos. Pocos sonidos, grabados de verdad (`search_sound_effects` / `download_sound_effect` de Higgsfield, sin subirlos a git), solo donde cuentan algo que se ve, y siempre por debajo de la música. Silencio corto antes del remate.
- **La música suena desde el segundo 0 hasta el final:** cuando la escena la «apaga» se filtra y baja un poco, pero nunca se corta (salvo el respiro de un cuarto de segundo antes del drop).
- **El drop cae justo cuando el DJ sale tocando**, y tiene un compás para él solo, sin voz, con luces que laten al tiempo. Antes, casi dos segundos de subida sin bajos.

## Revisión antes del render
- Hojas de cuadros con `vista.mjs` por escena, y cada segundo donde alguien cambia de pose, cuadro por cuadro.
- Apaga el texto: ¿se entiende? ¿Quién es el protagonista en cada plano?
- Caras partidas por la orilla, manos que tapan caras, objetos que flotan, piezas que saltan de lugar.
- Zonas seguras: nada importante arriba de y=220, abajo de y=1520 ni a la derecha de x=930 entre y=720 y 1520.
- Prueba primero 6–8 s del personaje nuevo antes de animar el video entero.

## Intermedios sin créditos (`scripts/intermedios.py`, `scripts/intermedios_refranes.py`)

Dobla los dibujos que ya existen de una pose a la siguiente, un dibujo por cuadro (30 por segundo). Aprobado por el usuario y usado en todas las acciones grandes de `videos/refranes.json`. Para un video nuevo parte de `intermedios_refranes.py`: sirve con cualquier personaje (una lista de poses con sus segundos, `ESC`) y la escena sólo pide `cuadro(FR.quijote, t)`.

- Marcas a mano en cada pose (px del PNG, con cuadrícula encima): cabeza, hombro, codo, mano, orilla de la falda, tobillo y punta de cada pie. Mismo nombre = mismo lugar del cuerpo en todas.
- Nunca se enciman dos dibujos: media transición es A doblado hacia B y la otra media es B que llega.
- Cabeza y manos viajan enteras (`rigida`): si se doblan, los ojos se ovalan. Trenza, mechones y falda van con `resorte`.
- El brazo que se va lejos no se estira: se topa y brinca en un cuadro. La pierna que pasa por detrás de la otra, igual.
- Objeto que se suelta: quítalo del dibujo y muévelo en la escena desde la mano (`suelta` en el JSON).
- Dos poses muy distintas (de pie → agachado, red al hombro → red al agua): no se dobla una hasta la otra; la nueva entra de golpe (`ya`) un poco atrás en el camino (`nace`, `desde()`) y el resorte la termina.
- Objeto duro en la mano (palo, red, canasta): en el mismo grupo que la mano, para que no se doble. Cada pieza fija (petate, almohada, quien duerme) necesita marcas propias o se ondula.
- Ciclo de caminar: 12 poses → 36 dibujos; el pie que cruza se queda casi quieto antes del cambio de dibujo, si no se aplasta.
- Revisa el primer cuadro de cada cambio de pose en grande: ahí salen las astillas.
