#!/bin/bash
# Montage de la vidéo explicative : images du rendu (durée de chaque image d'après le journal), agrandies à 1280×720,
# carte de début (2,5 s) et de fin (3,5 s) sur la première et la dernière image assombries, titres ASS incrustés.
# Usage : [MACHINE=dr1500-u] [FIN=5.5] montage.sh DOSSIER_RENDU SORTIE.mp4 (MACHINE : textes des titres, voir titres.py)
set -euo pipefail
R=${1:-/tmp/video-simulation}
SORTIE=${2:-/mnt/project-files/videos-simulation/stm-1500-securite-carotte.mp4}
ICI=$(cd "$(dirname "$0")" && pwd)
J=$(ls "$R"/journal-*.json | head -1)
INTRO=${INTRO:-2.5}; FIN=${FIN:-3.5}; export FIN  # FIN : durée de la carte de fin (s), lue aussi par titres.py
python3 - "$J" "$R" "$INTRO" "$FIN" <<'EOF'
import json, sys
j = sorted(json.load(open(sys.argv[1])), key=lambda x: x['n'])
R, intro, fin = sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
with open(f'{R}/liste.txt', 'w') as f:
    premier = f"{R}/img/f{j[0]['n']:05d}.jpg"
    dernier = f"{R}/img/f{j[-1]['n']:05d}.jpg"
    f.write(f"file '{premier}'\nduration {intro}\n")
    for x in j:
        f.write(f"file '{R}/img/f{x['n']:05d}.jpg'\nduration {x.get('d', 1/12):.6f}\n")
    f.write(f"file '{dernier}'\nduration {fin}\nfile '{dernier}'\n")
tot = intro + sum(x.get('d', 1/12) for x in j)
print(f"{len(j)} images, fin des images à {tot:.2f} s, durée {tot + fin:.2f} s")
open(f'{R}/t_fin.txt', 'w').write(f"{tot:.3f}")
EOF
TF=$(cat "$R/t_fin.txt")
python3 "$ICI/titres.py" "$J" "$R/titres.ass" 12 "$INTRO"
ffmpeg -hide_banner -loglevel warning -y -f concat -safe 0 -i "$R/liste.txt" \
  -vf "fps=12,scale=1280:720:flags=lanczos,setsar=1,drawbox=x=0:y=0:w=iw:h=ih:color=black@0.62:t=fill:enable='lt(t,$INTRO)+gte(t,$TF)',subtitles=$R/titres.ass" \
  -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -r 12 -movflags +faststart -an "$SORTIE"
ffprobe -v error -show_entries format=duration:stream=width,height,r_frame_rate,codec_name,nb_frames -of compact "$SORTIE"
