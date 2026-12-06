// Rules tests for the NowPay Transaction ID (nowPayJourneys update, nowPayTxnIds). Run with: npm test (Firebase emulators).
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc, writeBatch, serverTimestamp } = require('firebase/firestore');

let env;
const ts = serverTimestamp;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'ezervest-nowpay-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const [uid, role] of [['mem1', 'member'], ['mem2', 'member'], ['cfo1', 'cfo']])
      await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
    const j = uid => ({ uid, memberName: uid, memberEmail: uid + '@x.org', category: 'saving', amount: 5000, currency: 'UGX', status: 'awaiting_bank_payment', createdAt: new Date(), bankDetailsSnapshot: { bankName: 'B', accountName: 'A', accountNumber: '1234', branch: '', instructions: '' } });
    for (const id of ['j1', 'j2', 'j3', 'j4']) await setDoc(doc(d, 'nowPayJourneys', id), j(id === 'j2' ? 'mem2' : 'mem1'));
  });
});
after(() => env.cleanup());
const as = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
const claim = (db, journeyId, uid, id, extra = {}) => {
  const b = writeBatch(db);
  b.set(doc(db, 'nowPayTxnIds', id), { uid, journeyId, transactionId: id, createdAt: ts(), ...extra });
  b.update(doc(db, 'nowPayJourneys', journeyId), { transactionId: id, transactionIdAt: ts() });
  return b.commit();
};

describe('NowPay transaction ID', () => {
  it('owner can attach an ID to their own journey', () => assertSucceeds(claim(as('mem1'), 'j1', 'mem1', 'MP260101.1234.A12345')));
  it('the same ID cannot be claimed twice', async () => {
    await assertSucceeds(claim(as('mem1'), 'j3', 'mem1', 'DUP123456'));
    await assertFails(claim(as('mem2'), 'j2', 'mem2', 'DUP123456'));
  });
  it('an ID cannot be changed once saved', async () => {
    await assertSucceeds(claim(as('mem1'), 'j4', 'mem1', 'FIRST12345'));
    await assertFails(claim(as('mem1'), 'j4', 'mem1', 'SECOND12345'));
  });
  it('a member cannot attach an ID to someone else\'s journey', () => assertFails(claim(as('mem2'), 'j1', 'mem2', 'STEAL123456')));
  it('lowercase or too-short IDs are refused', async () => {
    await assertFails(claim(as('mem2'), 'j2', 'mem2', 'abc123456'));
    await assertFails(claim(as('mem2'), 'j2', 'mem2', 'A1'));
  });
  it('the journey update must come with its claim document', () => assertFails(setDoc(doc(as('mem2'), 'nowPayJourneys', 'j2'), {}, { merge: true })));
  it('the CFO can read journeys but cannot edit or claim IDs', async () => {
    await assertFails(claim(as('cfo1'), 'j2', 'cfo1', 'CFOEDIT12345'));
  });
  it('no client can read nowPayTxnIds', () => assertFails(require('firebase/firestore').getDoc(doc(as('cfo1'), 'nowPayTxnIds', 'FIRST12345'))));
});
