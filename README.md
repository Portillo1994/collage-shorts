# collage-shorts

Shorts verticales (1080×1920) estilo **collage de papel / Vox**, animados 100% en código con [Remotion](https://remotion.dev).
Cada video es un **JSON**: escenas, capas (papel rasgado, recortes de fotos, montañas, sol, estrella, pájaros, etiquetas),
palabras grandes animadas y transiciones. El motor lo convierte en MP4.

## Rápido

```bash
npm install
npm run studio                                  # editor visual en el navegador
npm run still  -- videos/volcanes.json 1.5 4    # cuadros sueltos para revisar (out/stills)
npm run still  -- videos/volcanes.json 4 --safe # igual, con las zonas que tapan TikTok/Reels/Shorts
npm run render -- videos/volcanes.json          # → out/volcanes.mp4
```

## Qué incluye

| Pieza | Archivo | Qué hace |
|---|---|---|
| Papel rasgado | `src/lib/torn.ts` | Bordes irregulares deterministas (misma semilla, mismo resultado) |
| Capas | `src/components/Layers.tsx` | `image` (sticker o rasgada, B/N), `paper`, `mountain` (con nieve y humo), `sun`, `starburst`, `birds`, `label` |
| Tracking | `src/components/Tracker.tsx` | Caja tipo After Effects con valor en vivo (`popo.sway -0.32°`) |
| Tipografía | `src/components/Words.tsx` | Palabras estampadas letra por letra, contorno, manuscrita que se escribe, palabra partida (`CLA … UDE`) |
| Efectos | `src/components/Effects.tsx` | Glitch RGB, papel que se rasga, barrido con blur, flash, barra de búsqueda que se escribe |
| Texturas | `src/components/Textures.tsx` | Grano animado, fibras de papel, periódico falso, halftone |
| Subtítulos | `src/components/Captions.tsx` | Palabra por palabra desde `narration`, con la palabra activa resaltada |
| Sonido | `src/components/Sfx.tsx` + `public/sfx` | Efectos automáticos: papel rasgado, whoosh, golpe en palabras, pop, glitch (hechos con ffmpeg) |
| Zonas seguras | `src/components/SafeZone.tsx` | Guía de lo que tapan los botones y la descripción de la app |

Las fuentes (Unbounded, Caveat, IBM Plex Mono, DM Serif Display, Inter; licencia OFL) van en `public/fonts`: el render no necesita internet.

## Esquema del JSON

Coordenadas en px sobre 1080×1920, `x`/`y` = **centro** del elemento. Tiempos en **segundos** desde el inicio de la escena.
Tipos completos en `src/types.ts`.

```jsonc
{
  "title": "Mi short",
  "voiceover": "audio/voz.mp3",      // opcional, en /public
  "music": "audio/musica.mp3",       // opcional
  "scenes": [
    {
      "id": "gancho",
      "duration": 2.8,
      "bg": {"type": "sky", "top": "#2f6fc4", "bottom": "#a9cdf0"},   // o paper / newsprint
      "transition": "tear",            // tear | whip | rgb | cut
      "camera": {"from": {"scale": 1}, "to": {"scale": 1.08, "y": -20}},
      "rgbAt": [1.3],
      "layers": [
        {"type": "image", "src": "assets/catedral.png", "x": 540, "y": 1000, "w": 800, "sticker": true,
         "enter": "rise", "sway": 1, "tracker": {"label": "catedral.rotate"}},
        {"type": "paper", "x": 540, "y": 1790, "w": 1300, "h": 560, "color": "#e9e0cc", "tornSides": ["top"], "parallax": 1.3}
      ],
      "words": [
        {"text": "EDITORES", "at": 0.5, "until": 1.2, "y": 1500, "size": 150},
        {"text": "hecho a mano", "at": 1.3, "y": 400, "style": "script", "color": "#b8452a"}
      ]
    }
  ]
}
```

Entradas (`enter`): `pop`, `drop`, `rise`, `slide-up|down|left|right`, `fade`, `none`.
`parallax` > 1 = primer plano (se mueve más con la cámara), < 1 = fondo.

## Voz, subtítulos y sonido (Shorts / Reels / TikTok)

- Pon un audio por escena en `public/audio/` y escríbelo en `"voice"`. **Si la escena no trae `duration`, dura exactamente lo que su voz** (+ `voicePad`, 0.35 s por defecto).
- `"narration"` es el texto de esa escena; con `"captions": true` en el video salen subtítulos palabra por palabra.
  Si tu TTS o Whisper te da tiempos por palabra, ponlos en `"captionWords"` y quedan exactos; si no, se reparten solos.
- `"music"` va en loop debajo; baja sola a 0.12 cuando hay voz.
- Los efectos de sonido son automáticos (`"sfx": false` para quitarlos, `"sfxVolume"` para ajustarlos).

**Zonas seguras (1080×1920):** arriba 220 px, abajo 400 px, y a la derecha 150 px entre y=720 y y=1520.
Nada importante ahí. Los subtítulos van en y≈1330; con subtítulos, pon las palabras grandes arriba de y≈1150.

## Imágenes recortadas

1. Genera la imagen (Higgsfield, vidIQ) o usa una foto de dominio público.
2. Quítale el fondo (Higgsfield `remove_background`, o `rembg` local) → PNG transparente.
3. Guárdala en `public/assets/` y úsala con `"sticker": true` (borde blanco) o `"torn": true` (foto rectangular rasgada).

## Con Claude

Este repo trae la skill `.claude/skills/collage-short`: pídele a Claude *"haz un collage short de la leyenda de X"*
y sigue el flujo guion → JSON → imágenes → cuadros de prueba → render.
