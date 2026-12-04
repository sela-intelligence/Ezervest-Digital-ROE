#!/usr/bin/env bash
# One-command safety check for the portal.
#   ./tools/screen-check/check.sh baseline   -> remember how every screen looks RIGHT NOW (do this before editing)
#   ./tools/screen-check/check.sh            -> after editing: re-capture and show which screens changed
set -e
cd "$(dirname "$0")"
PROJECT="$(cd ../.. && pwd)"; OUT="$PROJECT/tools/screen-check/out"
if [ "$1" = "baseline" ]; then
  rm -rf "$OUT/baseline"; python3 capture.py "$PROJECT" "$OUT/baseline"
  python3 smoke.py "$PROJECT" > "$OUT/baseline/smoke.txt"; echo "Baseline saved to tools/screen-check/out/baseline"; exit 0
fi
[ -d "$OUT/baseline" ] || { echo "No baseline yet. Run:  ./tools/screen-check/check.sh baseline"; exit 2; }
rm -rf "$OUT/current"; python3 capture.py "$PROJECT" "$OUT/current"
python3 smoke.py "$PROJECT" > "$OUT/current/smoke.txt"
echo; echo "== Click-through behaviour =="
if diff -q "$OUT/baseline/smoke.txt" "$OUT/current/smoke.txt" >/dev/null; then echo "Same as baseline."; else diff "$OUT/baseline/smoke.txt" "$OUT/current/smoke.txt" || true; fi
echo; echo "== Screens =="; python3 compare.py "$OUT/baseline" "$OUT/current"
