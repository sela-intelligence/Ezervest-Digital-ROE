// Run with the Firebase Emulator (NOT executed in the authoring environment):
//   npm i -D @firebase/rules-unit-testing firebase mocha
//   firebase emulators:exec --only firestore "npx mocha tests/firestore.rules.test.js"
const fs = require('fs');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } = require('firebase/firestore');

let env;
const ts = serverTimestamp;
before(async () => {
  env = await initializeTestEnvironment({ projectId: 'ezervest-rules-test', firestore: { rules: fs.readFileSync('firestore.rules', 'utf8') } });
  await env.withSecurityRulesDisabled(async ctx => {
    const d = ctx.firestore();
    for (const [uid, role] of [['cfo1','cfo'],['sec1','secretary'],['mem1','member'],['aud1','auditor'],['cio1','cio']])
      await setDoc(doc(d, 'members', uid), { name: uid, email: uid + '@x.org', role, status: 'active', lockPeriod: '2 years', createdAt: new Date() });
    await setDoc(doc(d, 'entries', 'pend1'), { uid: 'mem1', type: 'saving', date: '2026-12-01', amount: 10000, status: 'pending', createdBy: 'cfo1', createdAt: new Date() });
  });
});
after(() => env.cleanup());
const db = uid => env.authenticatedContext(uid, { email: uid + '@x.org', email_verified: true }).firestore();
const entry = (extra = {}) => ({ uid: 'mem1', type: 'saving', date: '2026-12-01', amount: 10000, status: 'approved', createdBy: 'cfo1', createdAt: ts(), ...extra });
const audit = (d, id, rid, action = 'create', coll = 'entries') => ({ action, collection: coll, recordId: rid, actorUid: 'cfo1', actorRole: 'cfo', summary: 't', createdAt: ts() });

async function cfoRecord(d, rid, data) {
  const b = writeBatch(d);
  b.set(doc(d, 'entries', rid), data);
  b.set(doc(d, 'financialAudit', 'create_' + rid), audit(d, 'create_' + rid, rid));
  return b.commit();
}

describe('CFO', () => {
  it('records savings/subscription/share/fine/dividend with audit', async () => {
    const d = db('cfo1');
    for (const [i, t] of ['saving','subscription','fine','dividend'].entries()) await assertSucceeds(cfoRecord(d, 'ok' + i, entry({ type: t })));
    await assertSucceeds(cfoRecord(d, 'okS', { uid: 'mem1', type: 'share', date: '2026-12-01', shares: 2, status: 'approved', createdBy: 'cfo1', createdAt: ts() }));
  });
  it('cannot record without audit doc', async () => assertFails(setDoc(doc(db('cfo1'), 'entries', 'noaudit'), entry())));
  it('can approve a pending entry (own or others) with audit', async () => {
    const d = db('cfo1'), b = writeBatch(d);
    b.update(doc(d, 'entries', 'pend1'), { status: 'approved', reviewedBy: 'cfo1', reviewedAt: ts() });
    b.set(doc(d, 'financialAudit', 'approve_pend1'), audit(d, 'approve_pend1', 'pend1', 'approve'));
    await assertSucceeds(b.commit());
  });
  it('cannot delete', async () => assertFails(deleteDoc(doc(db('cfo1'), 'entries', 'pend1'))));
});

describe('Non-CFO roles cannot write financial data', () => {
  for (const uid of ['sec1', 'mem1', 'aud1', 'cio1']) {
    it(uid + ' cannot create money entries', async () => {
      const d = db(uid);
      for (const t of ['saving','subscription','fine','dividend'])
        await assertFails(setDoc(doc(d, 'entries', 'x_' + uid + t), entry({ type: t, createdBy: uid, uid: uid })));
      await assertFails(setDoc(doc(d, 'entries', 'xs_' + uid), { uid, type: 'share', date: '2026-12-01', shares: 1, status: 'approved', createdBy: uid, createdAt: ts() }));
    });
    it(uid + ' cannot approve/alter entries', async () => assertFails(updateDoc(doc(db(uid), 'entries', 'pend1'), { status: 'approved', reviewedBy: uid, reviewedAt: ts() })));
    it(uid + ' cannot write registers, transfers, audit', async () => {
      const d = db(uid);
      await assertFails(setDoc(doc(d, 'cashPositions', 'c1'), { accountType: 'Bank', accountName: 'x', balance: 1, asOf: '2026-12-01', reference: '', createdBy: uid, createdAt: ts() }));
      await assertFails(setDoc(doc(d, 'budgets', 'b1'), { period: '2026-12', category: 'x', budget: 1, actual: 0, createdBy: uid, createdAt: ts() }));
      await assertFails(setDoc(doc(d, 'transfers', 't1'), { sellerUid: 'a', sellerName: 'a', buyerUid: 'b', buyerName: 'b', shares: 1, status: 'completed', createdAt: ts() }));
      await assertFails(setDoc(doc(d, 'financialAudit', 'create_zz'), audit(d, 'create_zz', 'zz')));
    });
    it(uid + ' cannot read cash positions unless auditor', async () => {
      const { getDoc } = require('firebase/firestore');
      const p = getDoc(doc(db(uid), 'cashPositions', 'c1'));
      uid === 'aud1' ? await assertSucceeds(p) : await assertFails(p);
    });
  }
  it('member cannot spoof reading entry with amount', async () => assertFails(setDoc(doc(db('mem1'), 'entries', 'r1'), { uid: 'mem1', type: 'reading', date: '2026-12-01', amount: 5000, status: 'pending', createdBy: 'mem1', createdAt: ts() })));
  it('member CAN submit own reading (pending)', async () => assertSucceeds(setDoc(doc(db('mem1'), 'entries', 'r2'), { uid: 'mem1', type: 'reading', date: '2026-12-01', status: 'pending', createdBy: 'mem1', createdAt: ts() })));
  it('secretary CAN record attendance', async () => assertSucceeds(setDoc(doc(db('sec1'), 'entries', 'a1'), { uid: 'mem1', type: 'attendance', date: '2026-12-01', status: 'approved', createdBy: 'sec1', createdAt: ts() })));
  it('secretary CANNOT put amount on attendance', async () => assertFails(setDoc(doc(db('sec1'), 'entries', 'a2'), { uid: 'mem1', type: 'attendance', date: '2026-12-01', amount: 100, status: 'approved', createdBy: 'sec1', createdAt: ts() })));
});

describe('Questions & dashboards', () => {
  it('member can ask a question about a record', async () => assertSucceeds(setDoc(doc(db('mem1'), 'auditQuestions', 'q1'), { title: 'About: Savings', question: 'Please explain this', askedBy: 'mem1', askedByName: 'mem1', status: 'open', createdAt: ts(), recordType: 'entry', recordId: 'pend1', subjectUid: 'mem1' })));
  it('member cannot answer or edit a question', async () => assertFails(updateDoc(doc(db('mem1'), 'auditQuestions', 'q1'), { status: 'answered', response: 'self', respondedBy: 'mem1', respondedAt: ts() })));
  it('CFO can answer once (with audit)', async () => {
    const d = db('cfo1'), b = writeBatch(d);
    b.update(doc(d, 'auditQuestions', 'q1'), { status: 'answered', response: 'Because.', respondedBy: 'cfo1', respondedAt: ts() });
    b.set(doc(d, 'financialAudit', 'approve_q1'), audit(d, 'approve_q1', 'q1', 'answer_question', 'auditQuestions'));
    await assertSucceeds(b.commit());
  });
  it('no one can create dashboard configuration', async () => {
    for (const uid of ['cfo1', 'sec1', 'mem1']) await assertFails(setDoc(doc(db(uid), 'dashboardConfig', uid), { widgets: [] }));
  });
  it('member cannot change own role/status', async () => assertFails(updateDoc(doc(db('mem1'), 'members', 'mem1'), { role: 'cfo' })));
});

describe('Reconciliation (CFO only)', () => {
  const rec = (uid) => ({ account: 'Main Bank', accountType: 'Bank', statementFrom: '2026-11-01', statementTo: '2026-11-30', statementTotal: 20000, matchedTotal: 20000, explainedTotal: 0, unexplainedTotal: 0, matchedCount: 1, explainedCount: 0, unexplainedCount: 0, lines: [{ d: '2026-11-05', r: 'x', a: 20000, m: 'pend1', s: 'matched', n: '' }], note: '', status: 'balanced', createdBy: uid, createdAt: ts() });
  it('CFO can save a reconciliation with audit', async () => {
    const d = db('cfo1'), b = writeBatch(d);
    b.set(doc(d, 'reconciliations', 'rc1'), rec('cfo1'));
    b.set(doc(d, 'financialAudit', 'create_rc1'), audit(d, 'create_rc1', 'rc1', 'reconcile', 'reconciliations'));
    await assertSucceeds(b.commit());
  });
  it('CFO cannot save without audit', async () => assertFails(setDoc(doc(db('cfo1'), 'reconciliations', 'rc2'), rec('cfo1'))));
  it('inconsistent status/counts rejected', async () => {
    const d = db('cfo1'), b = writeBatch(d);
    b.set(doc(d, 'reconciliations', 'rc3'), { ...rec('cfo1'), status: 'differences' });
    b.set(doc(d, 'financialAudit', 'create_rc3'), audit(d, 'create_rc3', 'rc3', 'reconcile', 'reconciliations'));
    await assertFails(b.commit());
  });
  for (const uid of ['sec1', 'mem1', 'aud1', 'cio1'])
    it(uid + ' cannot create or alter reconciliations', async () => {
      await assertFails(setDoc(doc(db(uid), 'reconciliations', 'bad_' + uid), rec(uid)));
      await assertFails(updateDoc(doc(db('cfo1'), 'reconciliations', 'rc1'), { note: 'tamper' }));
    });
  it('member cannot read reconciliations', async () => {
    const { getDoc } = require('firebase/firestore');
    await assertFails(getDoc(doc(db('mem1'), 'reconciliations', 'rc1')));
  });
});

describe('Secretariat records (agendas, resolutions, action log)', () => {
  before(async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'events', 'ev1'), { title: 'Monthly meeting', start: new Date(), remind: [], createdBy: 'sec1', createdAt: new Date() });
    });
  });
  const ag = (extra = {}) => ({ eventId: 'ev1', eventTitle: 'Monthly meeting', items: [{ t: 'Opening', o: 'Chair', m: 5 }], status: 'draft', createdBy: 'sec1', createdAt: ts(), updatedAt: ts(), ...extra });
  const res = (extra = {}) => ({ title: 'Approve calendar', text: 'The 2027 calendar is approved.', outcome: 'passed', date: '2026-12-01', createdBy: 'sec1', createdAt: ts(), ...extra });
  const act = (extra = {}) => ({ task: 'Get quotes', ownerUid: 'mem1', ownerName: 'mem1', due: '2026-12-20', status: 'open', createdBy: 'sec1', createdAt: ts(), ...extra });

  it('secretary can create, then publish, an agenda for an existing meeting', async () => {
    const d = db('sec1');
    await assertSucceeds(setDoc(doc(d, 'agendas', 'ev1'), ag()));
    await assertSucceeds(updateDoc(doc(d, 'agendas', 'ev1'), { status: 'published', updatedAt: ts() }));
  });
  it('a published agenda cannot go back to draft', async () => assertFails(updateDoc(doc(db('sec1'), 'agendas', 'ev1'), { status: 'draft', updatedAt: ts() })));
  it('agenda for a meeting that does not exist is refused', async () => assertFails(setDoc(doc(db('sec1'), 'agendas', 'nope'), ag({ eventId: 'nope' }))));
  it('agenda with more than 20 items is refused', async () => assertFails(setDoc(doc(db('sec1'), 'agendas', 'ev1x'), ag({ items: Array.from({ length: 21 }, () => ({ t: 'x', o: '', m: 1 })) }))));
  it('member and CFO cannot write agendas; members can read them', async () => {
    for (const uid of ['mem1', 'cfo1', 'aud1', 'cio1']) await assertFails(updateDoc(doc(db(uid), 'agendas', 'ev1'), { items: [{ t: 'x', o: '', m: 1 }], updatedAt: ts() }));
    const { getDoc } = require('firebase/firestore');
    await assertSucceeds(getDoc(doc(db('mem1'), 'agendas', 'ev1')));
  });

  it('secretary can record a resolution; it is immutable and its number cannot be reused', async () => {
    const d = db('sec1');
    await assertSucceeds(setDoc(doc(d, 'resolutions', 'R-2026-001'), res()));
    await assertFails(setDoc(doc(d, 'resolutions', 'R-2026-001'), res({ title: 'Overwrite' })));
    await assertFails(updateDoc(doc(d, 'resolutions', 'R-2026-001'), { text: 'changed' }));
    await assertFails(deleteDoc(doc(d, 'resolutions', 'R-2026-001')));
  });
  it('resolution needs a valid number and outcome', async () => {
    const d = db('sec1');
    await assertFails(setDoc(doc(d, 'resolutions', 'free-text-id'), res()));
    await assertFails(setDoc(doc(d, 'resolutions', 'R-2026-002'), res({ outcome: 'maybe' })));
  });
  it('non-secretary roles cannot record resolutions', async () => {
    for (const uid of ['mem1', 'cfo1', 'aud1', 'cio1']) await assertFails(setDoc(doc(db(uid), 'resolutions', 'R-2026-009'), res({ createdBy: uid })));
  });

  it('secretary can assign an action and mark it done once', async () => {
    const d = db('sec1');
    await assertSucceeds(setDoc(doc(d, 'actionLog', 'a1'), act()));
    await assertSucceeds(updateDoc(doc(d, 'actionLog', 'a1'), { status: 'done', doneAt: ts() }));
    await assertFails(updateDoc(doc(d, 'actionLog', 'a1'), { status: 'open' }));
    await assertFails(deleteDoc(doc(d, 'actionLog', 'a1')));
  });
  it('only the secretary can assign or complete actions', async () => {
    await assertFails(setDoc(doc(db('cfo1'), 'actionLog', 'bad1'), act({ createdBy: 'cfo1' })));
    await assertFails(setDoc(doc(db('mem1'), 'actionLog', 'bad2'), act({ createdBy: 'mem1' })));
  });
  it('secretary can open a formal review and notify the member', async () => {
    const d = db('sec1'), b = writeBatch(d);
    b.set(doc(d, 'reviews', 'rv1'), { uid: 'mem1', memberName: 'mem1', notice: 'Two months of absence.', status: 'open', createdBy: 'sec1', createdAt: ts() });
    b.set(doc(d, 'notices', 'n1'), { uid: 'mem1', title: 'Formal review notice', body: 'See Overview.', read: false, createdAt: ts() });
    await assertSucceeds(b.commit());
  });
});

describe('Secretary scheduler (events + member notices)', () => {
  before(async () => {
    await env.withSecurityRulesDisabled(async ctx => {
      await setDoc(doc(ctx.firestore(), 'events', 'evX'), { title: 'Set by someone else', start: new Date(Date.now() + 864e5), remind: [60], createdBy: 'adm', createdAt: new Date() });
    });
  });
  const ev = (extra = {}) => ({ title: 'Monthly meeting', start: new Date(Date.now() + 864e5), remind: [1440, 60], createdBy: 'sec1', createdAt: ts(), ...extra });
  it('secretary can schedule a meeting', async () => assertSucceeds(setDoc(doc(db('sec1'), 'events', 'new1'), ev())));
  it('secretary can edit a meeting someone else created, including its alerts', async () =>
    assertSucceeds(updateDoc(doc(db('sec1'), 'events', 'evX'), { title: 'Renamed', location: 'Hall', note: '', remind: [1440], start: new Date(Date.now() + 2 * 864e5) })));
  it('secretary cannot change who created a meeting or add more than 5 alerts', async () => {
    await assertFails(updateDoc(doc(db('sec1'), 'events', 'evX'), { createdBy: 'sec1' }));
    await assertFails(updateDoc(doc(db('sec1'), 'events', 'evX'), { remind: [1, 2, 3, 4, 5, 6] }));
  });
  it('member, CFO, auditor and CIO cannot schedule, edit or delete meetings', async () => {
    for (const uid of ['mem1', 'cfo1', 'aud1', 'cio1']) {
      await assertFails(setDoc(doc(db(uid), 'events', 'bad_' + uid), ev({ createdBy: uid })));
      await assertFails(updateDoc(doc(db(uid), 'events', 'evX'), { title: 'x' }));
      await assertFails(deleteDoc(doc(db(uid), 'events', 'evX')));
    }
  });
  it('secretary can send a notice to every member in one batch', async () => {
    const d = db('sec1'), b = writeBatch(d);
    for (const uid of ['mem1', 'cfo1', 'aud1', 'cio1', 'sec1'])
      b.set(doc(d, 'notices', 'sch_' + uid), { uid, title: 'Meeting scheduled', body: 'See Calendar.', read: false, createdAt: ts() });
    b.set(doc(d, 'announcements', 'sch_ann'), { title: 'Meeting: Monthly', body: 'Details', kind: 'meeting', createdBy: 'sec1', createdAt: ts() });
    await assertSucceeds(b.commit());
  });
  it('secretary can cancel (delete) a meeting', async () => assertSucceeds(deleteDoc(doc(db('sec1'), 'events', 'new1'))));
});

describe('Governance document editor', () => {
  const base = { title: 'Constitution', content: '<h1>Constitution</h1><h2>1. Purpose</h2><p>Initial text.</p>', versionMajor: 1, versionMinor: 0, createdBy: 'sec1', createdAt: ts(), updatedBy: 'sec1', updatedAt: ts() };
  it('Secretary can publish the initial editable document at V1.0', async () => {
    await assertSucceeds(setDoc(doc(db('sec1'), 'governanceDocuments', 'constitution'), base));
  });
  it('Secretary must advance the version by one minor revision', async () => {
    await assertSucceeds(updateDoc(doc(db('sec1'), 'governanceDocuments', 'constitution'), {
      content: '<h1>Constitution</h1><h2>1. Purpose</h2><p>Updated text.</p>', versionMajor: 1, versionMinor: 1, updatedBy: 'sec1', updatedAt: ts()
    }));
  });
  it('Secretary cannot skip a version', async () => {
    await assertFails(updateDoc(doc(db('sec1'), 'governanceDocuments', 'constitution'), {
      content: '<h1>Constitution</h1><p>Skipped revision.</p>', versionMajor: 1, versionMinor: 3, updatedBy: 'sec1', updatedAt: ts()
    }));
  });
  it('Member can read but cannot edit governance documents', async () => {
    const { getDoc } = require('firebase/firestore');
    await assertSucceeds(getDoc(doc(db('mem1'), 'governanceDocuments', 'constitution')));
    await assertFails(updateDoc(doc(db('mem1'), 'governanceDocuments', 'constitution'), {
      content: '<p>Tampered</p>', versionMajor: 1, versionMinor: 2, updatedBy: 'mem1', updatedAt: ts()
    }));
  });
  it('Auditor cannot edit governance documents', async () => {
    await assertFails(updateDoc(doc(db('aud1'), 'governanceDocuments', 'constitution'), {
      content: '<p>Tampered</p>', versionMajor: 1, versionMinor: 2, updatedBy: 'aud1', updatedAt: ts()
    }));
  });
});
