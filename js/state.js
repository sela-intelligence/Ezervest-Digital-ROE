/* STATE + BOOT (loaded LAST): Firebase setup, shared variables/constants, helpers that run at load, and the sign-in listener.
   The ORDER of statements in this file matters. Do not reorder. */

if(!window.firebase||!firebase.initializeApp){if(window.__jinvStartupError)window.__jinvStartupError('Firebase libraries did not load. Check the connection and reload.');throw new Error('Firebase libraries did not load');}
if(!(firebase.apps&&firebase.apps.length))firebase.initializeApp({apiKey:"AIzaSyCyCPoCUB_fY5MOpUiaJdzmQ-UQ3KHYLpk",authDomain:"junior-investors-1a6ce.firebaseapp.com",projectId:"junior-investors-1a6ce",storageBucket:"junior-investors-1a6ce.firebasestorage.app",messagingSenderId:"509482584825",appId:"1:509482584825:web:a49d0a203f078461ccb028"});
if(!firebase.auth||!firebase.firestore){if(window.__jinvStartupError)window.__jinvStartupError('Firebase sign-in or database library did not load. Check the connection and reload.');throw new Error('Firebase auth/firestore did not load')}
const auth=firebase.auth(),db=firebase.firestore(),storage=firebase.storage?firebase.storage():null,TS=firebase.firestore.FieldValue.serverTimestamp,ADMIN='ezervest@gmail.com';
try{db.enablePersistence({synchronizeTabs:true}).catch(e=>console.warn('Offline data cache unavailable:',e&&e.code||e))}catch(e){}
const $=id=>document.getElementById(id),esc=s=>String(((_n)=>_n!=null?_n:(''))(s)).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF=n=>'UGX '+Number(n||0).toLocaleString('en-US'),MONEY=['saving','subscription','share','fine','dividend'],LB={saving:'Savings',subscription:'Subscription',share:'Shares',fine:'Fine',dividend:'Dividend',attendance:'Attendance',reading:'Reading'};
let officialDocs=[],U,me,membersLoadError='',tab='home',menuReturnTab='home',memberQuery='',memberStatus='all',mine=[],queue=[],members={},anns=[],posts=[],votes=[],events=[],sugs=[],svs=[],resp=[],sessions=[],motions=[],checks=[],ballots=[],profs=[],myProf=null,intros=[],dirq='',acks=[],reviews=[],kin=null,certs=[],notes=[],transfers=[],apos=[],allA=[],libq='',yrSel=new Date().getFullYear(),minutes=[],investments=[],bizProps=[],auditQs=[],attendanceMeetingId='',attendanceDate=new Date().toISOString().slice(0,10),attendanceFilter='',cashPositions=[],budgets=[],dividendRuns=[],financialPeriods=[],reconciliations=[],agendas=[],resolutions=[],actionLog=[];
const show=h=>$('app').innerHTML=h,note=(id,x,ok)=>{$(id).className='msg'+(ok?' ok':'');$(id).textContent=x.message||x}; const isCertificateAdmin=()=>!!(U&&me&&me.role==='admin'&&(U.email||'').toLowerCase()===ADMIN&&U.emailVerified===true);
const OFF=()=>['treasurer','secretary','chairperson','vice','legal','publicity','projects','admin'].includes(me.role);
/* The Treasurer, and the verified Administrator (ezervest@gmail.com), may record, approve, reverse and close financial records. Firestore rules enforce the same pair. */
const isTreasurer=()=>!!me&&me.status==='active'&&(me.role==='treasurer'||(me.role==='admin'&&!!U&&(U.email||'').toLowerCase()===ADMIN&&U.emailVerified===true));
const canApprove=t=>(isTreasurer()&&MONEY.includes(t))||(me.role==='secretary'&&['attendance','reading'].includes(t));
const gate=h=>{show(`<div class="card"><h2>Almost there</h2><p>${h}</p></div>`)};
auth.onAuthStateChanged(async u=>{if(window.__roleWatch){try{window.__roleWatch()}catch(e){}window.__roleWatch=null}U=u;const publicHeader=document.querySelector('body > header');if(publicHeader)publicHeader.style.display=u?'none':'flex';$('who').innerHTML='';if(!u){if(typeof entryLiveUnsub==='function'){try{entryLiveUnsub()}catch(e){}}if(typeof transferLiveUnsub==='function'){try{transferLiveUnsub()}catch(e){}}entryLiveUnsub=null;entryLiveKey='';transferLiveUnsub=null;transferLiveKey='';if(typeof nowPayJourneyLiveUnsub==='function'){try{nowPayJourneyLiveUnsub()}catch(e){}}nowPayJourneyLiveUnsub=null;nowPayJourneyLiveKey='';return authView();}
 let st='starting';try{if((u.email||'').toLowerCase()===ADMIN){try{await u.reload();await u.getIdToken(true)}catch(e){console.warn('Admin token refresh skipped:',e&&e.code||e)}}const adm=(u.email||'').toLowerCase()===ADMIN&&u.emailVerified,ref=db.collection('members').doc(u.uid);st='reading your member record';let d=await ref.get();
 if(d.exists)me=d.data();else if(adm)me={name:'Administrator',role:'admin',status:'active'};else{
  st='reading your sign-up form';const s=await db.collection('submissions').doc(u.uid).get();if(!s.exists)return gate('Please complete and sign the <a href="index.html">Rules of Engagement</a> first, then return here.');
  st='creating your member record';const tkE=((await u.getIdTokenResult()).claims.email)||u.email;try{await ref.set({name:String(s.data().name||'').slice(0,120),email:tkE,role:'member',status:'pending',createdAt:TS(),...(s.data().membershipType?{membershipType:s.data().membershipType}:{}),...(s.data().savingsTier?{savingsTier:s.data().savingsTier}:{})})}catch(err){if(err&&err.code==='permission-denied'&&typeof accessRequestGate==='function')return accessRequestGate(u,s.data(),tkE);throw err}me=(await ref.get()).data()}
 if(me.status!=='active'){if(typeof admissionGate==='function')return admissionGate();return gate('Your membership is awaiting activation by 2002 Junior Investors. Your records will appear here once approved.')}
 tab=(typeof jiStartTab==='function'?jiStartTab():'home');
 if(d.exists)window.__roleWatch=ref.onSnapshot(sn=>{if(!sn.exists&&!sn.metadata.fromCache&&U&&U.uid===u.uid){try{window.__roleWatch&&window.__roleWatch()}catch(e){}auth.signOut().then(()=>alert('Your 2002 Junior Investors membership record has been removed by the Administrator. You have been signed out.'));return}if(!sn.exists||!U||U.uid!==u.uid)return;const n=sn.data();if(n.role===me.role&&n.status===me.status){me=n;return}me=n;if(n.status!=='active')return gate('Your membership is awaiting activation by 2002 Junior Investors. Your records will appear here once approved.');tab=OFF()?'dash':'home';workspaceDrawerOpen=false;render();refresh().then(()=>{if(U&&U.uid===u.uid)render()}).catch(()=>{})},()=>{});
 render();refresh().then(()=>{if(U&&U.uid===u.uid){render();checkAlerts()}}).catch(e=>console.warn('Portal data refresh:',e))}catch(e){gate(navigator.onLine===false?'You are offline, and this device has not saved your portal data yet. Connect to the internet once and sign in, then the portal will open without a connection.':'Could not load the portal: '+esc(e.message)+' <small>(step: '+st+')</small>'+(st==='creating your member record'?'<p style="margin-top:10px;font-size:14px">Signed in as <b>'+esc(u.email||'')+'</b> (email verified: '+(u.emailVerified?'yes':'no')+'). '+((u.email||'').toLowerCase()===ADMIN&&!u.emailVerified?'This is the Administrator address, but it is not verified yet, so it is not recognised as Administrator. Verify it, then sign in again.<br><button type="button" class="vc-btn ghost" style="margin-top:8px" onclick="auth.currentUser.sendEmailVerification().then(function(){alert(\'Verification email sent. Open it, then sign in again.\')})">Send verification email</button>':'Your member record could not be created automatically. Please ask the Administrator to add or activate you.')+'</p>':'')+'<p style="margin-top:14px"><button type="button" class="vc-btn p" onclick="location.reload()">Try again</button> <button type="button" class="vc-btn ghost" onclick="auth.signOut()">Sign out</button></p>')}});
window.__jinvBootReady=true;try{console.info('2002 Junior Investors: state.js started (Firebase ready)')}catch(e){}
let workspaceDrawerOpen=false;
const OVERVIEW_TABS=new Set(['home','twin','ovMoney','ovProgress','ovServices','myCerts','phases','phaseYear']);
const MEMBER_ONLY_TABS=new Set(['phases','phaseYear','twin','ovMoney','ovProgress','ovServices','home','nowpay','stm','inv','shr','rec','dcs','vote','resView','com','lib','voice','ppl','inb','cal','meetings','minutes','yr','prof','myCerts','loans','proDev','menu','aud']);
const PD_ICONS={doc:'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>',grow:'<path d="M3.5 17l6-6 4 4 7-8"/><path d="M15.5 7h5v5"/>',chart:'<path d="M5 20v-6M12 20V5M19 20v-10"/><path d="M2.5 20.5h19"/>',heart:'<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>'};
const I2=(n,z)=>`<svg viewBox="0 0 24 24" width="${z||20}" height="${z||20}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PD_ICONS[n]||''}</svg>`;
/* ===== Professional Development (private to each member) ===== */
let pd=undefined,pdUid=null,pdLoading=false,pdErr=false,pdView='hub',pdEdit=false;
const pdV=(root,sel)=>{const e=root.querySelector(sel);return e?e.value.trim():''};
const pdF=id=>{const e=document.getElementById(id);return e?e.value.trim():''};
const pdName=()=>(typeof mySub!=='undefined'&&mySub&&mySub.name)||(me&&me.name)||'2002 Junior Investors Member';

/* ---------- My Skills ---------- */
const PD_CATS=['Technical','Professional','Leadership','Communication','Financial','Personal'],PD_LEVELS=['','Beginner','Basic','Good','Advanced','Expert'];

/* ---------- Purpose (guided questions) ---------- */
const PD_Q=[
 ['change','1. What do you need to change in the world?','Describe the problem, need or injustice you feel called to address.'],
 ['plan','2. How do you plan to change it?','The steps, work or service through which you will do it.'],
 ['careerLink','3. How is your career reconciled to what you need to change in the world?','Explain how your work, skills and professional path connect to this purpose.']];
/* ===== SECRETARY WORKSPACE: agendas, resolutions & action log, absence report, review opening ===== */
const AG_MAX=20;
let agendaEventId='',agendaDraft=null,absMonth='';
const evWhen=e=>e&&e.start&&e.start.toDate?e.start.toDate().toLocaleString('en-GB',{timeZone:'Africa/Kampala',dateStyle:'medium',timeStyle:'short'})+' EAT':'';
const agendaOf=eid=>agendas.find(a=>a.id===eid)||null;
const OUTCOME_LB={passed:'Passed',failed:'Not passed',noted:'Noted'};

/* Absence & compliance report (attendance only; savings default is confirmed with the Treasurer) */
const prevYm=k=>{const [y,mo]=k.split('-').map(Number);return ym(new Date(y,mo-2,1))};
const attWord=e=>String(e.detail||'').split(' · ')[0].trim().toLowerCase();
/* ===== SECRETARY SCHEDULER: schedule / edit / cancel meetings and send them to every member (portal + WhatsApp) ===== */
const EAT_TZ='Africa/Kampala';
let schedEditId='',lastSharedId='',schedRange=90;
const evLong=e=>e.start.toDate().toLocaleString('en-GB',{timeZone:EAT_TZ,weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' EAT';
const evShort=e=>e.start.toDate().toLocaleString('en-GB',{timeZone:EAT_TZ,weekday:'short',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const evDay=e=>e.start.toDate().toLocaleDateString('en-CA',{timeZone:EAT_TZ});
const evTime=e=>e.start.toDate().toLocaleTimeString('en-GB',{timeZone:EAT_TZ,hour:'2-digit',minute:'2-digit',hour12:false});
const upcomingMeetings=days=>events.filter(e=>e.start&&e.start.toDate&&e.start.toDate()>new Date()&&(!days||e.start.toDate()<=new Date(Date.now()+days*864e5))).sort((a,b)=>a.start.toDate()-b.start.toDate());
// ---- Treasurer reconciliation: compare a bank / mobile-money statement with approved ledger entries ----
let recon={acct:'',type:'Bank',from:'',to:'',closing:'',note:'',paste:'',lines:[]};
const RC_PRICE=0,rcDays=(a,b)=>Math.abs((new Date(a+'T00:00:00Z')-new Date(b+'T00:00:00Z'))/864e5);
const signedAmt=e=>(e.type==='dividend'?-1:1)*(e.type==='share'?(Number(e.shares)||0)*RC_PRICE:(Number(e.amount)||0));
const rcHit=(a,b)=>{a=String(a||'').toLowerCase().trim();b=String(b||'').toLowerCase().trim();return a.length>=4&&b.length>=4&&(a.includes(b)||b.includes(a))};
const GI_P={
 '↺':'<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4.5V9h4.5"/>',
 '✎':'<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8L8 19z"/><path d="M14.5 6.5l3 3"/>',
 '◔':'<circle cx="12" cy="12" r="8.5"/><path d="M12 12V3.5A8.5 8.5 0 0 1 20.5 12z" fill="currentColor" fill-opacity=".25"/>',
 '❖':'<path d="M12 21v-8"/><path d="M12 13c0-4-3-6.5-7.5-6.5C4.5 10.5 7.5 13 12 13z"/><path d="M12 11c0-3.4 2.4-6 7-6 0 4-2.6 6.4-7 6z"/>',
 '₦':'<rect x="3.5" y="6" width="17" height="12" rx="2.4"/><path d="M3.5 10h17M7 15h3.5"/><circle cx="16.5" cy="14.8" r="1.2" fill="currentColor"/>',
 '⌂':'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-6h4v6"/>',
 '▤':'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>',
 'PDF':'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4"/><path d="M9 15.5h6M9 12.5h3"/>',
 '◈':'<rect x="3.5" y="8" width="17" height="11.5" rx="2"/><path d="M9 8V6.2A1.7 1.7 0 0 1 10.7 4.5h2.6A1.7 1.7 0 0 1 15 6.2V8M3.5 13h17"/>',
 '◇':'<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6"/>',
 '⇄':'<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>',
 '▣':'<path d="M12 3.5 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
 '✓':'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 '☑':'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.3 2.4 2.4 4.6-5"/>',
 '◎':'<circle cx="9" cy="9" r="3.2"/><path d="M3 19c.6-3.2 3-4.8 6-4.8s5.4 1.6 6 4.8"/><path d="M15.5 6.2a3 3 0 0 1 0 5.6M17.5 14.6c1.8.5 3 1.9 3.5 4.4"/>',
 '◖':'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5z"/>',
 '♙':'<circle cx="12" cy="8.5" r="3.7"/><path d="M4.5 20c.8-3.6 3.8-5.5 7.5-5.5s6.7 1.9 7.5 5.5"/>',
 '✉':'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
 '▦':'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>',
 '▧':'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h5.5a3.5 3.5 0 0 0 0-7h-3a3.5 3.5 0 0 1 0-7H16"/>',
 '⚙':'<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18"/>',
 '＋':'<path d="M12 5v14M5 12h14"/>',
 '?':'<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.7a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5M12 16.6v.2"/>',
 '№':'<path d="M9 4 7.5 20M16.5 4 15 20M4.5 9h15M3.5 15h15"/>',
 '◷':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 '⏱':'<circle cx="12" cy="13.5" r="7"/><path d="M12 10v3.8l2.2 1.4M9.5 3.5h5"/>',
 '⚑':'<path d="M6 21V4M6 5h11l-2 4 2 4H6"/>',
 '▥':'<path d="M5 20v-6M12 20V5M19 20v-10"/><path d="M2.5 20.5h19"/>',
 '◫':'<path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H18"/><rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><circle cx="16.5" cy="13.7" r="1.4" fill="currentColor"/>',
 '☰':'<path d="M5 7h14M5 12h14M5 17h9"/>',
 '§':'<path d="M12 3.5v17M7 7.5h10M5 20.5h14"/><path d="m7 7.5-3 6a3 3 0 0 0 6 0zM17 7.5l-3 6a3 3 0 0 0 6 0z"/>',
 '↗':'<path d="M6 17 17 6M9 6h8v8"/>',
 '!':'<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5M12 17v.2"/>',
 '→':'<path d="M5 12h14M13 6l6 6-6 6"/>',
 '☰ ':'<path d="M4 7h16M4 12h16M4 17h16"/>'
};
const GI_SEL='.menu-page-icon,.menu-page-arrow,.workspace-shortcut-icon,.workspace-shortcut-arrow,.cfo-action-icon,.cfo-dash-icon,.ji-tile-icon,.ji-kpi-icon,.ji-tile-go,.cfo-dash-open>i,.cfo-workarea-icon,.cfo-task-icon,.cfo-tool-grid>button>span:first-child,.cfo-tool-grid>button>i,.cfo-workarea>i,.cfo-primary-action>i,.cfo-metric-top i,.menu-toggle .hamb';
const BOTTOM_NAV=[['home','Home','<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-6h4v6"/>'],['ovMoney','Money','<path d="M4 8V6.5A2.5 2.5 0 0 1 6.5 4H18"/><rect x="3" y="7.5" width="18" height="12.5" rx="2.5"/><circle cx="16.5" cy="13.7" r="1.4" fill="currentColor"/>'],['ovProgress','Progress','<path d="M5 20v-6M12 20V5M19 20v-10"/><path d="M2.5 20.5h19"/>'],['ovServices','Services','<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/>']];

const ym=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),IC={news:'📢',book:'📚',meeting:'📅'};
const bdg=A=>{const b=badges(A);return b.length?b.map(x=>`<span class="bd approved" style="font-size:13px;margin:3px;display:inline-block">${x[0]} ${x[1]}</span>`).join(''):'<p class="s">Keep attending and saving to earn badges.</p>'};
const badgeHTML=A=>`<div class="card"><h3 style="margin-top:0">Your badges</h3>${bdg(A)}</div>`;
const when=p=>p.createdAt?p.createdAt.toDate().toLocaleDateString('en-GB'):'';

const fmt=d=>d.toLocaleString('en-GB',{timeZone:'Africa/Kampala',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' EAT';
const lbl=m=>m>=1440?(m/1440)+' day(s) before':m>=60?(m/60)+' hour(s) before':m+' min before';
const ie=t=>String(t||'').replace(/([,;\\])/g,'\\$1').replace(/\n/g,'\\n'),zf=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+/,'');
const dl=id=>dlFile(events.filter(e=>e.id===id),'jinv-event.ics'),dlAll=()=>dlFile(events.filter(e=>e.start.toDate()>new Date()),'jinv-calendar.ics');
setInterval(()=>{if(U&&me)checkAlerts()},60000);

const lk=k=>{try{return localStorage.getItem(k+U.uid)}catch(_){return ''}};
let finFilter={type:'',status:'',from:'',to:'',q:''};

let roeBody='';
const sigOk=v=>typeof v==='string'&&/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v);
const DCSS='body{font:14px/1.5 Arial,sans-serif;color:#070D3A;max-width:800px;margin:auto;padding:16px}h1{color:#1B2A8F;font-size:22px;border-bottom:3px solid #5AB2EC;padding-bottom:8px}h2{color:#1B2A8F;font-size:18px;margin-top:20px}h3{color:#0E1A66;font-size:15px;margin:14px 0 4px}table{border-collapse:collapse;width:100%}td{padding:4px 8px;border-bottom:1px solid #DDDDDD}.sub{color:#666666}img{max-width:100%;max-height:200px;border:1px solid #CCCCCC}.doc{page-break-after:always}.bar{padding:8px 0}@media print{.bar{display:none}}';

const DOCS=[['roe','Rules of Engagement (Phase 3)','Rules_of_Engagement_Phase_3.pdf']],DV='1.0';
let mySub=undefined,mySubLoading=false,kinEdit=false,ninShown=false;
var mySubUid=null;
var mySubErr=false;
const cv=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
const expE=cfoExport,expM=()=>csv([['Name','Email','Status','Role','Membership type','Savings tier','Joined']].concat(Object.values(members).map(m=>[m.name,m.email,m.status,m.role,m.admission||m.membershipType||'','Tier '+jiTierOf(m),m.joinedAt&&m.joinedAt.toDate?m.joinedAt.toDate().toISOString().slice(0,10):''])),'jinv_members.csv');

const pq=q=>{const p=q.split('|');return{t:p[0].trim(),o:p[1]?p[1].split(',').map(x=>x.trim()).filter(Boolean):[]}};
const tally=mo=>{const pres=checks.filter(c=>c.session===mo.session).length,reg=Object.values(members).filter(m=>m.status==='active').length,bs=ballots.filter(b=>b.motion===mo.id),f=bs.filter(b=>b.choice==='for').length,a=bs.filter(b=>b.choice==='against').length,ab=bs.filter(b=>b.choice==='abstain').length,v=f+a,q=pres*2>reg;return{f,a,ab,pres,reg,q,pass:q&&v>0&&(mo.threshold==='twothirds'?f*3>=v*2:f*2>v)}};
const csvl=v=>String(v||'').split(',').map(x=>x.trim().slice(0,40)).filter(Boolean).slice(0,8);
const ovl=(a,b)=>(a||[]).filter(x=>(b||[]).some(y=>y.toLowerCase()===x.toLowerCase())).length;

const AI={saving:'💰',subscription:'🧾',share:'📈',fine:'⚠️',dividend:'🎁'},byName=(a,b)=>a.name.localeCompare(b.name),today=()=>new Date().toISOString().slice(0,10);
/* ===== Financial year and savings tiers (Rules of Engagement) =====
   The financial year runs 1 October to 30 September. Year 1 = Oct 2025 to Sep 2026, Year 2 = Oct 2026 to Sep 2027, and so on.
   Tier 1: UGX 250,000 a month in Year 1, rising UGX 50,000 each year. Tier 2: UGX 125,000, rising UGX 25,000 each year.
   A member with no tier on record is Tier 1. Everything is worked out from the date, so the portal moves to the new year by itself on 1 October. */
/* Phases: the club runs in phases, each with its own Rules of Engagement set at its start. Phase 3 = 1 Oct 2025 to 30 Sep 2030 (5 financial years). At the end of a phase the club reconciles, members may exit and new members are admitted. */
const JI_PHASE={no:3,startYear:2025,years:5,endLabel:'30 September 2030'};
/* Phase register. Phase 3 dates are fixed by the club. Phases 1 and 2 have no dates here: any record dated before Phase 3 starts is shown under
   "Phases 1 and 2". To split them, give Phase 1 and Phase 2 a start and end (YYYY-MM-DD) and the dashboards will separate them by record date. */
const JI_PHASES=[
 {no:1,name:'Phase 1',start:null,end:null,rules:'Rules set at the start of Phase 1.'},
 {no:2,name:'Phase 2',start:null,end:null,rules:'Rules set at the start of Phase 2.'},
 {no:3,name:'Phase 3',start:'2025-10-01',end:'2030-09-30',rules:'Rules of Engagement for Phase 3 (October 2025 – September 2030).'}
];
const jiPhaseYearsLeft=d=>Math.max(0,JI_PHASE.years-1-jiFyIndex(d||new Date()));
const JI_FY_START=2025,JI_TIERS={1:{base:250000,step:50000,label:'Tier 1'},2:{base:125000,step:25000,label:'Tier 2'}};
const jiFyIndex=d=>Math.max(0,Math.floor(((d.getFullYear()-JI_FY_START)*12+d.getMonth()-9)/12));
const jiTierOf=m=>Number(m&&m.savingsTier)===2?2:1;
/* Tier in force in the month of date d, from the Treasurer's recorded effective dates (members/{uid}.tierDates = [{tier,from:'YYYY-MM-01'}]).
   Before the first recorded date the first tier applies; a member with no dates recorded keeps their current tier for every month. */
const jiTierAt=(m,d)=>{const h=m&&Array.isArray(m.tierDates)?m.tierDates.filter(e=>e&&typeof e.from==='string').slice().sort((a,b)=>a.from<b.from?-1:1):[];if(!h.length)return jiTierOf(m);const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-01';let t=Number(h[0].tier)===2?2:1;for(const e of h)if(e.from<=k)t=Number(e.tier)===2?2:1;return t};
const jiMonthly=(tier,d)=>{const t=JI_TIERS[tier]||JI_TIERS[1];return t.base+t.step*jiFyIndex(d||new Date())};
/* Paying ahead: savings balance carried into month d (positive = paid ahead, negative = still owed), from Oct 2026 or the join month.
   list = one member's savings entries; only approved ones count. */
const jiCarry=(list,j,d,m)=>{let c=new Date(Math.max(new Date(2026,9,1),new Date(j.getFullYear(),j.getMonth(),1))),b=0;
 for(;c.getFullYear()*12+c.getMonth()<d.getFullYear()*12+d.getMonth();c=new Date(c.getFullYear(),c.getMonth()+1,1)){const k=c.getFullYear()+'-'+String(c.getMonth()+1).padStart(2,'0');
  b+=list.reduce((v,e)=>v+(e.type==='saving'&&e.status==='approved'&&String(e.date||'').startsWith(k)?Number(e.amount)||0:0),0)-reqFor(j,c,m)}
 return b};
const jiFyLabel=d=>{const i=jiFyIndex(d||new Date());return 'Year '+(i+1)+' (Oct '+(JI_FY_START+i)+' to Sep '+(JI_FY_START+i+1)+')'};
const reqFor=(j,d,m)=>{if(!j)return 0;const mo=(d.getFullYear()-j.getFullYear())*12+d.getMonth()-j.getMonth();return mo<0?0:jiMonthly(jiTierAt(m||(typeof me!=='undefined'?me:null),d),d)};
/* Redraw by itself when the financial year changes while the portal is open (1 October). */
let jiFyShown=jiFyIndex(new Date());setInterval(()=>{const i=jiFyIndex(new Date());if(i!==jiFyShown){jiFyShown=i;if(typeof render==='function'&&typeof me!=='undefined'&&me)render()}},60000);
let gr=[],lf={u:'',t:'',m:''};
const blank=()=>({u:'',t:'saving',d:today(),v:'',r:''});
