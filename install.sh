#!/bin/sh
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/product-prototype
for item in SKILL.md version.json scripts/build.cjs assets/reviewer.html references/handoff.md; do
  [ -f "$src/$item" ] || { echo "Missing $item. Extract the release first." >&2; exit 1; }
done
version() { sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' "$1"; }
if command -v node >/dev/null; then
  node "$src/scripts/workspace.cjs" integrity
else
  echo 'Node unavailable. Verify the ZIP checksum before manual installation.' >&2
  exit 1
fi
choose=${1:-auto}
if [ "$choose" = auto ]; then
  choose=
  for p in codex claude; do
    if [ -d "$HOME/.$p" ] || command -v "$p" >/dev/null; then choose="$choose$p"; fi
  done
fi
case "$choose" in
  both) platforms="codex claude";;
  codex|claude) platforms=$choose;;
  *) echo 'Choose codex, claude or both.' >&2; exit 2;;
esac
for p in $platforms; do
  root="$HOME/.$p"
  dest="$root/skills/product-prototype"
  mkdir -p "$root/skills"
  backup=
  if [ -e "$dest" ] || [ -L "$dest" ]; then
    if [ -f "$dest/version.json" ]; then version "$dest/version.json"; fi
    [ "${2:-}" = --upgrade ] || { echo "Existing skill. Review changes and use --upgrade for backup and replacement." >&2; exit 1; }
    mkdir -p "$root/prototype-backups"
    backup=$(mktemp -d "$root/prototype-backups/backup.XXXXXXXX")/product-prototype
    mv "$dest" "$backup"
    echo "Backup $backup"
  fi
  if ! cp -R "$src" "$dest"; then
    if [ -n "$backup" ]; then
      if [ -e "$dest" ]; then mv "$dest" "$backup.partial"; fi
      mv "$backup" "$dest"
    fi
    exit 1
  fi
  echo "Installed $(version "$src/version.json") $dest"
done
