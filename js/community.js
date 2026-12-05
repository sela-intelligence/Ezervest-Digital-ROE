/* COMMUNITY: the "Member engagement" hub (route com).
   Four dashboards: Today (what needs you), Book club (next month's vote), Reflections (feed + composer), My activity (rings and badges).
   Uses the existing collections posts, votes, surveys, responses, polls, pollBallots, motions, ballots and events with the same stored fields as before:
   no change to firestore.rules or saved data. Uses the Voice (.vc) styles plus SECTION 36. */
let cmTab='today',cmFilter='all',cmFlash='',cmBusy=false,cmUid='',cmNoSave=false,cmD={bt:'',ba:'',rt:'',rb:''};
const cmCanVote=()=>!['auditor','admin'].includes(me.role),cmCanPost=()=>me.role!=='auditor';
const CM_IC={
 survey:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/></svg>',
 vote:'<svg viewBox="0 0 24 24"><path d="M4 14h16v6H4zM7 14l2-10 6 2-2 8M9 20v-3"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/></svg>',
 people:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14.3c1.8.8 3 2.7 3 5.7"/></svg>'};
const cmRow=(ic,k,title,sub,count,go)=>`<button type="button" class="cx-item cx-k${k}${count?'':' rest'}" onclick="${go}"><span class="cx-chip" aria-hidden="true">${CM_IC[ic]}</span><span><b>${title}</b><small>${sub}</small></span>${count?`<span class="cx-badge" aria-label="${count} waiting">${count}</span>`:'<span class="cx-go" aria-hidden="true">›</span>'}</button>`;
function cmSave(){
 if(!document.querySelector('.cm'))return;const g=id=>document.getElementById(id);
 if(g('sgt'))cmD.bt=g('sgt').value;if(g('sgb'))cmD.ba=g('sgb').value;if(g('rfa'))cmD.rt=g('rfa').value;if(g('rfb'))cmD.rb=g('rfb').value;
}
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('.cm'))cmSave()}));
function cmSet(t){cmTab=t;cmFilter='all';render();window.scrollTo(0,0)}
function cmFilt(f){cmFilter=f;render()}
function cmRing(p,val,lab,c){const r=26,L=2*Math.PI*r,d=Math.max(0,Math.min(1,p))*L;return `<div class="cm-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="bg"/><circle cx="32" cy="32" r="${r}" class="fg" style="stroke:${c};stroke-dasharray:${d.toFixed(1)} ${L.toFixed(1)}${d<=0?';stroke-opacity:0':''}"/></svg><b>${val}</b><span>${lab}</span></div>`}
function cmData(){
 const now=new Date(),mo=ym(new Date(now.getFullYear(),now.getMonth()+1,1)),A=mine.filter(e=>e.status==='approved'),canV=cmCanVote();
 const sg=posts.filter(p=>p.kind==='suggestion'&&p.month===mo),cnt=id=>votes.filter(v=>v.kind==='book'&&v.target===id).length,my=votes.find(v=>v.id===mo+'_'+U.uid);
 const rank=sg.map(p=>({p,n:cnt(p.id)})).sort((a,b)=>b.n-a.n),refl=posts.filter(p=>p.kind==='reflection');
 const sv=canV?svs.filter(s=>s.status==='open'&&!resp.some(r=>r.survey===s.id)).length:0;
 const pl=canV?polls.filter(p=>p.status==='open'&&!pollBallots.some(b=>b.id===p.id+'_'+U.uid)).length:0;
 const mt=canV?motions.filter(m=>m.status==='open'&&!ballots.some(b=>b.motion===m.id)).length:0;
 const ev=events.filter(e=>e.start&&e.start.toDate&&e.start.toDate()>now)[0];
 return{mo,my,rank,refl,sv,vt:pl+mt,ev,A,st:streak(A),bd:badges(A),myR:refl.filter(p=>p.uid===U.uid),canV};
}
function com(){
 if(cmUid!==U.uid){cmUid=U.uid;cmTab='today';cmFilter='all';cmFlash='';cmD={bt:'',ba:'',rt:'',rb:''}}else if(!cmNoSave)cmSave();
 cmNoSave=false;const D=cmData(),fl=cmFlash;cmFlash='';
 const need=D.sv+D.vt+(D.canV&&!D.my&&D.rank.length?1:0);
 const tabs=[['today','Today',need],['book','Book club',0],['refl','Reflections',0],['me','Activity',0]];
 return `<div class="vc cm cx"><div class="cx-hero"><h2>Community and shared learning</h2><p><span class="cx-dot${need?' n':''}" aria-hidden="true">${need||'✓'}</span>${need?`${vcPlural(need,'thing')} waiting for you today.`:'You are up to date.'}</p></div>
<nav class="cx-tabs" role="tablist" aria-label="Community sections">${tabs.map(t=>`<button type="button" role="tab" aria-selected="${cmTab===t[0]}" class="${cmTab===t[0]?'is-on':''}" onclick="cmSet('${t[0]}')">${t[1]}${t[2]?`<em>${t[2]}</em>`:''}</button>`).join('')}</nav>
<div role="tabpanel">${fl?`<div class="vc-flash" role="status">${esc(fl)}</div>`:''}${cmTab==='book'?cmBook(D):cmTab==='refl'?cmRefl(D):cmTab==='me'?cmMe(D):cmToday(D)}</div></div>`;
}
function cmToday(D){
 const rows=[],lead=D.rank[0],l=D.refl[0];
 if(D.canV){
  rows.push(cmRow('survey',1,'Surveys',D.sv?'Takes about a minute each':'Nothing waiting',D.sv,"goTab('voice')"));
  rows.push(cmRow('vote',2,'Votes and polls',D.vt?'Motions and polls need your vote':'Nothing open',D.vt,"goTab('vote')"));
 }
 rows.push(cmRow('book',3,'Next month’s book',D.my?'You have voted':D.canV&&D.rank.length?'Cast your vote':D.rank.length?'Votes so far':'Be first to suggest',0,"cmSet('book')"));
 const when=D.ev?D.ev.start.toDate():null,
 ev=`<div class="cx-card cx-when"><div class="cx-date" aria-hidden="true"><i>${when?when.toLocaleDateString('en-GB',{month:'short'}).toUpperCase():'NEXT'}</i><b>${when?when.getDate():'–'}</b></div><div><h3>${D.ev?esc(D.ev.title||'Next event'):'Nothing scheduled'}</h3><p>Events and meetings</p></div><button type="button" class="vc-btn ghost sm cx-cal" onclick="goTab('cal')">Calendar</button></div>`,
 book=lead?`<div class="cx-lead"><b>${esc(lead.p.title)}</b><span>${vcPlural(lead.n,'vote')}</span></div><p>${lead.n?'Leading suggestion for next month.':'Suggested for next month.'}</p><div class="vc-row">${D.canV?`<button type="button" class="vc-btn${D.my&&D.my.target===lead.p.id?'':' p'}" onclick="vb('${lead.p.id}','${D.mo}')">${D.my&&D.my.target===lead.p.id?'Your vote ✓':'Vote'}</button>`:''}<button type="button" class="vc-btn ghost" onclick="cmSet('book')">${cmCanPost()?'Suggest another':'See all suggestions'}</button></div><div id="cmvm" class="msg" role="status"></div>`
  :`<h3>No suggestions yet</h3><p>${cmCanPost()?'Pick what we read together next month.':'Members will suggest the next book here.'}</p>${cmCanPost()?`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmSet('book')">Suggest a book</button></div>`:''}`,
 refl=l?`${cmPost(l)}<div class="vc-row">${cmCanPost()?`<button type="button" class="vc-btn p" onclick="cmSet('refl')">Share a reflection</button>`:''}<button type="button" class="vc-btn ghost" onclick="cmSet('refl')">All reflections</button></div>`
  :`<h3>No reflections yet</h3><p>${cmCanPost()?'Share what you are learning and help others learn too.':'Members will share what they are learning here.'}</p><div class="vc-row">${cmCanPost()?`<button type="button" class="vc-btn p" onclick="cmSet('refl')">Share a reflection</button>`:''}<button type="button" class="vc-btn ghost" onclick="cmSet('refl')">All reflections</button></div>`;
 return `<h3 class="cx-sec first">Needs your attention</h3><div class="cx-card cx-list">${rows.join('')}</div>
<h3 class="cx-sec">Coming up</h3>${ev}
<h3 class="cx-sec">Book club</h3><div class="cx-card cx-pad">${book}</div>
<h3 class="cx-sec">Latest reflection</h3><div class="cx-card cx-pad">${refl}</div>
<h3 class="cx-sec">Members</h3><div class="cx-card cx-list">${cmRow('people',4,'Member directory','Find and meet fellow members',0,"goTab('ppl')")}</div>`;
}
function cmBook(D){
 const top=D.rank[0]?D.rank[0].n:0,mx=Math.max(1,top),lab=new Date(Number(D.mo.slice(0,4)),Number(D.mo.slice(5,7))-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 const list=D.rank.length?D.rank.map((x,i)=>{const mine=D.my&&D.my.target===x.p.id;return `<article class="vc-item cm-bk${mine?' is-mine':''}"><div class="vc-ih"><span class="cm-pos">${i+1}</span><div class="vc-who"><b>${esc(x.p.title)}</b><span>${esc(x.p.body||'')}${x.p.body?' · ':''}suggested by ${esc(x.p.name)}</span></div>${i===0&&x.n?'<span class="vc-chip is-ok">Leading</span>':''}</div><div class="vc-prog" aria-hidden="true"><i style="width:${Math.round(x.n*100/mx)}%"></i></div><div class="vc-row"><span class="vc-count">${vcPlural(x.n,'vote')}</span><span class="vc-gap"></span>${D.canV?`<button type="button" class="vc-btn${mine?'':' ghost'} sm" onclick="vb('${x.p.id}','${D.mo}')">${mine?'Your vote ✓':'Vote'}</button>`:''}</div></article>`}).join(''):'<p class="vc-empty">No suggestions for next month yet. Suggest a book below.</p>';
 const form=cmCanPost()?`<section class="vc-card"><h3>Suggest a book</h3><label for="sgt">Book title</label><input id="sgt" maxlength="150" value="${esc(cmD.bt)}"><label for="sgb">Author and why (optional)</label><input id="sgb" maxlength="150" value="${esc(cmD.ba)}"><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="sugg('${D.mo}')">Suggest this book</button></div><div id="cmbm" class="msg" role="status"></div></section>`:'';
 return `<div class="cm-head b"><span>BOOK CLUB</span><b>${esc(lab)}</b><small>${D.canV?'Vote for one book. You can change your vote until the month ends.':'Members vote for the next book.'}</small></div><div id="cmvm" class="msg" role="status"></div>${list}${form}`;
}
function cmPost(p){return `<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc((p.name||'?').trim()[0].toUpperCase())}</span><div class="vc-who"><b>${esc(p.name)}</b><span>${when(p)}</span></div><span class="vc-chip is-anon">${esc(p.title)}</span></div><p class="vc-text">${esc(p.body)}</p></article>`}
function cmRefl(D){
 const all=D.refl,show=(cmFilter==='mine'?D.myR:all).slice(0,30);
 const form=cmCanPost()?`<section class="vc-card"><h3>Share your reflection</h3><p class="vc-help">Key lessons from what you read and how you will apply them.</p><label for="rfa">Book title</label><input id="rfa" maxlength="150" value="${esc(cmD.rt)}"><label for="rfb">Your reflection</label><textarea id="rfb" rows="4" maxlength="1500" oninput="vcCount('rfb','rfc',1500)">${esc(cmD.rb)}</textarea><div class="vc-row"><span id="rfc" class="vc-count">${cmD.rb.length} / 1500</span><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="refl()">Share with members</button></div><div id="cm" class="msg" role="status"></div></section>`:'';
 return `<div class="cm-head r"><span>REFLECTIONS</span><b>${all.length}</b><small>shared by members so far</small></div>${form}<div class="vc-chips" role="group" aria-label="Filter reflections"><button type="button" aria-pressed="${cmFilter==='all'}" onclick="cmFilt('all')">All<em>${all.length}</em></button>${cmCanPost()?`<button type="button" aria-pressed="${cmFilter==='mine'}" onclick="cmFilt('mine')">Mine<em>${D.myR.length}</em></button>`:''}</div>${show.length?show.map(cmPost).join(''):`<p class="vc-empty">${cmFilter==='mine'?'You have not shared a reflection yet.':'No reflections yet.'}</p>`}`;
}
function cmMe(D){
 const nSv=svs.length,aSv=resp.filter(r=>r.uid===U.uid).length,vt=ballots.length+pollBallots.filter(b=>b.uid===U.uid).length;
 return `<div class="cm-head m"><span>MY ACTIVITY</span><b>${D.bd.length} badge${D.bd.length===1?'':'s'}</b><small>earned from reading, saving and attendance</small></div>
<div class="cm-rings">${cmRing(D.st/12,D.st,'Reading streak (months)','#C89021')}${cmRing(D.myR.length/12,D.myR.length,'Reflections shared','#0D3990')}${cmRing(nSv?aSv/nSv:0,aSv+'/'+nSv,'Surveys answered','#2e9a5b')}${cmRing(motions.length?Math.min(1,ballots.length/motions.length):0,vt,'Votes cast','#7a4fd0')}</div>
<h3 class="vc-sec">Badges <span>${D.bd.length}</span></h3>${D.bd.length?`<div class="cm-badges">${D.bd.map(b=>`<div><span aria-hidden="true">${b[0]}</span><b>${esc(b[1])}</b></div>`).join('')}</div>`:'<p class="vc-empty">No badges yet. Record a month of reading, save regularly or attend meetings to earn them.</p>'}`;
}
async function sugg(mo){
 if(cmBusy)return;cmSave();
 try{const t=cmD.bt.trim();if(!t)throw'Enter a book title.';cmBusy=true;
  await db.collection('posts').add({kind:'suggestion',title:t.slice(0,150),body:cmD.ba.trim().slice(0,1500),month:mo,uid:U.uid,name:me.name,createdAt:TS()});
  cmD.bt='';cmD.ba='';cmNoSave=true;cmFlash='Book suggested. Members can vote for it now.';await refresh();render()}
 catch(e){note('cmbm',e)}finally{cmBusy=false}
}
async function refl(){
 if(cmBusy)return;cmSave();
 try{const t=cmD.rt.trim(),b=cmD.rb.trim();if(!t||!b)throw'Enter the book and your reflection.';cmBusy=true;
  await db.collection('posts').add({kind:'reflection',title:t.slice(0,150),body:b.slice(0,1500),month:ym(new Date()),uid:U.uid,name:me.name,createdAt:TS()});
  cmD.rt='';cmD.rb='';cmNoSave=true;cmFlash='Reflection shared with members.';await refresh();render()}
 catch(e){note('cm',e)}finally{cmBusy=false}
}
async function vb(target,mo){
 if(cmBusy)return;const id=mo+'_'+U.uid,r=db.collection('votes').doc(id);
 try{cmBusy=true;if(votes.find(v=>v.id===id))await r.update({target,createdAt:TS()});else await r.set({kind:'book',key:mo,target,choice:'yes',uid:U.uid,createdAt:TS()});cmFlash='Vote saved.';await refresh();render()}
 catch(e){note('cmvm',e)}finally{cmBusy=false}
}
