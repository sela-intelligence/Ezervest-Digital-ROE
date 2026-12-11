// Audio meetings rules tests. NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, collection, getDocs, query, where, serverTimestamp, Timestamp } = require('firebase/firestore');

describe('Audio meetings rules', () => {
  let env;
  const ts = serverTimestamp;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezv-meetings-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role] of [['sec1', 'secretary'], ['cfo1', 'cfo'], ['aud1', 'auditor'], ['mem1', 'member']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', createdAt: new Date() });
      await setDoc(doc(d, 'members', 'pend1'), { name: 'pend1', email: 'pend1@x.org', role: 'member', status: 'pending', createdAt: new Date() });
      await setDoc(doc(d, 'audioMeetings', 'm1'), { title: 'Monthly meeting', start: new Date(Date.now() + 864e5), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'scheduled', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
      await setDoc(doc(d, 'audioMeetings', 'live2'), { title: 'Live two', start: new Date(), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'live', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
      await setDoc(doc(d, 'audioMeetings', 'live1'), { title: 'Live meeting', start: new Date(), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'live', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
      await setDoc(doc(d, 'audioMeetings', 'live3'), { title: 'Live three', start: new Date(), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'live', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
    });
  });
  after(() => env.cleanup());
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const mtg = (uid, extra = {}) => ({ title: 'Quarterly meeting', start: Timestamp.fromDate(new Date(Date.now() + 864e5)), durationMin: 60, agenda: 'Opening\nClose', speakers: [{ uid, name: uid }], status: 'scheduled', hostUid: uid, hostName: uid, createdBy: uid, createdByName: uid, createdAt: ts(), ...extra });

  it('active members can read meetings', async () => { await assertSucceeds(getDoc(doc(db('mem1'), 'audioMeetings', 'm1'))); });
  it('pending applicants cannot read meetings', async () => { await assertFails(getDoc(doc(db('pend1'), 'audioMeetings', 'm1'))); });
  it('an officer can schedule a meeting', async () => { await assertSucceeds(setDoc(doc(db('sec1'), 'audioMeetings', 'new1'), mtg('sec1'))); });
  it('a CFO (officer) can schedule a meeting', async () => { await assertSucceeds(setDoc(doc(db('cfo1'), 'audioMeetings', 'new2'), mtg('cfo1'))); });
  it('an ordinary member cannot schedule a meeting', async () => { await assertFails(setDoc(doc(db('mem1'), 'audioMeetings', 'new3'), mtg('mem1'))); });
  it('cannot create a meeting that is already live', async () => { await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'new4'), mtg('sec1', { status: 'live' }))); });
  it('cannot create with a short title, a bad length or too many speakers', async () => {
    await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'bad1'), mtg('sec1', { title: 'Hi' })));
    await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'bad2'), mtg('sec1', { durationMin: 600 })));
    await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'bad3'), mtg('sec1', { speakers: Array.from({ length: 13 }, (_, i) => ({ uid: 'u' + i, name: 'u' + i })) })));
  });
  it('cannot create in another officer\'s name or with extra fields', async () => {
    await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'bad4'), mtg('sec1', { hostUid: 'cfo1' })));
    await assertFails(setDoc(doc(db('sec1'), 'audioMeetings', 'bad5'), mtg('sec1', { extra: 'x' })));
  });
  it('an officer can cancel a scheduled meeting, with the audit fields', async () => {
    await assertSucceeds(updateDoc(doc(db('sec1'), 'audioMeetings', 'm1'), { status: 'cancelled', cancelledAt: ts(), cancelledBy: 'sec1' }));
  });
  it('an ordinary member cannot cancel', async () => { await assertFails(updateDoc(doc(db('mem1'), 'audioMeetings', 'live1'), { status: 'cancelled', cancelledAt: ts(), cancelledBy: 'mem1' })); });
  it('a live meeting cannot be cancelled or edited through this path', async () => {
    await assertFails(updateDoc(doc(db('sec1'), 'audioMeetings', 'live1'), { status: 'cancelled', cancelledAt: ts(), cancelledBy: 'sec1' }));
    await assertFails(updateDoc(doc(db('sec1'), 'audioMeetings', 'live1'), { title: 'Renamed' }));
  });
  it('meetings cannot be deleted', async () => { await assertFails(deleteDoc(doc(db('sec1'), 'audioMeetings', 'live1'))); });

  // ---------- live room ----------
  const part = (uid, extra = {}) => ({ uid, name: uid, role: 'listener', hand: false, mic: false, muted: false, joinedAt: ts(), lastSeen: ts(), ...extra });
  const P = (m, uid) => doc(db(uid), 'audioMeetings', m, 'participants', uid);

  it('the host can start a meeting that is about to begin; others cannot', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'audioMeetings', 'soon'), { title: 'Soon', start: new Date(Date.now() + 5 * 6e4), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'scheduled', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() }); });
    await assertFails(updateDoc(doc(db('cfo1'), 'audioMeetings', 'soon'), { status: 'live', startedAt: ts(), startedBy: 'cfo1' }));
    await assertFails(updateDoc(doc(db('mem1'), 'audioMeetings', 'soon'), { status: 'live', startedAt: ts(), startedBy: 'mem1' }));
    await assertSucceeds(updateDoc(doc(db('sec1'), 'audioMeetings', 'soon'), { status: 'live', startedAt: ts(), startedBy: 'sec1' }));
  });
  it('the host cannot start a meeting more than 10 minutes early', async () => {
    await assertFails(updateDoc(doc(db('sec1'), 'audioMeetings', 'm1'), { status: 'live', startedAt: ts(), startedBy: 'sec1' }));
  });
  it('only the host can end a live meeting', async () => {
    await assertFails(updateDoc(doc(db('cfo1'), 'audioMeetings', 'live1'), { status: 'ended', endedAt: ts(), endedBy: 'cfo1' }));
    await assertFails(updateDoc(doc(db('mem1'), 'audioMeetings', 'live1'), { status: 'ended', endedAt: ts(), endedBy: 'mem1' }));
    await assertSucceeds(updateDoc(doc(db('sec1'), 'audioMeetings', 'live1'), { status: 'ended', endedAt: ts(), endedBy: 'sec1' }));
  });
  it('a member can join a live meeting as a listener but not as a speaker', async () => {
    await assertSucceeds(setDoc(P('live2', 'mem1'), part('mem1')));
    await assertFails(setDoc(P('live2', 'mem1'), part('mem1', { role: 'speaker' })));
  });
  it('an officer can join as a speaker; nobody can join a meeting that is not live', async () => {
    await assertSucceeds(setDoc(P('live2', 'cfo1'), part('cfo1', { role: 'speaker' })));
    await assertFails(setDoc(P('m1', 'cfo1'), part('cfo1')));
  });
  it('a pending applicant cannot join; nobody joins as someone else', async () => {
    await assertFails(setDoc(P('live2', 'pend1'), part('pend1')));
    await assertFails(setDoc(doc(db('mem1'), 'audioMeetings', 'live2', 'participants', 'cfo1'), part('cfo1')));
  });
  it('a listener can raise a hand but cannot promote or unmute themselves', async () => {
    await assertSucceeds(updateDoc(P('live2', 'mem1'), { hand: true }));
    await assertFails(updateDoc(P('live2', 'mem1'), { role: 'speaker' }));
    await assertFails(updateDoc(P('live2', 'mem1'), { muted: false, hand: false, name: 'x' }));
  });
  it('the host can promote, mute and lower a hand; a speaker cannot', async () => {
    await assertFails(updateDoc(doc(db('cfo1'), 'audioMeetings', 'live2', 'participants', 'mem1'), { role: 'speaker' }));
    await assertSucceeds(updateDoc(doc(db('sec1'), 'audioMeetings', 'live2', 'participants', 'mem1'), { role: 'speaker', hand: false }));
    await assertSucceeds(updateDoc(doc(db('sec1'), 'audioMeetings', 'live2', 'participants', 'mem1'), { muted: true, mic: false }));
  });
  it('a muted speaker cannot lift the host mute', async () => {
    await assertFails(updateDoc(P('live2', 'mem1'), { muted: false }));
    await assertSucceeds(updateDoc(P('live2', 'mem1'), { role: 'listener', mic: false }));
  });
  it('a person can leave; the host can remove someone', async () => {
    await assertSucceeds(deleteDoc(P('live2', 'cfo1')));
    await assertSucceeds(deleteDoc(doc(db('sec1'), 'audioMeetings', 'live2', 'participants', 'mem1')));
  });
  it('signals: only the receiver reads them; senders cannot forge the from field', async () => {
    const S = (uid) => collection(db(uid), 'audioMeetings', 'live2', 'signals');
    const sig = (from, to, extra = {}) => ({ from, to, sid: 'abc', type: 'offer', data: '{}', createdAt: ts(), ...extra });
    const ref = doc(S('mem1'), 's1');
    await assertSucceeds(setDoc(ref, sig('mem1', 'cfo1')));
    await assertFails(setDoc(doc(S('mem1'), 's2'), sig('cfo1', 'mem1')));
    await assertFails(setDoc(doc(S('mem1'), 's3'), sig('mem1', 'cfo1', { type: 'bogus' })));
    await assertSucceeds(getDocs(query(S('cfo1'), where('to', '==', 'cfo1'))));
    await assertFails(getDocs(query(S('mem1'), where('to', '==', 'cfo1'))));
    await assertSucceeds(deleteDoc(doc(S('cfo1'), 's1')));
  });
  it('signals cannot be sent in a meeting that is not live', async () => {
    await assertFails(setDoc(doc(db('mem1'), 'audioMeetings', 'm1', 'signals', 'x'), { from: 'mem1', to: 'sec1', sid: 'a', type: 'offer', data: '{}', createdAt: ts() }));
  });
  it('attendance: a member records their own; officers can read all; members only their own', async () => {
    const A = (c, uid) => doc(db(c), 'audioMeetings', 'live2', 'attendance', uid);
    await assertSucceeds(setDoc(A('mem1', 'mem1'), { uid: 'mem1', name: 'mem1', joinedAt: ts(), lastSeen: ts() }));
    await assertFails(setDoc(A('mem1', 'cfo1'), { uid: 'cfo1', name: 'cfo1', joinedAt: ts(), lastSeen: ts() }));
    await assertSucceeds(updateDoc(A('mem1', 'mem1'), { lastSeen: ts() }));
    await assertSucceeds(getDoc(A('sec1', 'mem1')));
    await assertSucceeds(getDoc(A('mem1', 'mem1')));
    await assertFails(getDoc(A('mem1', 'sec1')));
  });
  // live1 is ended by an earlier test, so these use live2, which stays live until the minutes tests below.
  // ---------- hand order, chat and reactions ----------
  it('a listener raising a hand may stamp handAt with server time, but not a made-up time', async () => {
    await env.withSecurityRulesDisabled(async ctx => { await setDoc(doc(ctx.firestore(), 'audioMeetings', 'live2', 'participants', 'mem1'), part('mem1')); });
    await assertSucceeds(updateDoc(P('live2', 'mem1'), { hand: true, handAt: ts() }));
    await assertFails(updateDoc(P('live2', 'mem1'), { hand: true, handAt: Timestamp.fromDate(new Date(2020, 0, 1)) }));
    await assertSucceeds(updateDoc(P('live2', 'mem1'), { hand: false }));
  });
  const C = (m, uid, id) => doc(db(uid), 'audioMeetings', m, 'chat', id);
  const chat = (uid, extra = {}) => ({ uid, name: uid, text: 'Hello everyone', createdAt: ts(), ...extra });
  it('chat: an active member can post as themselves while the meeting is live', async () => {
    await assertSucceeds(setDoc(C('live2', 'mem1', 'c1'), chat('mem1')));
    await assertSucceeds(setDoc(C('live2', 'cfo1', 'c2'), chat('cfo1')));
  });
  it('chat: cannot post as someone else, empty, too long, with extra fields, or with a made-up time', async () => {
    await assertFails(setDoc(C('live2', 'mem1', 'c3'), chat('cfo1')));
    await assertFails(setDoc(C('live2', 'mem1', 'c4'), chat('mem1', { text: '' })));
    await assertFails(setDoc(C('live2', 'mem1', 'c5'), chat('mem1', { text: 'x'.repeat(501) })));
    await assertFails(setDoc(C('live2', 'mem1', 'c6'), chat('mem1', { extra: 1 })));
    await assertFails(setDoc(C('live2', 'mem1', 'c7'), chat('mem1', { createdAt: Timestamp.fromDate(new Date(2020, 0, 1)) })));
  });
  it('chat: pending applicants cannot post or read; nobody posts when the meeting is not live', async () => {
    await assertFails(setDoc(C('live2', 'pend1', 'c8'), chat('pend1')));
    await assertFails(getDocs(collection(db('pend1'), 'audioMeetings', 'live2', 'chat')));
    await assertFails(setDoc(C('m1', 'mem1', 'c9'), chat('mem1')));
  });
  it('chat: members can read; messages cannot be edited; only the host can remove one', async () => {
    await assertSucceeds(getDocs(collection(db('mem1'), 'audioMeetings', 'live2', 'chat')));
    await assertFails(updateDoc(C('live2', 'mem1', 'c1'), { text: 'edited' }));
    await assertFails(deleteDoc(C('live2', 'mem1', 'c1')));
    await assertSucceeds(deleteDoc(C('live2', 'sec1', 'c1')));
  });
  const X = (m, uid, id) => doc(db(uid), 'audioMeetings', m, 'reactions', id);
  const rx = (uid, extra = {}) => ({ uid, name: uid, emoji: 'clap', createdAt: ts(), ...extra });
  it('reactions: a member can send one as themselves while live, and remove their own', async () => {
    await assertSucceeds(setDoc(X('live2', 'mem1', 'r1'), rx('mem1')));
    await assertSucceeds(deleteDoc(X('live2', 'mem1', 'r1')));
  });
  it('reactions: only the listed emoji, only as yourself, only while live; others cannot delete yours', async () => {
    await assertFails(setDoc(X('live2', 'mem1', 'r2'), rx('mem1', { emoji: 'skull' })));
    await assertFails(setDoc(X('live2', 'mem1', 'r3'), rx('cfo1')));
    await assertFails(setDoc(X('m1', 'mem1', 'r4'), rx('mem1')));
    await assertFails(setDoc(X('live2', 'pend1', 'r5'), rx('pend1')));
    await assertSucceeds(setDoc(X('live2', 'mem1', 'r6'), rx('mem1')));
    await assertFails(deleteDoc(X('live2', 'cfo1', 'r6')));
    await assertSucceeds(deleteDoc(X('live2', 'sec1', 'r6')));
  });
  it('minutes: host or Secretary can save; a member cannot', async () => {
    const M = (u) => doc(db(u), 'audioMeetings', 'live2');
    await assertSucceeds(updateDoc(M('sec1'), { minutes: 'Opening', minutesAt: ts(), minutesBy: 'sec1' }));
    await assertFails(updateDoc(M('mem1'), { minutes: 'x', minutesAt: ts(), minutesBy: 'mem1' }));
    await assertFails(updateDoc(M('cfo1'), { minutes: 'x', minutesAt: ts(), minutesBy: 'cfo1' }));
  });

  describe('Auditor (independent oversight)', () => {
    const live = () => doc(db('aud1'), 'audioMeetings', 'live3');
    it('the Auditor can read meetings', () => assertSucceeds(getDoc(doc(db('aud1'), 'audioMeetings', 'm1'))));
    it('the Auditor cannot schedule a meeting', () => assertFails(setDoc(doc(db('aud1'), 'audioMeetings', 'aud-new'), mtg('aud1'))));
    it('the Auditor can join a live meeting as a listener', () => assertSucceeds(setDoc(doc(live(), 'participants', 'aud1'),
      { uid: 'aud1', name: 'aud1', role: 'listener', hand: false, mic: false, muted: false, joinedAt: ts(), lastSeen: ts() })));
    it('the Auditor cannot join as a speaker', () => assertFails(setDoc(doc(db('aud1'), 'audioMeetings', 'live2', 'participants', 'aud1'),
      { uid: 'aud1', name: 'aud1', role: 'speaker', hand: false, mic: false, muted: false, joinedAt: ts(), lastSeen: ts() })));
    it('the Auditor can read attendance; an ordinary member cannot read another member\'s', async () => {
      await env.withSecurityRulesDisabled(async ctx => {
        const d = ctx.firestore();
        await setDoc(doc(d, 'members', 'mem2'), { name: 'mem2', email: 'mem2@x.org', role: 'member', status: 'active', createdAt: new Date() });
        await setDoc(doc(d, 'audioMeetings', 'live1', 'attendance', 'mem1'), { uid: 'mem1', name: 'mem1', joinedAt: new Date(), lastSeen: new Date() });
      });
      await assertSucceeds(getDoc(doc(db('aud1'), 'audioMeetings', 'live1', 'attendance', 'mem1')));
      await assertFails(getDoc(doc(db('mem2'), 'audioMeetings', 'live1', 'attendance', 'mem1')));
    });
  });

  describe('Editing a meeting that has not started', () => {
    const edit = (uid, id, patch) => updateDoc(doc(db(uid), 'audioMeetings', id), patch);
    before(async () => { await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      await setDoc(doc(d, 'audioMeetings', 'edit1'), { title: 'Monthly meeting', start: new Date(Date.now() + 864e5), durationMin: 60, agenda: '', speakers: [{ uid: 'sec1', name: 'sec1' }], status: 'scheduled', hostUid: 'sec1', hostName: 'sec1', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() });
    }); });
    it('an officer can change the title and start time', () => assertSucceeds(edit('sec1', 'edit1', { title: 'Monthly meeting (moved)', start: Timestamp.fromDate(new Date(Date.now() + 2 * 864e5)) })));
    it('the CFO can also reschedule', () => assertSucceeds(edit('cfo1', 'edit1', { start: Timestamp.fromDate(new Date(Date.now() + 3 * 864e5)) })));
    it('an ordinary member and the Auditor cannot', async () => {
      await assertFails(edit('mem1', 'edit1', { title: 'Hijacked' }));
      await assertFails(edit('aud1', 'edit1', { title: 'Hijacked' }));
    });
    it('only the title and start can change this way', async () => {
      await assertFails(edit('sec1', 'edit1', { hostUid: 'cfo1' }));
      await assertFails(edit('sec1', 'edit1', { status: 'live' }));
      await assertFails(edit('sec1', 'edit1', { durationMin: 120 }));
      await assertFails(edit('sec1', 'edit1', { title: 'Hi' }));
      await assertFails(edit('sec1', 'edit1', { start: 'tomorrow' }));
    });
    it('a live meeting cannot be edited this way', () => assertFails(edit('sec1', 'live1', { title: 'Renamed while live' })));
  });
});
