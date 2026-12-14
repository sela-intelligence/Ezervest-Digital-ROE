// Storage rules tests for meeting-minutes PDFs. NOT executed in the authoring environment.
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc } = require('firebase/firestore');
const { ref, uploadBytes, getBytes, deleteObject } = require('firebase/storage');

describe('Storage rules (meeting minutes)', () => {
  let env;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: process.env.GCLOUD_PROJECT || 'demo-test',
      firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') },
      storage: { rules: fs.readFileSync('storage.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role, status] of [['sec1','secretary','active'],['mem1','member','active'],['pend1','member','pending'],['cfo1','cfo','active']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status, lockPeriod: '2 years', createdAt: new Date() });
      await uploadBytes(ref(ctx.storage(), 'meeting-minutes/sec1/seed.pdf'), new Uint8Array([37, 80, 68, 70]), { contentType: 'application/pdf' });
    });
  });
  after(() => env.cleanup());
  const st = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).storage();
  const pdf = new Uint8Array([37, 80, 68, 70, 45]);
  const meta = { contentType: 'application/pdf' };

  it('secretary can upload a PDF to own folder', async () => assertSucceeds(uploadBytes(ref(st('sec1'), 'meeting-minutes/sec1/a.pdf'), pdf, meta)));
  it('secretary cannot upload into another folder', async () => assertFails(uploadBytes(ref(st('sec1'), 'meeting-minutes/mem1/a.pdf'), pdf, meta)));
  it('non-PDF content type is refused', async () => assertFails(uploadBytes(ref(st('sec1'), 'meeting-minutes/sec1/a.png'), pdf, { contentType: 'image/png' })));
  it('member, CFO and pending users cannot upload', async () => {
    for (const u of ['mem1', 'cfo1', 'pend1']) await assertFails(uploadBytes(ref(st(u), 'meeting-minutes/' + u + '/a.pdf'), pdf, meta));
  });
  it('signed-out users cannot upload or read', async () => {
    const s = env.unauthenticatedContext().storage();
    await assertFails(uploadBytes(ref(s, 'meeting-minutes/sec1/b.pdf'), pdf, meta));
    await assertFails(getBytes(ref(s, 'meeting-minutes/sec1/seed.pdf')));
  });
  it('active members can read; pending users cannot', async () => {
    await assertSucceeds(getBytes(ref(st('mem1'), 'meeting-minutes/sec1/seed.pdf')));
    await assertFails(getBytes(ref(st('pend1'), 'meeting-minutes/sec1/seed.pdf')));
  });
  it('files cannot be overwritten or deleted', async () => {
    await assertFails(uploadBytes(ref(st('sec1'), 'meeting-minutes/sec1/seed.pdf'), pdf, meta));
    await assertFails(deleteObject(ref(st('sec1'), 'meeting-minutes/sec1/seed.pdf')));
  });
  // Private-message attachments (message-files/{uid}/...)
  const small = new Uint8Array([1, 2, 3]);
  it('active member can upload a voice note, photo and PDF into own message-files folder', async () => {
    await assertSucceeds(uploadBytes(ref(st('mem1'), 'message-files/mem1/v1.webm'), small, { contentType: 'audio/webm' }));
    await assertSucceeds(uploadBytes(ref(st('mem1'), 'message-files/mem1/p1.jpg'), small, { contentType: 'image/jpeg' }));
    await assertSucceeds(uploadBytes(ref(st('cfo1'), 'message-files/cfo1/d1.pdf'), small, { contentType: 'application/pdf' }));
  });
  it('message uploads are refused for other folders, pending users, risky types and big files', async () => {
    await assertFails(uploadBytes(ref(st('mem1'), 'message-files/cfo1/x.webm'), small, { contentType: 'audio/webm' }));
    await assertFails(uploadBytes(ref(st('pend1'), 'message-files/pend1/x.webm'), small, { contentType: 'audio/webm' }));
    await assertFails(uploadBytes(ref(st('mem1'), 'message-files/mem1/x.html'), small, { contentType: 'text/html' }));
    await assertFails(uploadBytes(ref(st('mem1'), 'message-files/mem1/x.svg'), small, { contentType: 'image/svg+xml' }));
    await assertFails(uploadBytes(ref(st('mem1'), 'message-files/mem1/big.pdf'), new Uint8Array(10 * 1024 * 1024 + 1), { contentType: 'application/pdf' }));
  });
  it('only the sender can read a message file through the rules; files cannot be overwritten or deleted', async () => {
    await assertSucceeds(uploadBytes(ref(st('mem1'), 'message-files/mem1/own.webm'), small, { contentType: 'audio/webm' }));
    await assertSucceeds(getBytes(ref(st('mem1'), 'message-files/mem1/own.webm')));
    await assertFails(getBytes(ref(st('cfo1'), 'message-files/mem1/own.webm')));
    await assertFails(uploadBytes(ref(st('mem1'), 'message-files/mem1/own.webm'), small, { contentType: 'audio/webm' }));
    await assertFails(deleteObject(ref(st('mem1'), 'message-files/mem1/own.webm')));
  });
  it('announcement photos: only the administrator or Secretary can add them (JPEG/PNG/WebP, 3 MB, own folder); members can see them', async () => {
    const jpg = new Uint8Array([255, 216, 255, 224]), m = { contentType: 'image/jpeg' };
    await assertSucceeds(uploadBytes(ref(st('sec1'), 'announcement-photos/sec1/a.jpg'), jpg, m));
    await assertSucceeds(getBytes(ref(st('mem1'), 'announcement-photos/sec1/a.jpg')));
    await assertFails(uploadBytes(ref(st('mem1'), 'announcement-photos/mem1/a.jpg'), jpg, m));
    await assertFails(uploadBytes(ref(st('sec1'), 'announcement-photos/mem1/b.jpg'), jpg, m));
    await assertFails(uploadBytes(ref(st('sec1'), 'announcement-photos/sec1/c.svg'), jpg, { contentType: 'image/svg+xml' }));
    await assertFails(uploadBytes(ref(st('sec1'), 'announcement-photos/sec1/big.jpg'), new Uint8Array(3 * 1024 * 1024 + 1), m));
    await assertFails(uploadBytes(ref(st('sec1'), 'announcement-photos/sec1/a.jpg'), jpg, m));
    await assertFails(deleteObject(ref(st('sec1'), 'announcement-photos/sec1/a.jpg')));
    await assertFails(getBytes(ref(st('pend1'), 'announcement-photos/sec1/a.jpg')));
  });
  it('any other path is closed', async () => assertFails(uploadBytes(ref(st('sec1'), 'other/x.pdf'), pdf, meta)));
});
