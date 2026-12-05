# Sending email to all members from the portal: one-time setup

The portal page **Send email to all** (Administrator and Secretary) can always open the sender's own email app (no setup).
To send straight from the portal, do this once. It uses the free Firebase extension **Trigger Email from Firestore**.

1. Firebase Console > project `ezervest-digital-roe-be93f` > upgrade to the **Blaze** plan (pay as you go; a few hundred emails a month costs almost nothing). Set a budget alert.
2. All portal emails come from the shared mailbox **ezervest@gmail.com** (Administrator and Secretary alike); replies go to it, so someone must read it. For that Gmail account: turn on 2-step verification, create an **App password** (Google Account > Security > App passwords), and use SMTP `smtps://ezervest%40gmail.com:<app-password>@smtp.gmail.com:465`. Gmail allows about 500 recipients a day (about 24 hours rolling), so a very large send may need to be split across days.
3. Firebase Console > Extensions > install **Trigger Email from Firestore**:
   - Email documents collection: `mail`
   - SMTP connection URI: from step 2 (it is stored as a secret)
   - Default FROM address: `Ezervest <ezervest@gmail.com>` (Gmail only sends as the account you authenticated)
4. Publish the rules first: `npm test` then `firebase deploy --only firestore:rules`, then `firebase deploy --only hosting`.
5. Test: sign in as Administrator, open **Send email to all**, tick **Real sending is set up**, press Save and use **Send a test to me** (it emails only you, with [TEST] in the subject). To test safely first, temporarily make yourself the only active member, or use "Open in my email app".
   Check that the email arrives, that Reply goes to you, and that **Recent emails** shows Delivered.

## How it works
- Each send creates one `mail` document per 50 members (members in BCC, so addresses stay private; From, To and Reply-To are ezervest@gmail.com; the message footer names the Administrator or Secretary who wrote it).
- The extension delivers them and writes the status (`delivery.state`) back; the page shows it under **Recent emails**.
- Only the Administrator and an active Secretary can create mail, and only while real sending is switched on and addressed to ezervest@gmail.com; nobody can edit or delete it (see `firestore.rules`, tests in `mail.rules.test.js`).
- If real sending is not switched on, the Send button is blocked so nothing is queued and never delivered.

## Limits and care
- Daily limits belong to your email provider (Gmail about 500 recipients a day). Members' email addresses are personal data: send only Ezervest business.
- Messages are plain text with paragraphs; no attachments (use a link instead).

## Recipient groups
The page can send to all active members, to members with no savings or no annual subscription recorded (this month / last 12 months, or ever), to members who missed the last recorded meeting, or to one member. Only approved ledger entries count, so keep the ledger up to date before sending to a group.
