#!/usr/bin/env bash
# Cinematic Shorts Editor installer.
#   ./install.sh                       install the skill for your user (~/.claude/skills)
#   ./install.sh --project /my/folder  install it into one workspace (/my/folder/.claude/skills) instead
set -euo pipefail
REPO="$(cd "$(dirname "$0")" && pwd)"
DEST_ROOT="$HOME/.claude/skills"
if [ "${1:-}" = "--project" ]; then
  [ -n "${2:-}" ] || { echo "usage: ./install.sh [--project /path/to/workspace]"; exit 1; }
  DEST_ROOT="$(cd "$2" && pwd)/.claude/skills"
fi
bad=0
need() { command -v "$1" >/dev/null 2>&1 || { echo "MISSING  $1   -> $2"; bad=1; }; }
echo "== checking tools"
need ffmpeg  "macOS: brew install ffmpeg   | Ubuntu: sudo apt install ffmpeg   | Windows: use WSL2"
need python3 "install Python 3.9+"
need node    "install Node.js 18 or newer (https://nodejs.org)"
need whisper "pip install openai-whisper"
[ "$bad" = 0 ] || { echo; echo "Install the missing tools above, then run ./install.sh again."; exit 1; }
NODE_MAJOR="$(node -v | sed 's/v//; s/\..*//')"
[ "$NODE_MAJOR" -ge 18 ] || { echo "Node 18+ needed (you have $(node -v))"; exit 1; }

echo "== installing the render engine (npm)"
( cd "$REPO/engine" && npm install --no-audit --no-fund && npm rebuild esbuild )

echo "== generating sound effects"
bash "$REPO/engine/scripts/make_sfx.sh" >/dev/null

echo "== installing the skill into $DEST_ROOT"
mkdir -p "$DEST_ROOT"
rm -rf "$DEST_ROOT/cinematic-shorts-editor"
cp -R "$REPO/skill/cinematic-shorts-editor" "$DEST_ROOT/cinematic-shorts-editor"
printf '{\n  "engineDir": "%s"\n}\n' "$REPO/engine" > "$DEST_ROOT/cinematic-shorts-editor/config.json"

mkdir -p "$REPO/output"
echo "== health check"
python3 "$REPO/engine/scripts/pipeline.py" doctor || true
cat <<MSG

Done. Next:
  1. Open Claude Code (any folder) and say:   edit <path to your raw clip>
  2. The first time, it asks where your B-roll folder is. Give a path, or say "none".
     (change it any time: "my B-roll is in <path>"  /  "no B-roll")
  3. Finished videos land in: $REPO/output
MSG
