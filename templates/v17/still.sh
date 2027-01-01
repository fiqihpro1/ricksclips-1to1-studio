#!/bin/sh
# still.sh <workdir> <scale%> <frame> [frame...] : quick look at single frames (always redraws them) 
: "${3:?usage: still.sh <workdir> <scale%> <frame> [frame...]}"
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; W="$1"; S="$2"; shift 2; L=$(echo "$@" | tr ' ' ',')
python "$R/tools/studio_v17/textures.py" "$R/out/v17_cache/tex" && python "$D/shots.py" "$W" "$@" && "${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}" -b --factory-startup -P "$D/scene.py" -- "$W" "$S" "$L" --redo 2>&1 | grep -E "Error|error|Traceback|File|rendered"; python "$R/tools/studio_v17/post.py" "$W"
