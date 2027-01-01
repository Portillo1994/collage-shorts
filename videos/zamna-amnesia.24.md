# Amnesia con 24 dibujos por actuación (1 ene 2027; gasto aprobado, falta que el usuario apruebe el video)

Se reutilizan voz, canción (128 BPM), lugares y textos. Solo se piden láminas: 2 de 12 dibujos por actuación (6.5 créditos), como en `origin/claude/quirky-euler-58bnjy` (`laminas.md`, «24 dibujos por movimiento»). La versión aprobada de `main` no se toca hasta que el usuario apruebe esta.

| # | Segundos | Quién | Actuación |
|---|---|---|---|
| 1 | 0–2.6, 28.6–30.6, 37.6–38, 43.3–45 | Tlacuache | baila (bucle al compás) |
| 2 | 1–1.6, 40.4–42.8 | Paloma | mano a la palanca, la sube, se queda viendo; al final duda |
| 3 | 2.6–7.6, 15.5–18.2 | Paloma | ve llegar la lata, la mira, revisa la lista, se resigna y abre la cadena; al cerrar va al revés |
| 4 | 9.2–15.5 | Garza | clava, se echa atrás, juzga, se rasca, ve caer el letrero, se queda en blanco |
| 5 | 18.3–22.3, 39–40.4 | Caracol | mezcla, cabecea, sube el brazo, toma un disco, se encoge |
| 6 | 23.7–27.7 | Tlacuache | camina a casa, oye la música, frena, voltea y se regresa |
| 7 | 34.3–36 | Paloma y tlacuache | le pone la pulsera (los dos en el mismo dibujo, para que las manos se toquen de verdad) |
| 8 | 22.3–23.7 | Señora del baño, taquero, sonidista | 4 dibujos cada uno en una sola lámina (3.25) |

Costo: 7 × 6.5 + 3.25 = 48.75; tope 65 con correcciones. Primero la 1; si no sale pareja, se para ahí.

## Resultado
Gasto real: **52 créditos** (16 láminas × 3.25). Una lámina repetida: la caminata.
Se usan 23 dibujos en la palanca (uno salió mal), 11 pasos y 12 de «oye la música», y 16 en la pulsera: la toma dura 1.75 s y no caben más.
Recorte y arreglos: `scripts/actua-amnesia.py <carpeta con las láminas>`.

| Lámina | Trabajo en Higgsfield |
|---|---|
| baile 1, 2 | `464b70c9-6289-4ba9-9294-64c39a3cf467`, `c529cccf-78c6-4ffd-8c50-d3955c652b32` |
| palanca 1, 2 | `40978f41-0c4c-4a4d-9585-992b8a5c7429`, `c104eee4-a1b9-404b-83b0-55e82e58a9db` |
| lata 1, 2 | `647cfe65-d1e6-4b3e-99ab-4574a73d3889`, `513299e2-7b8f-4291-99a0-603f53ca4bed` |
| clava 1, 2 | `1839941d-715d-4b6c-87fe-06773e365b90`, `efc0f716-e323-4af4-ad20-d5c907e72549` |
| mezcla 1, 2 | `deb61d03-8877-4628-8351-37434a8f0e85`, `f7153ab4-cb6f-4065-9b06-e89215722b28` |
| casa 1, 1b, 2 | `9b81437d-5cf0-417b-a9ab-6c505a050486`, `a17482cf-aa77-4ef1-aefc-ccd769cb1d7a`, `71102de2-f491-45bf-ae79-6312cdf71cad` |
| pulsera 1, 2 | `de6c4c1c-ad2a-4f9b-989f-f87fc8a4107c`, `31ca6528-b012-44b8-b359-3c99b94fc078` |
| empleados | `126f2a5b-004c-4224-b8ad-0b7d72b30c13` |
| caminata 1, 2 (v6) | `42ad8439-04e1-4d55-b98e-d98ae1fa0aab`, `5accc7ee-1c97-441e-b5af-fc12361949c1` |
| barre 12 (v6) | `8dd27ac9-7edf-47df-a58c-cf5aea6ba8a1` |
| señora del baño 6 + sonidista 6 (v6) | `35e4e78b-f8cd-4839-b61c-e38d288b6ba9` |

## v6: correcciones del director (v5 = 7.9)
4 láminas más, 13 créditos: **65 en total, el tope aprobado**. Caminata de 17 dibujos, barre de 12, señora y sonidista de 6.
Sin gastar: pulseras en los 53 dibujos donde faltaban (`scripts/munecas-amnesia.py`) y la fecha colgada de la rosa, luz en el golpe 4 (1.875 s, también en el audio), la paloma se va caminando al cerrar, parpadeos en las pausas, clavo en la tabla, mano del DJ en el plato.
