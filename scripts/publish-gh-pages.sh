#!/bin/sh
# Builds the static export and publishes out/ to the gh-pages branch, which GitHub Pages serves.
# Run from anywhere inside the repository. Needs Node.js >= 22.18 and a GitHub login with
# the `repo` scope (for example `gh auth login`). NEXT_PUBLIC_SITE_URL and NEXT_PUBLIC_BASE_PATH
# in .env.local must match the Pages address before building.
set -eu
cd "$(dirname "$0")/.."

npm run release:check

# Commit out/ as the root of its own tree, without touching the main working tree or index.
# The index path is reserved with mktemp and then removed: git must create the file itself.
index="$(mktemp)"
rm -f "$index"
trap 'rm -f "$index"' EXIT
GIT_INDEX_FILE="$index" git --work-tree="$PWD/out" add -A -f
tree="$(GIT_INDEX_FILE="$index" git write-tree)"

# Chain onto the previous deployment when there is one, so the push is a fast-forward.
git fetch origin gh-pages --quiet 2>/dev/null || true
parent=""
if git show-ref --verify --quiet refs/heads/gh-pages; then
  parent="refs/heads/gh-pages"
elif git show-ref --verify --quiet refs/remotes/origin/gh-pages; then
  parent="refs/remotes/origin/gh-pages"
fi
message="deploy: static export of $(git rev-parse --short HEAD)"
if [ -n "$parent" ]; then
  commit="$(git commit-tree "$tree" -p "$(git rev-parse "$parent")" -m "$message")"
else
  commit="$(git commit-tree "$tree" -m "$message")"
fi
git update-ref refs/heads/gh-pages "$commit"
git push origin gh-pages

echo "Published $(git rev-parse --short HEAD) to gh-pages. GitHub Pages picks it up within a minute or two."
