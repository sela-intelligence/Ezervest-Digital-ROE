/* Smoke test for js/meeting.js (no Firebase, no browser). Run from the project folder:  node tools/meeting-check.js
   Checks: who may schedule, meeting states, the Meetings page output (escaping, hero, sections), the speaker picker,
   the Firestore listener, and that the app is wired to it (menu, routes, role lists, page tags, microphone header). */
const fs=require('fs'),vm=require('vm');
let ok=0,bad=0;const T=(n,c)=>{c?ok++:(bad++,console.log('FAIL',n))};
const code=fs.readFileSync('js/meeting.js','utf8');
const listeners={};
const adds=[],updates=[];
const db={collection:c=>{const q={orderBy:()=>q,limit:()=>q,where:()=>q,onSnapshot:(cb,eb)=>{listeners[c]=cb;return()=>{}},add:async d=>{adds.push([c,d]);return{id:'new1'}},doc:id=>({collection:()=>q,update:async d=>{updates.push([c,id,d])}})};return q}};
const stubEl={style:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},querySelector:()=>null,appendChild(){},remove(){},innerHTML:''};
const ctx={db,U:{uid:'u1'},me:{role:'secretary',name:'Sec One',status:'active'},members:{u1:{id:'u1',name:'Sec One',role:'secretary',status:'active'},u2:{id:'u2',name:'Cathy CFO',role:'cfo',status:'active'},
 u3:{id:'u3',name:'Aud Auditor',role:'auditor',status:'active'},u4:{id:'u4',name:'Mem Ber',role:'member',status:'active'},u5:{id:'u5',name:'Ivy CIO',role:'cio',status:'active'},u6:{id:'u6',name:'Ada Admin',role:'admin',status:'active'}},
 tab:'meetings',canAccessTab:()=>true,render(){},goTab(){},note(){},
 esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 workspacePageIntro:(a,b,c)=>`<header>${a}${b}${c}</header>`,
 firebase:{firestore:{FieldValue:{serverTimestamp:()=>'TS'},Timestamp:{fromDate:d=>({toDate:()=>d,toMillis:()=>d.getTime()})}}},
 document:{getElementById:()=>null,querySelector:()=>null,body:stubEl,createElement:()=>stubEl,addEventListener(){},hidden:false,visibilityState:'visible'},
 navigator:{onLine:true},location:{hash:''},console,setTimeout:()=>0,setInterval:()=>0,clearInterval(){},clearTimeout(){},matchMedia:()=>({matches:false,addEventListener(){}}),requestAnimationFrame:()=>0,cancelAnimationFrame(){}};
ctx.window=ctx;ctx.addEventListener=()=>{};vm.createContext(ctx);
vm.runInContext(code+'\nthis.__x={mtMaker,mtState,meetingsPage,mtForm,meetingsWatch,MT_MAKERS,mtRole,mtCreateForEvent,mtFindForEvent,mtCancelForEvent,mtUpdateForEvent};',ctx);
const X=ctx.__x,run=s=>vm.runInContext(s,ctx),ts=ms=>({toDate:()=>new Date(ms),toMillis:()=>ms});
// who may schedule
for(const [r,exp] of [['admin',1],['cfo',1],['secretary',1],['cio',1],['auditor',0],['member',0],['committee',0]]){ctx.me={role:r,status:'active'};T('maker '+r,X.mtMaker()===!!exp)}
T('role labels',X.mtRole('cfo')==='CFO'&&X.mtRole('auditor')==='Auditor'&&X.mtRole('cio')==='CIO');
// states
const now=Date.now(),mk=(o)=>Object.assign({id:'m',title:'T',durationMin:60,agenda:'',speakers:[],hostUid:'u1',hostName:'H',status:'scheduled'},o);
T('state far',X.mtState(mk({start:ts(now+864e5)})).k==='wait');
T('state opens 5 min before',X.mtState(mk({start:ts(now+3e5)})).k==='open');
T('state live',X.mtState(mk({start:ts(now),status:'live'})).k==='live');
T('state not held',X.mtState(mk({start:ts(now-4*36e5)})).label==='Not held');
T('state cancelled',X.mtState(mk({start:ts(now+1e6),status:'cancelled'})).k==='cancelled');
// page
ctx.me={role:'member',status:'active',name:'M'};
run('mtList=[]');let h=X.meetingsPage();
T('empty state',h.includes('No meetings are scheduled yet'));
T('member has no schedule button',!h.includes('mtToggleForm()'));
ctx.__l=[mk({id:'a',title:'<img src=x onerror=alert(1)>',start:ts(now+864e5)}),mk({id:'b',title:'Live now',start:ts(now),status:'live'}),mk({id:'c',title:'Old one',start:ts(now-9e8),status:'ended'})];
run('mtList=__l');h=X.meetingsPage();
T('title escaped',!h.includes('<img src=x')&&h.includes('&lt;img'));
T('live shown with join',h.includes('Live now')&&h.includes("mtJoin('b')"));
T('past tab present',h.includes('Past meetings')&&!h.includes('Old one'));
run("mtView='past'");h=X.meetingsPage();
T('past section',h.includes('Past meetings')&&h.includes('Old one'));
run("mtView='up'");
ctx.me={role:'cfo',status:'active',name:'C'};h=X.meetingsPage();T('officer sees schedule button',h.includes('mtToggleForm()'));
// speaker picker lists officers only (not the Auditor or ordinary members)
run('mtFormOpen=true');ctx.me={role:'secretary',status:'active',name:'Sec One'};const f=X.mtForm();
T('picker has admin, cfo, secretary, cio',['Ada Admin','Cathy CFO','Sec One','Ivy CIO'].every(n=>f.includes(n)));
T('picker excludes auditor and member',!f.includes('Aud Auditor')&&!f.includes('Mem Ber'));
// listener
X.meetingsWatch();T('listens to audioMeetings',typeof listeners.audioMeetings==='function');
// wiring
const core=fs.readFileSync('js/core.js','utf8'),st=fs.readFileSync('js/state.js','utf8'),html=fs.readFileSync('portal.html','utf8'),fj=fs.readFileSync('firebase.json','utf8'),rules=fs.readFileSync('firestore.rules','utf8');
T('menu x2',(core.match(/\['meetings','Audio meetings'/g)||[]).length===2);
T('route',/meetings:meetingsPage/.test(core));
T('watch hook',core.includes("meetingsWatch==='function'"));
T('all 6 role lists',(core.match(/'cal','meetings'/g)||[]).length>=6);
T('member-only tab',st.includes("'cal','meetings'"));
T('page tags',html.includes('js/meeting.js')&&html.includes('css/meeting.css'));
T('script loads before state.js',html.indexOf('js/meeting.js')<html.indexOf('js/state.js'));
T('microphone allowed',fj.includes('microphone=(self)')&&!fj.includes('microphone=()'));
T('rules block',rules.includes('match /audioMeetings/{id}')&&rules.includes("role() in ['cfo', 'secretary', 'cio']"));
T('rules braces balanced',(rules.match(/{/g)||[]).length===(rules.match(/}/g)||[]).length);
// Secretary scheduler link
(async()=>{
 ctx.me={role:'secretary',status:'active',name:'Sec One'};
 const when=new Date(now+864e5*3);
 const id=await X.mtCreateForEvent({title:'Monthly meeting',start:when,agenda:'Opening',durationMin:90});
 const d=adds.find(a=>a[0]==='audioMeetings')[1];
 T('room created for the event',id==='new1'&&d.title==='Monthly meeting'&&d.durationMin===90&&d.status==='scheduled'&&d.hostUid==='u1'&&d.speakers.length===1);
 T('room fields match the rules (no extra keys)',Object.keys(d).sort().join()==='agenda,createdAt,createdBy,createdByName,durationMin,hostName,hostUid,speakers,start,status,title');
 let denied=false;ctx.me={role:'member',status:'active'};try{await X.mtCreateForEvent({title:'Nope',start:when})}catch(e){denied=true}T('ordinary member cannot open a room',denied);
 ctx.me={role:'secretary',status:'active',name:'Sec One'};
 ctx.__ev={title:'Monthly meeting',start:{toDate:()=>when}};
 run('mtList=[{id:"r1",title:"Monthly meeting",status:"scheduled",start:{toDate:()=>new Date('+when.getTime()+'),toMillis:()=>'+when.getTime()+'}}]');
 T('room found for its event',X.mtFindForEvent(ctx.__ev)&&X.mtFindForEvent(ctx.__ev).id==='r1');
 const to=new Date(now+864e5*5);T('edit moves the room',(await X.mtUpdateForEvent(ctx.__ev,'Monthly meeting (moved)',to))===true&&updates[0][1]==='r1'&&updates[0][2].title==='Monthly meeting (moved)'&&Object.keys(updates[0][2]).sort().join()==='start,title');
 updates.length=0;
 T('cancelled with its event',(await X.mtCancelForEvent(ctx.__ev))===true&&updates[0][1]==='r1'&&updates[0][2].status==='cancelled');
 run('mtList=[]');T('no room, nothing cancelled',(await X.mtCancelForEvent(ctx.__ev))===false);
 const sec=fs.readFileSync('js/secretary.js','utf8');
 T('scheduler wired',sec.includes('id="scAudio"')&&sec.includes('mtCreateForEvent(')&&sec.includes('mtCancelForEvent(ev)')&&sec.includes('mtUpdateForEvent(editing'));
 console.log(ok+' passed, '+bad+' failed');process.exit(bad?1:0);
})();
