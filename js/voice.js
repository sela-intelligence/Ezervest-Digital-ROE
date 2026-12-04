/* VOICE: the "Suggestions & surveys" page (menu item Voice).
   Members: send suggestions, read replies, answer surveys.
   Secretary and Administrator: reply to suggestions, publish and close surveys, read results.
   Auditor: read only.
   Uses the existing collections suggestions, surveys and responses exactly as before:
   no change to firestore.rules, saved data, or the stored survey format ("Question | Option A, Option B"). */
let vcView='',vcFilter='all',vcReply='',vcCloseId='',vcBuild=false,vcFlash='',vcBusy=false,vcTitle='',vcQ=[{t:'',c:false,o:''}],vcD={sg:'',sa:false,rep:{},ans:{}},vcUid='',vcNoSave=false;
const vcMs=x=>x&&x.createdAt&&x.createdAt.toMillis?x.createdAt.toMillis():0;
const vcDate=t=>t&&t.toDate?t.toDate().toLocaleDateString('en-GB'):'';
const vcPlural=(n,w)=>n+' '+w+(n===1?'':'s');
const vcBase=()=>Object.values(typeof members!=='undefined'&&members?members:{}).filter(m=>m.status==='active'&&!['auditor','secretary','admin'].includes(m.role)).length;
/* Drafts: what the person has typed or picked is kept in vcD, so tapping a tab, filter or Reply never wipes it */
function vcSave(){
 if(!document.querySelector('.vc'))return;const g=id=>document.getElementById(id);
 if(g('sg'))vcD.sg=g('sg').value;if(g('sa'))vcD.sa=g('sa').checked;
 document.querySelectorAll('.vc textarea[id^="vcr_"]').forEach(e=>{vcD.rep[e.id.slice(4)]=e.value});
 document.querySelectorAll('.vc [id^="a_"]').forEach(e=>{vcD.ans[e.id]=e.value});
}
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('.vc'))vcSave()}));
const vcAns=(id,i)=>vcD.ans['a_'+id+'_'+i]||'';
const vcMins=qs=>Math.max(1,Math.ceil(qs.reduce((t,q)=>t+(q.o.length?10:30),0)/60));

function vcData(){
 const off=['secretary','admin'].includes(me.role),see=off||me.role==='auditor',R={off,see,canSend:me.role!=='auditor'};
 const mineR=resp.filter(r=>r.uid===U.uid),done=new Set(mineR.map(r=>r.survey));
 const list=[...svs].sort((a,b)=>vcMs(b)-vcMs(a)),open=list.filter(s=>s.status==='open');
 const sg=sugs.filter(x=>see||x.uid===U.uid).sort((a,b)=>vcMs(b)-vcMs(a));
 return{R,mineR,done,list,open,sg,waiting:see?[]:open.filter(s=>!done.has(s.id)),needReply:sg.filter(x=>!x.anon&&!x.reply)};
}

function voice(){
 if(vcUid!==U.uid){vcUid=U.uid;vcView='';vcFilter='all';vcReply='';vcCloseId='';vcBuild=false;vcFlash='';vcTitle='';vcQ=[{t:'',c:false,o:''}];vcD={sg:'',sa:false,rep:{},ans:{}}}else if(!vcNoSave)vcSave();
 vcNoSave=false;
 const D=vcData(),{R,sg,waiting,needReply,open,list}=D;
 if(!vcView)vcView=R.see?(needReply.length?'suggest':'surveys'):(waiting.length||list.length?'surveys':'suggest');
 const fl=vcFlash;vcFlash='';
 const m=R.see?[[needReply.length,R.off?'Awaiting your reply':'Awaiting reply'],[open.length,'Open surveys'],[resp.length,'Survey responses']]
  :[[waiting.length,'Surveys waiting'],[sg.length,'Suggestions sent'],[sg.filter(x=>x.reply).length,'Replies received']];
 const cta=!R.see&&waiting.length&&vcView!=='surveys'?`<button type="button" class="vc-cta" onclick="vcSet('surveys')">${vcPlural(waiting.length,'survey')} waiting for you<i aria-hidden="true">›</i></button>`:'';
 const tabs=[['surveys','Surveys',R.see?0:waiting.length],['suggest','Suggestion box',R.off?needReply.length:0]];
 return `<div class="vc"><div class="institution-hero"><span class="eyebrow">MEMBER VOICE</span><h2>Suggestions & surveys</h2><p>Tell the leadership what you think and have a say through short member surveys.</p>${cta}<div class="institution-metrics">${m.map(x=>`<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div></div>
<nav class="vc-tabs" role="tablist" aria-label="Voice sections">${tabs.map(t=>`<button type="button" role="tab" aria-selected="${vcView===t[0]}" class="${vcView===t[0]?'is-on':''}" onclick="vcSet('${t[0]}')">${t[1]}${t[2]?`<em>${t[2]}</em>`:''}</button>`).join('')}</nav>
<div role="tabpanel">${fl?`<div class="vc-flash" role="status">${esc(fl)}</div>`:''}${vcView==='suggest'?vcSuggest(D):vcSurveys(D)}</div></div>`;
}
function vcSet(v){vcView=v;vcFilter='all';vcReply='';vcCloseId='';render()}
function vcFilt(f){vcFilter=f;vcReply='';render()}
function vcCount(i,o,max){const a=$(i),b=$(o);if(a&&b)b.textContent=a.value.length+' / '+max}

/* ---------- Suggestion box ---------- */
function vcSuggest(D){
 const {R,sg,needReply}=D;
 const flt=[['all','All',sg.length],['wait',R.off?'Needs reply':'Awaiting reply',needReply.length],['ans','Answered',sg.filter(x=>x.reply).length]].concat(R.see?[['anon','Anonymous',sg.filter(x=>x.anon).length]]:[]);
 const show=sg.filter(x=>vcFilter==='wait'?!x.anon&&!x.reply:vcFilter==='ans'?!!x.reply:vcFilter==='anon'?!!x.anon:true);
 const empty={all:R.see?'No suggestions have been received yet.':'You have not sent a suggestion yet. Write one above and any reply will appear here.',wait:R.see?'Nothing needs a reply right now.':'Nothing is waiting for a reply.',ans:'No answered suggestions yet.',anon:'No anonymous suggestions.'}[vcFilter]||'';
 const compose=R.canSend?`<section class="vc-card vc-compose"><h3>Share a suggestion</h3><p class="vc-help">Ideas, concerns and compliments are all welcome. Ezervest officers can read what you send.</p>
<label for="sg">Your suggestion</label><textarea id="sg" rows="4" maxlength="800" placeholder="What would you like to see improved or continued?" oninput="vcCount('sg','vc-cnt',800)">${esc(vcD.sg)}</textarea>
<label class="vc-anon"><input id="sa" type="checkbox"${vcD.sa?' checked':''}><span><b>Send anonymously</b><small>Your name is not saved with it. It cannot be answered personally and will not appear in your list afterwards.</small></span></label>
<div class="vc-row"><span id="vc-cnt" class="vc-count">${vcD.sg.length} / 800</span><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="sendSug()">Send suggestion</button></div><div id="sgm" class="msg" role="status"></div></section>`:'';
 return compose+`<section class="vc-list"><div class="vc-sech"><h3>${R.see?'Suggestions received':'Your suggestions'}</h3></div>
<div class="vc-chips" role="group" aria-label="Filter suggestions">${flt.map(f=>`<button type="button" aria-pressed="${vcFilter===f[0]}" onclick="vcFilt('${f[0]}')">${f[1]}<em>${f[2]}</em></button>`).join('')}</div>
${show.length?show.map(x=>vcItem(x,R)).join(''):`<p class="vc-empty">${empty}</p>`}</section>`;
}
function vcItem(x,R){
 const anon=!!x.anon,ans=!!x.reply,nm=anon?'Anonymous':(x.name||'Member');
 const chip=ans?['is-ok','Answered']:anon?['is-anon','Anonymous']:['is-wait','Awaiting reply'];
 const reply=ans?`<div class="vc-reply"><b>Reply from Ezervest${x.repliedAt?` · ${vcDate(x.repliedAt)}`:''}</b><p>${esc(x.reply)}</p></div>`:'';
 const form=!R.off||anon||ans?'':vcReply===x.id
  ?`<div class="vc-rform"><label for="vcr_${x.id}">Your reply to ${esc(nm)}</label><textarea id="vcr_${x.id}" rows="3" maxlength="500" oninput="vcCount('vcr_${x.id}','vcrc_${x.id}',500)">${esc(vcD.rep[x.id]||'')}</textarea><div class="vc-row"><span id="vcrc_${x.id}" class="vc-count">${(vcD.rep[x.id]||'').length} / 500</span><span class="vc-gap"></span><button type="button" class="vc-btn ghost" onclick="vcReply='';delete vcD.rep['${x.id}'];render()">Cancel</button><button type="button" class="vc-btn" onclick="sendReply('${x.id}')">Send reply</button></div><div id="vcrm_${x.id}" class="msg" role="status"></div></div>`
  :`<button type="button" class="vc-btn ghost sm" onclick="replySug('${x.id}')">Reply</button>`;
 return `<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc((nm.trim()[0]||'?').toUpperCase())}</span><div class="vc-who"><b>${esc(nm)}</b><span>${when(x)}</span></div><span class="vc-chip ${chip[0]}">${chip[1]}</span></div><p class="vc-text">${esc(x.text)}</p>${reply}${form}</article>`;
}
async function sendSug(){
 if(vcBusy)return;
 try{const t=$('sg').value.trim(),an=$('sa').checked;if(t.length<3)throw'Write your suggestion first.';
  vcBusy=true;await db.collection('suggestions').add({uid:an?'':U.uid,name:an?'Anonymous':me.name,text:t.slice(0,800),anon:an,createdAt:TS()});
  vcD.sg='';vcD.sa=false;vcNoSave=true;vcFlash=an?'Suggestion sent anonymously. Thank you.':'Suggestion sent. Any reply will appear in your list.';await refresh();render()}
 catch(e){note('sgm',e)}finally{vcBusy=false}
}
function replySug(id){vcReply=id;render();setTimeout(()=>{const t=$('vcr_'+id);if(t)t.focus()},0)}
async function sendReply(id){
 if(vcBusy)return;const t=($('vcr_'+id).value||'').trim();if(t.length<2)return note('vcrm_'+id,'Write your reply first.');
 try{vcBusy=true;await db.collection('suggestions').doc(id).update({reply:t.slice(0,500),repliedAt:TS()});vcReply='';delete vcD.rep[id];vcNoSave=true;vcFlash='Reply sent.';await refresh();render()}
 catch(e){note('vcrm_'+id,e)}finally{vcBusy=false}
}

/* ---------- Surveys ---------- */
function vcSurveys(D){
 const {R,list,waiting,done,mineR}=D;
 const head=R.off?`<div class="vc-sech"><h3>Surveys</h3><button type="button" class="vc-btn${vcBuild?' ghost':''} sm" onclick="vcBuild=!vcBuild;render()">${vcBuild?'Cancel':'New survey'}</button></div>`:'';
 const build=R.off&&vcBuild?vcBuilder():'';
 if(!list.length)return head+build+`<p class="vc-empty">${R.off?'No surveys yet. Use New survey to ask members a question.':'No surveys yet. When the leadership publishes one it will appear here.'}</p>`;
 if(R.see){
  const op=list.filter(s=>s.status==='open'),cl=list.filter(s=>s.status!=='open');
  return head+build+(op.length?`<h3 class="vc-sec">Open <span>${op.length}</span></h3>${op.map(s=>vcResultCard(s,R)).join('')}`:'')+(cl.length?`<h3 class="vc-sec">Closed <span>${cl.length}</span></h3>${cl.map(s=>vcResultCard(s,R)).join('')}`:'');
 }
 const sub=list.filter(s=>done.has(s.id)),miss=list.filter(s=>s.status!=='open'&&!done.has(s.id));
 return (waiting.length?`<h3 class="vc-sec">Waiting for you <span>${waiting.length}</span></h3>${waiting.map(vcForm).join('')}`:`<div class="vc-clear"><b>You are up to date.</b><span>There are no surveys waiting for you.</span></div>`)
  +(sub.length?`<h3 class="vc-sec">Submitted <span>${sub.length}</span></h3>${sub.map(s=>{const r=mineR.find(x=>x.survey===s.id);return `<article class="vc-card vc-sv is-done"><div class="vc-svh"><div><h3>${esc(s.title)}</h3><p class="vc-meta">Submitted${r?' on '+when(r):''} · answers are final</p></div><span class="vc-chip is-ok">Submitted</span></div></article>`}).join('')}`:'')
  +(miss.length?`<h3 class="vc-sec">Closed <span>${miss.length}</span></h3>${miss.map(s=>`<article class="vc-card vc-sv is-closed"><div class="vc-svh"><div><h3>${esc(s.title)}</h3><p class="vc-meta">Closed without your response</p></div><span class="vc-chip is-anon">Closed</span></div></article>`).join('')}`:'');
}
function vcForm(s){
 const qs=(s.questions||[]).map(pq),n=qs.length,k=qs.filter((q,i)=>vcAns(s.id,i).trim()).length;
 return `<article class="vc-card vc-sv" id="vcs_${s.id}"><div class="vc-svh"><div><h3>${esc(s.title)}</h3><p class="vc-meta">${vcPlural(n,'question')} · about ${vcMins(qs)} min · answers are final and visible to Ezervest officers</p></div><span class="vc-chip is-wait">Waiting</span></div>
<div class="vc-prog" aria-hidden="true"><i id="vcpb_${s.id}" style="width:${Math.round(k*100/(n||1))}%"></i></div><p class="vc-progt" id="vcp_${s.id}" aria-live="polite">${k} of ${n} answered</p>
${qs.map((q,i)=>`<fieldset class="vc-q" id="vcq_${s.id}_${i}"><legend><span class="vc-qn">${i+1}</span>${esc(q.t)}</legend>${q.o.length
  ?`<div class="vc-opts" role="radiogroup" aria-label="${esc(q.t)}">${q.o.map(o=>`<button type="button" role="radio" aria-checked="${vcAns(s.id,i)===o}" class="vc-opt" data-v="${esc(o)}" onclick="vcPick('${s.id}',${i},this)">${esc(o)}</button>`).join('')}</div><input type="hidden" id="a_${s.id}_${i}" value="${esc(vcAns(s.id,i))}">`
  :`<input id="a_${s.id}_${i}" maxlength="500" autocomplete="off" aria-label="${esc(q.t)}" placeholder="Type your answer" value="${esc(vcAns(s.id,i))}" oninput="vcProg('${s.id}')">`}</fieldset>`).join('')}
<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn" id="vcb_${s.id}" onclick="subSv('${s.id}')">Submit answers</button></div><div id="vcm_${s.id}" class="msg" role="status"></div></article>`;
}
function vcPick(id,i,btn){
 btn.parentNode.querySelectorAll('.vc-opt').forEach(b=>b.setAttribute('aria-checked',b===btn?'true':'false'));
 $('a_'+id+'_'+i).value=btn.dataset.v;vcProg(id);vcSave();
}
function vcProg(id){
 const s=svs.find(x=>x.id===id);if(!s)return;const n=(s.questions||[]).length;let k=0;
 for(let i=0;i<n;i++){const e=$('a_'+id+'_'+i);if(e&&e.value.trim()){k++;const q=$('vcq_'+id+'_'+i);if(q)q.classList.remove('is-missing')}}
 $('vcp_'+id).textContent=k+' of '+n+' answered';const mm=$('vcm_'+id);if(mm){mm.textContent='';mm.className='msg'}$('vcpb_'+id).style.width=Math.round(k*100/(n||1))+'%';
}
async function subSv(id){
 if(vcBusy)return;const s=svs.find(x=>x.id===id);if(!s)return;
 const n=(s.questions||[]).length,a=[];let miss=-1;
 for(let i=0;i<n;i++){const v=($('a_'+id+'_'+i).value||'').trim().slice(0,500);a.push(v);if(!v&&miss<0)miss=i}
 if(miss>=0){
  a.forEach((v,i)=>$('vcq_'+id+'_'+i).classList.toggle('is-missing',!v));
  note('vcm_'+id,'Answer every question before submitting. Question '+(miss+1)+' is still empty.');
  $('vcq_'+id+'_'+miss).scrollIntoView({block:'center'});return;
 }
 const btn=$('vcb_'+id);
 try{vcBusy=true;if(btn){btn.disabled=true;btn.textContent='Submitting…'}
  await db.collection('responses').doc(id+'_'+U.uid).set({survey:id,uid:U.uid,answers:a,createdAt:TS()});
  Object.keys(vcD.ans).filter(k=>k.startsWith('a_'+id+'_')).forEach(k=>delete vcD.ans[k]);vcNoSave=true;vcFlash='Thank you. Your answers to “'+s.title+'” were submitted.';await refresh();render()}
 catch(e){note('vcm_'+id,e);if(btn){btn.disabled=false;btn.textContent='Submit answers'}}
 finally{vcBusy=false}
}

/* Results (Secretary, Administrator, Auditor) */
function vcResultCard(s,R){
 const rs=resp.filter(r=>r.survey===s.id),qs=(s.questions||[]).map(pq),base=vcBase(),open=s.status==='open';
 const rate=base?Math.min(100,Math.round(rs.length*100/base)):0;
 const body=qs.map((q,i)=>{
  const ans=rs.map(r=>(r.answers||[])[i]).filter(Boolean);
  const res=q.o.length
   ?`<ul class="vc-res">${q.o.map(o=>{const c=ans.filter(a=>a===o).length,p=rs.length?Math.round(c*100/rs.length):0;return `<li><span class="vc-res-l">${esc(o)}</span><span class="vc-res-n">${c}${rs.length?' · '+p+'%':''}</span><div class="vc-bar"><i style="width:${p}%"></i></div></li>`}).join('')}</ul>`
   :ans.length?`<details class="vc-det"><summary>View ${vcPlural(ans.length,'answer')}</summary><ul>${ans.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></details>`:`<p class="vc-meta">No answers yet.</p>`;
  return `<div class="vc-rq"><p class="vc-rqt"><span class="vc-qn">${i+1}</span>${esc(q.t)}</p>${res}</div>`}).join('');
 const close=R.off&&open?(vcCloseId===s.id
  ?`<div class="vc-confirm" role="alert"><span>Close this survey? Members will no longer be able to respond.</span><div class="vc-row"><button type="button" class="vc-btn ghost sm" onclick="vcCloseId='';render()">Keep open</button><button type="button" class="vc-btn danger sm" onclick="closeSv('${s.id}')">Close survey</button></div><div id="vcsm_${s.id}" class="msg" role="status"></div></div>`
  :`<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ghost sm" onclick="vcCloseId='${s.id}';render()">Close survey</button></div>`):'';
 return `<article class="vc-card vc-sv ${open?'':'is-closed'}"><div class="vc-svh"><div><h3>${esc(s.title)}</h3><p class="vc-meta">${vcPlural(qs.length,'question')} · ${when(s)}</p></div><span class="vc-chip ${open?'is-wait':'is-anon'}">${open?'Open':'Closed'}</span></div>
<div class="vc-rate"><b>${rs.length}</b><span>${rs.length===1?'response':'responses'}${base?` from ${base} active members (${rate}%)`:''}</span></div>${base?`<div class="vc-prog" aria-hidden="true"><i style="width:${rate}%"></i></div>`:''}${body}${close}</article>`;
}
async function closeSv(id){
 if(vcBusy)return;
 try{vcBusy=true;await db.collection('surveys').doc(id).update({status:'closed'});vcCloseId='';vcFlash='Survey closed.';await refresh();render()}
 catch(e){note('vcsm_'+id,e)}finally{vcBusy=false}
}

/* Survey builder (Secretary, Administrator) */
function vcSync(){const t=$('st1');if(t)vcTitle=t.value;vcQ=vcQ.map((q,i)=>({t:$('vq_'+i)?$('vq_'+i).value:q.t,c:q.c,o:$('vo_'+i)?$('vo_'+i).value:q.o}))}
function vcAddQ(){vcSync();if(vcQ.length<10)vcQ.push({t:'',c:false,o:''});render();setTimeout(()=>{const e=$('vq_'+(vcQ.length-1));if(e)e.focus()},0)}
function vcDelQ(i){vcSync();if(vcQ.length>1)vcQ.splice(i,1);render()}
function vcQType(i,c){vcSync();vcQ[i].c=c;render();setTimeout(()=>{const e=$(c?'vo_'+i:'vq_'+i);if(e)e.focus()},0)}
function vcBuilder(){
 return `<section class="vc-card vc-build"><h3>New survey</h3><p class="vc-help">Members see it under Surveys as soon as you publish. Answers are final and visible to officers.</p>
<label for="st1">Survey title</label><input id="st1" maxlength="150" placeholder="e.g. Preferred time for member meetings" value="${esc(vcTitle)}">
${vcQ.map((q,i)=>`<div class="vc-qrow"><div class="vc-qrow-h"><b>Question ${i+1}</b>${vcQ.length>1?`<button type="button" class="vc-link" onclick="vcDelQ(${i})" aria-label="Remove question ${i+1}">Remove</button>`:''}</div>
<input id="vq_${i}" maxlength="200" aria-label="Question ${i+1} text" placeholder="Type the question" value="${esc(q.t)}">
<div class="vc-type" role="group" aria-label="Answer type for question ${i+1}"><button type="button" aria-pressed="${!q.c}" onclick="vcQType(${i},false)">Short answer</button><button type="button" aria-pressed="${q.c}" onclick="vcQType(${i},true)">Multiple choice</button></div>
${q.c?`<input id="vo_${i}" maxlength="300" aria-label="Options for question ${i+1}" placeholder="Options separated by commas, e.g. Yes, No, Not sure" value="${esc(q.o)}">`:''}</div>`).join('')}
<div class="vc-row"><button type="button" class="vc-btn ghost sm" onclick="vcAddQ()" ${vcQ.length>=10?'disabled':''}>Add question</button><span class="vc-count">${vcQ.length} of 10</span><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="newSv()">Publish survey</button></div><div id="vcbm" class="msg" role="status"></div></section>`;
}
async function newSv(){
 if(vcBusy)return;vcSync();const title=vcTitle.trim(),bad=x=>note('vcbm',x);
 if(!title)return bad('Give the survey a title.');
 const out=[];
 for(let i=0;i<vcQ.length;i++){
  const q=vcQ[i],t=q.t.replace(/\|/g,'/').trim();
  if(!t)return bad('Question '+(i+1)+' needs text.');
  if(q.c){const o=[...new Set(q.o.split(',').map(x=>x.replace(/\|/g,'/').trim()).filter(Boolean))];
   if(o.length<2)return bad('Question '+(i+1)+' needs at least two options, separated by commas.');out.push(t+' | '+o.join(', '))}
  else out.push(t);
 }
 try{vcBusy=true;await db.collection('surveys').add({title:title.slice(0,150),questions:out,status:'open',createdBy:U.uid,createdAt:TS()});
  vcTitle='';vcQ=[{t:'',c:false,o:''}];vcBuild=false;vcFlash='Survey published. Members can answer it now.';await refresh();render()}
 catch(e){bad(e)}finally{vcBusy=false}
}
