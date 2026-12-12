---
name: collage-short
description: Crea un Short vertical de 10–45 s estilo collage de papel (tipo Vox) en este repo, del guion al MP4. Escribe el JSON de escenas en videos/, consigue imágenes recortadas si hacen falta, revisa cuadros y renderiza. Úsalo cuando pidan un "collage short", "estilo Vox" o un video nuevo con este motor.
---

# Collage short

## 1. Guion (antes de tocar código)
- Gancho en los primeros 1.5 s: pregunta en segunda persona o dato chocante.
- 4–8 escenas de 2–4 s. Una idea por escena; **2–3 palabras grandes** por escena (no frases largas).
- Cierre con pregunta o "parte 2" para comentarios.
- Si hay narración, escribe el texto completo y calcula ~2.5 palabras/s para las duraciones.
- Si la skill `shorts-1-guion` está disponible, úsala para investigar y escribir el guion.

## 2. Dirección visual por escena
Para cada escena decide: fondo (`sky`, `paper`, `newsprint`), 1 sujeto principal grande,
2–4 elementos de apoyo (sol, estrella, pájaros, tiras de papel), palabras y transición.
Reglas del estilo:
- Paleta corta: tinta `#1f1c18`, papel `#e9e0cc`/`#efe6d2`, mostaza `#c99a2e`, cielo `#2f6fc4`, acento `#e8643c`.
- Siempre algo en primer plano (tira de papel rasgado con `parallax` > 1) y algo al fondo (`parallax` < 1).
- Alterna transiciones: `tear` → `whip` → `tear`…; glitch `rgbAt` solo en golpes de texto.
- Usa `tracker` en 1–2 objetos por escena como máximo.
- Palabras: `extended` para golpes, `script` para matices, `outline` para contraste. Tamaño 100–210.
- Deja libre la franja inferior (y > 1650) si va a llevar subtítulos de la plataforma.

## 3. Imágenes (solo si el tema lo pide)
- Pregunta antes de gastar créditos. Muestra el costo (Higgsfield `estimate_image_cost`).
- Prompt de imagen: "isolated [sujeto], vintage photograph, high contrast, plain white background, full object visible".
- Quita el fondo (`remove_background`), descarga el PNG a `public/assets/<nombre>.png`.
- Usa `"sticker": true` para recortes; `"torn": true` para fotos rectangulares; `"bw": true` para look fotocopia.
- Fotos reales: solo dominio público o propias. Nada de marcas o logos de terceros.

## 4. JSON
- Crea `videos/<slug>.json` siguiendo `src/types.ts` y el ejemplo `videos/volcanes.json`.
- Regístralo en `videos/index.ts` para verlo en el Studio.

## 5. Revisar y renderizar
1. `npx tsc --noEmit`
2. `npm run still -- videos/<slug>.json` con 1 segundo por escena (a mitad de cada una) y míralos.
   Corrige textos cortados, elementos fuera de cuadro y textos encimados.
3. `npm run render -- videos/<slug>.json`. Sin capas de interfaz: son videos completos, no demos "meta".
4. Revisa 3–4 cuadros del MP4 en las transiciones con ffmpeg y entrega el archivo.
