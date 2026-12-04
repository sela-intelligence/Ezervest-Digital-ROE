#!/usr/bin/env bash
# Run before every release that changes css/ or js/ files.
# It changes ?v=N to ?v=N+1 in portal.html so phones download the new files instead of using old cached ones.
cd "$(dirname "$0")/.."
cur=$(grep -o '?v=[0-9]*' portal.html | head -1 | tr -dc '0-9')
new=$((cur+1))
sed -i "s/?v=$cur\"/?v=$new\"/g" portal.html
echo "portal.html asset version: $cur -> $new"
