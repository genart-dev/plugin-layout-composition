#!/usr/bin/env bash
# Render composition guide plugin test images using the genart CLI.
# Usage: bash test-renders/render.sh
#
# Prerequisites:
#   cd ~/genart-dev/cli && npm link   (makes `genart` available globally)
#   — or use: npx --prefix ~/genart-dev/cli genart ...

set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"

GENART="${GENART_CLI:-genart}"

echo "Rendering composition-guides..."
"$GENART" render "$DIR/composition-guides.genart" -o "$DIR/composition-guides.png"

echo "Rendering composition-guides-variations..."
"$GENART" render "$DIR/composition-guides-variations.genart" -o "$DIR/composition-guides-variations.png"

echo "Done. Output in $DIR/"
