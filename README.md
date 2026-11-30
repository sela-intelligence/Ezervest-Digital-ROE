# Ezervest Digital ROE

Digital Rules of Engagement signing form for Ezervest (Version 1.0).

## Structure
- `public/index.html` – the 8-page signing form (the only website file)
- `public/documents/` – the 8 governing PDFs linked from the form
- `firestore.rules` – database security rules (NOT part of the website)
- `firebase.json` – Firebase configuration

## Deploy the website
Connect this repository to Cloudflare Pages (or any static host) and set:
- Build command: none
- Build output directory: `public`

Only the `public/` folder is published, so the rules and this README stay private to the repository.

## Publish the database rules
Copy the contents of `firestore.rules` into Firebase Console > Firestore Database > Rules and click Publish. Do this every time the file changes.

## Before collecting real member data
- Have the Version 1.0 documents formally approved and reviewed by a Ugandan lawyer.
- Review and test the Privacy notice (page 7 of the form) and security controls before collecting real NINs.
- Members sign in with email and password; email verification is not required. The administrator account must have a verified email. Check each submission against the member list.
- In Firebase Console, restrict the API key to your website domain and add the domain under Authentication > Settings > Authorized domains.
- Never commit service-account keys, passwords or exported member data to this repository.
