#!/usr/bin/env bash
# Efecto de película vieja sobre un MP4 ya renderizado (sin volver a renderizar):
# 12 cuadros por segundo (movimiento entrecortado), temblor del cuadro en el proyector y parpadeo de luz.
# Uso: scripts/pelicula-vieja.sh out/<video>-final.mp4 out/<video>-pelicula.mp4 [fps=12]
set -euo pipefail
in=$1; out=$2; fps=${3:-12}
ffmpeg -hide_banner -y -loglevel error -i "$in" -filter:v "\
fps=$fps,\
crop=iw-28:ih-50:x='14+7*(random(0)-0.5)':y='25+12*(random(1)-0.5)',\
scale=1080:1920,\
eq=eval=frame:brightness='0.035*(random(2)-0.5)':contrast='1+0.04*(random(3)-0.5)',\
fps=30" -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a copy "$out"
