# les images refaites après coup vont dans rendus/<id>-c2 et passent devant
# enc-long.sh <id> : film intermédiaire de la version longue (images 1 à 384, 1 248 images de mécanismes, images 385 à 720)
o="-c:v libx264 -preset veryfast -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709"
A=rendus/$1; M=rendus/$1-long; mkdir -p inter
{ for f in $(seq -f %04g 1 384); do q=$A-c2/f_$f.jpg; [ -f $q ] && echo $q || echo $A/f_$f.jpg; done; for f in $(seq -f %04g 1 1248); do echo $M/f_$f.jpg; done; for f in $(seq -f %04g 385 720); do echo $A/f_$f.jpg; done; } | xargs cat | ffmpeg -v error -y -f image2pipe -framerate 24 -c:v mjpeg -i - -vf scale=out_color_matrix=bt709:out_range=tv $o inter/$1-long.mp4
ffprobe -v error -count_packets -show_entries stream=nb_read_packets -of csv=p=0 inter/$1-long.mp4; ls -la inter/$1-long.mp4
