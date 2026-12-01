# Ezervest Digital ROE — Controlled Deployment Guide

## Release package
This project is configured for Firebase Hosting at the repository root. The Firebase project target is `ezervest-digital-roe-be93f` (recorded in `.firebaserc`). The Firebase web configuration remains the one already present in the application.

## Important release boundary
This package has passed offline/static checks only. It has **not** been deployed, and live Authentication, Firestore, role permissions, financial reconciliation, and real-device acceptance have not been verified. Do not treat this as production-certified until the acceptance checks below pass.

## Before deployment
1. Extract this ZIP into a clean folder.
2. Confirm the target Firebase project in Firebase Console is `ezervest-digital-roe-be93f`. Do not deploy if the project shown is different.
3. Ensure you are authorised to deploy to that project.
4. Install Node.js and Firebase CLI (`npm install -g firebase-tools`).
5. From this project folder, run `firebase login` and then `firebase projects:list`. Confirm the intended project is available.
6. Run `firebase use` and confirm the default project is `ezervest-digital-roe-be93f`.

## Deploy Hosting only
Run:

```bash
firebase deploy --only hosting
```

This command deploys the static website only. It does not publish Firestore rules. The `firebase.json` Hosting ignore list excludes the rules file, Firebase config, backups, and development reports from the public website.

## Do not publish database rules casually
`firestore.rules` is preserved from the supplied project and was not modified during the QA/deployment-preparation phase. Do not publish a rules change unless it has been reviewed and tested using the Firebase Emulator Suite against positive and negative test cases for every role. Never loosen rules merely to make a screen work.

## Post-deployment acceptance checks
Use dedicated test accounts and non-production test records first.

- [ ] Registration, email verification (where enabled), login, logout, and password reset.
- [ ] Member can read only their own confidential financial and profile records.
- [ ] Ordinary member cannot access officer-only screens or perform officer writes.
- [ ] CFO, Secretary, Auditor, Committee, and Administrator permissions match the current Firestore rules and approved role matrix.
- [ ] Financial totals reconcile against known test ledger entries, including pending, rejected, reversed, and approved records.
- [ ] Voting, motions, meetings, acknowledgements, notices, certificates, and member services work end-to-end.
- [ ] Android phone, iPhone, tablet, and desktop layouts have no horizontal overflow or blocked controls.
- [ ] Browser console and Firebase logs show no unexpected errors.
- [ ] Confirm custom domain, HTTPS, Authentication authorized domains, and API-key HTTP referrer restrictions.

## Rollback
Keep the previous Hosting release available in Firebase Hosting release history. If a deployment causes a regression, use Firebase Console Hosting release history to roll back to the last known-good release. Keep this ZIP and the included `backup/` snapshots unchanged.

## Privacy and operational controls
Before real member onboarding, review the handling, retention, and access to national identification numbers, financial records, signatures, and next-of-kin details. Protect the administrator email account with strong authentication. The Firebase web API key is a client identifier, not a service-account secret; restrict it to approved domains. Never add service-account keys or exported member data to this repository.
