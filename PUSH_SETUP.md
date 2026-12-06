# Gold double tick when the portal is closed (web push) - setup

Without this, a message turns gold as soon as the recipient's portal is open anywhere (even in the background or on another page).
With this, it also turns gold when the portal is closed but the recipient's device is online, because the device receives a push and records the delivery.
Everything below is dormant until step 2 is done, so you can deploy the code first.

1. Cloud Functions need the Firebase **Blaze** (pay-as-you-go) plan. Message volume for a member group is normally within the free allowance.
2. Firebase console > Project settings > Cloud Messaging > Web configuration > **Web Push certificates > Generate key pair**. Copy the public key into `EZ_VAPID_KEY` at the top of `js/push.js`, then run `./tools/bump-version.sh`.
3. Deploy, in this order:
   ```bash
   npm test
   firebase deploy --only firestore:rules,storage
   (cd functions && npm install)
   firebase deploy --only functions
   firebase deploy --only hosting
   ```
4. Each member turns it on once: Community > Messages > **Turn on message alerts** (browser asks for permission).
   iPhone: add Ezervest to the Home Screen first (iOS only allows web push for installed apps). Android/desktop Chrome work in the browser.
5. Test with two accounts: close the recipient's portal, send a message, and watch the sender's tick turn gold within seconds.

Limits (browser/OS rules, not the portal): if the person blocked notifications, or their browser is fully closed on a desktop, or the phone is offline, the message stays at one grey tick until the device is online again. Alerts never show message text, only "New message from NAME".
On a shared phone, signing out removes that device's alert token; the next person to enable alerts takes it over.
