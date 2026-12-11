// Member polls rules tests (constitutional amendment + leadership). NOT executed in the authoring environment.
// Run: npm test   (starts the Firestore + Storage emulators)
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, getDocs, collection, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp, Timestamp } = require('firebase/firestore');

describe('Member polls rules', () => {
  let env;
  const ts = serverTimestamp, ADMIN = 'kehosea7@gmail.com';
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'ezervest-polls-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
    await env.withSecurityRulesDisabled(async ctx => {
      const d = ctx.firestore();
      for (const [uid, role] of [['cfo1','cfo'],['cfo2','cfo'],['sec1','secretary'],['cio1','cio'],['mem1','member'],['mem2','member'],['mem3','member'],['aud1','auditor']])
        await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
      await setDoc(doc(d, 'members', 'pend1'), { name: 'pend1', email: 'pend1@x.org', role: 'member', status: 'pending', lockPeriod: '2 years', createdAt: new Date() });
      const base = { description: 'Details of the poll for members.', createdBy: 'sec1', createdByName: 'sec1', createdAt: new Date() };
      await setDoc(doc(d, 'polls', 'open1'), { ...base, type: 'amendment', title: 'Amend quorum', docKey: 'constitution', threshold: 'majority', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'open', releasedAt: new Date() });
      await setDoc(doc(d, 'polls', 'lead1'), { ...base, type: 'leadership', title: 'Elect Chair', office: 'Chairperson', optionIds: ['c1', 'c2'], labels: ['Ann', 'Bob'], status: 'open', releasedAt: new Date() });
      await setDoc(doc(d, 'polls', 'draft1'), { ...base, type: 'amendment', title: 'Draft amendment', docKey: 'roe', threshold: 'twothirds', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'draft' });
      await setDoc(doc(d, 'polls', 'ended1'), { ...base, type: 'amendment', title: 'Ended amendment', docKey: 'roe', threshold: 'majority', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'open', releasedAt: new Date(), closesAt: new Date(Date.now() - 3600e3) });
      await setDoc(doc(d, 'polls', 'closed1'), { ...base, type: 'amendment', title: 'Closed amendment', docKey: 'roe', threshold: 'majority', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'closed', releasedAt: new Date(), closedAt: new Date(), closedBy: 'sec1', result: { total: 0 } });
    });
  });
  after(() => env.cleanup());
  const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
  const admin = () => env.authenticatedContext('adm1', { email: ADMIN, email_verified: true }).firestore();
  const adminUnverified = () => env.authenticatedContext('adm2', { email: ADMIN, email_verified: false }).firestore();
  const amend = (uid, extra = {}) => ({ type: 'amendment', title: 'Amend the quorum rule', description: 'Replace article 7 with new wording.', docKey: 'constitution', threshold: 'majority', optionIds: ['for', 'against'], labels: ['In favour', 'Against'], status: 'open', releasedAt: ts(), createdBy: uid, createdByName: uid, createdAt: ts(), ...extra });
  const lead = (uid, extra = {}) => ({ type: 'leadership', title: 'Election of the Chair', description: 'Two year term of office.', office: 'Chairperson', optionIds: ['c1', 'c2', 'c3'], labels: ['Ann', 'Bob', 'Cy'], status: 'open', releasedAt: ts(), createdBy: uid, createdByName: uid, createdAt: ts(), ...extra });
  const draft = o => { const { releasedAt, ...rest } = o; return { ...rest, status: 'draft' }; };

  describe('who can set up polls', () => {
    for (const uid of ['cfo1', 'sec1']) {
      it(uid + ' can release an amendment and a leadership poll', async () => {
        await assertSucceeds(setDoc(doc(db(uid), 'polls', 'a_' + uid), amend(uid)));
        await assertSucceeds(setDoc(doc(db(uid), 'polls', 'l_' + uid), lead(uid)));
      });
      it(uid + ' can save a draft', async () => assertSucceeds(setDoc(doc(db(uid), 'polls', 'd_' + uid), draft(amend(uid)))));
    }
    it('verified Administrator can create polls', async () => assertSucceeds(setDoc(doc(admin(), 'polls', 'a_adm'), amend('adm1', { createdByName: 'Administrator' }))));
    it('unverified Administrator email cannot', async () => assertFails(setDoc(doc(adminUnverified(), 'polls', 'a_adm2'), amend('adm2', { createdByName: 'Administrator' }))));
    for (const uid of ['mem1', 'aud1', 'pend1']) it(uid + ' cannot create polls', async () => assertFails(setDoc(doc(db(uid), 'polls', 'x_' + uid), amend(uid))));
    it('createdBy must be the caller', async () => assertFails(setDoc(doc(db('cfo1'), 'polls', 'spoof'), amend('sec1'))));
    it('createdAt must be the server time', async () => assertFails(setDoc(doc(db('cfo1'), 'polls', 'badtime'), amend('cfo1', { createdAt: new Date() }))));
  });

  describe('poll content is validated', () => {
    let d;
    before(() => { d = db('sec1'); });   // db() needs the emulator environment, which only exists once the outer before() has run
    it('rejects an unknown poll type', async () => assertFails(setDoc(doc(d, 'polls', 'bad1'), amend('sec1', { type: 'other' }))));
    it('rejects an amendment for an unknown document', async () => assertFails(setDoc(doc(d, 'polls', 'bad2'), amend('sec1', { docKey: 'nothing' }))));
    it('rejects an amendment without a majority rule', async () => assertFails(setDoc(doc(d, 'polls', 'bad3'), amend('sec1', { threshold: 'whatever' }))));
    it('rejects amendment options other than for/against', async () => assertFails(setDoc(doc(d, 'polls', 'bad4'), amend('sec1', { optionIds: ['yes', 'no'] }))));
    it('rejects a leadership poll with one candidate', async () => assertFails(setDoc(doc(d, 'polls', 'bad5'), lead('sec1', { optionIds: ['c1'], labels: ['Ann'] }))));
    it('rejects a leadership poll with more than 12 candidates', async () => {
      const ids = Array.from({ length: 13 }, (_, i) => 'c' + (i + 1));
      await assertFails(setDoc(doc(d, 'polls', 'bad6'), lead('sec1', { optionIds: ids, labels: ids })));
    });
    it('rejects labels that do not match the options', async () => assertFails(setDoc(doc(d, 'polls', 'bad7'), lead('sec1', { labels: ['Ann'] }))));
    it('rejects "abstain" as a candidate id', async () => assertFails(setDoc(doc(d, 'polls', 'bad8'), lead('sec1', { optionIds: ['c1', 'abstain'] }))));
    it('rejects a leadership poll without an office', async () => assertFails(setDoc(doc(d, 'polls', 'bad9'), lead('sec1', { office: '' }))));
    it('rejects a closing time in the past when releasing', async () => assertFails(setDoc(doc(d, 'polls', 'bad10'), amend('sec1', { closesAt: Timestamp.fromMillis(Date.now() - 3600e3) }))));
    it('accepts a future closing time', async () => assertSucceeds(setDoc(doc(d, 'polls', 'ok10'), amend('sec1', { closesAt: Timestamp.fromMillis(Date.now() + 86400e3) }))));
    it('rejects extra fields (e.g. a pre-filled result)', async () => assertFails(setDoc(doc(d, 'polls', 'bad11'), amend('sec1', { result: { total: 5 } }))));
    it('rejects an over-long title', async () => assertFails(setDoc(doc(d, 'polls', 'bad12'), amend('sec1', { title: 'x'.repeat(151) }))));
  });

  describe('visibility', () => {
    it('members read open and closed polls', async () => {
      await assertSucceeds(getDoc(doc(db('mem1'), 'polls', 'open1')));
      await assertSucceeds(getDoc(doc(db('mem1'), 'polls', 'closed1')));
    });
    it('members cannot read a draft', async () => assertFails(getDoc(doc(db('mem1'), 'polls', 'draft1'))));
    it('auditor cannot read a draft', async () => assertFails(getDoc(doc(db('aud1'), 'polls', 'draft1'))));
    it('officers who set up polls can read drafts', async () => {
      await assertSucceeds(getDoc(doc(db('cfo2'), 'polls', 'draft1')));
      await assertSucceeds(getDoc(doc(admin(), 'polls', 'draft1')));
    });
    it('a member can list open polls with a status filter', async () => assertSucceeds(getDocs(query(collection(db('mem1'), 'polls'), where('status', '==', 'open')))));
    it('a member cannot list every poll including drafts', async () => assertFails(getDocs(collection(db('mem1'), 'polls'))));
    it('a pending (not yet active) member cannot read polls', async () => assertFails(getDoc(doc(db('pend1'), 'polls', 'open1'))));
  });

  describe('drafts: edit, release, delete', () => {
    it('creator can edit their draft', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'dr_e'), draft(amend('sec1'))));
      await assertSucceeds(updateDoc(doc(db('sec1'), 'polls', 'dr_e'), { title: 'Amend the quorum rule v2' }));
    });
    it('creator can release their draft', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'dr_r'), draft(amend('sec1'))));
      await assertSucceeds(updateDoc(doc(db('sec1'), 'polls', 'dr_r'), { status: 'open', releasedAt: ts() }));
    });
    it('another officer cannot edit, release or delete someone else\'s draft', async () => {
      await assertFails(updateDoc(doc(db('cfo1'), 'polls', 'draft1'), { title: 'Hijacked title' }));
      await assertFails(updateDoc(doc(db('cfo1'), 'polls', 'draft1'), { status: 'open', releasedAt: ts() }));
      await assertFails(deleteDoc(doc(db('cfo1'), 'polls', 'draft1')));
    });
    it('Administrator can delete a draft', async () => {
      await assertSucceeds(setDoc(doc(db('cfo1'), 'polls', 'dr_d'), draft(amend('cfo1'))));
      await assertSucceeds(deleteDoc(doc(admin(), 'polls', 'dr_d')));
    });
    it('a released poll cannot be edited or deleted', async () => {
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'open1'), { title: 'Changed after release' }));
      await assertFails(deleteDoc(doc(db('sec1'), 'polls', 'open1')));
    });
    it('releasing needs a server releasedAt', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'dr_x'), draft(amend('sec1'))));
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'dr_x'), { status: 'open', releasedAt: new Date() }));
    });
  });

  describe('closing and recording the result', () => {
    const close = (extra = {}) => ({ status: 'closed', result: { total: 0, outcome: 'no-votes' }, closedAt: ts(), closedBy: 'sec1', ...extra });
    it('creator can close an open poll with a result', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'c_ok'), amend('sec1')));
      await assertSucceeds(updateDoc(doc(db('sec1'), 'polls', 'c_ok'), close()));
    });
    it('Administrator can close any poll', async () => {
      await assertSucceeds(setDoc(doc(db('cfo1'), 'polls', 'c_adm'), amend('cfo1')));
      await assertSucceeds(updateDoc(doc(admin(), 'polls', 'c_adm'), close({ closedBy: 'adm1' })));
    });
    it('another officer cannot close it; neither can a member', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'c_no'), amend('sec1')));
      await assertFails(updateDoc(doc(db('cfo1'), 'polls', 'c_no'), close({ closedBy: 'cfo1' })));
      await assertFails(updateDoc(doc(db('mem1'), 'polls', 'c_no'), close({ closedBy: 'mem1' })));
    });
    it('closing cannot change anything else', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'c_x'), amend('sec1')));
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'c_x'), close({ title: 'Sneaky retitle' })));
    });
    it('closedBy and closedAt must be genuine', async () => {
      await assertSucceeds(setDoc(doc(db('sec1'), 'polls', 'c_y'), amend('sec1')));
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'c_y'), close({ closedBy: 'someone-else' })));
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'c_y'), close({ closedAt: new Date() })));
    });
    it('a closed poll cannot be reopened or changed', async () => {
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'closed1'), { status: 'open' }));
      await assertFails(updateDoc(doc(db('sec1'), 'polls', 'closed1'), { result: { total: 99 } }));
    });
  });

  describe('ballots: one vote per member, final', () => {
    const b = (poll, uid, choice, extra = {}) => ({ poll, uid, choice, createdAt: ts(), ...extra });
    it('a member can vote once in an amendment poll', async () => {
      await assertSucceeds(setDoc(doc(db('mem1'), 'pollBallots', 'open1_mem1'), b('open1', 'mem1', 'for')));
      await assertFails(setDoc(doc(db('mem1'), 'pollBallots', 'open1_mem1'), b('open1', 'mem1', 'against')));
    });
    it('a vote cannot be changed or deleted', async () => {
      await assertFails(updateDoc(doc(db('mem1'), 'pollBallots', 'open1_mem1'), { choice: 'against' }));
      await assertFails(deleteDoc(doc(db('mem1'), 'pollBallots', 'open1_mem1')));
    });
    it('a member can vote for a candidate or abstain', async () => {
      await assertSucceeds(setDoc(doc(db('mem2'), 'pollBallots', 'lead1_mem2'), b('lead1', 'mem2', 'c2')));
      await assertSucceeds(setDoc(doc(db('mem3'), 'pollBallots', 'lead1_mem3'), b('lead1', 'mem3', 'abstain')));
      await assertSucceeds(setDoc(doc(db('mem2'), 'pollBallots', 'open1_mem2'), b('open1', 'mem2', 'abstain')));
    });
    it('rejects a choice that is not an option of the poll', async () => {
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'open1_mem3'), b('open1', 'mem3', 'c1')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'open1_mem3'), b('open1', 'mem3', 'yes')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'lead1_mem3x'), b('lead1', 'mem3', 'c9')));
    });
    it('cannot vote as someone else, or under a different ballot id', async () => {
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'open1_mem1x'), b('open1', 'mem1', 'for')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'open1_mem3'), b('open1', 'mem1', 'for')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'random-id'), b('open1', 'mem3', 'for')));
    });
    it('cannot vote in a draft, a closed poll or a poll past its closing time', async () => {
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'draft1_mem3'), b('draft1', 'mem3', 'for')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'closed1_mem3'), b('closed1', 'mem3', 'for')));
      await assertFails(setDoc(doc(db('mem3'), 'pollBallots', 'ended1_mem3'), b('ended1', 'mem3', 'for')));
    });
    it('auditor, Administrator and pending members cannot vote', async () => {
      await assertFails(setDoc(doc(db('aud1'), 'pollBallots', 'open1_aud1'), b('open1', 'aud1', 'for')));
      await assertFails(setDoc(doc(admin(), 'pollBallots', 'open1_adm1'), b('open1', 'adm1', 'for')));
      await assertFails(setDoc(doc(db('pend1'), 'pollBallots', 'open1_pend1'), b('open1', 'pend1', 'for')));
    });
    it('CFO, Secretary and Investment Officer vote like members', async () => {
      for (const u of ['cfo1', 'sec1', 'cio1']) await assertSucceeds(setDoc(doc(db(u), 'pollBallots', 'open1_' + u), b('open1', u, 'for')));
    });
    it('rejects ballots with extra fields', async () => assertFails(setDoc(doc(db('cfo2'), 'pollBallots', 'open1_cfo2'), b('open1', 'cfo2', 'for', { weight: 5 }))));
    it('a member can read their own ballot only', async () => {
      await assertSucceeds(getDoc(doc(db('mem1'), 'pollBallots', 'open1_mem1')));
      await assertFails(getDoc(doc(db('mem3'), 'pollBallots', 'open1_mem1')));
    });
    it('a member can list only their own ballots', async () => {
      await assertSucceeds(getDocs(query(collection(db('mem1'), 'pollBallots'), where('uid', '==', 'mem1'))));
      await assertFails(getDocs(collection(db('mem1'), 'pollBallots')));
    });
    it('poll officers and the auditor can read all ballots to count them', async () => {
      for (const u of ['sec1', 'cfo1', 'cio1', 'aud1']) await assertSucceeds(getDocs(collection(db(u), 'pollBallots')));
      await assertSucceeds(getDocs(collection(admin(), 'pollBallots')));
    });
  });
});
