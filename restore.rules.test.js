// Restore member access: accessRequests + administrator-created member records. NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } = require('firebase/firestore');

describe('Restore member access', () => {
  let env;
  const ts = serverTimestamp;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-restore-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'members', 'admin1'), { name: 'Admin', email: 'kehosea7@gmail.com', role: 'admin', status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'members', 'mem1'), { name: 'Member One', email: 'mem1@x.org', role: 'member', status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'accessRequests', 'lost1'), { uid: 'lost1', name: 'Lost One', email: 'lost1@x.org', lockPeriod: '2 years', status: 'waiting', requestedAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const user = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
  const adminDb = () => user('admin1', 'kehosea7@gmail.com');
  const req = (uid, email, extra = {}) => ({ uid, name: 'Lost Two', email, lockPeriod: '2 years', status: 'waiting', requestedAt: ts(), ...extra });
  const restored = (extra = {}) => ({ name: 'Lost One', email: 'lost1@x.org', lockPeriod: '2 years', role: 'member', status: 'active', createdAt: ts(), restoredBy: 'admin1', restoredAt: ts(), ...extra });

  it('a signed-in account can leave its own access request', () => assertSucceeds(setDoc(doc(user('lost2', 'lost2@x.org'), 'accessRequests', 'lost2'), req('lost2', 'lost2@x.org'))));
  it('it cannot leave a request for someone else', () => assertFails(setDoc(doc(user('lost2', 'lost2@x.org'), 'accessRequests', 'other'), req('other', 'lost2@x.org'))));
  it('the email must be the account email', () => assertFails(setDoc(doc(user('lost3', 'lost3@x.org'), 'accessRequests', 'lost3'), req('lost3', 'someone@else.org'))));
  it('a request cannot start as anything but waiting', () => assertFails(setDoc(doc(user('lost4', 'lost4@x.org'), 'accessRequests', 'lost4'), req('lost4', 'lost4@x.org', { status: 'restored' }))));
  it('unknown fields are refused', () => assertFails(setDoc(doc(user('lost5', 'lost5@x.org'), 'accessRequests', 'lost5'), req('lost5', 'lost5@x.org', { role: 'admin' }))));
  it('the owner and the administrator can read a request; another member cannot', async () => {
    await assertSucceeds(getDoc(doc(user('lost1', 'lost1@x.org'), 'accessRequests', 'lost1')));
    await assertSucceeds(getDoc(doc(adminDb(), 'accessRequests', 'lost1')));
    await assertFails(getDoc(doc(user('mem1', 'mem1@x.org'), 'accessRequests', 'lost1')));
  });
  it('the owner cannot change or delete their request', async () => {
    await assertFails(updateDoc(doc(user('lost1', 'lost1@x.org'), 'accessRequests', 'lost1'), { status: 'declined' }));
    await assertFails(deleteDoc(doc(user('lost1', 'lost1@x.org'), 'accessRequests', 'lost1')));
  });
  it('only the administrator can decline a request', async () => {
    await assertFails(updateDoc(doc(user('mem1', 'mem1@x.org'), 'accessRequests', 'lost1'), { status: 'declined', decidedBy: 'mem1', decidedAt: ts() }));
    await assertSucceeds(updateDoc(doc(adminDb(), 'accessRequests', 'lost1'), { status: 'declined', decidedBy: 'admin1', decidedAt: ts() }));
  });

  it('the administrator can restore an account as an active member, with a membership number', () => assertSucceeds(setDoc(doc(adminDb(), 'members', 'lost1'), restored({ membershipNumber: 'EZV-006' }))));
  it('a restored record must be an ordinary active member', async () => {
    await assertFails(setDoc(doc(adminDb(), 'members', 'r2'), restored({ role: 'cfo' })));
    await assertFails(setDoc(doc(adminDb(), 'members', 'r3'), restored({ status: 'pending' })));
  });
  it('the membership number must have the EZV-000 shape', () => assertFails(setDoc(doc(adminDb(), 'members', 'r4'), restored({ membershipNumber: '6' }))));
  it('a member cannot create a record for another account', () => assertFails(setDoc(doc(user('mem1', 'mem1@x.org'), 'members', 'r5'), restored({ restoredBy: 'mem1' }))));
  it('the old self-registration (pending) still works for the account itself', () =>
    assertSucceeds(setDoc(doc(user('new1', 'new1@x.org'), 'members', 'new1'), { name: 'New One', email: 'new1@x.org', lockPeriod: '2 years', role: 'member', status: 'pending', createdAt: ts() })));
});
