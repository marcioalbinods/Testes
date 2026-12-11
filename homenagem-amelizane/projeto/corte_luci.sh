#!/bin/bash
# Remove do depoimento da Luci as frases sobre aposentadoria / "nova etapa"
# (fonte 80.75–96.55 s e 116.57–122.78 s). Vídeo com fusão de 0,5 s; áudio cortado nos silêncios.
SRC="$1"; VOICE="$2"   # vídeo original e voice_luci_orig.wav
ffmpeg -y -i "$SRC" -filter_complex "
[0:v]trim=0:81.0,setpts=PTS-STARTPTS,fps=30,format=yuv420p[v1];
[0:v]trim=96.30:116.82,setpts=PTS-STARTPTS,fps=30,format=yuv420p[v2];
[0:v]trim=122.53,setpts=PTS-STARTPTS,fps=30,format=yuv420p[v3];
[v1][v2]xfade=transition=fade:duration=0.5:offset=80.50[v12];
[v12][v3]xfade=transition=fade:duration=0.5:offset=100.52[vo]" -map "[vo]" -an -c:v libx264 -crf 12 luci_ed_v.mp4
ffmpeg -y -i "$VOICE" -filter_complex "
[0:a]atrim=0:80.75,asetpts=PTS-STARTPTS,afade=t=out:st=80.73:d=0.02[a1];
[0:a]atrim=96.55:116.57,asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=20.0:d=0.02[a2];
[0:a]atrim=122.78,asetpts=PTS-STARTPTS,afade=t=in:d=0.02[a3];
[a1][a2][a3]concat=n=3:v=0:a=1[ao]" -map "[ao]" -c:a pcm_s16le voice_luci.wav
ffmpeg -y -i luci_ed_v.mp4 -i voice_luci.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest luci_ed.mp4
