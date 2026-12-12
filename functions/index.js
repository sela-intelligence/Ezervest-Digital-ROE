/* Sends a web push when a private message is created, so the recipient's device wakes the
   service worker (firebase-messaging-sw.js), which records the "delivered" (gold double tick) receipt.
   Deploy:  cd functions && npm install && cd .. && firebase deploy --only functions   (needs the Blaze plan) */
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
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


/* Audio meetings: hands the signed-in member short-lived Cloudflare TURN credentials so voice still connects
   on mobile data, strict Wi-Fi and VPNs. The long-term TURN key never leaves the server.
   One-time setup:
     firebase functions:secrets:set CF_TURN_KEY_ID
     firebase functions:secrets:set CF_TURN_API_TOKEN
   (create the TURN key in Cloudflare dashboard > Realtime > TURN), then: firebase deploy --only functions */
const CF_TURN_KEY_ID = defineSecret('CF_TURN_KEY_ID');
const CF_TURN_API_TOKEN = defineSecret('CF_TURN_API_TOKEN');
const ADMIN_EMAIL = 'kehosea7@gmail.com';

exports.getTurnCredentials = onCall({ secrets: [CF_TURN_KEY_ID, CF_TURN_API_TOKEN], region: 'us-central1', maxInstances: 10 }, async request => {
  const auth = request.auth;
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const isAdmin = auth.token && auth.token.email === ADMIN_EMAIL && auth.token.email_verified;
  if (!isAdmin) {
    const m = await admin.firestore().collection('members').doc(auth.uid).get();
    if (!m.exists || m.data().status !== 'active') throw new HttpsError('permission-denied', 'Active members only.');
  }
  const res = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(CF_TURN_KEY_ID.value()) + '/credentials/generate-ice-servers', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + CF_TURN_API_TOKEN.value(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ ttl: 86400 })
  });
  if (!res.ok) throw new HttpsError('unavailable', 'TURN service error ' + res.status);
  const j = await res.json();
  let list = j && j.iceServers;
  if (list && !Array.isArray(list)) list = [list];
  if (!list || !list.length) throw new HttpsError('internal', 'No ICE servers returned.');
  // Port 53 is blocked by browsers and only causes timeouts, so drop it.
  const iceServers = list.map(s => {
    const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter(u => !/:53(\?|$)/.test(u));
    const o = { urls };
    if (s.username) { o.username = s.username; o.credential = s.credential; }
    return o;
  }).filter(s => s.urls.length);
  return { iceServers };
});
