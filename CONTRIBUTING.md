# Contributing

1. **Branch** from `main` (`fix/...` or `feature/...`). Do not push to `main` directly.
2. **Use Node 20** (`nvm use`), then `npm install`.
3. **Test:** `npm test` runs the Firestore and Storage rules tests in the emulator. All must pass.
4. **Rules changes** (`firestore.rules`, `storage.rules`) need: a test for the allowed case, a test for the denied case, and a note in `CHANGELOG.md`.
   Never loosen a rule just to make a screen work.
5. **Open a pull request** and complete the checklist. Rules and `.github/` changes need review from a code owner.
6. **Deploy order:** rules first, then hosting (see `DEPLOYMENT_GUIDE.md`).
7. **Never commit** secrets, service-account keys, NINs, signatures, exports of member data, or screenshots of them.
8. Governance-affecting changes (roles, approvals, money) must reference the supporting resolution or governing document; see `DECISIONS_REQUIRED.md`.
