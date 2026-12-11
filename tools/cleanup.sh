#!/usr/bin/env bash
# One-off repository cleanup. Safe by default: with no argument it only LISTS what it would do.
#   ./tools/cleanup.sh            -> dry run (nothing changes)
#   ./tools/cleanup.sh --apply    -> does it (uses git, so every step can be undone with `git checkout .` before you commit)
# Run from the project folder, after committing your current work.
set -e
cd "$(dirname "$0")/.."
APPLY=0; if [ "$1" = "--apply" ]; then APPLY=1; fi
say(){ printf '%s\n' "$*"; }
gone(){ for f in "$@"; do [ -e "$f" ] || continue; say "delete  $f"; if [ $APPLY = 1 ]; then git rm -rq --ignore-unmatch -- "$f" 2>/dev/null || true; rm -rf -- "$f"; fi; done; return 0; }
moved(){ for f in "$@"; do [ -e "$f" ] || continue; say "move    $f -> docs/archive/"; if [ $APPLY = 1 ]; then mkdir -p docs/archive; git mv -k -- "$f" docs/archive/ 2>/dev/null || mv -- "$f" docs/archive/; fi; done; return 0; }

say "== Stale copies the website never loads (portal.html loads js/*.js; documents are read from documents/) =="
gone admin.js core.js member.js nowpay.js shared.js state.js css/brand.css js/prodev.rules.test.js
gone Ezervest_*.pdf
say; say "== Old backups, a nested zip and out-of-date upload notes (git keeps the history) =="
gone portal.html.original portal.html.before-* *.zip readme.txt UPLOAD-INSTRUCTIONS.txt editor-preview.png Ezervest_Digital_Twin_Certificates.github-CODEOWNERS
say; say "== Per-update notes: kept, moved to docs/archive/ (not published: firebase.json ignores docs/**) =="
KEEP="README.md CHANGELOG.md SECURITY.md PRIVACY_NOTICE.md DEPLOYMENT_GUIDE.md EDITING_GUIDE.md CONTRIBUTING.md MAIL_SETUP.md PUSH_SETUP.md DECISIONS_REQUIRED.md SCREEN_TO_CODE_MAP.md LICENSE"
for f in *.md; do case " $KEEP " in *" $f "*) ;; *) moved "$f";; esac; done
say
if [ $APPLY = 1 ]; then say "Done. Review with: git status   Undo before committing with: git checkout . && git clean -fd docs"; else say "Dry run only. Run  ./tools/cleanup.sh --apply  to do it."; fi
