#!/usr/bin/env bash
# Run before every release that changes css/ or js/ files.
# Raises EVERY ?v=N in portal.html by one (each file keeps its own counter), so phones fetch new files instead of cached ones.
cd "$(dirname "$0")/.."
perl -pi -e 's/\?v=(\d+)/"?v=".($1+1)/ge' portal.html
echo "portal.html: all asset versions raised by 1"
grep -o '[a-z./-]*\?v=[0-9]*' portal.html | head -40
