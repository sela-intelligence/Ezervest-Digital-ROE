const fs=require('fs'),vm=require('vm');
const code=fs.readFileSync('js/secview.js','utf8');
const listeners={};let renders=0;
const mkSnap=(docs,pending=false)=>({docs:docs.map(([id,data])=>({id,data:()=>data})),metadata:{hasPendingWrites:pending}});
const db={collection:c=>{const q={orderBy:()=>q,limit:()=>q,where:(...a)=>{q.w=a;return q},onSnapshot:(cb,eb)=>{listeners[c]=cb;return()=>{}}};return q}};
const ctx={db,U:{uid:'u1'},me:{role:'member'},OFF:()=>['cfo','secretary','auditor','cio','admin'].includes(ctx.me.role),
 events:[],anns:[],minutes:[],agendas:[],resolutions:[],actionLog:[],render:()=>{renders++},
 esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 fmt:d=>d.toISOString(),document:{activeElement:null},console,setTimeout};
ctx.window=ctx;vm.createContext(ctx);
// top-level let/const of the script must be visible: wrap in function-less run
vm.runInContext(code+'\nthis.__x={watchSecretariatUpdates,resolutionsViewPage,calAgenda,secLiveRender};',ctx);
const X=ctx.__x;let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('FAIL',n))};
X.watchSecretariatUpdates();
T('6 listeners',Object.keys(listeners).length===6&&['events','announcements','minutes','agendas','resolutions','actionLog'].every(k=>listeners[k]));
// first snapshot: assign, no render
listeners.events(mkSnap([['e1',{title:'AGM',start:{toDate:()=>new Date(Date.now()+864e5)}}]]));
T('first snapshot no render',renders===0&&vm.runInContext('events.length',ctx)===1);
// change from elsewhere -> render
listeners.events(mkSnap([['e1',{title:'AGM',start:{toDate:()=>new Date(Date.now()+864e5)}}],['e2',{title:'Monthly',start:{toDate:()=>new Date(Date.now()+2*864e5)}}]]));
T('remote change renders',renders===1&&vm.runInContext('events.length',ctx)===2);
// identical resend (server ack) -> no render
listeners.events(mkSnap([['e1',{title:'AGM',start:{toDate:()=>new Date(Date.now()+864e5)}}],['e2',{title:'Monthly',start:{toDate:()=>new Date(Date.now()+2*864e5)}}]]));
T('same data no render',renders===1);
// local pending write: data assigned, no render
listeners.minutes(mkSnap([]));listeners.minutes(mkSnap([['m1',{title:'Min'}]],true));
T('own write no render',renders===1&&vm.runInContext('minutes.length',ctx)===1);
// typing guard
ctx.document.activeElement={tagName:'INPUT',closest:()=>({}),addEventListener(){}};
listeners.announcements(mkSnap([]));listeners.announcements(mkSnap([['a1',{title:'x'}]]));
T('typing guard blocks render',renders===1&&vm.runInContext('anns.length',ctx)===1);
ctx.document.activeElement=null;
// member page
const pub={items:[{t:'Opening',o:'Chair',m:5}],status:'published'};
vm.runInContext('agendas=[{id:"e1",status:"published",items:[{t:"Opening <b>",o:"Chair",m:5}]},{id:"e2",status:"draft",items:[{t:"SECRET",o:"",m:1}]}]',ctx);
vm.runInContext('resolutions=[{id:"R-2026-001",title:"Adopt budget",text:"Approved",outcome:"passed",date:"2026-11-30"}]',ctx);
vm.runInContext('actionLog=[{id:"a1",task:"Mine",ownerUid:"u1",ownerName:"Me",due:"2020-01-01",status:"open",resolutionId:"R-2026-001"},{id:"a2",task:"Other",ownerUid:"u2",ownerName:"Zed",due:"2030-01-01",status:"open"}]',ctx);
let h=X.resolutionsViewPage();
T('member sees own action',h.includes('Mine')&&!h.includes('Other'));
T('overdue flag',h.includes('overdue'));
T('resolution shown',h.includes('R-2026-001')&&h.includes('Adopt budget'));
T('upcoming agenda escaped',h.includes('Opening &lt;b&gt;')&&!h.includes('<b>Opening <b>'));
T('draft agenda hidden',!h.includes('SECRET'));
ctx.me.role='auditor';h=X.resolutionsViewPage();
T('officer sees all actions',h.includes('Mine')&&h.includes('Other')&&h.includes('Zed'));
T('calAgenda published only',X.calAgenda({id:'e2'})===''&&X.calAgenda({id:'e1'}).includes('Agenda'));
console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
