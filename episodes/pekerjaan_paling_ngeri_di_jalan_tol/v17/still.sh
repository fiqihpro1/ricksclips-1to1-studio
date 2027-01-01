#!/bin/sh
# still.sh <workdir> <scale%> <frame> [frame...] : quick look at single frames
D="$(cd "$(dirname "$0")" && pwd)"; R="$D/../../.."; W="$1"; S="$2"; shift 2; L=$(echo "$@" | tr ' ' ',')
rm -rf "$W/exr" "$W/png"; python "$D/shots.py" "$W" "$@" && "${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}" -b --factory-startup -P "$D/scene.py" -- "$W" "$S" "$L" 2>&1 | grep -E "Error|error|Traceback|File|built|rendered|steering|wheels" ; python "$R/tools/studio_v17/post.py" "$W"
