# Security policy

Ezervest handles members' national ID numbers, signatures and financial records.

## Reporting a vulnerability
Do **not** open a public issue. Contact the Ezervest administrator privately (use the administrator email on file) with a description and steps to reproduce.
We aim to acknowledge reports within 3 working days.

## Rules for contributors
- Never commit service-account keys, passwords, `.env` files, exports of member data, or real NINs/signatures.
- Any change to `firestore.rules` or `storage.rules` must include tests and pass `npm test`.
- Publish rules before deploying a website version that depends on them.
- If a secret is committed by mistake: revoke it immediately, then remove it from history.
