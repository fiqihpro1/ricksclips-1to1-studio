#!/bin/sh
# render.sh <workdir> : sprites -> 2 Blender workers + finisher -> <workdir>/png. Resumes: delete a PNG to redo that frame.
# 2 workers is deliberate: on a 12 GB machine three of them swap and are slower in total.
# Fails (exit 1) when any frame is missing at the end.
: "${1:?usage: render.sh <workdir>}"
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; W="$1"; B="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"; mkdir -p "$W/png"
python "$R/tools/studio_v17/textures.py" "$R/out/v17_cache/tex" && python "$D/shots.py" "$W" || exit 1
N=$(python "$D/shots.py" --count | tr -d '\r')
for k in 0 1; do echo running > "$W/worker_$k"; r=$(python -c "import os,sys;m=[f for f in range(int(sys.argv[3])) if not os.path.exists(f'{sys.argv[1]}/png/{f:05d}.png')];h=(len(m)+1)//2;print(','.join(map(str,(m[:h],m[h:])[int(sys.argv[2])])))" "$W" $k $N | tr -d '\r')
( s=0; if [ -n "$r" ]; then "$B" -b --factory-startup -P "$D/scene.py" -- "$W" 100 "$r" > "$W/log_$k.txt" 2>&1; s=$?; fi; echo "exit $s" > "$W/worker_$k" ) & done
python "$R/tools/studio_v17/post.py" "$W" --watch $N; wait; grep -h "s/frame" "$W"/log_*.txt
M=$(python -c "import os,sys;print(sum(not os.path.exists(f'{sys.argv[1]}/png/{f:05d}.png') for f in range(int(sys.argv[2]))))" "$W" $N | tr -d '\r')
[ "$M" = 0 ] || { echo "INCOMPLETE: $M of $N frames missing (worker 0: $(cat "$W/worker_0"), worker 1: $(cat "$W/worker_1")); see $W/log_*.txt" >&2; exit 1; }
