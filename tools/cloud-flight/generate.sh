#!/usr/bin/env bash
# Offline only. Run from any directory: ./tools/cloud-flight/generate.sh [output directory].
set -euo pipefail
cd "$(dirname "$0")"
out="${1:-../../site/assets}"
mkdir -p "$out"
work="$(mktemp -d)"
trap 'rm -f -- "$work/render"; rmdir "$work"' EXIT
"${CXX:-g++}" -O3 -fopenmp -std=c++17 render.cpp -o "$work/render"
for c in 1 2 3; do
  OMP_NUM_THREADS="${OMP_NUM_THREADS:-6}" "$work/render" "$c" |
    magick -size 920x514 -depth 8 rgba:- -quality 85 -define webp:alpha-quality=80 "$out/cumulus-$c-v4.webp"
done
