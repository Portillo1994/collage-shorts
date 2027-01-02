# Los yaquis: la raya

Canal: Historia MX · Estilo: caricatura dibujo por dibujo (`animacion-caricatura`) · 9:16 · unos 50 s
Estado: **propuesta del 2 ene 2027; espera el visto bueno del usuario. Nada gastado.**

Pedido del usuario: el trazo de main pero con **personajes nuevos** (no reutilizar a la marchanta, el soldado ni los demás); más fluido, con cuadros intermedios por código y láminas con los cuadros; los personajes interactúan; el guajolote no es protagonista, sale en pocos momentos moviendo el pico con la voz.

Pregunta única: ¿por qué los yaquis siguen en su tierra? Objeto que enlaza todo: **la raya**.

> De aquí no pasas. Mil quinientos treinta y tres. Los españoles llegan al río Yaqui… y un jefe traza una raya en el suelo con su arco. Besa la tierra. Si la cruzan, los matamos a todos. El capitán dice que viene en paz. Muy bien, le contestan: les damos de comer… pero primero se dejan amarrar. Hubo batalla. Los españoles escribieron que la ganaron. Pero los que se fueron… fueron ellos. Casi cuatro siglos después llegó otra raya: la de los que medían la tierra… para quitársela. Con Porfirio Díaz, más de seis mil yaquis acabaron en Yucatán. Hombres, mujeres, niños. Cuando los niños ya no podían caminar, los papás los cargaban. Y en el camino… los separaban. Casi nadie los llevó de vuelta. Volvieron como pudieron: escondidos en trenes, o siguiendo el sol. Hoy sus pueblos siguen ahí, peleando por el agua de su río. Y tú… ¿hasta dónde irías para volver a tu casa?

| # | Lugar | Qué pasa entre ellos |
|---|---|---|
| 1 | Llano junto al río Yaqui, 1533 | Cuadro 0: el arco ya raya la tierra y frena la bota del capitán. El jefe se hinca y besa el suelo; el capitán levanta un pie para pasar y su escudero lo jala del cinturón |
| 2 | El mismo llano | Un yaqui le enseña un plato de comida al capitán; otro, sonriendo, le mide la cintura con una cuerda. El capitán mira el plato, mira la cuerda |
| 3 | El mismo llano, polvareda | Los españoles se alejan vendados. El escudero escribe «ganamos» con el brazo en cabestrillo. **Guajolote** (1): «pero los que se fueron… fueron ellos» |
| 4 | Milpa de la familia, hacia 1900 | El agrimensor tiende su cuerda por en medio. La niña la levanta para pasar; él la baja. El papá le detiene la mano |
| 5 | Sierra, 1908 | Camina la familia entre otros. La niña se sienta; el papá se la sube a la espalda sin decir nada |
| 6 | Muelle | Un soldado parte la fila. Las manos de la niña y del papá se estiran y se sueltan. Sin chiste y sin guajolote |
| 7 | Vía del tren | Ella ya es joven; su mamá la sube a un vagón de carga y se esconden. Después caminan con el sol enfrente |
| 8 | El llano, hoy | Traza la raya con su vara en el mismo lugar del cuadro 0. **Guajolote** (2): hace la pregunta a cámara, mira la raya y quita la pata |

Tono: el humor es del capitán, el escudero, el agrimensor y el guajolote. Los yaquis no son el chiste y la deportación se cuenta en serio. No se usa la Danza del Venado: es ceremonia.

## Personajes nuevos

| Quién | Cómo se reconoce | De dónde sale |
|---|---|---|
| Jefe de la raya | Alto, ancho, mayor; túnica corta negra cubierta de conchas de perla que brillan como plata, con perritos, pájaros y venados; arco largo, carcaj y porra labrada | el testigo de 1533 |
| Dos yaquis | Uno flaco con una cuerda en la cintura, otro robusto con el plato; lazos de hilo azul en las orejas | cuerdas: testigo de 1533; lazos: Pérez de Ribas |
| Capitán | Bajito y redondo, cota de malla que le arrastra, casco que le tapa las cejas | inventado |
| Escudero | Flaco, encorvado, carga todo; es el único que entiende la raya | inventado |
| Agrimensor | Larguísimo, sombrero de paja plano, lentes; se enreda en su propia cinta | Turner menciona agrimensores en el valle |
| Niña (protagonista) | Unos 8 años, fleco, rebozo que le queda grande, una vara | inventada |
| La misma, ya joven | Mismo fleco, mismo rebozo, misma vara | |
| Papá | Cuadrado y callado, camisa de manta, sombrero de palma, manos enormes | inventado |
| Mamá | Delgada, trenza corta, bulto en la espalda | inventada |
| Soldado del muelle | Uniforme oscuro, cara tapada por la visera | inventado |

Ropa de 1900 en adelante: interpretación, falta una fuente. Parecidos: dos búsquedas (niña yaqui; capitán de casco grande) sin coincidencia clara; faltan los demás antes de hacerles hojas.

## Fluidez
12 dibujos por lámina y el resto con `scripts/intermedios.py` (12 → 24, uno por cuadro a 30 por segundo). Donde una mano o un pie cruza rápido se piden 24 dibujos de verdad. Prueba con una caminata: de 12 huecos, 11 por código y 1 repetido. La lámina corregida aún no se revisa a ojo.

## Costo (lámina 3.25 y voz 4.14, cotizadas el 2 ene 2027)
| Qué | Láminas | Créditos |
|---|---|---|
| Elenco nuevo | 1 | 3.25 |
| Actuaciones: raya 2, capitán y escudero 2, plato y cuerda 1, agrimensor y familia 1, caminata 1, papá la carga 1, separación 1, tren y regreso 1, raya final 1 | 11 | 35.75 |
| Lugares: llano, milpa, sierra, muelle, vía; y una lámina de objetos | 6 | 19.5 |
| Voz | | ≈ 4.2 |
| Música (referencia de `refranes`, sin cotizar) | | ≈ 6.7 |
| **Total** | **18** | **≈ 69; tope 85 con correcciones** |

Primero solo el elenco (3.25). Si los personajes no gustan, ahí se para.

## Datos
| Dato | Fuente | Estado |
|---|---|---|
| Raya con el arco, se hinca, besa la tierra, «nos matarían a todos»; comida a cambio de dejarse amarrar; traje del jefe; batalla; se regresan a Culiacán | «Segunda relación anónima de la jornada que hizo Nuño de Guzmán», en García Icazbalceta, *Colección de documentos para la historia de México*, t. II (archive.org) | leído; lo escribió un español que estuvo ahí |
| Que ganaron los españoles | la misma: «los desbaratamos» | es su versión; por eso «escribieron que la ganaron» |
| 1533 | Padilla Ramos, *Los partes fragmentados* (Hamburgo, 2009), p. 133 | leído |
| Agrimensores; familias separadas; los hombres cargaban a los niños | Turner, *Barbarous Mexico* (1911), p. 40-41, 49 y 52-53 | leído |
| 6,432 yaquis en Yucatán a fines de 1908 | Padilla Ramos, 2009 | leído; conteo suyo, pudo ser mayor |
| No hubo repatriación, salvo 44 en 1912; la mayoría volvió por su cuenta, a veces de trampa en los trenes o en la leva | la misma | leído |
| «Siguiendo el sol» | testimonio de don Lalo, deportado de niño a Xochimilco, en la misma tesis | leído; no es de los de Yucatán |
| Reclamo del agua | *La Jornada* y CNDH | visto en resultado de búsqueda |

Cuidado: volver **caminando** desde Yucatán es, según Padilla, «casi a manera de mito»: no se dice ni se dibuja todo el trayecto a pie.
De reserva: Pérez de Ribas (1645, p. 285-286) cuenta que un yaqui le contestó «¿no ves que soy Hiaqui?» cuando le pidió bajar la voz; según él, el nombre significa «el que habla a gritos».
