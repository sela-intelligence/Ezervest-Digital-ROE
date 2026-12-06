/* COMMUNITY: the "Member engagement" hub (route com).
   Four dashboards: Today (what needs you), Book club (next month's vote), Reflections (feed + composer), My activity (rings and badges).
   Uses the existing collections posts, votes, surveys, responses, polls, pollBallots, motions, ballots and events with the same stored fields as before:
   no change to firestore.rules or saved data. Uses the Voice (.vc) styles plus SECTION 36. */
let roster=[],cmRegd='',reacts=[],circles=[],circMem=[],circPosts=[],msgs=[];
let cmTab='home',cmFilter='all',cmFlash='',cmBusy=false,cmUid='',cmNoSave=false,cmD={bt:'',ba:'',rt:'',rb:'',x:{}},cmOpen='',cmReply='',cmCircle='',cmCNew=false,cmThread='',cmNew=false,cmCmp='',cmPq='',cmJi=-1,cmJc='';
const cmCanVote=()=>!['auditor','admin'].includes(me.role),cmCanPost=()=>me.role!=='auditor',cmCanSocial=()=>!['auditor','admin'].includes(me.role);
const CM_IC={
 survey:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h4"/></svg>',
 vote:'<svg viewBox="0 0 24 24"><path d="M4 14h16v6H4zM7 14l2-10 6 2-2 8M9 20v-3"/></svg>',
 book:'<svg viewBox="0 0 24 24"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/></svg>',
 msg:'<svg viewBox="0 0 24 24"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/></svg>',
 people:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14.3c1.8.8 3 2.7 3 5.7"/></svg>'};
const cmRow=(ic,k,title,sub,count,go)=>`<button type="button" class="cx-item cx-k${k}${count?'':' rest'}" onclick="${go}"><span class="cx-chip" aria-hidden="true">${CM_IC[ic]}</span><span><b>${title}</b><small>${sub}</small></span>${count?`<span class="cx-badge" aria-label="${count} waiting">${count}</span>`:'<span class="cx-go" aria-hidden="true">›</span>'}</button>`;
function cmSave(){
 if(!document.querySelector('.cm'))return;const g=id=>document.getElementById(id);
 if(g('sgt'))cmD.bt=g('sgt').value;if(g('sgb'))cmD.ba=g('sgb').value;if(g('rfa'))cmD.rt=g('rfa').value;if(g('rfb'))cmD.rb=g('rfb').value;
 document.querySelectorAll('.cm [data-d]').forEach(e=>{cmD.x[e.id]=e.value});
}
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('.cm'))cmSave()}));
function cmSet(t){if(t==='refl'&&cmTab!=='refl'){cmFreshSince=cmSg('refl');cmMarkRefl()}cmTab=t;cmCmp='';cmFilter='all';cmThread='';cmNew=false;cmCircle='';cmCNew=false;render();jumpTop()}
/* Community navigation v3: a dashboard home (cmHome) of tiles; every tile opens its own page (cmSet) with a back button (cmBar).
   Page ids are unchanged: today, book, refl, circ, msg, jr, me. Directory opens the existing ppl page. */
const CM_SVG=p=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CM_TI={
 today:CM_SVG('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
 book:CM_SVG('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>'),
 refl:CM_SVG('<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z"/><path d="M8 9h8M8 12h5"/>'),
 circ:CM_SVG('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14.3c1.8.8 3 2.7 3 5.7"/>'),
 msg:CM_SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/>'),
 me:CM_SVG('<path d="M3.5 17l6-6 4 4 7-8"/><path d="M15.5 7h5v5"/>'),
 twin:CM_SVG('<path d="M12 21v-8"/><path d="M12 13c0-4 2.6-6.5 7-6.5 0 4-2.6 6.5-7 6.5z"/><path d="M12 15c0-3-2-5-5.5-5 0 3 2 5 5.5 5z"/>'),

 biz:CM_SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.7V16h5.4v-.5c0-.6.3-1.2.9-1.7A6 6 0 0 0 12 3z"/>'),
 dir:CM_SVG('<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>')
},CM_LABEL={home:'Community',today:'Today',book:'Book club',refl:'Reflections',circ:'Study circles',msg:'Messages',me:'My activity',biz:'Business proposal'};
function cmBack(){
 if(cmTab==='circ'&&cmCircle){cmCircle='';cmRe();jumpTop();return}
 if(cmTab==='msg'&&cmThread){cmThread='';cmRe();jumpTop();return}
 cmSet('home');
}
const cmBar=()=>`<button type="button" class="cx-back" onclick="cmBack()" aria-label="Back to ${cmTab==='circ'&&cmCircle?'study circles':cmTab==='msg'&&cmThread?'messages':'Community home'}"><span aria-hidden="true">‹</span>${cmTab==='circ'&&cmCircle?'Study circles':cmTab==='msg'&&cmThread?'Messages':'Community'}</button>`;
/* one dashboard tile: tone = navy | gold | blue */
const cmTile=(cls,tone,icon,title,sub,badge,go)=>`<button type="button" class="cx-tile ${cls||''} t-${tone}" onclick="${go}"><span class="cx-ti" aria-hidden="true">${icon}</span><span class="cx-tt"><b>${title}</b><small>${sub}</small></span>${badge?`<em class="cx-tb${tone==='feat'?'':' bl'}" aria-label="${badge}">${badge}</em>`:'<span class="cx-tg" aria-hidden="true">›</span>'}</button>`;
function cmHome(D,need){
 const cs=circles.length,ms=cmConvs().length,soc=cmCanSocial(),cur=D.A.length?cmCum(D.A,ym(new Date())):null,stg=cur?cmStage(cur.gp):0,nxt=CM_ST[stg+1];
 const twin=!cur?'Starts with your first entry':CM_ST[stg][1]+(nxt?' · '+(nxt[0]-cur.gp)+' pts to '+nxt[1].toLowerCase():' · fully grown');
 const nextEv=D.ev?esc(D.ev.title||'Next event'):'';
 const twinIc=CM_TI.twin;
 return `<div class="cx-hero"><h2>Community</h2><p><span class="cx-dot${need?' n':''}" aria-hidden="true">${need||'✓'}</span>${need?`${vcPlural(need,'thing')} waiting for you today.`:'You are up to date.'}</p></div>
<div class="cx-grid">${cmTile(soc?'':'wide','navy',CM_TI.today,'Today',need?`${need} waiting${nextEv?' · next: '+nextEv:''}`:(nextEv?'Next: '+nextEv:'Surveys, votes and events'),need,"cmSet('today')")}${soc?cmTile('','navy',CM_TI.biz,'Business Proposal','Pitch an idea for investment',0,"cmSet('biz')"):''}</div>
<h3 class="cx-grp">Learn</h3><div class="cx-grid">${cmTile('','navy',CM_TI.book,'Book club',D.win?'Reading: '+esc(D.win.p.title):D.my?'You have voted ✓':D.rank.length?vcPlural(D.rank.length,'book')+' to vote on':'Suggest a book',0,"cmSet('book')")}${cmTile('','navy',CM_TI.refl,'Reflections',D.al.refl?[D.al.likes&&vcPlural(D.al.likes,'new like'),D.al.comments&&vcPlural(D.al.comments,'new comment')].filter(Boolean).join(' · '):D.refl.length?D.refl.length+' shared':'Share what you learn',D.al.refl,"cmSet('refl')")}</div>
<h3 class="cx-grp">Connect</h3><div class="cx-grid">${cmTile('','gold',CM_TI.circ,'Study circles',D.al.circ?'New in your circles':cs?vcPlural(cs,'circle'):'Start the first one',D.al.circ,"cmSet('circ')")}${cmTile('','gold',CM_TI.msg,'Messages',!soc?'Members only':D.al.msg?D.al.msg+' new':ms?vcPlural(ms,'chat'):'Talk privately',D.al.msg,"cmSet('msg')")}${cmTile('wide','gold',CM_TI.dir,'Member directory','Find and meet fellow members',0,"goTab('ppl')")}</div>
<h3 class="cx-grp">Growth</h3><div class="cx-grid">${cmTile('wide','blue',CM_TI.me,'My activity',D.bd.length?vcPlural(D.bd.length,'badge'):'Earn your first badge',0,"cmSet('me')")}</div>`;
}
function cmFilt(f){cmFilter=f;render()}
function cmRing(p,val,lab,c){const r=26,L=2*Math.PI*r,d=Math.max(0,Math.min(1,p))*L;return `<div class="cm-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="bg"/><circle cx="32" cy="32" r="${r}" class="fg" style="stroke:${c};stroke-dasharray:${d.toFixed(1)} ${L.toFixed(1)}${d<=0?';stroke-opacity:0':''}"/></svg><b>${val}</b><span>${lab}</span></div>`}
function cmData(){
 const now=new Date(),mo=ym(new Date(now.getFullYear(),now.getMonth()+1,1)),A=mine.filter(e=>e.status==='approved'),canV=cmCanVote();
 const sg=posts.filter(p=>p.kind==='suggestion'&&p.month===mo),cnt=id=>votes.filter(v=>v.kind==='book'&&v.target===id).length,my=votes.find(v=>v.id===mo+'_'+U.uid);
 const rank=sg.map(p=>({p,n:cnt(p.id)})).sort((a,b)=>b.n-a.n||cmMs(a.p)-cmMs(b.p)),refl=posts.filter(p=>p.kind==='reflection');
 const sv=canV?svs.filter(s=>s.status==='open'&&!resp.some(r=>r.survey===s.id)).length:0;
 const pl=canV?polls.filter(p=>p.status==='open'&&!pollBallots.some(b=>b.id===p.id+'_'+U.uid)).length:0;
 const mt=canV?motions.filter(m=>m.status==='open'&&!ballots.some(b=>b.motion===m.id)).length:0;
 const ev=events.filter(e=>e.start&&e.start.toDate&&e.start.toDate()>now)[0];
 const cur=ym(now),rc=posts.filter(p=>p.kind==='suggestion'&&p.month===cur).map(p=>({p,n:cnt(p.id)})).sort((a,b)=>b.n-a.n||cmMs(a.p)-cmMs(b.p)),win=rc.length&&rc[0].n>0?rc[0]:null;
 return{al:cmAlerts(),mo,cur,win,my,rank,refl,sv,vt:pl+mt,ev,A,st:streak(A),bd:badges(A),myR:refl.filter(p=>p.uid===U.uid),canV,unread:cmConvs().filter(c=>c.un).length};
}
function cmRegister(){
 if(cmRegd===U.uid||!cmCanSocial())return;cmRegd=U.uid;
 if(roster.some(r=>r.id===U.uid&&r.name===me.name))return;
 db.collection('roster').doc(U.uid).set({name:me.name,updatedAt:TS()}).then(()=>{if(!roster.some(r=>r.id===U.uid))roster=[...roster,{id:U.uid,name:me.name}]}).catch(()=>{cmRegd=''});
}
/* Lists every ACTIVE member in the roster (officers/Administrator only, once per sign-in), so members can message people who have never opened Community. */
let rosterTried='';
async function rosterBackfill(){
 try{
  if(!U||!me||rosterTried===U.uid||!['admin','cfo','secretary','auditor','cio'].includes(me.role))return;
  rosterTried=U.uid;
  const have=new Map(roster.map(r=>[r.id,r.name])),need=Object.values(members||{}).filter(m=>m&&m.id&&m.id!==U.uid&&m.status==='active'&&m.role!=='admin'&&m.name&&have.get(m.id)!==m.name);
  for(let i=0;i<need.length;i+=10){const b=db.batch();need.slice(i,i+10).forEach(m=>b.set(db.collection('roster').doc(m.id),{name:m.name,updatedAt:TS()}));await b.commit();need.slice(i,i+10).forEach(m=>{roster=[...roster.filter(r=>r.id!==m.id),{id:m.id,name:m.name}]})}
 }catch(e){console.warn('Member roster update skipped:',e&&e.code||e)}
}
function com(){
 cmRegister();
 if(cmUid!==U.uid){cmUid=U.uid;cmTab='home';cmFilter='all';cmFlash='';cmD={bt:'',ba:'',rt:'',rb:'',x:{}};cmOpen='';cmReply='';cmCircle='';cmCNew=false;cmThread='';cmNew=false;cmCmp='';cmJi=-1;cmJc=''}else if(!cmNoSave)cmSave();
 cmNoSave=false;const D=cmData(),fl=cmFlash;cmFlash='';
 const need=D.sv+D.vt+(D.canV&&!D.my&&D.rank.length?1:0)+D.unread;
 const page=cmTab==='book'?cmBook(D):cmTab==='refl'?cmRefl(D):cmTab==='me'?cmMe(D):cmTab==='circ'?cmCirc(D):cmTab==='msg'?cmMsg(D):cmTab==='today'?cmToday(D,need):cmTab==='biz'?cmBiz(D):'';
 const flash=fl?`<div class="vc-flash" role="status">${esc(fl)}</div>`:'';
 if(cmTab==='home'||!page)return `<div class="vc cm cx cx-home">${flash}${cmHome(D,need)}</div>`;
 return `<div class="vc cm cx cx-page">${cmBar()}<div role="region" aria-label="${CM_LABEL[cmTab]||'Community'}">${flash}${page}</div></div>`;
}
function cmToday(D,need){
 const rows=[];
 if(D.canV){
  rows.push(cmRow('survey',1,'Surveys',D.sv?'Takes about a minute each':'Nothing waiting',D.sv,"goTab('voice')"));
  rows.push(cmRow('vote',2,'Votes and polls',D.vt?'Motions and polls need your vote':'Nothing open',D.vt,"goTab('vote')"));
 }
 if(cmCanSocial())rows.push(cmRow('msg',5,'Messages',D.unread?'New messages from members':'Talk privately with a member',D.unread,"cmSet('msg')"));
 rows.push(cmRow('book',3,'Next month’s book',D.my?'You have voted':D.canV&&D.rank.length?'Cast your vote':D.rank.length?'Votes so far':'Be first to suggest',0,"cmSet('book')"));
 const when=D.ev?D.ev.start.toDate():null,
 ev=`<div class="cx-card cx-when"><div class="cx-date" aria-hidden="true"><i>${when?when.toLocaleDateString('en-GB',{month:'short'}).toUpperCase():'NEXT'}</i><b>${when?when.getDate():'–'}</b></div><div><h3>${D.ev?esc(D.ev.title||'Next event'):'Nothing scheduled'}</h3><p>Events and meetings</p></div><button type="button" class="vc-btn ghost sm cx-cal" onclick="goTab('cal')">Calendar</button></div>`;
 return `<div class="cm-head t"><span>TODAY</span><b>${need?vcPlural(need,'thing')+' waiting':'All caught up'}</b><small>${need?'Take a minute to clear these.':'Nothing needs you right now.'}</small></div>
<h3 class="cx-sec first">Needs your attention</h3><div class="cx-card cx-list">${rows.join('')}</div>
<h3 class="cx-sec">Coming up</h3>${ev}`;
}
function cmBook(D){
 const top=D.rank[0]?D.rank[0].n:0,mx=Math.max(1,top),lab=new Date(Number(D.mo.slice(0,4)),Number(D.mo.slice(5,7))-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 const list=D.rank.length?D.rank.map((x,i)=>{const mine=D.my&&D.my.target===x.p.id;return `<article class="vc-item cm-bk${mine?' is-mine':''}"><div class="vc-ih"><span class="cm-pos">${i+1}</span><div class="vc-who"><b>${esc(x.p.title)}</b><span>${esc(x.p.body||'')}${x.p.body?' · ':''}suggested by ${esc(x.p.name)}</span></div>${i===0&&x.n?'<span class="vc-chip is-ok">Leading</span>':''}</div><div class="vc-prog" aria-hidden="true"><i style="width:${Math.round(x.n*100/mx)}%"></i></div><div class="vc-row"><span class="vc-count">${vcPlural(x.n,'vote')}</span><span class="vc-gap"></span>${D.canV?`<button type="button" class="vc-btn${mine?'':' ghost'} sm" onclick="vb('${x.p.id}','${D.mo}')">${mine?'Your vote ✓':D.my?'Vote for this instead':'Vote'}</button>`:''}</div></article>`}).join(''):'<p class="vc-empty">No suggestions for next month yet. Suggest a book below.</p>';
 const form=!cmCanPost()?'':cmCmp!=='book'?`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmCmp='book';cmRe()">Suggest a book</button></div>`:`<section class="vc-card"><h3>Suggest a book</h3><label for="sgt">Book title</label><input id="sgt" maxlength="150" value="${esc(cmD.bt)}"><label for="sgb">Author and why (optional)</label><input id="sgb" maxlength="150" value="${esc(cmD.ba)}"><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="sugg('${D.mo}')">Suggest this book</button></div><div id="cmbm" class="msg" role="status"></div></section>`;
 const curLab=new Date(Number(D.cur.slice(0,4)),Number(D.cur.slice(5,7))-1,1).toLocaleDateString('en-GB',{month:'long',year:'numeric'}),win=D.win?`<div class="bk-win"><span>BOOK OF THE MONTH · ${esc(curLab)}</span><b>${esc(D.win.p.title)}</b><small>${D.win.p.body?esc(D.win.p.body)+' · ':''}won with ${vcPlural(D.win.n,'vote')}</small></div>`:'';
 return `${win}<div class="cm-head b"><span>NEXT MONTH’S BOOK · ${esc(lab)}</span><b>${D.rank.length?vcPlural(D.rank.length,'book')+' nominated':'No books yet'}</b><small>${D.canV?'Look through the list and vote for one book. Tap another book to change your vote. The book with the most votes becomes the book of the month.':'Members vote for the next book. The book with the most votes becomes the book of the month.'}</small></div><div id="cmvm" class="msg" role="status"></div>${list}${form}`;
}
function cmPost(p){return `<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc((p.name||'?').trim()[0].toUpperCase())}</span><div class="vc-who"><b>${esc(p.name)}</b><span>${when(p)}</span></div><span class="vc-chip is-anon">${esc(p.title)}</span></div><p class="vc-text">${esc(p.body)}</p></article>`}
function cmRefl(D){
 cmFa=cmRefAct(cmFreshSince);const fn=cmFa.likes.length+cmFa.comments.length,fresh=fn?`<div class="cx-fresh" role="status"><b>${fn}</b><span>new on your reflections: ${[cmFa.likes.length&&vcPlural(cmFa.likes.length,'like'),cmFa.comments.length&&vcPlural(cmFa.comments.length,'comment')].filter(Boolean).join(' and ')}</span></div>`:'';
 const all=D.refl,show=(cmFilter==='mine'?D.myR:all).slice(0,30);
 const form=!cmCanPost()?'':cmCmp!=='refl'?`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmCmp='refl';cmRe()">Share a reflection</button></div>`:`<section class="vc-card"><h3>Share your reflection</h3><p class="vc-help">Key lessons from what you read and how you will apply them.</p><label for="rfa">Book title</label><input id="rfa" maxlength="150" value="${esc(cmD.rt)}"><label for="rfb">Your reflection</label><textarea id="rfb" rows="4" maxlength="1500" oninput="vcCount('rfb','rfc',1500)">${esc(cmD.rb)}</textarea><div class="vc-row"><span id="rfc" class="vc-count">${cmD.rb.length} / 1500</span><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="refl()">Share with members</button></div><div id="cm" class="msg" role="status"></div></section>`;
 return `<div class="cm-head r"><span>REFLECTIONS</span><b>${all.length}</b><small>shared by members so far</small></div>${fresh}${form}<div class="vc-chips" role="group" aria-label="Filter reflections"><button type="button" aria-pressed="${cmFilter==='all'}" onclick="cmFilt('all')">All<em>${all.length}</em></button>${cmCanPost()?`<button type="button" aria-pressed="${cmFilter==='mine'}" onclick="cmFilt('mine')">Mine<em>${D.myR.length}</em></button>`:''}</div>${show.length?show.map(cmRefCard).join(''):`<p class="vc-empty">${cmFilter==='mine'?'You have not shared a reflection yet.':'No reflections yet.'}</p>`}`;
}
function cmMe(D){
 const nSv=svs.length,aSv=resp.filter(r=>r.uid===U.uid).length,vt=ballots.length+pollBallots.filter(b=>b.uid===U.uid).length;
 return `<div class="cm-head m"><span>MY ACTIVITY</span><b>${D.bd.length} badge${D.bd.length===1?'':'s'}</b><small>earned from reading, saving and attendance</small></div>
<div class="cm-rings">${cmRing(D.st/12,D.st,'Reading streak (months)','#E0A830')}${cmRing(D.myR.length/12,D.myR.length,'Reflections shared','#062B72')}${cmRing(nSv?aSv/nSv:0,aSv+'/'+nSv,'Surveys answered','#1B4DB3')}${cmRing(motions.length?Math.min(1,ballots.length/motions.length):0,vt,'Votes cast','#8A5F0E')}</div>
<h3 class="vc-sec">Badges <span>${D.bd.length}</span></h3>${D.bd.length?`<div class="cm-badges">${D.bd.map(b=>`<div><span aria-hidden="true">${b[0]}</span><b>${esc(b[1])}</b></div>`).join('')}</div>`:'<p class="vc-empty">No badges yet. Record a month of reading, save regularly or attend meetings to earn them.</p>'}`;
}
async function sugg(mo){
 if(cmBusy)return;cmSave();
 try{const t=cmD.bt.trim();if(!t)throw'Enter a book title.';cmBusy=true;
  await db.collection('posts').add({kind:'suggestion',title:t.slice(0,150),body:cmD.ba.trim().slice(0,1500),month:mo,uid:U.uid,name:me.name,createdAt:TS()});
  cmD.bt='';cmD.ba='';cmCmp='';cmNoSave=true;cmFlash='Book suggested. Members can vote for it now.';await refresh();render()}
 catch(e){note('cmbm',e)}finally{cmBusy=false}
}
async function refl(){
 if(cmBusy)return;cmSave();
 try{const t=cmD.rt.trim(),b=cmD.rb.trim();if(!t||!b)throw'Enter the book and your reflection.';cmBusy=true;
  await db.collection('posts').add({kind:'reflection',title:t.slice(0,150),body:b.slice(0,1500),month:ym(new Date()),uid:U.uid,name:me.name,createdAt:TS()});
  cmD.rt='';cmD.rb='';cmCmp='';cmNoSave=true;cmFlash='Reflection shared with members.';await refresh();render()}
 catch(e){note('cm',e)}finally{cmBusy=false}
}
async function vb(target,mo){
 if(cmBusy)return;const id=mo+'_'+U.uid,r=db.collection('votes').doc(id);
 try{cmBusy=true;if(votes.find(v=>v.id===id))await r.update({target,createdAt:TS()});else await r.set({kind:'book',key:mo,target,choice:'yes',uid:U.uid,createdAt:TS()});cmFlash='Vote saved.';await refresh();render()}
 catch(e){note('cmvm',e)}finally{cmBusy=false}
}

/* ================= SECTION B: Twin journey, comments and reactions, study circles, private messages =================
   New collections (see firestore.rules): reactions, messages, circles, circleMembers, circlePosts.
   Comments and replies reuse posts (kind 'comment', parent = reflection id; a reply has title 're:<comment id>'). */
const CM_RX=[['like','👍','Like'],['inspiring','✨','Inspiring'],['helpful','💡','Helpful']];
const cmMs=p=>p&&p.createdAt&&p.createdAt.toMillis?p.createdAt.toMillis():0;
const cmAv=n=>`<span class="vc-av" aria-hidden="true">${esc(((n||'?').trim()[0]||'?').toUpperCase())}</span>`;
const cmT=p=>p.createdAt&&p.createdAt.toDate?p.createdAt.toDate().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'sending…';
const cmRe=()=>{cmSave();cmNoSave=true;render()};
const cmMon=k=>{const[y,m]=k.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-GB',{month:'short',year:'numeric'})};
const cmComposer=(key,ph,go,mid,btn)=>cmCanSocial()?`<div class="cc-comp"><textarea id="${key}" data-d="1" rows="2" maxlength="600" placeholder="${ph}" aria-label="${ph}">${esc(cmD.x[key]||'')}</textarea><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" onclick="${go}">${btn||'Post'}</button></div><div id="${mid}" class="msg" role="status"></div></div>`:'';
async function cmReload(){
 const g=c=>db.collection(c),m=x=>x.docs.map(d=>({id:d.id,...d.data()})),s=q=>q.get().catch(()=>null);
 const r=await Promise.all([s(g('posts').orderBy('createdAt','desc').limit(500)),s(g('reactions')),s(g('circles').orderBy('createdAt','desc').limit(100)),s(g('circleMembers')),s(g('circlePosts').orderBy('createdAt','desc').limit(300)),s(g('messages').where('to','==',U.uid)),s(g('messages').where('from','==',U.uid)),s(g('roster'))]);
 if(r[0])posts=m(r[0]);if(r[1])reacts=m(r[1]);if(r[2])circles=m(r[2]);if(r[3])circMem=m(r[3]);if(r[4])circPosts=m(r[4]);if(r[5]&&r[6])msgs=[...m(r[5]),...m(r[6])];if(r[7])roster=m(r[7]);
}

/* ---------- Twin journey ---------- */
const CM_ST=[[0,'Seed','Your Twin has just been planted. Every entry from here helps it grow.'],[3,'Sprout','Your Twin has broken through the soil.'],[10,'Sapling','Your Twin is standing on its own now.'],[20,'Young tree','Your Twin is putting out branches.'],[35,'Strong tree','Your Twin is rooted and giving shade.'],[55,'Grove','Your Twin has become a grove that others can rest in.']];
const CM_MS={sv:[5e5,1e6,2e6,5e6,1e7,2e7,5e7],sh:[1,5,10,25,50,100],rd:[3,6,12,24],at:[3,6,12,24]};
function cmMonths(A){
 const ks=A.map(e=>(e.date||'').slice(0,7)).filter(Boolean).sort(),end=ym(new Date());
 if(!ks.length||ks[0]>end)return[end];
 const out=[];let[y,m]=ks[0].split('-').map(Number),k=ks[0];
 while(k<=end&&out.length<240){out.push(k);m++;if(m>12){m=1;y++}k=y+'-'+String(m).padStart(2,'0')}
 return out;
}
function cmCum(A,k){
 const u=A.filter(e=>(e.date||'').slice(0,7)<=k&&e.date),sv=u.filter(e=>e.type==='saving'),
  savings=sv.reduce((a,e)=>a+(Number(e.amount)||0),0),svM=new Set(sv.map(e=>e.date.slice(0,7))).size,
  shares=u.filter(e=>e.type==='share').reduce((a,e)=>a+(Number(e.shares)||0),0),
  rd=new Set(u.filter(e=>e.type==='reading').map(e=>e.date.slice(0,7))).size,
  att=u.filter(e=>e.type==='attendance'&&/^present/i.test(e.detail||'')).length,
  div=u.filter(e=>e.type==='dividend').reduce((a,e)=>a+(Number(e.amount)||0),0);
 return{savings,svM,shares,rd,att,div,gp:svM*2+shares*3+rd*2+att};
}
const cmStage=gp=>{let i=0;CM_ST.forEach((s,j)=>{if(gp>=s[0])i=j});return i};
let cmTreeN=0;
function cmTree(st,shares){
 /* Stages: 0 seed, 1 sprout, 2 sapling, 3 young tree, 4 strong tree, 5 grove. Gold fruit = shares (up to 12): on the soil until the tree can carry them. */
 const u='tw'+(++cmTreeN),U=n=>'url(#'+u+n+')',f=n=>n.toFixed(1),N=Math.max(0,Math.min(Number(shares)||0,12));
 const rnd=s=>()=>{s=(s*9301+49297)%233280;return s/233280};
 const defs=`<defs><linearGradient id="${u}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8EC4EE"/><stop offset=".6" stop-color="#D3E9F8"/><stop offset="1" stop-color="#FFF0C8"/></linearGradient><radialGradient id="${u}n" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6CC"/><stop offset=".4" stop-color="#FFE48A" stop-opacity=".65"/><stop offset="1" stop-color="#FFE48A" stop-opacity="0"/></radialGradient><linearGradient id="${u}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FBF63"/><stop offset="1" stop-color="#58994A"/></linearGradient><linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9A6A45"/><stop offset="1" stop-color="#6E4429"/></linearGradient><linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6B4428"/><stop offset=".5" stop-color="#93653C"/><stop offset="1" stop-color="#5A3820"/></linearGradient><radialGradient id="${u}a" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#6CCB72"/><stop offset="1" stop-color="#2F8F4B"/></radialGradient><radialGradient id="${u}b" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#58BC66"/><stop offset="1" stop-color="#24793F"/></radialGradient><linearGradient id="${u}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8EE08A"/><stop offset="1" stop-color="#2F9A52"/></linearGradient></defs>`;
 let g=defs+`<rect width="360" height="250" fill="${U('k')}"/><circle cx="300" cy="44" r="62" fill="${U('n')}" class="tw-gl"/><circle cx="300" cy="44" r="15" fill="#FFE27A"/><g class="tw-cl" fill="#fff" opacity=".9"><ellipse cx="60" cy="40" rx="28" ry="8"/><ellipse cx="80" cy="33" rx="18" ry="8"/></g><path d="M0 140Q70 112 140 130T260 122T360 134V180H0Z" fill="#C3DCDA"/><path d="M0 162Q90 138 190 156T360 148V230H0Z" fill="#9BCB84"/><ellipse cx="32" cy="150" rx="14" ry="19" fill="#5FA05B"/><rect x="30.5" y="164" width="3" height="14" fill="#7A5A3E"/><ellipse cx="334" cy="148" rx="15" ry="20" fill="#5FA05B"/><rect x="332.5" y="163" width="3" height="14" fill="#7A5A3E"/><path d="M0 192Q120 174 360 186V250H0Z" fill="${U('f')}"/>`;
 const soil=rx=>`<ellipse cx="180" cy="224" rx="${rx+34}" ry="12" fill="#2F6B2B" opacity=".3"/><path d="M${180-rx} 224Q${f(180-rx*.7)} 198 180 196Q${f(180+rx*.7)} 198 ${180+rx} 224Q180 236 ${180-rx} 224Z" fill="${U('s')}"/><g fill="#4F3019" opacity=".7"><circle cx="140" cy="212" r="2"/><circle cx="162" cy="218" r="1.6"/><circle cx="214" cy="213" r="2"/><circle cx="232" cy="219" r="1.5"/></g><ellipse cx="124" cy="222" rx="5" ry="3" fill="#C9C2B4"/>`;
 const grass=()=>{let o='';[[96,236],[112,240],[258,238],[272,240],[60,246],[300,246]].forEach((p,i)=>{o+=`<path d="M${p[0]} ${p[1]}q${i%2?3:-3} -14 ${i%2?-4:4} -24q2 12 ${i%2?6:-6} 24z" fill="#4FA043"/>`});return o+'<circle cx="78" cy="240" r="3" fill="#fff"/><circle cx="78" cy="240" r="1.1" fill="#F1C94B"/><circle cx="288" cy="236" r="3" fill="#fff"/><circle cx="288" cy="236" r="1.1" fill="#F1C94B"/><circle cx="40" cy="244" r="2.6" fill="#F6A6B8"/><circle cx="326" cy="244" r="2.6" fill="#F6A6B8"/>'};
 const fruit1=(x,y)=>`<circle cx="${f(x)}" cy="${f(y)}" r="8" fill="#F1C94B" opacity=".3" class="tw-gl"/><circle cx="${f(x)}" cy="${f(y)}" r="4.6" fill="#E0A81E" stroke="#fff" stroke-width="1"/><circle cx="${f(x-1.2)}" cy="${f(y-1.3)}" r="1.4" fill="#FFF3B8"/>`;
 const fruitG=()=>[[226,206],[140,209],[250,213]].slice(0,Math.min(N,3)).map(p=>fruit1(p[0],p[1])).join('');
 const fruitC=(x,y,cr,sd)=>{const r=rnd(sd);let o='';for(let i=0;i<N;i++){const a=r()*6.283,d=Math.sqrt(r())*cr*.82;o+=fruit1(x+Math.cos(a)*d*1.1,y+Math.sin(a)*d*.8)}return o};
 const canopy=(x,y,cr,sd)=>{const r=rnd(sd);let o='';for(let k=0;k<7;k++){const a=k/7*6.283+r()*.5;o+=`<circle cx="${f(x+Math.cos(a)*cr*.62)}" cy="${f(y+Math.sin(a)*cr*.45)}" r="${f(cr*(.48+r()*.14))}" fill="${U('b')}"/>`}return o+`<circle cx="${f(x)}" cy="${f(y-cr*.1)}" r="${f(cr*.7)}" fill="${U('a')}"/><ellipse cx="${f(x-cr*.25)}" cy="${f(y-cr*.42)}" rx="${f(cr*.28)}" ry="${f(cr*.13)}" fill="#A6E8A0" opacity=".5"/><ellipse cx="${f(x+cr*.35)}" cy="${f(y-cr*.2)}" rx="${f(cr*.18)}" ry="${f(cr*.09)}" fill="#A6E8A0" opacity=".4"/>`};
 const tree=(x,by,h,w,cr,sd,fr,sway)=>{const ty=by-h;let o=`<g${sway?` class="tw-cn" style="transform-origin:${x}px ${by}px"`:''}>`;
  o+=`<path d="M${f(x-w*1.9)} ${by}C${f(x-w*.8)} ${f(by-h*.25)} ${f(x-w*.55)} ${f(by-h*.7)} ${f(x-w*.5)} ${f(ty)}L${f(x+w*.5)} ${f(ty)}C${f(x+w*.55)} ${f(by-h*.7)} ${f(x+w*.8)} ${f(by-h*.25)} ${f(x+w*1.9)} ${by}Z" fill="${U('t')}"/>`;
  if(w>5)o+=`<g stroke="#4A2D17" stroke-width="1" fill="none" opacity=".45"><path d="M${f(x-w*.3)} ${by-4}q-2 -${f(h*.3)} 0 -${f(h*.55)}"/><path d="M${f(x+w*.35)} ${by-4}q2 -${f(h*.25)} 0 -${f(h*.5)}"/></g><path d="M${f(x-w*1.9)} ${by}q-${f(w*2)} 2 -${f(w*3.2)} 6M${f(x+w*1.9)} ${by}q${f(w*2)} 2 ${f(w*3.2)} 6" stroke="#6B4428" stroke-width="${f(w*.5)}" stroke-linecap="round" fill="none"/>`;
  for(let i=0;i<3;i++){const s=i%2?1:-1;o+=`<path d="M${x} ${f(by-h*(.5+.14*i))}Q${f(x+s*cr*.4)} ${f(ty+cr*.3)} ${f(x+s*cr*.75)} ${f(ty+cr*.1)}" stroke="#6B4428" stroke-width="${f(Math.max(w*.6,1.6))}" stroke-linecap="round" fill="none"/>`}
  return o+canopy(x,ty-cr*.1,cr,sd)+(fr?fruitC(x,ty-cr*.1,cr,sd+3):'')+'</g>'};
 const lf=(x,y,a,l)=>{const c=Math.cos(a*.01745)*l*.8,s=Math.sin(a*.01745)*l*.8;return `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(l)}" ry="${f(l*.5)}" transform="rotate(${a} ${f(x)} ${f(y)})" fill="${U('l')}"/><path d="M${f(x-c)} ${f(y-s)}L${f(x+c)} ${f(y+s)}" stroke="#2A8F4A" stroke-width=".8" opacity=".7"/>`};
 const birds='<g fill="none" stroke="#3B4A63" stroke-width="1.4" stroke-linecap="round" opacity=".7"><path d="M250 76q5 -5 10 0q5 -5 10 0"/><path d="M276 92q4 -4 8 0q4 -4 8 0"/></g>';
 const bench='<rect x="226" y="224" width="46" height="4" rx="2" fill="#8A5E3B"/><rect x="226" y="217" width="46" height="4" rx="2" fill="#8A5E3B"/><rect x="230" y="228" width="3" height="9" fill="#6B4428"/><rect x="265" y="228" width="3" height="9" fill="#6B4428"/>';
 if(st===0){
  g+=soil(70)+`<ellipse cx="182" cy="199" rx="9" ry="6" transform="rotate(-15 182 199)" fill="#7A5230"/><path d="M174 200q8 -5 16 -3" stroke="#4F3019" stroke-width="1" fill="none"/><path d="M186 195q3 -5 6 -7" stroke="#8FD18A" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M180 205q-4 8 -10 12M182 205q2 9 7 14" stroke="#E9D8B8" stroke-width="1.2" opacity=".6" fill="none"/><circle cx="206" cy="203" r="2.6" fill="#DDF1FF"/>`+fruitG()+grass();
 }else if(st===1){
  g+=soil(70)+`<g class="tw-cn" style="transform-origin:180px 198px"><path d="M180 198C180 182 181 168 180 150" stroke="#2E8F4B" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M180 152C168 132 140 126 128 136C134 154 160 162 180 152Z" fill="${U('l')}"/><path d="M180 150C192 126 222 118 236 128C230 148 202 158 180 150Z" fill="${U('l')}"/><path d="M180 152C165 142 148 137 134 137M180 150C196 138 214 131 230 129" stroke="#2A8F4A" stroke-width="1.1" fill="none" opacity=".8"/><circle cx="150" cy="140" r="3.4" fill="#DDF1FF" opacity=".9"/></g><g class="tw-bf"><ellipse cx="256" cy="170" rx="5" ry="3.6" fill="#F7B64A" transform="rotate(-20 256 170)"/><ellipse cx="263" cy="168" rx="5" ry="3.6" fill="#F28A3C" transform="rotate(20 263 168)"/></g>`+fruitG()+grass();
 }else if(st===2){
  g+=soil(66)+`<g class="tw-cn" style="transform-origin:180px 204px"><path d="M177 206C178 180 181 150 180 128L183 128C184 150 185 180 186 206Z" fill="${U('t')}"/><path d="M180 170Q164 160 154 144M183 150Q198 140 208 124M181 134Q176 118 170 106" stroke="#6B4428" stroke-width="2.2" stroke-linecap="round" fill="none"/>${lf(152,142,-150,10)+lf(160,150,-200,9)+lf(210,122,-35,10)+lf(202,132,10,9)+lf(169,104,-100,10)+lf(176,110,-60,9)+lf(181,124,-85,10)+lf(190,118,-20,8)+lf(166,128,-130,8)}${fruitC(181,114,22,9)}</g>`+grass();
 }else if(st===3){
  g+=soil(70)+tree(180,208,96,4.5,36,21,true,true)+grass();
 }else if(st===4){
  g+=tree(180,218,128,7,54,31,true,true)+bench+grass()+birds;
 }else{
  g+=`<g opacity=".95">${tree(70,206,66,3.2,28,41,false,false)+tree(292,206,76,3.6,32,47,false,false)}</g>`+tree(180,220,132,7.5,58,31,true,true)+bench+grass()+birds+'<circle cx="120" cy="246" r="2.6" fill="#F6A6B8"/><circle cx="244" cy="248" r="2.6" fill="#fff"/><circle cx="244" cy="248" r="1" fill="#F1C94B"/>';
 }
 return `<svg viewBox="0 0 360 250" class="cj-tree tw-svg" role="img" aria-label="${CM_ST[st][1]}, your Digital Twin">${g}</svg>`;
}
function cmMoments(A){
 const E=A.filter(e=>e.date).sort((a,b)=>a.date<b.date?-1:1),out=[],rd=new Set();let sv=0,sh=0,at=0;
 const push=(d,ic,t)=>out.push({k:d.slice(0,7),ic,t});
 E.forEach(e=>{
  if(e.type==='saving'){const b=sv;sv+=Number(e.amount)||0;if(!b&&sv)push(e.date,'🌱','You made your first saving.');CM_MS.sv.forEach(t=>{if(b<t&&sv>=t)push(e.date,'💰','Your savings passed '+NF(t)+'.')})}
  if(e.type==='share'){const b=sh;sh+=Number(e.shares)||0;CM_MS.sh.forEach(t=>{if(b<t&&sh>=t)push(e.date,'📈',t===1?'You became a shareholder.':'You reached '+t+' shares.')})}
  if(e.type==='reading'){const b=rd.size;rd.add(e.date.slice(0,7));if(rd.size>b&&CM_MS.rd.includes(rd.size))push(e.date,'📚',rd.size+' months of reading.')}
  if(e.type==='attendance'&&/^present/i.test(e.detail||'')){at++;if(CM_MS.at.includes(at))push(e.date,'🤝','You attended '+at+' meetings.')}
 });
 return out;
}
const cmNext=(a,v)=>a.find(x=>x>v);
const CM_STI={sv:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',sh:'<path d="M4 19V9M10 19V5M16 19v-7M21 19H3"/>',rd:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 1 2-2h13"/>',at:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14.3c1.8.8 3 2.7 3 5.7"/>'};
function cmStat(id,A,c,k){
 const P={
  sv:['Savings',NF(c.savings),CM_MS.sv,c.savings,n=>NF(n),'t-navy'],
  sh:['Shares',String(c.shares),CM_MS.sh,c.shares,n=>vcPlural(n,'share'),'t-gold'],
  rd:['Reading',vcPlural(c.rd,'month'),CM_MS.rd,c.rd,n=>n+' months','t-blue'],
  at:['Meetings',String(c.att),CM_MS.at,c.att,n=>n+' attended','t-navy']
 }[id],nx=cmNext(P[2],P[3]),pc=nx?Math.max(3,Math.round(P[3]*100/nx)):100;
 return `<div class="tz-stat ${P[5]}"><div class="tz-ring" style="--p:${pc}" role="img" aria-label="${pc}% of the way to the next milestone"><span>${CM_SVG(CM_STI[id])}</span></div><div class="tz-sb"><small>${P[0]}</small><b>${esc(P[1])}</b><em>${nx?'Next: '+esc(P[4](nx)):'All milestones reached'}</em></div></div>`;
}
function cmSpark(A,ms,i){
 if(ms.length<2)return '';
 const vals=ms.map(m=>cmCum(A,m).savings),mx=Math.max(1,...vals),pts=vals.map((v,j)=>[(j*296/(ms.length-1)+2).toFixed(1),(70-v*60/mx).toFixed(1)]),line=pts.map(p=>p.join(',')).join(' ');
 return `<section class="tz-card"><div class="tz-ch"><div><small>SAVINGS OVER TIME</small><b>${NF(vals[i])}</b></div><span class="tz-pill">${esc(cmMon(ms[i]))}</span></div><div class="tz-plot"><svg viewBox="0 0 300 78" class="tz-spark" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="tzA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0D3990" stop-opacity=".28"/><stop offset="1" stop-color="#0D3990" stop-opacity="0"/></linearGradient></defs><polygon points="2,74 ${line} 298,74" fill="url(#tzA)"/><polyline points="${line}" fill="none" stroke="#0D3990" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="tz-mark" style="left:${(pts[i][0]/3).toFixed(1)}%;top:${(pts[i][1]/78*100).toFixed(1)}%"><i></i></div></div><p class="tz-ax"><span>${cmMon(ms[0])}</span><span>${cmMon(ms[ms.length-1])}</span></p></section>`;
}
function cmJView(A){
 const ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),st=cmStage(c.gp),nxs=CM_ST[st+1],
  pc=nxs?Math.round((c.gp-CM_ST[st][0])*100/(nxs[0]-CM_ST[st][0])):100;
 return `<div class="tz-top"><span class="tz-chip">${esc(cmMon(k))}</span><span class="tz-chip g">Stage ${st+1} of ${CM_ST.length}</span></div>
<div class="tz-grid"><div class="tz-tree">${cmTree(st,c.shares)}${c.shares?`<p class="tz-legend"><i></i>Each gold fruit is one of your shares</p>`:''}</div>
<div class="tz-info"><span class="tz-eye">YOUR DIGITAL TWIN</span><p class="tz-name">${CM_ST[st][1]}</p><p class="tz-desc">${esc(CM_ST[st][2])}</p>
<div class="tz-gp"><div class="tz-gpt"><b>${pc}%</b><span>${nxs?`${nxs[0]-c.gp} more growth points to become a ${nxs[1].toLowerCase()}`:'Fully grown'}</span></div><div class="tz-bar" aria-hidden="true"><i style="width:${Math.max(3,pc)}%"></i></div></div>
<div class="tz-kpis"><div><small>Savings</small><b>${esc(NF(c.savings))}</b></div><div><small>Shares</small><b>${c.shares}</b></div><div><small>Growth points</small><b>${c.gp}</b></div></div></div></div>
<ol class="tz-road" aria-label="Growth stages">${CM_ST.map((x,j)=>`<li class="${j<st?'done':j===st?'now':''}"><i aria-hidden="true"></i><span>${x[1].split(' ')[0]}</span></li>`).join('')}</ol>`;
}
function cmJStats(A,ms,i){const k=ms[i],c=cmCum(A,k);return `<div class="tz-stats">${['sv','sh','rd','at'].map(id=>cmStat(id,A,c,k)).join('')}</div>${cmSpark(A,ms,i)}`}
function cmJourney(D){
 const A=D.A,ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),pend=mine.filter(e=>e.status==='pending').length;
 if(!A.length)return `<section class="tz-hero"><div class="tz-top"><span class="tz-chip g">Stage 1 of ${CM_ST.length}</span></div><div class="tz-grid"><div class="tz-tree">${cmTree(0,0)}</div><div class="tz-info"><span class="tz-eye">YOUR DIGITAL TWIN</span><p class="tz-name">Your journey starts here</p><p class="tz-desc">Your Twin grows from approved savings, shares, reading and attendance.</p><p class="tz-empty">Nothing has been approved yet. ${pend?`${vcPlural(pend,'entry')} waiting for approval will plant your Twin.`:'Once your first entry is approved, your Twin will appear here.'}</p></div></div></section>`;
 const mom=cmMoments(A).reverse(),cand=[['sv',c.savings,CM_MS.sv],['sh',c.shares,CM_MS.sh],['rd',c.rd,CM_MS.rd],['at',c.att,CM_MS.at]].map(x=>({id:x[0],f:cmNext(x[2],x[1])?x[1]/cmNext(x[2],x[1]):1,nx:cmNext(x[2],x[1])})).filter(x=>x.nx).sort((a,b)=>b.f-a.f)[0];
 const hint={sv:'Your next saving moves your Twin toward its next savings milestone.',sh:'Your next share will add fruit to your Twin.',rd:'Record this month’s reading to extend your reading streak.',at:'Attending the next meeting brings you closer to your next attendance milestone.'};
 return `<section class="tz-hero"><div id="cmjv">${cmJView(A)}</div>${ms.length>1?`<label class="tz-time"><span>Go back in time <b>${cmMon(ms[0])} – today</b></span><input type="range" min="0" max="${ms.length-1}" value="${i}" aria-label="Month" aria-valuetext="${cmMon(k)}" oninput="cmJ(this.value)"></label>`:''}</section>
${cand?`<div class="tz-next"><span aria-hidden="true">${CM_SVG('<path d="M12 3l2.2 5.3 5.8.5-4.4 3.8 1.4 5.6L12 15l-5 3.2 1.4-5.6L4 8.8l5.8-.5z"/>')}</span><div><b>Your Twin’s next step</b><p>${esc(hint[cand.id])}</p></div></div>`:''}
<p class="tz-sec">Growth so far</p><div id="cmjc">${cmJStats(A,ms,i)}</div>${pend?`<p class="tz-note">${vcPlural(pend,'entry')} awaiting approval will grow your Twin once approved.</p>`:''}
<p class="tz-sec">Your story so far</p>${mom.length?`<ol class="tz-story">${mom.map(m=>`<li><button type="button" onclick="cmJGo('${m.k}')"><span class="tz-ic" aria-hidden="true">${m.ic}</span><span class="tz-st"><b>${esc(m.t)}</b><small>${cmMon(m.k)}</small></span><i aria-hidden="true">›</i></button></li>`).join('')}</ol>`:'<p class="tz-note">Your first milestone is close.</p>'}`;
}
function cmJ(v){cmJi=Number(v);const A=cmData().A,ms=cmMonths(A),i=Math.min(cmJi,ms.length-1),e=$('cmjv');if(e)e.innerHTML=cmJView(A);const ch=$('cmjc');if(ch)ch.innerHTML=cmJStats(A,ms,i);const r=document.querySelector('.tw-time input');if(r)r.setAttribute('aria-valuetext',cmMon(ms[i]))}
function cmJGo(k){const ms=cmMonths(cmData().A),i=ms.indexOf(k);if(i<0)return;cmJi=i;cmRe();jumpTop()}
function cmJcSet(id){cmJc=cmJc===id?'':id;cmRe()}
/* My Twin lives on the portal Home page (route twin), no longer inside Community. */
function twinPage(){
 const D=cmData();
 return `<div class="vc cm cx cx-page tz"><button type="button" class="cx-back" onclick="goTab('home')" aria-label="Back to Overview"><span aria-hidden="true">‹</span>Overview</button><div role="region" aria-label="My Twin">${cmJourney(D)}</div></div>`;
}
function cmTwinCard(D){
 if(!D.A.length)return `<button type="button" class="cj-mini" onclick="goTab('twin')"><span class="cj-mt">${cmTree(0,0)}</span><span><b>Your Digital Twin</b><small>Starts growing once your first entry is approved</small></span><i aria-hidden="true">›</i></button>`;
 const c=cmCum(D.A,ym(new Date())),st=cmStage(c.gp),nx=CM_ST[st+1],pc=nx?Math.round((c.gp-CM_ST[st][0])*100/(nx[0]-CM_ST[st][0])):100;
 return `<button type="button" class="cj-mini" onclick="goTab('twin')"><span class="cj-mt">${cmTree(st,c.shares)}</span><span><b>Your Twin is a ${CM_ST[st][1].toLowerCase()}</b><small>${nx?`${nx[0]-c.gp} points to ${nx[1].toLowerCase()}`:'Fully grown'} · Open my journey</small><span class="vc-prog" aria-hidden="true"><i style="width:${pc}%"></i></span></span><i aria-hidden="true">›</i></button>`;
}

/* ---------- Reflections: reactions, comments, replies ---------- */
function cmRefCard(p){
 const R=reacts.filter(r=>r.post===p.id),my=R.find(r=>r.uid===U.uid),cs=posts.filter(c=>c.kind==='comment'&&c.parent===p.id).sort((a,b)=>cmMs(a)-cmMs(b)),open=cmOpen===p.id,soc=cmCanSocial();
 const rx=CM_RX.map(r=>{const n=R.filter(x=>x.kind===r[0]).length,on=my&&my.kind===r[0];return `<button type="button" class="cc-rx${on?' on':''}" aria-pressed="${!!on}" aria-label="${r[2]}${n?', '+n:''}"${soc?` onclick="cmReact('${p.id}','${r[0]}')"`:' disabled'}><span aria-hidden="true">${r[1]}</span>${r[2]}${n?`<em>${n}</em>`:''}</button>`}).join('');
 return `<article class="vc-item cc-post"><div class="vc-ih">${cmAv(p.name)}<div class="vc-who"><b>${esc(p.name)}</b><span>${when(p)}</span></div>${(()=>{const n=cmFa.likes.filter(r=>r.post===p.id).length+cmFa.comments.filter(c=>c.parent===p.id).length;return n?`<span class="cx-newchip">${n} new</span>`:''})()}<span class="vc-chip is-anon">${esc(p.title)}</span></div><p class="vc-text">${esc(p.body)}</p><div class="cc-rxs" role="group" aria-label="Reactions">${rx}</div><button type="button" class="cc-more" aria-expanded="${open}" onclick="cmToggle('${p.id}')">${cs.length?vcPlural(cs.length,'comment'):(soc?'Add a comment':'No comments yet')}<i aria-hidden="true">${open?'▴':'▾'}</i></button>${open?cmThreadBox(p,cs):''}</article>`;
}
function cmThreadBox(p,cs){
 const top=cs.filter(c=>!(c.title||'').startsWith('re:')),rp=id=>cs.filter(c=>c.title==='re:'+id),soc=cmCanSocial();
 const one=(c,sub)=>`<div class="cc-cm${sub?' sub':''}">${cmAv(c.name)}<div><div class="cc-ch"><b>${esc(c.name)}</b><span>${when(c)}</span></div><p>${esc(c.body)}</p>${!sub&&soc?`<button type="button" class="cc-link" onclick="cmReplyTo('${c.id}')">Reply</button>`:''}${!sub&&cmReply===c.id?cmComposer('cmc_'+c.id,'Write a reply','cmComment(\''+p.id+'\',\''+c.id+'\')','cmm_'+c.id,'Reply'):''}</div></div>`;
 return `<div class="cc-thread">${top.map(c=>one(c,false)+rp(c.id).map(r=>one(r,true)).join('')).join('')}${cmComposer('cmc_'+p.id,'Write a comment','cmComment(\''+p.id+'\',\'\')','cmm_'+p.id,'Comment')}</div>`;
}
function cmToggle(id){cmOpen=cmOpen===id?'':id;cmReply='';cmRe()}
function cmReplyTo(id){cmReply=cmReply===id?'':id;cmRe()}
async function cmReact(pid,k){
 if(!cmCanSocial())return;
 const id=pid+'_'+U.uid,cur=reacts.find(r=>r.id===id),ref=db.collection('reactions').doc(id),prev=reacts;
 try{
  if(cur&&cur.kind===k){reacts=reacts.filter(r=>r.id!==id);cmRe();await ref.delete()}
  else if(cur){reacts=reacts.map(r=>r.id===id?{...r,kind:k}:r);cmRe();await ref.update({kind:k,createdAt:TS()})}
  else{reacts=[...reacts,{id,post:pid,uid:U.uid,kind:k}];cmRe();await ref.set({post:pid,uid:U.uid,kind:k,createdAt:TS()})}
 }catch(e){reacts=prev;cmFlash='Your reaction could not be saved: '+(e.message||e);cmRe()}
}
async function cmComment(pid,replyTo){
 if(cmBusy)return;cmSave();
 const key='cmc_'+(replyTo||pid),mid='cmm_'+(replyTo||pid),t=(cmD.x[key]||'').trim();
 try{
  if(!t)throw'Write something first.';cmBusy=true;
  await db.collection('posts').add({kind:'comment',title:replyTo?'re:'+replyTo:'Comment',body:t.slice(0,600),parent:pid,month:ym(new Date()),uid:U.uid,name:me.name,createdAt:TS()});
  delete cmD.x[key];if(replyTo)cmReply='';await cmReload();cmRe();
 }catch(e){if($(mid))note(mid,e)}finally{cmBusy=false}
}

/* ---------- Study circles ---------- */
const cmMembersOf=id=>circMem.filter(m=>m.circle===id),cmIn=id=>circMem.some(m=>m.id===id+'_'+U.uid);
function cmCirc(D){
 const soc=cmCanSocial();
 if(cmCircle){const c=circles.find(x=>x.id===cmCircle);if(c)return cmCircView(c);cmCircle=''}
 const lead=D.rank[0]?D.rank[0].p.title:'';
 const form=!soc?'':cmCNew?`<section class="vc-card"><h3>Start a study circle</h3><p class="vc-help">Read a book together and talk about it with members who join.</p><label for="cmcb">Book</label><input id="cmcb" data-d="1" maxlength="150" placeholder="${esc(lead||'Book title')}" value="${esc(cmD.x.cmcb||'')}"><label for="cmca">What will you focus on? (optional)</label><textarea id="cmca" data-d="1" rows="2" maxlength="300">${esc(cmD.x.cmca||'')}</textarea><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ghost sm" onclick="cmCNew=false;cmRe()">Cancel</button><button type="button" class="vc-btn sm" onclick="cmCircNew()">Start circle</button></div><div id="cmcm" class="msg" role="status"></div></section>`:`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmCNew=true;cmRe()">Start a study circle</button></div>`;
 const list=circles.length?circles.map(c=>{const ms=cmMembersOf(c.id),inn=cmIn(c.id),np=circPosts.filter(p=>p.circle===c.id).length;
  return `<article class="vc-item cc-circ"><div class="vc-ih"><span class="cm-pos" aria-hidden="true">📖</span><div class="vc-who"><b>${esc(c.book)}</b><span>Started by ${esc(c.name)} · ${vcPlural(ms.length,'member')} · ${vcPlural(np,'message')}</span></div>${inn&&cmCircUn(c.id)?`<span class="cx-newchip">${cmCircUn(c.id)} new</span>`:inn?'<span class="vc-chip is-ok">You are in</span>':''}</div>${c.about?`<p class="vc-text">${esc(c.about)}</p>`:''}<div class="cc-avs" aria-hidden="true">${ms.slice(0,6).map(m=>cmAv(m.name)).join('')}</div><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ${inn?'ghost':'p'} sm" onclick="cmCircOpen('${c.id}')">${inn?'Open':'View'}</button></div></article>`}).join(''):'<p class="vc-empty">No study circles yet. Start the first one.</p>';
 return `<div class="cm-head b"><span>STUDY CIRCLES</span><b>${circles.length}</b><small>small groups reading and learning together</small></div>${form}${list}`;
}
function cmCircView(c){
 const ms=cmMembersOf(c.id),inn=cmIn(c.id),ps=circPosts.filter(p=>p.circle===c.id).sort((a,b)=>cmMs(a)-cmMs(b)),soc=cmCanSocial();
 if(inn&&ps.length)cmSs('c_'+c.id,cmMs(ps[ps.length-1]));
 return `<div class="cm-head b"><span>STUDY CIRCLE</span><b>${esc(c.book)}</b><small>${c.about?esc(c.about)+' · ':''}Started by ${esc(c.name)}</small></div>
<div class="cc-avs" aria-label="${vcPlural(ms.length,'member')}">${ms.map(m=>`<span class="cc-pill">${cmAv(m.name)}${esc(m.name)}</span>`).join('')}</div>
${soc?`<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ${inn?'ghost':'p'} sm" onclick="cmCircJoin('${c.id}',${inn})">${inn?'Leave circle':'Join circle'}</button></div>`:''}<div id="cmcj" class="msg" role="status"></div>
<div class="cc-feed">${ps.length?ps.map(p=>`<div class="cc-cm">${cmAv(p.name)}<div><div class="cc-ch"><b>${esc(p.name)}</b><span>${when(p)}</span></div><p>${esc(p.body)}</p></div></div>`).join(''):'<p class="vc-empty">No messages yet. Say hello to the circle.</p>'}</div>
${inn?cmComposer('cmcp_'+c.id,'Share a thought with the circle','cmCircPost(\''+c.id+'\')','cmcpm','Send'):soc?'<p class="vc-help">Join the circle to take part in the discussion.</p>':''}`;
}
function cmCircOpen(id){cmCircle=id;cmRe();jumpTop()}
async function cmCircNew(){
 if(cmBusy)return;cmSave();
 try{
  const b=(cmD.x.cmcb||'').trim();if(!b)throw'Enter the book for your circle.';cmBusy=true;
  const ref=db.collection('circles').doc();
  await ref.set({book:b.slice(0,150),about:(cmD.x.cmca||'').trim().slice(0,300),month:ym(new Date()),uid:U.uid,name:me.name,createdAt:TS()});
  await db.collection('circleMembers').doc(ref.id+'_'+U.uid).set({circle:ref.id,uid:U.uid,name:me.name,createdAt:TS()});
  cmD.x.cmcb='';cmD.x.cmca='';cmCNew=false;cmCircle=ref.id;cmFlash='Study circle started.';await cmReload();cmRe();
 }catch(e){if($('cmcm'))note('cmcm',e)}finally{cmBusy=false}
}
async function cmCircJoin(id,leave){
 if(cmBusy)return;cmBusy=true;
 try{
  const r=db.collection('circleMembers').doc(id+'_'+U.uid);
  if(leave)await r.delete();else await r.set({circle:id,uid:U.uid,name:me.name,createdAt:TS()});
  await cmReload();cmRe();
 }catch(e){if($('cmcj'))note('cmcj',e)}finally{cmBusy=false}
}
async function cmCircPost(id){
 if(cmBusy)return;cmSave();const key='cmcp_'+id,t=(cmD.x[key]||'').trim();
 try{
  if(!t)throw'Write something first.';cmBusy=true;
  await db.collection('circlePosts').add({circle:id,body:t.slice(0,600),uid:U.uid,name:me.name,createdAt:TS()});
  delete cmD.x[key];await cmReload();cmRe();
 }catch(e){if($('cmcpm'))note('cmcpm',e)}finally{cmBusy=false}
}

/* ---------- New-activity badges: messages, likes, comments and circle posts received ---------- */
const cmBoot=Date.now();
const cmSk=k=>'ez_cmseen_'+U.uid+'_'+k;
function cmSg(k){try{let v=localStorage.getItem(cmSk(k));if(v===null){v=String(cmBoot);localStorage.setItem(cmSk(k),v)}return Number(v)||cmBoot}catch(e){return cmBoot}}
function cmSs(k,v){try{if(v>cmSg(k))localStorage.setItem(cmSk(k),String(v))}catch(e){}}
let cmFreshSince=Date.now(),cmFa={likes:[],comments:[]};
function cmRefAct(since){
 if(!U)return{likes:[],comments:[]};
 const mp=new Set(posts.filter(p=>p.kind==='reflection'&&p.uid===U.uid).map(p=>p.id)),mc=new Set(posts.filter(p=>p.kind==='comment'&&p.uid===U.uid).map(p=>p.id));
 return{likes:reacts.filter(r=>r.uid!==U.uid&&mp.has(r.post)&&cmMs(r)>since),
  comments:posts.filter(c=>c.kind==='comment'&&c.uid!==U.uid&&cmMs(c)>since&&(mp.has(c.parent)||((c.title||'').startsWith('re:')&&mc.has(c.title.slice(3)))))};
}
function cmMarkRefl(){let m=0;reacts.forEach(r=>{m=Math.max(m,cmMs(r))});posts.forEach(p=>{if(p.kind==='comment')m=Math.max(m,cmMs(p))});cmSs('refl',m)}
const cmCircUn=id=>circPosts.filter(p=>p.circle===id&&p.uid!==U.uid&&cmMs(p)>cmSg('c_'+id)).length;
function cmAlerts(){
 const z={msg:0,refl:0,circ:0,likes:0,comments:0,total:0};
 if(!U||!me||!cmCanSocial())return z;
 const ra=cmRefAct(cmSg('refl'));
 z.msg=cmConvs().reduce((a,c)=>a+c.un,0);z.likes=ra.likes.length;z.comments=ra.comments.length;z.refl=z.likes+z.comments;
 z.circ=circles.filter(c=>cmIn(c.id)).reduce((a,c)=>a+cmCircUn(c.id),0);z.total=z.msg+z.refl+z.circ;return z;
}
/* paint a blue number at the top right of the Services button and of every Community entry (Services page, menu, drawer) */
function cmBadgeSync(){
 try{
  if(typeof U==='undefined'||!U||!me)return;
  const al=cmAlerts(),set=(el,n)=>{let b=el.querySelector(':scope>.ez-nb');if(!n){if(b)b.remove();return}if(!b){b=document.createElement('em');b.className='ez-nb';el.appendChild(b)}b.textContent=n>99?'99+':String(n);b.setAttribute('aria-label',n+' new')};
  document.querySelectorAll('.bottom-nav-item[onclick*="ovServices"],[onclick*="goTab(\'com\')"]').forEach(e=>set(e,al.total));
 }catch(_){}
}
async function cmAlertPoll(){
 if(!U||!me||document.hidden||!cmCanSocial())return;
 try{await cmReload()}catch(e){return}
 if(typeof tab!=='undefined'&&tab==='com'&&cmTab==='refl')cmMarkRefl();
 cmBadgeSync();
 const a=document.activeElement;
 if(typeof tab!=='undefined'&&tab==='com'&&cmTab==='home'&&!(a&&/INPUT|TEXTAREA/.test(a.tagName)))render();
}
setInterval(cmAlertPoll,45000);
(function(){const r=render;render=function(){const x=r.apply(this,arguments);cmBadgeSync();return x}})();

/* ---------- Private messages ---------- */
const cmSeenKey=o=>'ez_cmseen_'+U.uid+'_'+o;
function cmSeen(o){try{return Number(localStorage.getItem(cmSeenKey(o)))||0}catch(e){return 0}}
function cmMark(o){try{const c=cmConvs().find(x=>x.id===o);if(c)localStorage.setItem(cmSeenKey(o),String(cmMs(c.last)))}catch(e){}}
function cmConvs(){
 if(!U)return[];const by={};
 msgs.forEach(m=>{const o=m.from===U.uid?m.to:m.from,nm=m.from===U.uid?m.toName:m.fromName;(by[o]=by[o]||{id:o,name:nm,list:[]}).list.push(m)});
 return Object.values(by).map(c=>{c.list.sort((a,b)=>cmMs(a)-cmMs(b));c.last=c.list[c.list.length-1];const s=cmSeen(c.id);c.un=c.list.filter(m=>m.to===U.uid&&cmMs(m)>s).length;return c}).sort((a,b)=>cmMs(b.last)-cmMs(a.last));
}
function cmPeople(){
 const map={};
 const add=(id,n)=>{if(id&&id!==U.uid&&n&&n!=='Administrator'&&!map[id])map[id]=n};
 roster.forEach(p=>add(p.id,p.name));profs.forEach(p=>add(p.id,p.name));posts.forEach(p=>add(p.uid,p.name));circMem.forEach(m=>add(m.uid,m.name));cmConvs().forEach(c=>add(c.id,c.name));
 return Object.entries(map).map(x=>({id:x[0],name:x[1]})).sort((a,b)=>a.name.localeCompare(b.name));
}
function cmConvList(){
 const cs=cmConvs();
 return cs.length?cs.map(c=>`<button type="button" class="cc-conv${c.un?' un':''}" onclick="cmOpenT('${c.id}')">${cmAv(c.name)}<span><b>${esc(c.name)}</b><small>${c.last.from===U.uid?cmTick(c.last)+'You: ':''}${esc(c.last.body.slice(0,60))}</small></span><span class="cc-ct">${c.un?`<em>${c.un}</em>`:''}<small>${cmT(c.last)}</small></span></button>`).join(''):'<p class="vc-empty">No messages yet. Start a conversation with a fellow member.</p>';
}
function cmPeopleList(q){
 q=(q||'').toLowerCase().trim();const l=cmPeople().filter(p=>!q||p.name.toLowerCase().includes(q));
 return l.length?l.map(p=>`<button type="button" class="cc-conv" onclick="cmOpenT('${p.id}')">${cmAv(p.name)}<span><b>${esc(p.name)}</b><small>Send a private message</small></span></button>`).join(''):'<p class="vc-empty">No members found.</p>';
}
function cmBubbles(){
 const c=cmConvs().find(x=>x.id===cmThread);
 return c?c.list.map(m=>`<div class="cc-b${m.from===U.uid?' me':''}"><p>${esc(m.body)}</p>${m.from===U.uid?`<div class="cc-mt"><small>${cmT(m)}</small>${cmTick(m)}</div>`:`<small>${cmT(m)}</small>`}</div>`).join(''):'<p class="vc-empty">No messages yet. Say hello.</p>';
}
function cmMsg(D){
 if(!cmCanSocial())return `<div class="cm-head r"><span>MESSAGES</span><b>Members only</b><small>Private messages are between members.</small></div>`;
 if(cmThread){
  const nm=(cmConvs().find(c=>c.id===cmThread)||cmPeople().find(p=>p.id===cmThread)||{}).name||'Member';
  return `<div class="cm-head r"><span>PRIVATE MESSAGE</span><b>${esc(nm)}</b><small>Only you and ${esc(nm)} can read this.</small></div><div class="cc-bubbles" id="cmthread" role="log" aria-live="polite">${cmBubbles()}</div><div class="cc-comp"><textarea id="cmdm" data-d="1" rows="2" maxlength="500" placeholder="Write a message" aria-label="Write a message">${esc(cmD.x.cmdm||'')}</textarea><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" onclick="cmSend()">Send</button></div><div id="cmdmm" class="msg" role="status"></div></div>`;
 }
 return `<div class="cm-head r"><span>MESSAGES</span><b>${cmConvs().length}</b><small>private conversations with members</small></div>
${typeof pushCard==='function'?pushCard():''}
<div class="vc-row"><button type="button" class="vc-btn ${cmNew?'ghost':'p'}" onclick="cmNew=!cmNew;cmPq='';cmRe()">${cmNew?'Close':'New message'}</button></div>
${cmNew?`<section class="vc-card"><h3>Choose a member</h3><label class="dr-search" for="cmpq">Search members</label><input id="cmpq" type="search" autocomplete="off" placeholder="Name" value="${esc(cmPq)}" oninput="cmPf(this.value)"><div id="cmpl" class="cc-convs">${cmPeopleList(cmPq)}</div></section>`:''}
<div id="cmconv" class="cc-convs">${cmConvList()}</div>`;
}
function cmPf(v){cmPq=v;const e=$('cmpl');if(e)e.innerHTML=cmPeopleList(v)}
function cmOpenT(id){cmThread=id;cmNew=false;cmMark(id);cmRe();cmScroll();cmReceipts()}
function cmScroll(){setTimeout(()=>{const t=$('cmthread');if(t)t.scrollTop=t.scrollHeight},0)}
async function cmSend(){
 if(cmBusy)return;cmSave();const t=(cmD.x.cmdm||'').trim(),to=cmThread;
 try{
  if(!t)throw'Write a message first.';
  const nm=(cmConvs().find(c=>c.id===to)||cmPeople().find(p=>p.id===to)||{}).name;if(!nm)throw'Could not find that member.';cmBusy=true;
  await db.collection('messages').add({from:U.uid,fromName:me.name,to,toName:nm,body:t.slice(0,500),createdAt:TS()});
  cmD.x.cmdm='';await cmReload();cmMark(to);cmRe();cmScroll();
 }catch(e){if($('cmdmm'))note('cmdmm',e)}finally{cmBusy=false}
}
async function cmPoll(){
 if(!U||!me||typeof tab==='undefined'||tab!=='com'||cmTab!=='msg'||document.hidden)return;
 const n=msgs.length;try{await cmReload()}catch(e){return}cmBadgeSync();
 if(msgs.length===n)return;
 const t=$('cmthread');
 if(t){t.innerHTML=cmBubbles();t.scrollTop=t.scrollHeight;cmMark(cmThread)}else if($('cmconv'))$('cmconv').innerHTML=cmConvList();
}
setInterval(cmPoll,20000);

/* ---------- Message ticks (sender sees them on their own messages) ----------
   one grey tick   = sent, the recipient's portal has not received it (recipient not online)
   two gold ticks  = delivered: the recipient's open portal received it (deliveredAt is written by the RECIPIENT's portal, so it only happens while they are online)
   two blue ticks  = read: the recipient opened the conversation while the page was visible (readAt, also written by the recipient)
   Messages are live (listeners below), so ticks change on the sender's screen as they happen. */
function cmTick(m){
 const st=m.readAt?'read':m.deliveredAt?'delivered':'sent',lb={sent:'Sent',delivered:'Delivered',read:'Read'}[st];
 return `<svg class="cc-tk ${st}" viewBox="0 0 18 11" width="${st==='sent'?12:18}" height="11" role="img" aria-label="${lb}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><title>${lb}</title><path d="M1 6 4.5 9.5 11 1.5"/>${st==='sent'?'':'<path d="M6.5 9.5 13 1.5"/>'}</svg>`;
}
let cmMsgTo=[],cmMsgFrom=[],cmMsgUn=[],cmMsgKey='',cmRcpt=new Set(),cmRcptRetry=new Set(),cmRcptWarned=false;
function cmReceipts(){
 try{
  if(!U||!me||!cmCanSocial())return;
  const reading=typeof tab!=='undefined'&&tab==='com'&&cmTab==='msg'&&!!cmThread&&!document.hidden,ups=[];
  cmMsgTo.forEach(m=>{
   if(m.to!==U.uid||m.readAt)return;
   const rd=reading&&m.from===cmThread;
   if(rd){if(!cmRcpt.has(m.id+':r')){cmRcpt.add(m.id+':r');ups.push([m.id,(m.deliveredAt||cmRcpt.has(m.id+':d'))?{readAt:TS()}:{deliveredAt:TS(),readAt:TS()}])}}
   else if(!m.deliveredAt&&!cmRcpt.has(m.id+':d')){cmRcpt.add(m.id+':d');ups.push([m.id,{deliveredAt:TS()}])}
  });
  for(let i=0;i<ups.length;i+=400){
   const b=db.batch();ups.slice(i,i+400).forEach(u=>b.update(db.collection('messages').doc(u[0]),u[1]));
   b.commit().catch(e=>{ups.slice(i,i+400).forEach(u=>{if(!cmRcptRetry.has(u[0])){cmRcptRetry.add(u[0]);cmRcpt.delete(u[0]+':d');cmRcpt.delete(u[0]+':r')}});if(!cmRcptWarned){cmRcptWarned=true;console.warn('Message receipts not saved (publish the updated Firestore rules):',e&&e.code||e)}});
  }
 }catch(e){console.warn('Message receipts skipped:',e&&e.message||e)}
}
function cmMsgRedraw(){
 try{
  if(typeof tab==='undefined'||tab!=='com'){cmBadgeSync();return}
  if(cmTab==='msg'){
   const t=$('cmthread');
   if(t){const nb=t.scrollHeight-t.scrollTop-t.clientHeight<60;t.innerHTML=cmBubbles();if(nb)t.scrollTop=t.scrollHeight;if(!document.hidden)cmMark(cmThread)}
   else if($('cmconv'))$('cmconv').innerHTML=cmConvList();
  }else if(cmTab==='home'){const a=document.activeElement;if(!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)))render()}
  cmBadgeSync();
 }catch(e){}
}
function cmWatchMessages(){
 if(!U||!me||!cmCanSocial())return;
 const uid=U.uid;
 if(cmMsgKey===uid&&cmMsgUn.length)return;
 cmMsgUn.forEach(u=>{try{u()}catch(e){}});cmMsgUn=[];cmMsgKey=uid;
 cmMsgTo=msgs.filter(m=>m.to===uid);cmMsgFrom=msgs.filter(m=>m.from===uid);
 const map=snap=>snap.docs.map(d=>({id:d.id,...d.data()})),warn=e=>console.warn('Live messages unavailable:',e&&e.code||e);
 cmMsgUn.push(db.collection('messages').where('to','==',uid).onSnapshot(snap=>{
  if(!U||U.uid!==uid)return;
  cmMsgTo=map(snap);msgs=[...cmMsgTo,...cmMsgFrom];cmReceipts();cmMsgRedraw();
 },warn));
 cmMsgUn.push(db.collection('messages').where('from','==',uid).onSnapshot(snap=>{
  if(!U||U.uid!==uid)return;
  cmMsgFrom=map(snap);msgs=[...cmMsgTo,...cmMsgFrom];cmMsgRedraw();
 },warn));
}
if(!window.__cmRcptVis){window.__cmRcptVis=1;document.addEventListener('visibilitychange',()=>{if(!document.hidden)cmReceipts()})}
