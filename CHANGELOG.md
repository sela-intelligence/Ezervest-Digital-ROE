# Changelog

## v3 (2026-12-02) — repository hardening
- Added `storage.rules` (minutes PDFs: Secretary/admin upload, active-member read, no overwrite/delete).
- Added tests: ROE submissions, members, certificates and signatures, next of kin, formal reviews, voting and ballots, minutes, default deny, Storage.
- Added `.firebaserc`, `package.json`, `firestore.indexes.json`, security headers in `firebase.json`.
- Added GitHub files: CI test workflow, manual approval-gated deploy workflow, Dependabot, issue and PR templates, `CODEOWNERS` template, `SECURITY.md`, `CONTRIBUTING.md`, `LICENSE`, `.gitignore`, `.gitattributes`, `.editorconfig`, `.nvmrc`.
- Added `robots.txt`, `404.html`, `PRIVACY_NOTICE.md` (repository copy of the form's notice, for lawyer review), `DECISIONS_REQUIRED.md`.
- Application files (`index.html`, `portal.html`, `verify.html`) and `firestore.rules` unchanged.

## v2 — Secretary workspace (scheduler, agendas, resolutions, action log, absence report)
See `SECRETARY_WORKSPACE_UPDATE.md`.

## v1 — CFO financial governance (audit trail, reconciliation, questions)
See `CFO_GOVERNANCE_UPDATE.md`.
