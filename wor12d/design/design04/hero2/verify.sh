#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
base=e328124ab61e7ede52cd98201f8f0c403c7bf639
git merge-base --is-ancestor "$base" HEAD
git diff --check "$base"
git diff --quiet "$base" -- ../design02 ../design03
for design in design02 design03; do
  folder="wor12d/design/$design"
  test "$(git rev-parse "HEAD:$folder")" = "$(git rev-parse "$base:$folder")"
  git ls-tree HEAD "$folder"
done
# Keep all pinned inputs including the Hero.1 pipeline byte-for-byte intact.
while IFS= read -r -d '' file; do
  case "$file" in
    wor12d/design/design04/hero2/*|.github/workflows/wor12d-design04-hero2.yml) ;;
    *) echo "Outside allocation: $file" >&2; exit 1 ;;
  esac
done < <(
  git diff --no-renames --name-only -z "$base"
  git ls-files --others --exclude-standard --full-name -z -- :/
)
for source in hero2/*.mjs; do node --check "$source"; done
python3 -c "import ast,pathlib; [ast.parse(p.read_text()) for p in pathlib.Path('hero2').glob('*.py')]"
node generate.mjs
node run-preview.mjs
node hero2/generate.mjs
sha256sum out/hero2/{surfaces,source}.json > out/hero2/source.sha256
node hero2/generate.mjs
sha256sum -c out/hero2/source.sha256
node hero2/run.mjs
for id in command terrain; do cmp "out/hero2/$id.glb" "hero2/assets/$id.glb"; done
node hero2/check-blender.mjs hero2/evidence/cycles > out/hero2/blender-exports.json
(cd hero2 && sha256sum -c SHA256SUMS)
