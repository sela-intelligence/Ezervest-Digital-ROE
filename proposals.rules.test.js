// Business proposals + CIO investment-only polls. NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } = require('firebase/firestore');

describe('Business proposals and CIO polls', () => {
  let env;
  const ts = serverTimestamp;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-proposals-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role] of [['cio1', 'cio'], ['mem1', 'member'], ['mem2', 'member'], ['aud1', 'auditor'], ['cfo1', 'cfo']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'businessProposals', 'p1'), { uid: 'mem1', name: 'mem1', title: 'Greenhouse', summary: 'Veg farm', problem: 'p', customers: 'c', value: 'v', revenue: 'r', status: 'submitted', createdAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const prop = (uid, extra = {}) => ({ uid, name: uid, title: 'Poultry farm', summary: 'Layers for eggs', stage: 'idea', problem: 'Eggs are scarce', customers: 'Shops', value: 'Fresh eggs', revenue: 'Egg sales', status: 'submitted', createdAt: ts(), ...extra });

  it('a member can submit a proposal as themselves', () => assertSucceeds(setDoc(doc(db('mem1'), 'businessProposals', 'n1'), prop('mem1'))));
  it('a member cannot submit as someone else', () => assertFails(setDoc(doc(db('mem1'), 'businessProposals', 'n2'), prop('mem2'))));
  it('an auditor cannot submit', () => assertFails(setDoc(doc(db('aud1'), 'businessProposals', 'n3'), prop('aud1'))));
  it('a proposal cannot start approved', () => assertFails(setDoc(doc(db('mem1'), 'businessProposals', 'n4'), prop('mem1', { status: 'shortlisted' }))));
  it('required answers must not be empty', () => assertFails(setDoc(doc(db('mem1'), 'businessProposals', 'n5'), prop('mem1', { value: '' }))));
  it('the nine Business Model Canvas answers can be submitted', () => assertSucceeds(setDoc(doc(db('mem1'), 'businessProposals', 'n7'), prop('mem1', { channels: 'WhatsApp', relationships: 'Weekly calls', resources: 'Land', activities: 'Growing', partnerships: 'Seed supplier', costs: 'Wages' }))));
  it('canvas answers longer than 700 characters are refused', () => assertFails(setDoc(doc(db('mem1'), 'businessProposals', 'n8'), prop('mem1', { activities: 'x'.repeat(701) }))));
  it('unknown fields are refused', () => assertFails(setDoc(doc(db('mem1'), 'businessProposals', 'n6'), prop('mem1', { reviewedBy: 'x' }))));
  it('owner reads their own proposal; another member cannot', async () => {
    await assertSucceeds(getDoc(doc(db('mem1'), 'businessProposals', 'p1')));
    await assertFails(getDoc(doc(db('mem2'), 'businessProposals', 'p1')));
  });
  it('the CIO and auditor can read; the CFO cannot', async () => {
    await assertSucceeds(getDoc(doc(db('cio1'), 'businessProposals', 'p1')));
    await assertSucceeds(getDoc(doc(db('aud1'), 'businessProposals', 'p1')));
    await assertFails(getDoc(doc(db('cfo1'), 'businessProposals', 'p1')));
  });
  it('the CIO can record a review only', async () => {
    await assertSucceeds(updateDoc(doc(db('cio1'), 'businessProposals', 'p1'), { status: 'under-review', officerNote: 'Looks promising', reviewedBy: 'cio1', reviewedByName: 'cio1', reviewedAt: ts() }));
    await assertFails(updateDoc(doc(db('cio1'), 'businessProposals', 'p1'), { title: 'Changed', reviewedBy: 'cio1', reviewedAt: ts(), status: 'submitted' }));
  });
  it('members cannot edit or delete proposals', async () => {
    await assertFails(updateDoc(doc(db('mem1'), 'businessProposals', 'p1'), { title: 'Edited' }));
    await assertFails(deleteDoc(doc(db('mem1'), 'businessProposals', 'p1')));
  });

  const poll = (uid, type, extra = {}) => ({ type, title: 'A poll title', description: 'Details of the poll for members.', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'open', createdBy: uid, createdByName: uid, createdAt: ts(), releasedAt: ts(), ...extra });
  it('the CIO can release an investment poll', () => assertSucceeds(setDoc(doc(db('cio1'), 'polls', 'i1'), poll('cio1', 'investment', { threshold: 'twothirds', investmentTitle: 'Rental property' }))));
  it('the CIO cannot set up amendment or leadership polls', async () => {
    await assertFails(setDoc(doc(db('cio1'), 'polls', 'i2'), poll('cio1', 'amendment', { docKey: 'constitution', threshold: 'majority' })));
    await assertFails(setDoc(doc(db('cio1'), 'polls', 'i3'), poll('cio1', 'leadership', { office: 'Chairperson', optionIds: ['c1', 'c2'], labels: ['A', 'B'] })));
  });
});
