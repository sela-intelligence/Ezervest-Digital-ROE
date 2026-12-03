# Ezervest Digital ROE

Digital Rules of Engagement signing form for Ezervest (Version 1.0).

## Structure
- `index.html` – the digital Rules of Engagement signing form
- `portal.html` – the authenticated member portal
- `verify.html` – verification support page
- `documents/` – the eight governing PDFs linked from the application
- `firestore.rules` – Firestore security rules (not part of the website)
- `firebase.json` – Firebase Hosting and Firestore configuration

## Deploy with Firebase Hosting
The application files are stored at the repository root. The Firebase Hosting configuration therefore publishes the repository root and explicitly excludes Firestore rules, backups and development reports. From the project directory run `firebase deploy --only hosting` after signing in to the correct Firebase account and confirming the project target.

For another static host, use the repository root as the output directory. Never publish `firestore.rules`, backups or exported member data.

## Publish the database rules
Copy the contents of `firestore.rules` into Firebase Console > Firestore Database > Rules and click Publish. Do this every time the file changes.

## Before collecting real member data
- Have the Version 1.0 documents formally approved and reviewed by a Ugandan lawyer.
- Review and test the Privacy notice (page 7 of the form) and security controls before collecting real NINs.
- Members sign in with email and password; email verification is not required. The administrator account must have a verified email. Check each submission against the member list.
- In Firebase Console, restrict the API key to your website domain and add the domain under Authentication > Settings > Authorized domains.
- Never commit service-account keys, passwords or exported member data to this repository.
