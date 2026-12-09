#!/usr/bin/env bash
# Lantern Bay runs this from the repo root before copying lantern/site/.
# The demo in lantern/site/demo/ is a committed Vite build, so this script only
# checks that the committed output exists and is not older than the app source.
# It never installs, builds, uses the network or fails the bay's build.
set -u

warn() { echo "lantern/build.sh: warning: $*" >&2; }

if [ ! -f lantern/site/index.html ] || [ ! -f lantern/site/demo/index.html ]; then
  warn "lantern/site is missing the showcase or demo. Rebuild with:"
  warn "  npx vite build --config lantern/vite.demo.config.ts"
  exit 0
fi

# Compare the newest commit touching the app source against the newest commit
# touching the built demo. (File mtimes are meaningless on a fresh clone.)
if command -v git >/dev/null 2>&1 && git rev-parse --git-dir >/dev/null 2>&1; then
  src_ts=$(git log -1 --format=%ct -- src index.html tailwind.config.ts lantern/vite.demo.config.ts 2>/dev/null || echo 0)
  demo_ts=$(git log -1 --format=%ct -- lantern/site/demo 2>/dev/null || echo 0)
  if [ -n "$src_ts" ] && [ -n "$demo_ts" ] && [ "$src_ts" -gt "$demo_ts" ]; then
    warn "app source changed after the demo was last built; the showcase may be stale."
    warn "  npx vite build --config lantern/vite.demo.config.ts && git add lantern/site/demo"
  else
    echo "lantern/build.sh: demo build is up to date."
  fi
fi

exit 0
