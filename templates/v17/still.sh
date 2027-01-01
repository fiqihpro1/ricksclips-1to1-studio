#!/bin/sh
# still.sh <workdir> <scale%> <frame> [frame...] : quick look at single frames (always redraws them) 
: "${3:?usage: still.sh <workdir> <scale%> <frame> [frame...]}"
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; W="$1"; S="$2"; shift 2; L=$(echo "$@" | tr ' ' ',')
python "$R/tools/studio_v17/textures.py" "$R/out/v17_cache/tex" && python "$D/shots.py" "$W" "$@" || exit 1
"${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}" -b --factory-startup -P "$D/scene.py" -- "$W" "$S" "$L" --redo > "$W/log_still.txt" 2>&1; E=$?
grep -E "Error|error|Traceback|File|rendered" "$W/log_still.txt"
[ $E = 0 ] && grep -q "^rendered" "$W/log_still.txt" || { echo "still.sh: Blender failed, see $W/log_still.txt" >&2; exit 1; }     # Blender exits 0 even when its script crashes
python "$R/tools/studio_v17/post.py" "$W"
