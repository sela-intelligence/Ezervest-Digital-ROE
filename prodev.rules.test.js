// Professional development rules tests. NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, deleteDoc, serverTimestamp } = require('firebase/firestore');

describe('Professional development rules', () => {
  let env;
  const ADMIN = 'kehosea7@gmail.com';
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-prodev-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role, status] of [['mem1', 'member', 'active'], ['mem2', 'member', 'active'], ['pen1', 'member', 'pending'], ['cfo1', 'cfo', 'active']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status, lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'professionalDevelopment', 'mem1'), { skills: [{ name: 'Writing', level: 4, category: 'Professional' }], updatedAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const admin = () => env.authenticatedContext('adm1', { email: ADMIN, email_verified: true }).firestore();
  const anon = () => env.unauthenticatedContext().firestore();
  const ref = (d, uid) => doc(d, 'professionalDevelopment', uid);

  it('owner can read their own record', async () => assertSucceeds(getDoc(ref(db('mem1'), 'mem1'))));
  it('other members, officers, administrator and anonymous cannot read it', async () => {
    await assertFails(getDoc(ref(db('mem2'), 'mem1')));
    await assertFails(getDoc(ref(db('cfo1'), 'mem1')));
    await assertFails(getDoc(ref(admin(), 'mem1')));
    await assertFails(getDoc(ref(anon(), 'mem1')));
  });
  it('active member can save every section', async () => assertSucceeds(setDoc(ref(db('mem2'), 'mem2'), {
    resume: { headline: 'Accountant', summary: 'Ten years', phone: '0700000000', location: 'Kampala', links: '', certifications: 'CPA', experience: [{ title: 'A', org: 'B', period: '2020', details: 'x' }], education: [] },
    pathway: { currentRole: 'Accountant', targetRole: 'CFO', targetDate: '2030-01-01', why: 'Lead', goals: [{ text: 'Study', done: false, due: '' }] },
    skills: [{ name: 'Excel', level: 5, category: 'Technical' }],
    purpose: { change: 'Poverty', plan: 'Teach savings', careerLink: 'I am an accountant', started: 'not_started', delay: 'Time', support: 'Mentoring' },
    updatedAt: serverTimestamp() })));
  it('active member can save up to 5 referees but not 6', async () => {
    const ref1 = { name: 'A B', occupation: 'Manager', phone: '0700000000', email: 'a@b.com' };
    await assertSucceeds(setDoc(ref(db('mem2'), 'mem2'), { resume: { referees: [ref1] }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { resume: { referees: [ref1, ref1, ref1, ref1, ref1, ref1] }, updatedAt: serverTimestamp() }));
    await assertSucceeds(setDoc(ref(db('mem2'), 'mem2'), { resume: { languages: [{ name: 'English', level: 'Fluent' }, { name: 'Luganda', level: 'Native' }] }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { resume: { languages: Array(16).fill({ name: 'X', level: 'Basic' }) }, updatedAt: serverTimestamp() }));
  });
  it('active member can save up to 20 career stages but not 21', async () => {
    const st = { title: 'ACCA', date: '2028-01-01', note: 'Level 2' };
    await assertSucceeds(setDoc(ref(db('mem2'), 'mem2'), { pathway: { currentRole: 'A', targetRole: 'B', stages: [st, st] }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { pathway: { stages: Array(21).fill(st) }, updatedAt: serverTimestamp() }));
  });
  it('pending member cannot save', async () => assertFails(setDoc(ref(db('pen1'), 'pen1'), { skills: [], updatedAt: serverTimestamp() })));
  it('cannot write to another member record', async () => assertFails(setDoc(ref(db('mem2'), 'mem1'), { skills: [], updatedAt: serverTimestamp() })));
  it('rejects unknown top-level and nested fields', async () => {
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { role: 'admin', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { resume: { isAdmin: true }, updatedAt: serverTimestamp() }));
  });
  it('rejects oversized text, wrong types and a client-supplied timestamp', async () => {
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { resume: { summary: 'x'.repeat(1501) }, updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { skills: 'many', updatedAt: serverTimestamp() }));
    await assertFails(setDoc(ref(db('mem2'), 'mem2'), { skills: [], updatedAt: new Date() }));
  });
  it('rejects an invalid started value', async () => assertFails(setDoc(ref(db('mem2'), 'mem2'), { purpose: { started: 'maybe' }, updatedAt: serverTimestamp() })));
  it('cannot be deleted', async () => assertFails(deleteDoc(ref(db('mem1'), 'mem1'))));
});
