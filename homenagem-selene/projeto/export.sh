#!/bin/bash
set -e
W=/tmp/claude-0/s/803110998049/scratchpad/w; O=/home/user/Testes/homenagem-selene
cd $W
printf "file '%s.mp4'\n" a1 b1 b2 b3 b4 > parts/list.txt
ffmpeg -v error -y -f concat -safe 0 -i parts/list.txt -c copy master.mp4
COMMON="-c:v libx264 -preset slow -crf 17 -profile:v high -level 4.1 -pix_fmt yuv420p -r 30 -g 60 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -ar 48000 -movflags +faststart -shortest"
ffmpeg -v error -y -i master.mp4 -i mix.wav -map 0:v -map 1:a -vf "ass=legendas.ass:fontsdir=subfonts" $COMMON -metadata title="Uma vida que ensinou, uma história que fica" "$O/Homenagem_Selene_COM_legendas_1080p.mp4" &
ffmpeg -v error -y -i master.mp4 -i mix.wav -map 0:v -map 1:a $COMMON -metadata title="Uma vida que ensinou, uma história que fica" "$O/Homenagem_Selene_SEM_legendas_1080p.mp4" &
wait
cp legendas.srt "$O/Homenagem_Selene_legendas.srt"
ls -la $O
