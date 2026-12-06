/* Wakes when a push arrives while the portal is closed or in the background.
   A push only reaches a device that is online, so receiving it is what turns the sender's tick gold (deliveredAt). */
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:"AIzaSyBdLzN1n5iyP9AECpLOfydZxXW8g1cGZhc",authDomain:"ezervest-digital-roe-be93f.firebaseapp.com",projectId:"ezervest-digital-roe-be93f",storageBucket:"ezervest-digital-roe-be93f.firebasestorage.app",messagingSenderId:"804776204820",appId:"1:804776204820:web:d785b7d7d4b8188161e501"});
const messaging = firebase.messaging();
const whoIsSignedIn = () => new Promise(res => { const un = firebase.auth().onAuthStateChanged(u => { un(); res(u); }); });
async function markDelivered(id) {
  try {
    const u = await whoIsSignedIn();
    if (!u) return;
    await firebase.firestore().collection('messages').doc(id).update({ deliveredAt: firebase.firestore.FieldValue.serverTimestamp() });
  } catch (e) { /* already delivered by the open portal, or the rules refused: nothing to do */ }
}
messaging.onBackgroundMessage(async payload => {
  const d = (payload && payload.data) || {};
  const jobs = [self.registration.showNotification(d.title || 'New message', {
    body: d.body || 'Open Ezervest to read it.', icon: 'icon-192.png', badge: 'icon-192.png',
    tag: 'ez-msg-' + (d.from || ''), data: { url: 'portal.html' }
  })];
  if (d.type === 'message' && d.messageId) jobs.push(markDelivered(d.messageId));
  await Promise.all(jobs);
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || 'portal.html';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(url);
  }));
});
