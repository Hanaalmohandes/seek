#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ -n "${CONDA_PREFIX:-}" && -x "$CONDA_PREFIX/bin/node" ]]; then
  export PATH="$CONDA_PREFIX/bin:$PATH"
fi

if ! command -v node >/dev/null || ! node -e 'const [m,n]=process.versions.node.split(".").map(Number); process.exit((m===22 && n>=18 || m===24 && n>=3) ? 0 : 1)'; then
  echo "Current Node: $(command -v node || echo unavailable) $(node -v 2>/dev/null || true)"
  echo "Install Node.js 22.18 or newer within the 22.x series, or Node.js 24.3+ within 24.x, then open a new terminal and try again."
  exit 1
fi
if ! java -version 2>&1 | awk -F'"' '/version/ {split($2,v,"."); found=(v[1]+0>=21)} END {exit !found}'; then
  echo "Install a Java 21 JDK, then open a new terminal and try again."
  exit 1
fi

for project in backend seek; do
  if ! test -f "$project/node_modules/.seek-lock" || ! cmp -s "$project/package-lock.json" "$project/node_modules/.seek-lock"; then
    echo "Installing $project dependencies…"
    (cd "$project" && npm ci --no-audit --no-fund)
    cp "$project/package-lock.json" "$project/node_modules/.seek-lock"
  fi
done

cd backend
options=(--export-on-exit=.local-data)
if test -f .local-data/firebase-export-metadata.json; then options+=(--import=.local-data); fi
exec ./node_modules/.bin/firebase emulators:exec --project demo-seek --ui --only auth,firestore,storage "${options[@]}" "node ../scripts/run-local.mjs"
