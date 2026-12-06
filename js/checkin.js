/* MEETING CHECK-IN POLLS: every meeting has a START poll (a member taps once; the system stamps the join time itself) and an END poll
   (a member taps once; the system stamps the time, or the member says they left early). Members are never shown the times; only the Secretary sees them. The Secretary sets both up, releases the start poll when the meeting begins
   and the end poll towards the end, then saves the attendance list with each member's approximate % of the meeting.
   Data: attendancePolls/{meetingId}  +  attendancePolls/{meetingId}/answers/{uid}  +  attendanceSummaries/{meetingId}.
   Times are East Africa Time (EAT, UTC+3). */

const CK_TZ='Africa/Kampala';
let ckPolls=[],ckMine={},ckMineUn={},ckUnsub=null,ckKey='',ckSeen=new Set(),ckMeetingId='',ckAns=[],ckAnsFor='',ckAnsUn=null,ckEdits={},ckEndHM='',ckSummaries={},ckBusy=false;

/* ---------- time helpers ---------- */
const ckHM=ms=>new Date(ms).toLocaleTimeString('en-GB',{timeZone:CK_TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const ckDay=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:CK_TZ});
function ckAt(day,hm,ref){let t=new Date(day+'T'+hm+':00+03:00').getTime();if(isNaN(t))return null;if(ref&&t<ref-6*36e5)t+=864e5;return t}
function ckPct(S,E,j,l){if(!(E>S)||j==null||l==null)return null;const a=Math.max(j,S),b=Math.min(l,E);return Math.max(0,Math.min(100,Math.round((b-a)/(E-S)*100)))}
const ckMs=t=>t&&t.toDate?t.toDate().getTime():null;
const ckPollOf=id=>ckPolls.find(p=>p.id===id);

/* ---------- live listeners (all roles) ---------- */
function checkinWatch(){
 if(!U||!me)return;
 if(ckKey===U.uid&&ckUnsub)return;
 checkinReset();ckKey=U.uid;
 ckUnsub=db.collection('attendancePolls').orderBy('createdAt','desc').limit(30).onSnapshot(sn=>{
  ckPolls=sn.docs.map(d=>({id:d.id,...d.data()}));
  ckPolls.forEach(p=>{
   if(p.startStatus==='open'||p.endStatus==='open')ckWatchMine(p.id);
   [['start',p.startStatus==='open'],['end',p.endStatus==='open']].forEach(([k,open])=>{
    const key=p.id+':'+k;
    if(open&&!ckSeen.has(key)){ckSeen.add(key);if(p.createdBy!==U.uid&&typeof popup==='function')popup('Meeting check-in',k==='start'?'The start poll is open. Open your Overview and confirm you are in the meeting.':'The end poll is open. Open your Overview and answer the end poll.')}
   });
  });
  if(typeof render==='function')render();
 },e=>console.warn('Meeting polls unavailable:',e&&e.code||e));
}
function checkinReset(){if(ckUnsub){try{ckUnsub()}catch(e){}}ckUnsub=null;Object.values(ckMineUn).forEach(f=>{try{f()}catch(e){}});ckMineUn={};ckMine={};ckPolls=[];ckSeen=new Set();if(ckAnsUn){try{ckAnsUn()}catch(e){}}ckAnsUn=null;ckAnsFor='';ckAns=[]}
function ckWatchMine(pid){if(ckMineUn[pid]||!U)return;ckMineUn[pid]=db.collection('attendancePolls').doc(pid).collection('answers').doc(U.uid).onSnapshot(s=>{ckMine[pid]=s.exists?s.data():null;if(typeof render==='function')render()},e=>console.warn('Check-in answer unavailable:',e&&e.code||e))}

/* ---------- MEMBER: card on the Overview ---------- */
function checkinHomeCard(){
 if(!me||!U)return '';
 const open=ckPolls.filter(p=>!p.finalized&&(p.startStatus==='open'||p.endStatus==='open'));
 return open.map(p=>{
  const a=ckMine[p.id],title=esc(p.title||'Meeting'),joined=!!(a&&a.joinedAt),answeredEnd=!!(a&&(a.leftAt||a.leftEarly));
  let body='';
  if(p.endStatus==='open'){
   body=answeredEnd?`<p class="ck-ok">✓ Thank you. Your answer has been noted.</p>`
    :`<p class="s">The meeting is closing. Are you still in the meeting?</p><button type="button" class="mv-btn gold" onclick="ckSubmitLeave('${p.id}',false)">I am still in the meeting</button><button type="button" class="mv-btn" style="margin-top:8px" onclick="ckSubmitLeave('${p.id}',true)">I had to leave earlier</button>`;
  }else{
   body=joined?`<p class="ck-ok">✓ Thank you. Your attendance has been noted.</p>`
    :`<p class="s">Welcome. Please confirm that you are in the meeting.</p><button type="button" class="mv-btn gold" onclick="ckSubmitJoin('${p.id}')">I am in the meeting</button>`;
  }
  return `<section class="mv-card ck-card"><p class="mv-eyebrow">${p.endStatus==='open'?'END OF MEETING POLL':'START OF MEETING POLL'}</p><h2>${title}</h2>${body}<div id="ckMsg" class="msg"></div></section>`;
 }).join('');
}
/* The time is stamped by the server at the moment of the tap; the member never types or sees it. */
async function ckSubmitJoin(pid){
 try{await db.collection('attendancePolls').doc(pid).collection('answers').doc(U.uid).set({uid:U.uid,joinedAt:TS()});}
 catch(e){note('ckMsg',e.code==='permission-denied'?'This poll is closed or already answered.':(e.message||e))}
}
async function ckSubmitLeave(pid,early){
 try{await db.collection('attendancePolls').doc(pid).collection('answers').doc(U.uid).set(early?{uid:U.uid,leftEarly:true}:{uid:U.uid,leftAt:TS(),leftEarly:false},{merge:true});}
 catch(e){note('ckMsg',e.code==='permission-denied'?'This poll is closed.':(e.message||e))}
}

/* ---------- SECRETARY: set up, release, close, calculate, save ---------- */
function ckActiveMembers(){return Object.values(members).filter(m=>m.status==='active').sort(byName)}
function ckDefaultMeeting(){const now=Date.now(),L=events.filter(e=>e.start&&e.start.toDate);if(!L.length)return '';return L.slice().sort((a,b)=>Math.abs(a.start.toDate()-now)-Math.abs(b.start.toDate()-now))[0].id}
function ckWatchAnswers(pid){
 if(ckAnsFor===pid&&ckAnsUn)return;
 if(ckAnsUn){try{ckAnsUn()}catch(e){}}
 ckAnsFor=pid;ckAns=[];
 ckAnsUn=db.collection('attendancePolls').doc(pid).collection('answers').onSnapshot(sn=>{
  ckAns=sn.docs.map(d=>({id:d.id,...d.data()}));
  const t=document.getElementById('ckTable');if(t&&t.contains(document.activeElement)){ckRecalc();return}
  if(tab==='checkin'&&typeof render==='function')render();
 },e=>console.warn('Answers unavailable:',e&&e.code||e));
}
async function ckLoadSummary(pid){if(ckSummaries[pid]!==undefined)return;ckSummaries[pid]=null;try{const s=await db.collection('attendanceSummaries').doc(pid).get();ckSummaries[pid]=s.exists?s.data():null;if(tab==='checkin')render()}catch(e){ckSummaries[pid]=null}}
function ckStatusBadge(s){return `<span class="bd ${s==='open'?'approved':''}">${s==='open'?'Released · open':s==='closed'?'Closed':'Ready (not released)'}</span>`}
function checkinPage(){
 if(!ckMeetingId||!events.some(e=>e.id===ckMeetingId))ckMeetingId=ckDefaultMeeting();
 const ev=events.find(e=>e.id===ckMeetingId),poll=ev?ckPollOf(ev.id):null,evs=events.filter(e=>e.start&&e.start.toDate).sort((a,b)=>b.start.toDate()-a.start.toDate());
 const sel=`<section class="workspace-section"><label>Meeting<select onchange="ckMeetingId=this.value;ckEdits={};ckEndHM='';render()">${evs.map(e=>`<option value="${e.id}" ${e.id===ckMeetingId?'selected':''}>${esc(e.title)} · ${esc(e.start.toDate().toLocaleDateString('en-GB',{timeZone:CK_TZ,day:'numeric',month:'short',year:'numeric'}))}</option>`).join('')||'<option value="">No meetings scheduled</option>'}</select></label></section>`;
 const intro=workspacePageIntro('OFFICE OF THE SECRETARY','Start & end polls','Set up the two attendance polls for each meeting. Release the start poll when the meeting begins and the end poll towards the end; the system then works out each member’s approximate attendance percentage.');
 if(!ev)return `<div class="workspace-page">${intro}${sel}<div class="workspace-empty">Schedule a meeting first (Schedule &amp; send).</div></div>`;
 if(!poll)return `<div class="workspace-page">${intro}${sel}<section class="workspace-section"><h3>${esc(ev.title)}</h3><p class="s">No attendance polls have been set up for this meeting yet.</p><button class="p" onclick="ckSetup('${ev.id}')">Set up start &amp; end polls</button><div id="ckAdm" class="msg"></div></section></div>`;
 ckWatchAnswers(ev.id);ckLoadSummary(ev.id);
 const S=ckMs(poll.meetingStartAt),day=S?ckDay(S):ckDay(ckMs(ev.start)),sum=ckSummaries[ev.id],mem=ckActiveMembers(),amap=Object.fromEntries(ckAns.map(a=>[a.id,a]));
 const nJoin=ckAns.filter(a=>a.joinedAt).length,nLeave=ckAns.filter(a=>a.leftAt).length;
 if(!ckEndHM)ckEndHM=poll.meetingEndAt?ckHM(ckMs(poll.meetingEndAt)):ckHM(Date.now());
 const E=S?ckAt(day,ckEndHM,S):null;
 const rows=mem.map((m,i)=>{
  const a=amap[m.id]||{},ed=ckEdits[m.id]||{};
  const j=ed.j!==undefined?ed.j:(a.joinedAt?ckHM(ckMs(a.joinedAt)):''),l=ed.l!==undefined?ed.l:(a.leftAt&&a.leftEarly===false?ckEndHM:'');
  return `<tr data-uid="${m.id}" data-stay="${a.leftAt&&a.leftEarly===false&&ed.l===undefined?1:0}"><td>${i+1}</td><td><b>${esc(m.name||'Member')}</b></td><td><input type="time" class="ck-j" value="${esc(j)}" oninput="ckRecalc()"></td><td><input type="time" class="ck-l" value="${esc(l)}" oninput="ckEditL(this)">${a.leftAt&&a.leftEarly===false&&ed.l===undefined?'<small class="s"> present at the end poll ('+esc(ckHM(ckMs(a.leftAt)))+')</small>':a.leftEarly&&!l?'<small class="s" style="color:#A8431F"> left early — enter the time</small>':''}</td><td class="ck-pct" id="ckp_${m.id}">—</td></tr>`}).join('');
 return `<div class="workspace-page">${intro}${sel}
<section class="workspace-section"><div class="row"><h3 style="margin:0">1 · Start poll</h3>${ckStatusBadge(poll.startStatus)}</div><p class="s">Members tap once to confirm they are in the meeting; the system records the time automatically and the member never sees it. Release it when the meeting begins; it appears in every member’s portal at once.</p>
<label>Meeting began at (EAT)<input id="ckStartHM" type="time" value="${S?ckHM(S):ckHM(Date.now())}" ${S?'disabled':''}></label>
<div class="fin-actions">${poll.startStatus==='draft'?`<button class="p" onclick="ckRelease('${ev.id}','start')">Release start poll now</button>`:poll.startStatus==='open'?`<button onclick="ckClose('${ev.id}','start')">Close start poll</button>`:''}</div><p class="s">${nJoin} of ${mem.length} members have answered.</p></section>
<section class="workspace-section"><div class="row"><h3 style="margin:0">2 · End poll</h3>${ckStatusBadge(poll.endStatus)}</div><p class="s">Release towards the end of the meeting. Members tap “I am still in the meeting” (counted to the end of the meeting) or “I had to leave earlier” (you then enter roughly when they left).</p>
<div class="fin-actions">${poll.endStatus==='draft'?`<button class="p" onclick="ckRelease('${ev.id}','end')" ${poll.startStatus==='draft'?'disabled':''}>Release end poll now</button>`:poll.endStatus==='open'?`<button onclick="ckClose('${ev.id}','end')">Close end poll</button>`:''}</div><p class="s">${nLeave} of ${mem.length} members have answered.</p></section>
<section class="workspace-section"><div class="row"><h3 style="margin:0">3 · Attendance &amp; percentage</h3>${poll.finalized?'<span class="bd approved">Saved</span>':''}</div>
${S?`<label>Meeting ended at (EAT)<input id="ckEndHM" type="time" value="${esc(ckEndHM)}" oninput="ckEndHM=this.value;ckSyncStay();ckRecalc()"></label><p class="s">Meeting length: <b id="ckLen">—</b>. You may correct any member’s joined or left time below before saving; a member still present at the end poll is counted until the meeting-ended time. Times shown here are for you only; members never see them.</p>`:'<p class="s">Release the start poll to begin. The meeting length is counted from that time.</p>'}
<div class="scroll"><table class="cfo-table" id="ckTable"><thead><tr><th>#</th><th>Member</th><th>Joined (EAT)</th><th>Left (EAT)</th><th>Attended</th></tr></thead><tbody>${rows||'<tr><td colspan="5">No active members found.</td></tr>'}</tbody></table></div>
<div class="attendance-summary" id="ckSum" style="margin-top:10px"></div>
<div class="fin-actions" style="margin-top:10px"><button class="p" onclick="ckSave('${ev.id}')" ${S?'':'disabled'}>Save attendance &amp; percentage</button><button onclick="ckExport('${ev.id}')" ${S?'':'disabled'}>Export CSV</button></div><div id="ckAdm" class="msg"></div>
${sum?`<p class="s" style="margin-top:8px">Last saved: overall attendance <b>${sum.overallPct}%</b> · ${sum.presentCount} of ${sum.memberCount} members present · average time stayed by those present ${sum.avgPresentPct}%.</p>`:''}</section></div>`;
}
/* Runs after the page is drawn (render() calls it through the ckAfterRender hook in core.js, and the inputs call it on every change). */
function ckCollect(){
 const poll=ckPollOf(ckMeetingId),S=ckMs(poll&&poll.meetingStartAt);if(!S)return null;
 const day=ckDay(S),endEl=document.getElementById('ckEndHM'),endHM=endEl&&endEl.value?endEl.value:ckEndHM;ckEndHM=endHM||ckEndHM;
 const E=ckAt(day,ckEndHM,S);if(E!=null&&E<=S)return{S,E:null,rows:[]};
 const rows=[...document.querySelectorAll('#ckTable tbody tr[data-uid]')].map(r=>{
  const uid=r.dataset.uid,jv=r.querySelector('.ck-j').value,lv=r.querySelector('.ck-l').value,j=jv?ckAt(day,jv,S-6*36e5):null,l=lv?ckAt(day,lv,S):null;
  return{uid,jv,lv,j,l,pct:ckPct(S,E,j,l)};
 });
 return{S,E,day,rows};
}
function ckEditL(el){const r=el.closest('tr');if(r)r.dataset.stay='0';ckRecalc()}
function ckSyncStay(){document.querySelectorAll('#ckTable tr[data-stay="1"] .ck-l').forEach(i=>i.value=ckEndHM)}
function ckRecalc(){
 const c=ckCollect();if(!c)return;
 c.rows.forEach(r=>{const row=document.querySelector('#ckTable tr[data-uid="'+r.uid+'"]');ckEdits[r.uid]=row&&row.dataset.stay==='1'?{j:r.jv}:{j:r.jv,l:r.lv};const el=document.getElementById('ckp_'+r.uid);if(el)el.textContent=r.pct!=null?r.pct+'%':(r.jv&&!r.lv?'end time missing':'—')});
 const len=document.getElementById('ckLen');if(len)len.textContent=c.E?Math.round((c.E-c.S)/6e4)+' minutes':'set a meeting-ended time after the start';
 const n=c.rows.length,present=c.rows.filter(r=>r.j!=null),pcts=c.rows.map(r=>r.pct||0),withPct=present.filter(r=>r.pct!=null);
 const overall=n?Math.round(pcts.reduce((a,b)=>a+b,0)/n):0,avgP=withPct.length?Math.round(withPct.reduce((a,r)=>a+r.pct,0)/withPct.length):0;
 const s=document.getElementById('ckSum');if(s)s.innerHTML=`<span><b>${overall}%</b> overall meeting attendance</span><span><b>${present.length}</b> of ${n} members present</span><span><b>${avgP}%</b> average time stayed by those present</span>`;
}
async function ckSetup(id){try{const ev=events.find(e=>e.id===id);await db.collection('attendancePolls').doc(id).set({eventId:id,title:String(ev.title||'Meeting').slice(0,150),startStatus:'draft',endStatus:'draft',createdBy:U.uid,createdAt:TS()});}catch(e){note('ckAdm',e.code==='permission-denied'?'Permission denied. Publish the updated Firestore rules first.':(e.message||e))}}
async function ckRelease(id,which){
 try{
  const poll=ckPollOf(id),ev=events.find(e=>e.id===id),u={};
  if(which==='start'){
   const hm=$('ckStartHM').value;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(hm))throw new Error('Enter the time the meeting began.');
   u.startStatus='open';u.startReleasedAt=TS();u.meetingStartAt=firebase.firestore.Timestamp.fromDate(new Date(ckAt(ckDay(Date.now()),hm,Date.now()-12*36e5)));
  }else{u.endStatus='open';u.endReleasedAt=TS()}
  await db.collection('attendancePolls').doc(id).update(u);
  try{await notifyAllMembers('Meeting check-in: '+ev.title,which==='start'?'The start poll is open. Open your Overview and confirm you are in the meeting.':'The end poll is open. Open your Overview and answer the end poll.')}catch(e){console.warn('Notice not sent:',e)}
  note('ckAdm',(which==='start'?'Start':'End')+' poll released to every member portal.',1);
 }catch(e){note('ckAdm',e.code==='permission-denied'?'Permission denied. Publish the updated Firestore rules first.':(e.message||e))}
}
async function ckClose(id,which){try{await db.collection('attendancePolls').doc(id).update(which==='start'?{startStatus:'closed',startClosedAt:TS()}:{endStatus:'closed',endClosedAt:TS()})}catch(e){note('ckAdm',e.message||e)}}
function ckBuildRows(poll,ev){
 const c=ckCollect();if(!c||!c.E)throw new Error('Set a meeting-ended time that is after the time the meeting began.');
 const mem=ckActiveMembers(),by=Object.fromEntries(c.rows.map(r=>[r.uid,r])),title=ev.title||'Meeting',date=ckDay(c.S);
 const out=mem.map(m=>{
  const r=by[m.id]||{},hasJ=r.j!=null,excused=!hasJ&&attendanceStatusFor(m.id,ev.id,date)==='excused';
  const status=hasJ?'Present':excused?'Excused':'Absent',pct=hasJ?r.pct:0;
  const detail=(status+(hasJ&&pct!=null?' · '+pct+'% attended':'')+(hasJ?' · Joined '+r.jv+' EAT':'')+(hasJ&&r.lv?' · Left '+r.lv+' EAT':'')+' · Meeting: '+title).slice(0,300);
  return{uid:m.id,name:m.name||'Member',status,pct,j:r.j||null,l:r.l||null,detail};
 });
 return{c,date,out,title};
}
async function ckSave(id){
 if(ckBusy)return;
 try{
  const poll=ckPollOf(id),ev=events.find(e=>e.id===id),{c,date,out,title}=ckBuildRows(poll,ev);
  const missing=out.filter(r=>r.status==='Present'&&r.pct==null).length;
  if(!confirm('Save attendance for '+out.length+' members'+(missing?' ('+missing+' present without a left time will be saved without a percentage)':'')+'? Open polls will be closed.'))return;
  ckBusy=true;
  const existing=allA.filter(x=>x.type==='attendance'&&x.date===date&&x.meetingId===id),byUid=new Map(existing.map(x=>[x.uid,x]));
  for(let i=0;i<out.length;i+=200){const b=db.batch();out.slice(i,i+200).forEach(r=>{const old=byUid.get(r.uid);if(old)b.update(db.collection('entries').doc(old.id),{detail:r.detail,recordedBy:U.uid,recordedAt:TS()});else b.set(db.collection('entries').doc(),{uid:r.uid,type:'attendance',date,status:'approved',createdBy:U.uid,createdAt:TS(),meetingId:id,detail:r.detail,recordedBy:U.uid,recordedAt:TS()})});await b.commit()}
  const present=out.filter(r=>r.status==='Present'),withP=present.filter(r=>r.pct!=null),overall=out.length?Math.round(out.reduce((a,r)=>a+(r.pct||0),0)/out.length):0,avgP=withP.length?Math.round(withP.reduce((a,r)=>a+r.pct,0)/withP.length):0;
  const summary={eventId:id,title,date,meetingStartAt:firebase.firestore.Timestamp.fromDate(new Date(c.S)),meetingEndAt:firebase.firestore.Timestamp.fromDate(new Date(c.E)),durationMin:Math.round((c.E-c.S)/6e4),overallPct:overall,avgPresentPct:avgP,presentCount:present.length,memberCount:out.length,rows:out.map(r=>({uid:r.uid,name:r.name,status:r.status,pct:r.pct==null?null:r.pct,joinedAt:r.j,leftAt:r.l})),savedBy:U.uid,savedAt:TS()};
  await db.collection('attendanceSummaries').doc(id).set(summary);
  await db.collection('attendancePolls').doc(id).update({startStatus:'closed',endStatus:'closed',meetingEndAt:summary.meetingEndAt,finalized:true,finalizedAt:TS(),finalizedBy:U.uid});
  ckSummaries[id]={...summary};await refresh();render();note('ckAdm','Attendance and percentages saved to the attendance register.',1);
 }catch(e){note('ckAdm',e.code==='permission-denied'?'Permission denied. Publish the updated Firestore rules first.':(e.message||e))}finally{ckBusy=false}
}
function ckExport(id){
 try{const poll=ckPollOf(id),ev=events.find(e=>e.id===id),{out,title,date}=ckBuildRows(poll,ev);
  csv([['Meeting',title],['Date',date],[],['Member','Status','Joined (EAT)','Left (EAT)','Attended %'],...out.map(r=>[r.name,r.status,r.j?ckHM(r.j):'',r.l?ckHM(r.l):'',r.pct==null?'':r.pct])],'Ezervest_Meeting_Attendance_'+date+'.csv')}
 catch(e){note('ckAdm',e.message||e)}
}
