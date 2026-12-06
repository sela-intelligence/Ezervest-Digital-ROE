/* COMMUNITY: the "Member engagement" hub (route com).
   Four dashboards: Today (what needs you), Book club (next month's vote), Reflections (feed + composer), My activity (rings and badges).
   Uses the existing collections posts, votes, surveys, responses, polls, pollBallots, motions, ballots and events with the same stored fields as before:
   no change to firestore.rules or saved data. Uses the Voice (.vc) styles plus SECTION 36. */
let reacts=[],circles=[],circMem=[],circPosts=[],msgs=[];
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
function cmSet(t){cmTab=t;cmCmp='';cmFilter='all';cmThread='';cmNew=false;cmCircle='';cmCNew=false;render();jumpTop()}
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
 dir:CM_SVG('<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>')
},CM_LABEL={home:'Community',today:'Today',book:'Book club',refl:'Reflections',circ:'Study circles',msg:'Messages',jr:'My Digital Twin',me:'My activity'};
function cmBack(){
 if(cmTab==='circ'&&cmCircle){cmCircle='';cmRe();jumpTop();return}
 if(cmTab==='msg'&&cmThread){cmThread='';cmRe();jumpTop();return}
 cmSet('home');
}
const cmBar=()=>`<button type="button" class="cx-back" onclick="cmBack()" aria-label="Back to ${cmTab==='circ'&&cmCircle?'study circles':cmTab==='msg'&&cmThread?'messages':'Community home'}"><span aria-hidden="true">‹</span>${cmTab==='circ'&&cmCircle?'Study circles':cmTab==='msg'&&cmThread?'Messages':'Community'}</button>`;
/* one dashboard tile: tone = navy | gold | blue */
const cmTile=(cls,tone,icon,title,sub,badge,go)=>`<button type="button" class="cx-tile ${cls||''} t-${tone}" onclick="${go}"><span class="cx-ti" aria-hidden="true">${icon}</span><span class="cx-tt"><b>${title}</b><small>${sub}</small></span>${badge?`<em class="cx-tb" aria-label="${badge} waiting">${badge}</em>`:'<span class="cx-tg" aria-hidden="true">›</span>'}</button>`;
function cmHome(D,need){
 const cs=circles.length,ms=cmConvs().length,soc=cmCanSocial(),cur=D.A.length?cmCum(D.A,ym(new Date())):null,stg=cur?cmStage(cur.gp):0,nxt=CM_ST[stg+1];
 const twin=!cur?'Starts with your first entry':CM_ST[stg][1]+(nxt?' · '+(nxt[0]-cur.gp)+' pts to '+nxt[1].toLowerCase():' · fully grown');
 const nextEv=D.ev?esc(D.ev.title||'Next event'):'';
 const twinIc=CM_TI.twin;
 return `<div class="cx-hero"><h2>Community</h2><p><span class="cx-dot${need?' n':''}" aria-hidden="true">${need||'✓'}</span>${need?`${vcPlural(need,'thing')} waiting for you today.`:'You are up to date.'}</p></div>
${cmTile('wide','feat',CM_TI.today,'Today',need?`${need} waiting${nextEv?' · next: '+nextEv:''}`:(nextEv?'Next: '+nextEv:'Surveys, votes and events'),need,"cmSet('today')")}
<h3 class="cx-grp">Learn</h3><div class="cx-grid">${cmTile('','navy',CM_TI.book,'Book club',D.my?'You have voted ✓':D.rank.length?vcPlural(D.rank.length,'suggestion'):'Suggest a book',0,"cmSet('book')")}${cmTile('','navy',CM_TI.refl,'Reflections',D.refl.length?D.refl.length+' shared':'Share what you learn',0,"cmSet('refl')")}</div>
<h3 class="cx-grp">Connect</h3><div class="cx-grid">${cmTile('','gold',CM_TI.circ,'Study circles',cs?vcPlural(cs,'circle'):'Start the first one',0,"cmSet('circ')")}${cmTile('','gold',CM_TI.msg,'Messages',!soc?'Members only':D.unread?D.unread+' unread':ms?vcPlural(ms,'chat'):'Talk privately',D.unread,"cmSet('msg')")}${cmTile('wide','gold',CM_TI.dir,'Member directory','Find and meet fellow members',0,"goTab('ppl')")}</div>
<h3 class="cx-grp">Growth</h3><div class="cx-grid">${cmTile('','blue',twinIc,'My Twin',esc(twin),0,"cmSet('jr')")}${cmTile('','blue',CM_TI.me,'My activity',D.bd.length?vcPlural(D.bd.length,'badge'):'Earn your first badge',0,"cmSet('me')")}</div>`;
}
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
 return{mo,my,rank,refl,sv,vt:pl+mt,ev,A,st:streak(A),bd:badges(A),myR:refl.filter(p=>p.uid===U.uid),canV,unread:cmConvs().filter(c=>c.un).length};
}
function com(){
 if(cmUid!==U.uid){cmUid=U.uid;cmTab='home';cmFilter='all';cmFlash='';cmD={bt:'',ba:'',rt:'',rb:'',x:{}};cmOpen='';cmReply='';cmCircle='';cmCNew=false;cmThread='';cmNew=false;cmCmp='';cmJi=-1;cmJc=''}else if(!cmNoSave)cmSave();
 cmNoSave=false;const D=cmData(),fl=cmFlash;cmFlash='';
 const need=D.sv+D.vt+(D.canV&&!D.my&&D.rank.length?1:0)+D.unread;
 const page=cmTab==='book'?cmBook(D):cmTab==='refl'?cmRefl(D):cmTab==='me'?cmMe(D):cmTab==='jr'?cmJourney(D):cmTab==='circ'?cmCirc(D):cmTab==='msg'?cmMsg(D):cmTab==='today'?cmToday(D,need):'';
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
 const list=D.rank.length?D.rank.map((x,i)=>{const mine=D.my&&D.my.target===x.p.id;return `<article class="vc-item cm-bk${mine?' is-mine':''}"><div class="vc-ih"><span class="cm-pos">${i+1}</span><div class="vc-who"><b>${esc(x.p.title)}</b><span>${esc(x.p.body||'')}${x.p.body?' · ':''}suggested by ${esc(x.p.name)}</span></div>${i===0&&x.n?'<span class="vc-chip is-ok">Leading</span>':''}</div><div class="vc-prog" aria-hidden="true"><i style="width:${Math.round(x.n*100/mx)}%"></i></div><div class="vc-row"><span class="vc-count">${vcPlural(x.n,'vote')}</span><span class="vc-gap"></span>${D.canV?`<button type="button" class="vc-btn${mine?'':' ghost'} sm" onclick="vb('${x.p.id}','${D.mo}')">${mine?'Your vote ✓':'Vote'}</button>`:''}</div></article>`}).join(''):'<p class="vc-empty">No suggestions for next month yet. Suggest a book below.</p>';
 const form=!cmCanPost()?'':cmCmp!=='book'?`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmCmp='book';cmRe()">Suggest a book</button></div>`:`<section class="vc-card"><h3>Suggest a book</h3><label for="sgt">Book title</label><input id="sgt" maxlength="150" value="${esc(cmD.bt)}"><label for="sgb">Author and why (optional)</label><input id="sgb" maxlength="150" value="${esc(cmD.ba)}"><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="sugg('${D.mo}')">Suggest this book</button></div><div id="cmbm" class="msg" role="status"></div></section>`;
 return `<div class="cm-head b"><span>BOOK CLUB</span><b>${esc(lab)}</b><small>${D.canV?'Vote for one book. You can change your vote until the month ends.':'Members vote for the next book.'}</small></div><div id="cmvm" class="msg" role="status"></div>${list}${form}`;
}
function cmPost(p){return `<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc((p.name||'?').trim()[0].toUpperCase())}</span><div class="vc-who"><b>${esc(p.name)}</b><span>${when(p)}</span></div><span class="vc-chip is-anon">${esc(p.title)}</span></div><p class="vc-text">${esc(p.body)}</p></article>`}
function cmRefl(D){
 const all=D.refl,show=(cmFilter==='mine'?D.myR:all).slice(0,30);
 const form=!cmCanPost()?'':cmCmp!=='refl'?`<div class="vc-row"><button type="button" class="vc-btn p" onclick="cmCmp='refl';cmRe()">Share a reflection</button></div>`:`<section class="vc-card"><h3>Share your reflection</h3><p class="vc-help">Key lessons from what you read and how you will apply them.</p><label for="rfa">Book title</label><input id="rfa" maxlength="150" value="${esc(cmD.rt)}"><label for="rfb">Your reflection</label><textarea id="rfb" rows="4" maxlength="1500" oninput="vcCount('rfb','rfc',1500)">${esc(cmD.rb)}</textarea><div class="vc-row"><span id="rfc" class="vc-count">${cmD.rb.length} / 1500</span><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="refl()">Share with members</button></div><div id="cm" class="msg" role="status"></div></section>`;
 return `<div class="cm-head r"><span>REFLECTIONS</span><b>${all.length}</b><small>shared by members so far</small></div>${form}<div class="vc-chips" role="group" aria-label="Filter reflections"><button type="button" aria-pressed="${cmFilter==='all'}" onclick="cmFilt('all')">All<em>${all.length}</em></button>${cmCanPost()?`<button type="button" aria-pressed="${cmFilter==='mine'}" onclick="cmFilt('mine')">Mine<em>${D.myR.length}</em></button>`:''}</div>${show.length?show.map(cmRefCard).join(''):`<p class="vc-empty">${cmFilter==='mine'?'You have not shared a reflection yet.':'No reflections yet.'}</p>`}`;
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
 const r=await Promise.all([s(g('posts').orderBy('createdAt','desc').limit(500)),s(g('reactions')),s(g('circles').orderBy('createdAt','desc').limit(100)),s(g('circleMembers')),s(g('circlePosts').orderBy('createdAt','desc').limit(300)),s(g('messages').where('to','==',U.uid)),s(g('messages').where('from','==',U.uid))]);
 if(r[0])posts=m(r[0]);if(r[1])reacts=m(r[1]);if(r[2])circles=m(r[2]);if(r[3])circMem=m(r[3]);if(r[4])circPosts=m(r[4]);if(r[5]&&r[6])msgs=[...m(r[5]),...m(r[6])];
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
function cmTree(st,shares){
 const th=[0,26,42,58,72,84][st],cr=[0,0,24,32,40,48][st],cy=150-th,dots=[[-.6,-.4],[.2,-.8],[.7,-.1],[-.2,.1],[.5,.5],[-.7,.4],[0,-.3],[.35,-.45],[-.4,-.75],[.8,.35],[-.1,.6],[.1,.2]];
 let g='<ellipse cx="100" cy="152" rx="70" ry="9" fill="#d9e6cf"/>';
 if(st===0)g+='<ellipse cx="100" cy="146" rx="9" ry="6" fill="#8a5a2b"/><path d="M100 140c0-6 3-9 6-10" stroke="#3fb06f" stroke-width="3" fill="none" stroke-linecap="round"/>';
 else{
  g+=`<rect x="96" y="${cy}" width="8" height="${th+2}" rx="3" fill="#8a5a2b"/>`;
  if(st===1)g+=`<ellipse cx="88" cy="${cy+4}" rx="13" ry="7" fill="#3fb06f" transform="rotate(-25 88 ${cy+4})"/><ellipse cx="112" cy="${cy+2}" rx="13" ry="7" fill="#2e9a5b" transform="rotate(25 112 ${cy+2})"/>`;
  else{
   g+=`<circle cx="100" cy="${cy-cr*.2}" r="${cr}" fill="#2e9a5b"/>`;
   if(st>=3)g+=`<circle cx="${100-cr*.7}" cy="${cy+cr*.15}" r="${cr*.62}" fill="#3fb06f"/><circle cx="${100+cr*.7}" cy="${cy+cr*.15}" r="${cr*.62}" fill="#3fb06f"/>`;
   if(st>=5)g+=`<circle cx="${100-cr*1.25}" cy="${cy+cr*.5}" r="${cr*.45}" fill="#2e9a5b"/><circle cx="${100+cr*1.25}" cy="${cy+cr*.5}" r="${cr*.45}" fill="#2e9a5b"/>`;
   dots.slice(0,Math.min(shares,12)).forEach(d=>{g+=`<circle cx="${(100+d[0]*cr*.9).toFixed(1)}" cy="${(cy-cr*.2+d[1]*cr*.8).toFixed(1)}" r="3.4" fill="#C89021" stroke="#fff" stroke-width="1"/>`});
  }
 }
 return `<svg viewBox="0 0 200 170" class="cj-tree" role="img" aria-label="${CM_ST[st][1]}, your Digital Twin">${g}</svg>`;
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
function cmChap(id,A,c,k){
 const lab=cmMon(k),isNow=k===ym(new Date());
 const P={
  sv:['💰','Savings',NF(c.savings),`By ${lab} you had saved ${NF(c.savings)} across ${vcPlural(c.svM,'month')}. Regular savings are the soil your Twin grows in.`,CM_MS.sv,c.savings,n=>NF(n)],
  sh:['📈','Shares',vcPlural(c.shares,'share'),`${c.shares?`You owned ${vcPlural(c.shares,'share')} by ${lab}. Each one is a piece of what Ezervest builds together${c.div?`, and you had received ${NF(c.div)} in dividends`:''}.`:'Shares make you a part-owner of what we build together. Your Twin will bear its first fruit when you own one.'}`,CM_MS.sh,c.shares,n=>vcPlural(n,'share')],
  rd:['📚','Learning',vcPlural(c.rd,'month'),`You had recorded ${vcPlural(c.rd,'month')} of reading by ${lab}.${isNow&&streak(A)>1?` Your current streak is ${streak(A)} months.`:''}`,CM_MS.rd,c.rd,n=>n+' months'],
  at:['🤝','Belonging',vcPlural(c.att,'meeting'),`You had attended ${vcPlural(c.att,'meeting')} by ${lab}. Showing up is how the Twin learns who you are among members.`,CM_MS.at,c.att,n=>n+' meetings']
 }[id],nx=cmNext(P[4],P[5]),pc=nx?Math.round(P[5]*100/nx):100,open=cmJc===id;
 return `<div class="cj-ch${open?' is-open':''}"><button type="button" aria-expanded="${open}" onclick="cmJcSet('${id}')"><span aria-hidden="true">${P[0]}</span><b>${P[1]}</b><em>${esc(P[2])}</em><i aria-hidden="true">${open?'▴':'▾'}</i></button>${open?`<div class="cj-chb"><p>${esc(P[3])}</p>${nx?`<div class="vc-prog" aria-hidden="true"><i style="width:${pc}%"></i></div><small>Next milestone: ${esc(P[6](nx))}</small>`:'<small>You have passed every milestone here. Well done.</small>'}</div>`:''}</div>`;
}
function cmJView(A){
 const ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),st=cmStage(c.gp),nxs=CM_ST[st+1],
  pc=nxs?Math.round((c.gp-CM_ST[st][0])*100/(nxs[0]-CM_ST[st][0])):100;
 let spark='';
 if(ms.length>1){
  const vals=ms.map(m=>cmCum(A,m).savings),mx=Math.max(1,...vals),pts=vals.map((v,j)=>[(j*296/(ms.length-1)+2).toFixed(1),(64-v*58/mx).toFixed(1)]);
  spark=`<svg viewBox="0 0 300 70" class="cj-spark" aria-hidden="true"><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#0D3990" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><line x1="${pts[i][0]}" x2="${pts[i][0]}" y1="4" y2="66" stroke="#C89021" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="5" fill="#C89021" stroke="#fff" stroke-width="2"/></svg>`;
 }
 return `<div class="cj-stage">${cmTree(st,c.shares)}<div><span class="cj-eyebrow">${esc(cmMon(k))}</span><h3>${CM_ST[st][1]}</h3><p>${esc(CM_ST[st][2])}</p></div></div>
<div class="vc-prog" aria-hidden="true"><i style="width:${pc}%"></i></div><p class="vc-progt">${nxs?`${nxs[0]-c.gp} more growth points to become a ${nxs[1].toLowerCase()}`:'Fully grown'}</p>${spark}`;
}
function cmJourney(D){
 const A=D.A,ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),pend=mine.filter(e=>e.status==='pending').length;
 if(!A.length)return `<div class="cm-head m"><span>MY DIGITAL TWIN</span><b>Your journey starts here</b><small>Your Twin grows from approved savings, shares, reading and attendance.</small></div><div class="cj-card">${cmTree(0,0)}<p class="vc-empty">Nothing has been approved yet. ${pend?`${vcPlural(pend,'entry')} waiting for approval will plant your Twin.`:'Once your first entry is approved, your Twin will appear here.'}</p></div>`;
 const mom=cmMoments(A).reverse(),cand=[['sv',c.savings,CM_MS.sv],['sh',c.shares,CM_MS.sh],['rd',c.rd,CM_MS.rd],['at',c.att,CM_MS.at]].map(x=>({id:x[0],f:cmNext(x[2],x[1])?x[1]/cmNext(x[2],x[1]):1,nx:cmNext(x[2],x[1])})).filter(x=>x.nx).sort((a,b)=>b.f-a.f)[0];
 const hint={sv:'Your next saving moves your Twin toward its next savings milestone.',sh:'Your next share will add fruit to your Twin.',rd:'Record this month’s reading to extend your reading streak.',at:'Attending the next meeting brings you closer to your next attendance milestone.'};
 return `<div class="cm-head m"><span>MY DIGITAL TWIN</span><b>${cmMon(ms[0])} to today</b><small>Drag the slider to see how your Twin looked in any month.</small></div>
<div class="cj-card"><div id="cmjv">${cmJView(A)}</div>${ms.length>1?`<label class="cj-sl"><span>Go back in time</span><input type="range" min="0" max="${ms.length-1}" value="${i}" aria-label="Month" aria-valuetext="${cmMon(k)}" oninput="cmJ(this.value)"></label>`:''}</div>
<h3 class="cx-sec">Chapters</h3><div class="cj-chs" id="cmjc">${['sv','sh','rd','at'].map(id=>cmChap(id,A,c,k)).join('')}</div>
${cand?`<div class="cj-next"><b>Your Twin’s next step</b><p>${esc(hint[cand.id])}</p></div>`:''}${pend?`<p class="vc-help">${vcPlural(pend,'entry')} awaiting approval will grow your Twin once approved.</p>`:''}
<h3 class="cx-sec">Your story so far</h3>${mom.length?`<ol class="cj-story">${mom.map(m=>`<li><button type="button" onclick="cmJGo('${m.k}')"><span aria-hidden="true">${m.ic}</span><b>${esc(m.t)}</b><small>${cmMon(m.k)}</small></button></li>`).join('')}</ol>`:'<p class="vc-empty">Your first milestone is close.</p>'}`;
}
function cmJ(v){cmJi=Number(v);const A=cmData().A,e=$('cmjv');if(e)e.innerHTML=cmJView(A);const ms=cmMonths(A),k=ms[Math.min(cmJi,ms.length-1)],c=cmCum(A,k),ch=$('cmjc');if(ch)ch.innerHTML=['sv','sh','rd','at'].map(id=>cmChap(id,A,c,k)).join('')}
function cmJGo(k){const ms=cmMonths(cmData().A),i=ms.indexOf(k);if(i<0)return;cmJi=i;cmRe();jumpTop()}
function cmJcSet(id){cmJc=cmJc===id?'':id;cmRe()}
function cmTwinCard(D){
 if(!D.A.length)return `<button type="button" class="cj-mini" onclick="cmSet('jr')"><span class="cj-mt">${cmTree(0,0)}</span><span><b>Your Digital Twin</b><small>Starts growing once your first entry is approved</small></span><i aria-hidden="true">›</i></button>`;
 const c=cmCum(D.A,ym(new Date())),st=cmStage(c.gp),nx=CM_ST[st+1],pc=nx?Math.round((c.gp-CM_ST[st][0])*100/(nx[0]-CM_ST[st][0])):100;
 return `<button type="button" class="cj-mini" onclick="cmSet('jr')"><span class="cj-mt">${cmTree(st,c.shares)}</span><span><b>Your Twin is a ${CM_ST[st][1].toLowerCase()}</b><small>${nx?`${nx[0]-c.gp} points to ${nx[1].toLowerCase()}`:'Fully grown'} · Open my journey</small><span class="vc-prog" aria-hidden="true"><i style="width:${pc}%"></i></span></span><i aria-hidden="true">›</i></button>`;
}

/* ---------- Reflections: reactions, comments, replies ---------- */
function cmRefCard(p){
 const R=reacts.filter(r=>r.post===p.id),my=R.find(r=>r.uid===U.uid),cs=posts.filter(c=>c.kind==='comment'&&c.parent===p.id).sort((a,b)=>cmMs(a)-cmMs(b)),open=cmOpen===p.id,soc=cmCanSocial();
 const rx=CM_RX.map(r=>{const n=R.filter(x=>x.kind===r[0]).length,on=my&&my.kind===r[0];return `<button type="button" class="cc-rx${on?' on':''}" aria-pressed="${!!on}" aria-label="${r[2]}${n?', '+n:''}"${soc?` onclick="cmReact('${p.id}','${r[0]}')"`:' disabled'}><span aria-hidden="true">${r[1]}</span>${r[2]}${n?`<em>${n}</em>`:''}</button>`}).join('');
 return `<article class="vc-item cc-post"><div class="vc-ih">${cmAv(p.name)}<div class="vc-who"><b>${esc(p.name)}</b><span>${when(p)}</span></div><span class="vc-chip is-anon">${esc(p.title)}</span></div><p class="vc-text">${esc(p.body)}</p><div class="cc-rxs" role="group" aria-label="Reactions">${rx}</div><button type="button" class="cc-more" aria-expanded="${open}" onclick="cmToggle('${p.id}')">${cs.length?vcPlural(cs.length,'comment'):(soc?'Add a comment':'No comments yet')}<i aria-hidden="true">${open?'▴':'▾'}</i></button>${open?cmThreadBox(p,cs):''}</article>`;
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
  return `<article class="vc-item cc-circ"><div class="vc-ih"><span class="cm-pos" aria-hidden="true">📖</span><div class="vc-who"><b>${esc(c.book)}</b><span>Started by ${esc(c.name)} · ${vcPlural(ms.length,'member')} · ${vcPlural(np,'message')}</span></div>${inn?'<span class="vc-chip is-ok">You are in</span>':''}</div>${c.about?`<p class="vc-text">${esc(c.about)}</p>`:''}<div class="cc-avs" aria-hidden="true">${ms.slice(0,6).map(m=>cmAv(m.name)).join('')}</div><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ${inn?'ghost':'p'} sm" onclick="cmCircOpen('${c.id}')">${inn?'Open':'View'}</button></div></article>`}).join(''):'<p class="vc-empty">No study circles yet. Start the first one.</p>';
 return `<div class="cm-head b"><span>STUDY CIRCLES</span><b>${circles.length}</b><small>small groups reading and learning together</small></div>${form}${list}`;
}
function cmCircView(c){
 const ms=cmMembersOf(c.id),inn=cmIn(c.id),ps=circPosts.filter(p=>p.circle===c.id).sort((a,b)=>cmMs(a)-cmMs(b)),soc=cmCanSocial();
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
 profs.forEach(p=>add(p.id,p.name));posts.forEach(p=>add(p.uid,p.name));circMem.forEach(m=>add(m.uid,m.name));cmConvs().forEach(c=>add(c.id,c.name));
 return Object.entries(map).map(x=>({id:x[0],name:x[1]})).sort((a,b)=>a.name.localeCompare(b.name));
}
function cmConvList(){
 const cs=cmConvs();
 return cs.length?cs.map(c=>`<button type="button" class="cc-conv${c.un?' un':''}" onclick="cmOpenT('${c.id}')">${cmAv(c.name)}<span><b>${esc(c.name)}</b><small>${c.last.from===U.uid?'You: ':''}${esc(c.last.body.slice(0,60))}</small></span><span class="cc-ct">${c.un?`<em>${c.un}</em>`:''}<small>${cmT(c.last)}</small></span></button>`).join(''):'<p class="vc-empty">No messages yet. Start a conversation with a fellow member.</p>';
}
function cmPeopleList(q){
 q=(q||'').toLowerCase().trim();const l=cmPeople().filter(p=>!q||p.name.toLowerCase().includes(q));
 return l.length?l.map(p=>`<button type="button" class="cc-conv" onclick="cmOpenT('${p.id}')">${cmAv(p.name)}<span><b>${esc(p.name)}</b><small>Send a private message</small></span></button>`).join(''):'<p class="vc-empty">No members found. Members appear here once they post, join a circle or list themselves in the directory.</p>';
}
function cmBubbles(){
 const c=cmConvs().find(x=>x.id===cmThread);
 return c?c.list.map(m=>`<div class="cc-b${m.from===U.uid?' me':''}"><p>${esc(m.body)}</p><small>${cmT(m)}</small></div>`).join(''):'<p class="vc-empty">No messages yet. Say hello.</p>';
}
function cmMsg(D){
 if(!cmCanSocial())return `<div class="cm-head r"><span>MESSAGES</span><b>Members only</b><small>Private messages are between members.</small></div>`;
 if(cmThread){
  const nm=(cmConvs().find(c=>c.id===cmThread)||cmPeople().find(p=>p.id===cmThread)||{}).name||'Member';
  return `<div class="cm-head r"><span>PRIVATE MESSAGE</span><b>${esc(nm)}</b><small>Only you and ${esc(nm)} can read this.</small></div><div class="cc-bubbles" id="cmthread" role="log" aria-live="polite">${cmBubbles()}</div><div class="cc-comp"><textarea id="cmdm" data-d="1" rows="2" maxlength="500" placeholder="Write a message" aria-label="Write a message">${esc(cmD.x.cmdm||'')}</textarea><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" onclick="cmSend()">Send</button></div><div id="cmdmm" class="msg" role="status"></div></div>`;
 }
 return `<div class="cm-head r"><span>MESSAGES</span><b>${cmConvs().length}</b><small>private conversations with members</small></div>
<div class="vc-row"><button type="button" class="vc-btn ${cmNew?'ghost':'p'}" onclick="cmNew=!cmNew;cmPq='';cmRe()">${cmNew?'Close':'New message'}</button></div>
${cmNew?`<section class="vc-card"><h3>Choose a member</h3><label class="dr-search" for="cmpq">Search members</label><input id="cmpq" type="search" autocomplete="off" placeholder="Name" value="${esc(cmPq)}" oninput="cmPf(this.value)"><div id="cmpl" class="cc-convs">${cmPeopleList(cmPq)}</div></section>`:''}
<div id="cmconv" class="cc-convs">${cmConvList()}</div>`;
}
function cmPf(v){cmPq=v;const e=$('cmpl');if(e)e.innerHTML=cmPeopleList(v)}
function cmOpenT(id){cmThread=id;cmNew=false;cmMark(id);cmRe();cmScroll()}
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
 const n=msgs.length;try{await cmReload()}catch(e){return}
 if(msgs.length===n)return;
 const t=$('cmthread');
 if(t){t.innerHTML=cmBubbles();t.scrollTop=t.scrollHeight;cmMark(cmThread)}else if($('cmconv'))$('cmconv').innerHTML=cmConvList();
}
setInterval(cmPoll,20000);
