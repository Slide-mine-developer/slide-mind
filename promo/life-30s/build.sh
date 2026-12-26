#!/usr/bin/env bash
# Собирает ролик целиком: голос → картинка и музыка параллельно → out/slide-mind-life-30s.mp4
# Нужны: ffmpeg с rubberband, python3 + numpy, node + playwright (Chromium)
set -euo pipefail
cd "$(dirname "$0")"
python3 voice.py
python3 audio.py & A=$!
node render.js full & R=$!
wait $A; wait $R
printf "file 'part%d.mp4'\n" 0 1 2 3 > out/parts.txt
ffmpeg -v error -y -f concat -safe 0 -i out/parts.txt -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 41.4 out/slide-mind-life-30s.mp4
