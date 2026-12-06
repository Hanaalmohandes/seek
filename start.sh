#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mode="${1:-web}"
case "$mode" in
  web|phone|login) ;;
  *) echo 'Use bash start.sh for web, bash start.sh phone for a phone, or bash start.sh login to sign in to Expo.' >&2; exit 2 ;;
esac
if [[ "$(uname -s)" == Darwin ]]; then
  source scripts/mac-runtime.sh
  load_mac_runtime
fi
node -e 'const [m,n]=process.versions.node.split(".").map(Number); if (m!==24 || n<12) {console.error("Use Node 24.12+ in the 24.x series."); process.exit(1)}'
if ! java -XshowSettings:properties -version 2>&1 | awk '$1=="java.specification.version" && $3+0>=21 {ok=1} END {exit !ok}'; then
  echo 'Install a Java 21 JDK or later.' >&2
  exit 1
fi
for project in backend .; do
  if ! cmp -s "$project/package-lock.json" "$project/node_modules/.seek-lock"; then
    echo "Installing $project dependencies…"
    (cd "$project" && npm ci --include=dev --include=optional --no-audit --no-fund)
    cp "$project/package-lock.json" "$project/node_modules/.seek-lock"
  fi
done
if [[ "$mode" == login ]]; then cd .; exec ./node_modules/.bin/expo login; fi
export FIREBASE_EMULATORS_PATH="${FIREBASE_EMULATORS_PATH:-$PWD/.expo/firebase-emulators}"
export XDG_CONFIG_HOME="${XDG_CONFIG_HOME:-$PWD/.expo/config}"
export HANA_MODE="$mode"
cd backend
options=(--export-on-exit=.local-data)
if [[ -f .local-data/firebase-export-metadata.json ]]; then options+=(--import=.local-data); fi
hosts='localhost,127.0.0.1,::1'
if [[ "$mode" == phone ]]; then
  HANA_LAN_HOST="$(node ../scripts/phone-host.mjs)"
  export HANA_LAN_HOST
  hosts="$hosts,$HANA_LAN_HOST"
  config="$(mktemp "$PWD/.phone-config.XXXXXX")"
  trap 'rm -f "$config"' EXIT
  node ../scripts/phone-config.mjs "$config"
  options+=(--config "$config")
fi
export no_proxy="${no_proxy:-${NO_PROXY:-}},$hosts"
export NO_PROXY="$no_proxy" no_grpc_proxy="${no_grpc_proxy:-},$hosts"
./node_modules/.bin/firebase emulators:exec --project demo-seek --ui --only auth,firestore,storage "${options[@]}" "node ../scripts/run-local.mjs"
