// Rules tests for email-to-all-members (mail, settings/mailConfig). Run with: npm test (Firebase emulators).
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc, getDoc, updateDoc, deleteDoc, serverTimestamp } = require('firebase/firestore');

let env;
const ts = serverTimestamp;
const ADMIN = 'kehosea7@gmail.com', SHARED = 'ezervest@gmail.com';
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'ezervest-mail-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const [uid, role] of [['sec1', 'secretary'], ['cfo1', 'cfo'], ['mem1', 'member'], ['aud1', 'auditor'], ['cio1', 'cio']])
      await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
    await setDoc(doc(d, 'members', 'sec2'), { name: 'sec2', email: 'sec2@x.org', role: 'secretary', status: 'pending', lockPeriod: '2 years', createdAt: new Date() });
    await setDoc(doc(d, 'settings', 'mailConfig'), { enabled: true, updatedBy: 'adminUid', updatedAt: new Date() });
    await setDoc(doc(d, 'mail', 'existing'), { to: [SHARED], bcc: ['a@b.com'], replyTo: SHARED, message: { subject: 'Hello', text: 't', html: 'h' }, campaign: 'abcdefgh', batch: 1, of: 1, recipients: 1, audience: 'All active members', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
  });
});
after(() => env.cleanup());
const as = (uid, email, verified = true) => env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
const sec = () => as('sec1', 'sec1@x.org');
const adm = () => as('adminUid', ADMIN);
const mail = (who, extra = {}) => ({ to: [SHARED], bcc: ['a@b.com', 'c@d.com'], replyTo: SHARED, message: { subject: 'Meeting Friday', text: 'Body', html: '<p>Body</p>' }, campaign: 'campaign12345', batch: 1, of: 1, recipients: 2, audience: 'All active members', createdBy: who.uid, createdByName: 'Name', createdAt: ts(), ...extra });
const S = { uid: 'sec1', email: 'sec1@x.org' }, A = { uid: 'adminUid', email: ADMIN };

describe('mail (email to all members)', () => {
  it('active Secretary can queue an email', () => assertSucceeds(setDoc(doc(sec(), 'mail', 'm1'), mail(S))));
  it('verified Administrator can queue an email', () => assertSucceeds(setDoc(doc(adm(), 'mail', 'm2'), mail(A))));
  it('unverified Administrator email cannot', () => assertFails(setDoc(doc(as('adminUid', ADMIN, false), 'mail', 'm3'), mail(A))));
  it('pending Secretary cannot', () => assertFails(setDoc(doc(as('sec2', 'sec2@x.org'), 'mail', 'm4'), mail({ uid: 'sec2', email: 'sec2@x.org' }))));
  for (const [uid, label] of [['cfo1', 'CFO'], ['mem1', 'member'], ['aud1', 'Auditor'], ['cio1', 'CIO']])
    it(label + ' cannot queue an email', () => assertFails(setDoc(doc(as(uid, uid + '@x.org'), 'mail', 'x' + uid), mail({ uid, email: uid + '@x.org' }))));
  it('signed-out user cannot', () => assertFails(setDoc(doc(env.unauthenticatedContext().firestore(), 'mail', 'm5'), mail(S))));
  it('"to" must be ezervest@gmail.com', () => assertFails(setDoc(doc(sec(), 'mail', 'm6'), mail(S, { to: ['someone@else.com'] }))));
  it('replyTo must be ezervest@gmail.com', () => assertFails(setDoc(doc(sec(), 'mail', 'm7'), mail(S, { replyTo: 'x@y.com' }))));
  it('cannot send while real sending is switched off', async () => {
    await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), 'settings', 'mailConfig'), { enabled: false, updatedBy: 'adminUid', updatedAt: new Date() }));
    await assertFails(setDoc(doc(sec(), 'mail', 'off1'), mail(S)));
    await env.withSecurityRulesDisabled(async ctx => setDoc(doc(ctx.firestore(), 'settings', 'mailConfig'), { enabled: true, updatedBy: 'adminUid', updatedAt: new Date() }));
    await assertSucceeds(setDoc(doc(sec(), 'mail', 'off2'), mail(S)));
  });
  it('createdBy must be the sender', () => assertFails(setDoc(doc(sec(), 'mail', 'm8'), mail(S, { createdBy: 'other' }))));
  it('at most 50 BCC recipients per document', async () => {
    await assertSucceeds(setDoc(doc(sec(), 'mail', 'm9'), mail(S, { bcc: Array.from({ length: 50 }, (_, i) => 'u' + i + '@x.com') })));
    await assertFails(setDoc(doc(sec(), 'mail', 'm10'), mail(S, { bcc: Array.from({ length: 51 }, (_, i) => 'u' + i + '@x.com') })));
  });
  it('needs at least one recipient', () => assertFails(setDoc(doc(sec(), 'mail', 'm11'), mail(S, { bcc: [] }))));
  it('subject must be 3 to 150 characters', async () => {
    await assertFails(setDoc(doc(sec(), 'mail', 'm12'), mail(S, { message: { subject: 'Hi', text: 't', html: 'h' } })));
    await assertFails(setDoc(doc(sec(), 'mail', 'm13'), mail(S, { message: { subject: 'x'.repeat(151), text: 't', html: 'h' } })));
  });
  it('no attachments or extra message fields', () => assertFails(setDoc(doc(sec(), 'mail', 'm14'), mail(S, { message: { subject: 'Hello there', text: 't', html: 'h', attachments: [] } }))));
  it('no extra top-level fields (cc, from, delivery)', async () => {
    await assertFails(setDoc(doc(sec(), 'mail', 'm15'), mail(S, { cc: ['a@b.com'] })));
    await assertFails(setDoc(doc(sec(), 'mail', 'm16'), mail(S, { delivery: { state: 'SUCCESS' } })));
  });
  it('audience label is required and at most 60 characters', async () => {
    await assertFails(setDoc(doc(sec(), 'mail', 'a1'), mail(S, { audience: '' })));
    await assertFails(setDoc(doc(sec(), 'mail', 'a2'), mail(S, { audience: 'x'.repeat(61) })));
  });
  it('createdAt must be the server time', () => assertFails(setDoc(doc(sec(), 'mail', 'm17'), mail(S, { createdAt: new Date() }))));
  it('Secretary and Administrator can read; others cannot', async () => {
    await assertSucceeds(getDoc(doc(sec(), 'mail', 'existing')));
    await assertSucceeds(getDoc(doc(adm(), 'mail', 'existing')));
    await assertFails(getDoc(doc(as('mem1', 'mem1@x.org'), 'mail', 'existing')));
    await assertFails(getDoc(doc(as('cfo1', 'cfo1@x.org'), 'mail', 'existing')));
  });
  it('cannot be edited or deleted', async () => {
    await assertFails(updateDoc(doc(sec(), 'mail', 'existing'), { 'message.subject': 'Changed' }));
    await assertFails(deleteDoc(doc(sec(), 'mail', 'existing')));
    await assertFails(deleteDoc(doc(adm(), 'mail', 'existing')));
  });
});

describe('settings/mailConfig', () => {
  const cfg = (extra = {}) => ({ enabled: true, updatedBy: 'adminUid', updatedAt: ts(), ...extra });
  it('Administrator can write and read', async () => {
    await assertSucceeds(setDoc(doc(adm(), 'settings', 'mailConfig'), cfg()));
    await assertSucceeds(getDoc(doc(adm(), 'settings', 'mailConfig')));
  });
  it('Secretary can read but not write', async () => {
    await assertSucceeds(getDoc(doc(sec(), 'settings', 'mailConfig')));
    await assertFails(setDoc(doc(sec(), 'settings', 'mailConfig'), cfg({ updatedBy: 'sec1' })));
  });
  it('members cannot read it', () => assertFails(getDoc(doc(as('mem1', 'mem1@x.org'), 'settings', 'mailConfig'))));
  it('enabled must be a boolean and no extra fields', async () => {
    await assertFails(setDoc(doc(adm(), 'settings', 'mailConfig'), cfg({ enabled: 'yes' })));
    await assertFails(setDoc(doc(adm(), 'settings', 'mailConfig'), cfg({ extra: 1 })));
  });
});
