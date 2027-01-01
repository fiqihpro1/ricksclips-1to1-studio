#!/bin/sh
# encode.sh <workdir> <mix.wav> <out.mp4> : the pictures set the length; short audio is padded with silence, never the other way round
: "${3:?usage: encode.sh <workdir> <mix.wav> <out.mp4>}"
ffmpeg -v error -y -framerate 30 -start_number 0 -i "$1/png/%05d.png" -i "$2" -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 16 -maxrate 24M -bufsize 48M -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -af apad -c:a aac -b:a 256k -shortest -movflags +faststart "$3"
