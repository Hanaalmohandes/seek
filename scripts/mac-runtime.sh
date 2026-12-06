mac_runtime_path() (
  set -eo pipefail
  local key="$1" url="$2" expected="$3" executable="$4"
  local root="$PWD/.hana-runtime" work='' leaf='' actual
  mkdir -p "$root"
  if [[ -f "$root/$key.current" ]]; then
    IFS= read -r leaf < "$root/$key.current" || true
    if [[ "$leaf" == "$key".* && "$leaf" != */* && -x "$root/$leaf/payload/$executable" ]]; then
      echo "$root/$leaf/payload"
      exit 0
    fi
  fi
  work="$(mktemp -d "$root/$key.XXXXXX")"
  trap 'if [[ -n "$work" ]]; then rm -rf -- "$work"; fi' EXIT
  echo "Downloading $key for this project (first launch)…" >&2
  /usr/bin/curl --fail --location --show-error --silent --retry 3 --connect-timeout 20 \
    --proto '=https' --proto-redir '=https' "$url" -o "$work/package.tar.gz"
  actual="$(/usr/bin/shasum -a 256 "$work/package.tar.gz" | awk '{print $1}')"
  if [[ "$actual" != "$expected" ]]; then
    echo "The $key download failed its checksum. Run bash start.sh again to download a clean copy." >&2
    exit 1
  fi
  mkdir "$work/payload"
  tar -xzf "$work/package.tar.gz" --strip-components=1 -C "$work/payload"
  if [[ ! -x "$work/payload/$executable" ]]; then
    echo "The $key archive did not contain $executable." >&2
    exit 1
  fi
  rm "$work/package.tar.gz"
  leaf="${work##*/}"
  printf '%s\n' "$leaf" > "$work/current"
  mv -f "$work/current" "$root/$key.current"
  work=''
  echo "$root/$leaf/payload"
)

load_mac_runtime() {
  local node_arch java_arch node_hash java_hash node_home jdk_bundle
  if [[ "$(uname -m)" == arm64 || "$(/usr/sbin/sysctl -in hw.optional.arm64 2>/dev/null || true)" == 1 ]]; then
    node_arch=arm64
    java_arch=aarch64
    node_hash=ff6e17d4874b76d272212b908cc020d6e815fba5a6c7eaaa06add725840307fd
    java_hash=3e566c5b2760dc4f2199ac68b09a1b7c5381f228a336f3514a1aad4c113d474a
  else
    node_arch=x64
    java_arch=x64
    node_hash=977614af0504c81045e7fd85596dbca0e5f951b96681516dadafedcca8c447f7
    java_hash=83095d9de2fe412151eede49e0373eeb5290bc0b82cc60cedb35e1da2d0a5ecc
  fi
  node_home="$(mac_runtime_path "node-24.22.3-$node_arch" \
    "https://nodejs.org/dist/v24.22.3/node-v24.22.3-darwin-$node_arch.tar.gz" "$node_hash" bin/node)"
  jdk_bundle="$(mac_runtime_path "java-21.0.13.1.2-$java_arch" \
    "https://corretto.aws/downloads/resources/21.0.13.1.2/amazon-corretto-21.0.13.1.2-macosx-$java_arch.tar.gz" \
    "$java_hash" Contents/Home/bin/java)"
  export JAVA_HOME="$jdk_bundle/Contents/Home"
  export PATH="$node_home/bin:$JAVA_HOME/bin:$PATH"
  hash -r
}
