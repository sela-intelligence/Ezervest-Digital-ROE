// Financial Literacy Series rules tests. Run: npm test
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, getDocs, collection, query, where, serverTimestamp } = require('firebase/firestore');

describe('Financial Literacy Series rules', () => {
  let env;
  const ADMIN = 'kehosea7@gmail.com';
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-literacy-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role] of [['sec1', 'secretary'], ['mem1', 'member'], ['cfo1', 'cfo']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'literacySessions', 'pub1'), { title: 'Saving basics', date: '2027-01-10', published: true, createdAt: new Date(), updatedAt: new Date() });
      await setDoc(doc(d, 'literacySessions', 'draft1'), { title: 'Draft talk', date: '2027-02-10', published: false, createdAt: new Date(), updatedAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const admin = () => env.authenticatedContext('adm1', { email: ADMIN, email_verified: true }).firestore();
  const anon = () => env.unauthenticatedContext().firestore();
  const sess = { title: 'Investing 101', topic: 'Basics', presenter: 'A B', date: '2027-03-01', time: '18:00', published: false };
  const reg = (sid, email, extra = {}) => ({ sessionId: sid, name: 'Guest One', email, createdAt: serverTimestamp(), ...extra });

  it('anyone can read published sessions; drafts only the Secretary and administrator', async () => {
    await assertSucceeds(getDoc(doc(anon(), 'literacySessions', 'pub1')));
    await assertSucceeds(getDocs(query(collection(anon(), 'literacySessions'), where('published', '==', true))));
    await assertFails(getDoc(doc(anon(), 'literacySessions', 'draft1')));
    await assertFails(getDoc(doc(db('mem1'), 'literacySessions', 'draft1')));
    await assertSucceeds(getDoc(doc(db('sec1'), 'literacySessions', 'draft1')));
    await assertSucceeds(getDoc(doc(admin(), 'literacySessions', 'draft1')));
  });
  it('session notes: Secretary can add them, members can read them on published sessions, size is capped', async () => {
    await assertSucceeds(updateDoc(doc(db('sec1'), 'literacySessions', 'pub1'), { notes: 'Key points: save first, invest second.', updatedAt: serverTimestamp() }));
    const snap = await assertSucceeds(getDoc(doc(db('mem1'), 'literacySessions', 'pub1')));
    if (snap.data().notes !== 'Key points: save first, invest second.') throw new Error('notes not readable');
    await assertFails(updateDoc(doc(db('mem1'), 'literacySessions', 'pub1'), { notes: 'x', updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('sec1'), 'literacySessions', 'pub1'), { notes: 'x'.repeat(6001), updatedAt: serverTimestamp() }));
  });
  it('only the Secretary and administrator can create, publish or edit sessions', async () => {
    await assertSucceeds(setDoc(doc(db('sec1'), 'literacySessions', 's2'), { ...sess, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db('sec1'), 'literacySessions', 's2'), { published: true, updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(doc(admin(), 'literacySessions', 's3'), { ...sess, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db('mem1'), 'literacySessions', 's4'), { ...sess, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db('cfo1'), 'literacySessions', 's4'), { ...sess, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(anon(), 'literacySessions', 's4'), { ...sess, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db('mem1'), 'literacySessions', 'pub1'), { published: false, updatedAt: serverTimestamp() }));
  });
  it('sessions reject bad fields; only the administrator can delete', async () => {
    await assertFails(setDoc(doc(db('sec1'), 'literacySessions', 's5'), { ...sess, date: 'tomorrow', createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(setDoc(doc(db('sec1'), 'literacySessions', 's5'), { ...sess, extra: 1, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }));
    await assertFails(deleteDoc(doc(db('sec1'), 'literacySessions', 'pub1')));
    await assertSucceeds(deleteDoc(doc(admin(), 'literacySessions', 's3')));
  });
  it('a guest can register once for a published session', async () => {
    await assertSucceeds(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_g1@x.org'), reg('pub1', 'g1@x.org', { phone: '0700000000' })));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_g1@x.org'), reg('pub1', 'g1@x.org')));
  });
  it('registration is refused for drafts, missing sessions and malformed data', async () => {
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'draft1_g2@x.org'), reg('draft1', 'g2@x.org')));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'nope_g2@x.org'), reg('nope', 'g2@x.org')));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_bad'), reg('pub1', 'bad')));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_G3@x.org'), reg('pub1', 'G3@x.org')));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_other'), reg('pub1', 'g4@x.org')));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_g5@x.org'), reg('pub1', 'g5@x.org', { admin: true })));
    await assertFails(setDoc(doc(anon(), 'literacyRegistrations', 'pub1_g6@x.org'), reg('pub1', 'g6@x.org', { name: 'A' })));
  });
  it('only the Secretary and administrator can read registrations; only the administrator can delete', async () => {
    await assertSucceeds(getDoc(doc(db('sec1'), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertSucceeds(getDoc(doc(admin(), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertFails(getDoc(doc(anon(), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertFails(getDoc(doc(db('mem1'), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertFails(getDoc(doc(db('cfo1'), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertFails(updateDoc(doc(db('sec1'), 'literacyRegistrations', 'pub1_g1@x.org'), { name: 'X Y' }));
    await assertFails(deleteDoc(doc(db('sec1'), 'literacyRegistrations', 'pub1_g1@x.org')));
    await assertSucceeds(deleteDoc(doc(admin(), 'literacyRegistrations', 'pub1_g1@x.org')));
  });
});
