#!/usr/bin/env bash
# Renders every demonstration still. Requires a Blender build with
# OpenImageDenoise, e.g. `pip install bpy` (official wheel) in a venv.
#   PYTHON=/path/to/venv/bin/python scripts/demo-media/render_all.sh <out_dir> [samples]
set -euo pipefail
OUT="${1:?output dir}"; SAMPLES="${2:-48}"; PY="${PYTHON:-python3}"
HERE="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$OUT"
for shot in ext_twilight ext_golden living kitchen bedroom pool dining; do
  start=$(date +%s)
  "$PY" -W ignore "$HERE/render_scene.py" -- "$shot" "$OUT/$shot.png" "$SAMPLES" 1920 1080 >/dev/null 2>&1
  echo "$shot $(( $(date +%s) - start ))s"
done
