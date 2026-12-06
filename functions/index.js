/* Sends a web push when a private message is created, so the recipient's device wakes the
   service worker (firebase-messaging-sw.js), which records the "delivered" (gold double tick) receipt.
   Deploy:  cd functions && npm install && cd .. && firebase deploy --only functions   (needs the Blaze plan) */
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const admin = require('firebase-admin');
admin.initializeApp();

const DEAD = /registration-token-not-registered|invalid-registration-token|invalid-argument/;

exports.pushNewMessage = onDocumentCreated('messages/{id}', async event => {
  const m = event.data && event.data.data();
  if (!m || typeof m.to !== 'string') return;
  const db = admin.firestore();
  const snap = await db.collection('pushTokens').where('uid', '==', m.to).get();
  const tokens = snap.docs.map(d => d.id);
  if (!tokens.length) return;
  // Data-only: the service worker builds the notification. The text is never the message body (privacy on a lock screen).
  const res = await admin.messaging().sendEachForMulticast({
    tokens,
    data: {
      type: 'message',
      messageId: event.params.id,
      from: String(m.from || ''),
      title: ('New message from ' + String(m.fromName || 'a member')).slice(0, 80),
      body: 'Open Ezervest to read it.'
    },
    webpush: { headers: { Urgency: 'high', TTL: '86400' } }
  });
  const dead = [];
  res.responses.forEach((r, i) => { if (!r.success && r.error && DEAD.test(String(r.error.code || r.error.message || ''))) dead.push(tokens[i]); });
  await Promise.all(dead.map(t => db.collection('pushTokens').doc(t).delete()));
});
