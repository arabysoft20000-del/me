#!/usr/bin/env bash
# Redrawn: the kit's scripts ask for Windows fonts (C:/Windows/Fonts/X -> /opt/cartoon-kit/fonts/X).
# On Linux, link each name to a free metric-compatible font. Needs: fonts-liberation fonts-dejavu-core
set -euo pipefail
D="$(cd "$(dirname "$0")" && pwd)"
L=/usr/share/fonts/truetype/liberation; J=/usr/share/fonts/truetype/dejavu
pick() { for f in "$@"; do [ -f "$f" ] && { echo "$f"; return; }; done; echo "$J/DejaVuSans.ttf"; }
link() { ln -sf "$(pick "${@:2}")" "$D/$1"; }
link arial.ttf     $L/LiberationSans-Regular.ttf
link arialbd.ttf   $L/LiberationSans-Bold.ttf
link ariblk.ttf    $L/LiberationSans-Bold.ttf
link consola.ttf   $L/LiberationMono-Regular.ttf $J/DejaVuSansMono.ttf
link consolab.ttf  $L/LiberationMono-Bold.ttf    $J/DejaVuSansMono-Bold.ttf
link georgiai.ttf  $L/LiberationSerif-Italic.ttf
link GARA.TTF      $L/LiberationSerif-Regular.ttf
link GARABD.TTF    $L/LiberationSerif-Bold.ttf
link ROCK.TTF      $J/DejaVuSerif.ttf
link ROCKB.TTF     $J/DejaVuSerif-Bold.ttf
link ROCKEB.TTF    $J/DejaVuSerif-Bold.ttf
link PLAYBILL.TTF  $J/DejaVuSerifCondensed-Bold.ttf $J/DejaVuSerif-Bold.ttf
link SHOWG.TTF     $J/DejaVuSerif-Bold.ttf
ls -l "$D" | grep -c -- '->' | xargs echo "linked fonts:"
