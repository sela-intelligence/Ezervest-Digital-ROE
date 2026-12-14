// Announcements (notice board): important kind + optional expiry. NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } = require('firebase/firestore');

describe('Announcements and the notice board', () => {
  let env;
  const ts = serverTimestamp, future = days => Timestamp.fromMillis(Date.now() + days * 864e5);
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-ann-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role] of [['mem1', 'member'], ['sec1', 'secretary'], ['cfo1', 'cfo'], ['adm1', 'admin']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'announcements', 'a1'), { title: 'Old', body: 'Old news', kind: 'news', createdBy: 'adm1', createdAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const admin = () => env.authenticatedContext('adm1', { email: 'kehosea7@gmail.com', email_verified: true }).firestore();
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const ann = (uid, extra = {}) => ({ title: 'AGM date moved', body: 'The AGM is now on the 20th.', kind: 'important', createdBy: uid, createdAt: ts(), expiresAt: future(7), ...extra });

  it('administrator can post an important announcement with an expiry', () => assertSucceeds(setDoc(doc(admin(), 'announcements', 'n1'), ann('adm1'))));
  it('administrator can post without an expiry (existing behaviour)', () => assertSucceeds(setDoc(doc(admin(), 'announcements', 'n2'), (({ expiresAt, ...r }) => r)(ann('adm1', { kind: 'news' })))));
  it('secretary can still post meeting announcements', () => assertSucceeds(setDoc(doc(db('sec1'), 'announcements', 'n3'), ann('sec1', { kind: 'meeting' }))));
  it('a member and the CFO cannot post announcements', async () => {
    await assertFails(setDoc(doc(db('mem1'), 'announcements', 'x1'), ann('mem1')));
    await assertFails(setDoc(doc(db('cfo1'), 'announcements', 'x2'), ann('cfo1')));
  });
  it('an expiry in the past is refused', () => assertFails(setDoc(doc(admin(), 'announcements', 'x3'), ann('adm1', { expiresAt: Timestamp.fromMillis(Date.now() - 864e5) }))));
  it('an expiry that is not a timestamp is refused', () => assertFails(setDoc(doc(admin(), 'announcements', 'x4'), ann('adm1', { expiresAt: 'tomorrow' }))));
  it('unknown kinds and unknown fields are refused', async () => {
    await assertFails(setDoc(doc(admin(), 'announcements', 'x5'), ann('adm1', { kind: 'alert' })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'x6'), ann('adm1', { pinned: true })));
  });
  it('title over 120 and message over 1000 characters are refused', async () => {
    await assertFails(setDoc(doc(admin(), 'announcements', 'x7'), ann('adm1', { title: 'x'.repeat(121) })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'x8'), ann('adm1', { body: 'x'.repeat(1001) })));
  });
  const url = n => 'data:image/jpeg;base64,' + 'A'.repeat(1000 + n);
  it('administrator can attach up to three embedded JPEG photos', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'announcements', 'p1'), ann('adm1', { photos: [url(1)] })));
    await assertSucceeds(setDoc(doc(admin(), 'announcements', 'p2'), ann('adm1', { photos: [url(1), url(2), url(3)] })));
  });
  it('more than three photos, a non-list, an oversized or non-image photo is refused', async () => {
    await assertFails(setDoc(doc(admin(), 'announcements', 'p3'), ann('adm1', { photos: [url(1), url(2), url(3), url(4)] })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'p4'), ann('adm1', { photos: url(1) })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'p5'), ann('adm1', { photos: ['https://evil.example/x.jpg'] })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'p6'), ann('adm1', { photos: [123] })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'p8'), ann('adm1', { photos: ['data:image/jpeg;base64,' + 'A'.repeat(250001)] })));
    await assertFails(setDoc(doc(admin(), 'announcements', 'p9'), ann('adm1', { photos: ['data:text/html;base64,AAAA'] })));
  });
  it('a member still cannot post, even with photos', () => assertFails(setDoc(doc(db('mem1'), 'announcements', 'p7'), ann('mem1', { photos: [url(1)] }))));
  it('createdBy must be the signed-in poster', () => assertFails(setDoc(doc(admin(), 'announcements', 'x9'), ann('mem1'))));
  it('every active member can read announcements', () => assertSucceeds(getDoc(doc(db('mem1'), 'announcements', 'a1'))));
  it('only the administrator can remove an announcement', async () => {
    await assertFails(deleteDoc(doc(db('sec1'), 'announcements', 'a1')));
    await assertFails(deleteDoc(doc(db('mem1'), 'announcements', 'a1')));
    await assertSucceeds(deleteDoc(doc(admin(), 'announcements', 'a1')));
  });
});
