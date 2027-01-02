# Elenco de Historia MX en caricatura (PRUEBA, sin aprobar)

Lámina de prueba del 1 ene 2027: `gpt_image_2_6`, 4K, 3.25 créditos, trabajo `2bfa7aa3-878c-4dff-976d-7bcbc7f0675d`. Mismo trazo que `public/assets/elenco/` (Frecuencia Lab), con personajes que no se comparten entre canales. Todos juntos: `hoja-prueba.webp`.

| Archivo | Quién es | Época | Su chiste |
|---|---|---|---|
| `guajolote` | Guía del canal | todas | Lleva siglos viendo pasar la historia y evitando ser la cena |
| `perro-barro` | Vasija de Colima | Occidente, hace unos 2,000 años | Su trabajo era acompañar muertos; nadie le avisó que ya terminó |
| `tlacuilo` | Pintor de códices | mexica, hacia 1500 | Harto de las correcciones |
| `marchanta` | Vendedora de Tlatelolco | mexica, hacia 1500 | Revisa cada cacao porque hay falsos |
| `soldado` | Soldado de a pie | 1519 | Perdido; escaupil de algodón y casco sencillo, sin morrión |
| `monja` | Cocinera de convento | virreinato | Presume su mole |
| `mula` | Lleva cartas insurgentes | 1810 | Pésima espía |
| `catrin` | Presumido sin dinero | 1900 | Parche en el codo |
| `cocinera` | Da de comer a la tropa en el tren | 1910 | Nada la impresiona |
| `arqueologa` | Saca a la luz lo que los demás dejaron | hoy | Paciencia agotada |

## Revisión de parecidos
- Búsqueda web, sin coincidencia: perro de barro, mula, monja. Los demás, solo de memoria: búscalos antes de hacer hojas.
- **Guajolote, en duda:** «Free Birds» (2013) tiene guajolotes de cabeza azul que viajan en el tiempo para no ser cena. Este se distingue por cuerpo de pera, morral con códice y actitud seca. Nunca usar viajes en el tiempo ni el rescate de guajolotes.
- Descartada antes de generar: cabeza olmeca con patas (ya hay una cabeza olmeca parlante en un concurso de TV).

## Por corregir en la hoja A de cada uno
- `marchanta`: las dos puntas del peinado parecen moño; deben salir de las trenzas enrolladas.
- `tlacuilo`: las manchas de pintura parecen raspones; que sean puntos planos de color. La capa va con nudo, sin botón.
- `cocinera`: tiene tres trenzas; son dos.
- `guajolote`: quitar la trama del morral.
- `perro-barro`: línea de 1.5 % de su alto (pide 0.75–1.15) por ser bajito; generarlo más grande.
- `soldado`: quitar los puntitos del cuello; el mapa le tapa el pecho.
- Casi todos tienen la misma cara de fastidio: en las poses, darle a cada uno su propio gesto.

## Corredor (painani), 1 ene 2027: aprobado
Carpeta `corredor/`: `vista-1…5` (frente, 3/4, lado, 3/4 de espaldas, espaldas) y `corre-1…24` (lienzo 1000×1180, listón en x=500, piso en y=1130, avance de 60 px por dibujo). Veterano de las postas, unos 45 años; corre con todo y la cara no se entera. Trabajos: vistas `0fcca549-fb7e-410a-be7f-659f2860f2c5`, carrera `a3438048-2478-4024-9887-ab88c3842645` y `30e75a11-f990-4878-bce5-19c50a4c1b55`; 9.75 créditos.
Peinado, ropa y sandalias son interpretación, no copia de un códice. Revisión de parecidos: dos búsquedas web (1 ene 2027), sin coincidencia con series ni películas. Las vistas salieron con línea de 0.48 % (la carrera, 0.9 %): no las mezcles de cerca en la misma toma.

## Hojas de actuación de «El pescado de Moctezuma», 1 ene 2027
Salen de `scripts/hojas-historia.py` (medidas en `src/lib/hojasHistoria.json`; pies siempre en el mismo punto). Objetos y lugares en `public/assets/pescado/` (`scripts/fondos-pescado.py`).
- `guajolote/` 32: 1–12 voltea de izquierda a derecha (6–7 de frente), 13–18 ve algo en el piso y se espanta, 19–24 se va de lado (ciclo), 25–28 habla de tres cuartos y 29–32 habla de frente (pico apenas abierto, medio, muy abierto, en O; de frente y cerrado = 7).
- `pelicano/` 27, mira a la izquierda: 1–15 acecha, abre, cierra, traga y parpadea con el cuello corto; 16–27 estira el cuello, abre (19), bolsa llena (21), cabeza atrás (23–25), baja el bulto (26) y queda contento (27).
- `jesuita/` 24, sentado y cortado a media pierna (va detrás de un escritorio): 1–3 escribe, 4–8 levanta la hoja, 9–10 la huele, 11–12 mira a la cámara; 13–15 moja la pluma (en el 14 la mano queda tapada por el escritorio), 16–17 escribe agachado, 18 duda, 19–21 huele fuerte, 22 asco, 23–24 aleja la hoja.
- `soldado/` 25: 1–3 escribe, 4–6 ve y huele la comida, 7–9 estira la mano, 10–13 disimula; 14–17 baja la hoja y huele, 18–19 guarda la pluma en la oreja y vigila, 20–21 pellizca, 22–23 lo cachan, 24–25 manos atrás.
- `corredor-llega/` 24: 1–6 frena, 7–12 ofrece (mano en aro), 14–17 suelta, 18–24 manos a las rodillas. El 13 repite al 12 con el brazo más corto: brincarlo.

## Hojas de «Los refranes que se pelean», 2 ene 2027
Salen de `scripts/hojas-refranes.py` (medidas en `src/lib/hojasRefranes.json`). Objetos y lugares en `public/assets/refranes/`.
- `guajolote/cama-` 12, sentado de tres cuartos: 1–6 se deja caer hacia la izquierda, 7 duerme, 8–9 abre los ojos, 10–12 se levanta de golpe. `corre-` 12 (ciclo de seis, repetido). `alas-` 12 de frente: 1–6 encoge hombros, 7 dedo arriba, 8 no-no, 9 y 10 abre una ala, 11 brazos cruzados, 12 secreto.
- **Habla en cualquier postura:** `<postura>-c` es el cuerpo sin cabeza y `cab-7, 9, 25…32` las cabezas del elenco; `habla()` en `src/lib/caricaturaRefranes.ts` las junta en el cuello. Corriendo, la quijada se dibuja en código.
- `abuela/` 24, guajolota con rebozo ciruela y cuchara de palo, mira a la izquierda: 1–6 sube la cuchara, 7–10 apunta, 11–12 descansa, 13–15 se asoma, 16–18 mira a la cámara, 19–20 cuchara en la palma, 21–24 camina. Nunca mueve el pico.
- `quijote/` 16, don Quijote y Sancho juntos: 1–2 señala, 3–7 jalan la cobija, 8–10 se va de boca, 11–12 lo arropan, 13–16 acostados. En 9 y 10 la lámina trae dos bacías: el script quita una. El colchón de 9–16 es más largo que el de 1–8: pásalo en movimiento.
Parecidos: búsqueda web de una abuela guajolota con rebozo y cuchara (2 ene 2027), sin coincidencia. Don Quijote y Sancho son de dominio público; el diseño es propio.

## La marchanta y su gente, 2 ene 2027
Salen de `scripts/hojas-mercado.py` (medidas en `src/lib/hojasMercado.json`). Nadie lleva boca. Lugar: `public/assets/refranes/mercado.webp`, 3840×2160 y sin cielo (se pinta en código, y por eso sirve de día, al amanecer y de noche).
- `marchanta/` (trenza, suéter mostaza, falda verde; mira a la derecha): `anda-` 12 con la canasta (dos pasos, 596 px de avance por ciclo a tamaño 1), `puesto-` 6 (deja, frente, ofrece, mano vacía, moneda, bolsillo), `noche-` 6 sentada con rebozo (5 dormida), `cama-` 12 con todo y cama, `quema-` 12 (1–6 se quema y sopla, 7–12 advierte), `corre-` 8 a medio vestir, `cae-` 4, `sienta-` 9 (canasta en la cabeza, se abotona, se calza), `para-` 3 (sin usar).
- `nino/`: `solo-` 6, mira a la izquierda; `dos-` 6, niño y niña con una concha (cx = pies del niño).
- `pescador/`: `pesca-` 8, mira a la izquierda (3 mete la red, 4 saca, 8 despierta el camarón); `camaron-` 4.
- `clientes/`: `senora-` y `senor-`, 6 cada uno, miran a la izquierda (1–3 caminan, 4 moneda, 5 toma la naranja, 6 final).
- Objetos en `public/assets/refranes/`: canasta, canasta vacía, naranja, fogón y gallo (duerme, ve, canta).
Trabajos en `videos/refranes.GUION.md`. Parecidos: revisión de memoria, sin coincidencia; falta la búsqueda web.
