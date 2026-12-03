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

## Deploy website only (if rules are already deployed)
Run:

```bash
firebase deploy --only hosting
```

This command deploys the static website only. It does not publish Firestore rules. The `firebase.json` Hosting ignore list excludes the rules file, Firebase config, backups, and development reports from the public website.

## Do not publish database rules casually
`firestore.rules` and the new `storage.rules` have been updated for the role workspaces in this release. Review them and test with the Firebase Emulator Suite against positive and negative test cases for every role before production use. Never loosen rules merely to make a screen work.

## Post-deployment acceptance checks
Use dedicated test accounts and non-production test records first.

- [ ] Registration, email verification (where enabled), login, logout, and password reset.
- [ ] Member can read only their own confidential financial and profile records.
- [ ] Ordinary member cannot access officer-only screens or perform officer writes.
- [ ] CFO, Secretary, Auditor, CIO, Committee, and Administrator permissions match the current Firestore and Storage rules and approved role matrix.
- [ ] Financial totals reconcile against known test ledger entries, including pending, rejected, reversed, and approved records.
- [ ] Voting, motions, meeting scheduling, PDF minutes upload/download, portal notices, WhatsApp handoff, certificates, and member services work end-to-end.
- [ ] Android phone, iPhone, tablet, and desktop layouts have no horizontal overflow or blocked controls.
- [ ] Browser console and Firebase logs show no unexpected errors.
- [ ] Confirm custom domain, HTTPS, Authentication authorized domains, and API-key HTTP referrer restrictions.

## Rollback
Keep the previous Hosting release available in Firebase Hosting release history. If a deployment causes a regression, use Firebase Console Hosting release history to roll back to the last known-good release. Keep this ZIP and the included `backup/` snapshots unchanged.

## Privacy and operational controls
Before real member onboarding, review the handling, retention, and access to national identification numbers, financial records, signatures, and next-of-kin details. Protect the administrator email account with strong authentication. The Firebase web API key is a client identifier, not a service-account secret; restrict it to approved domains. Never add service-account keys or exported member data to this repository.

## Role workspaces and rules deployment (December 2026 update)
The portal now includes dedicated Auditor, Secretary and Chief Investment Officer (CIO) workspaces. These depend on both Hosting code and Firebase security rules. Deploy all three targets after reviewing the rules:

```bash
firebase deploy --only hosting,firestore:rules,storage
```

Role boundaries implemented:
- **Auditor:** read-only organisational, membership, financial, investment, meeting and governance records; can submit immutable audit questions. The auditor cannot approve, create, update or delete operational records. Confidential member identity and next-of-kin records remain restricted.
- **Secretary:** schedule and maintain meetings, upload PDF minutes to private Firebase Storage, publish portal notices to one or all active members, and prepare WhatsApp messages. WhatsApp opens with the message pre-filled; a human must select recipients and press Send.
- **Chief Investment Officer (CIO):** register opportunities, maintain due-diligence and risk assessments, update recommendations and pipeline stages. The CIO cannot authorise payment or independently approve an investment.

After deployment, use Member Management to assign the exact role (`auditor`, `secretary`, or `cio`) to the correct active account. Test with separate accounts for each role. Confirm auditor write attempts are denied, secretary meeting/PDF/message actions succeed, and CIO investment records can be created and updated without bypassing member/committee approval. The Firebase Emulator Suite and live end-to-end tests have not been run as part of this package preparation.
