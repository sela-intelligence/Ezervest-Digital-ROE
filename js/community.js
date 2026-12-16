/* COMMUNITY: the "Member engagement" hub (route com).
   Dashboards: Today (what needs you), News (club announcements), Motivation (a daily thought), Gallery, Messages, My activity (rings and badges).
   Uses the existing collections posts, votes, surveys, responses, polls, pollBallots, motions, ballots and events with the same stored fields as before:
   no change to firestore.rules or saved data. Uses the Voice (.vc) styles plus SECTION 36. */
let roster=[],cmRegd='',reacts=[],gallery=[],msgs=[];
let cmCast=false,cmPickMany=false,cmSel={},cmCastAtt=null;
let cmMoI=-1,cmTab='home',cmFilter='all',cmFlash='',cmBusy=false,cmUid='',cmNoSave=false,cmD={bt:'',ba:'',rt:'',rb:'',x:{}},cmOpen='',cmReply='',cmThread='',cmNew=false,cmCmp='',cmPq='',cmJi=-1,cmJc='';
const cmCanVote=()=>!['admin'].includes(me.role),cmCanPost=()=>true,cmCanSocial=()=>!['admin'].includes(me.role);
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
function cmSet(t){if(t!=='msg'){cmMq='';cmMf='all';atReset('dm');atReset('bc');cmSel={};cmCastAtt=null;cmPickMany=false}cmCast=false;if(t==='motiv'&&cmTab!=='motiv')cmMoI=-1;if(t==='news'&&cmTab!=='news'){cmNf='all';cmNq='';cmNForm=false;cmNEdit='';cmNOpen={};cmNArt='';cmNSince=cmSg('news')}if(t==='gal')cmGalSeen();cmGalSel='';cmTab=t;cmCmp='';cmFilter='all';cmThread='';cmNew=false;render();jumpTop()}
/* Community navigation v3: a dashboard home (cmHome) of tiles; every tile opens its own page (cmSet) with a back button (cmBar).
   Page ids: today, news, motiv, gal, msg, jr, me. Directory opens the existing ppl page. */
const CM_SVG=p=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const CM_TI={
 today:CM_SVG('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>'),
 news:CM_SVG('<path d="M5 4h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2z"/><path d="M18 9h1.5A1.5 1.5 0 0 1 21 10.5V17a2 2 0 0 1-2 2h-1M8.5 8.5h6M8.5 12h6M8.5 15.5h3.5"/>'),
 motiv:CM_SVG('<path d="M12 3l2.5 5.4 5.9.7-4.4 4 1.2 5.8L12 16l-5.2 2.9L8 13.1l-4.4-4 5.9-.7z"/>'),
 gal:CM_SVG('<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><circle cx="9" cy="10.5" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5L20 17"/>'),
 msg:CM_SVG('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/>'),
 mic:CM_SVG('<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5M9 20.5h6"/>'),
 me:CM_SVG('<path d="M3.5 17l6-6 4 4 7-8"/><path d="M15.5 7h5v5"/>'),
 twin:CM_SVG('<path d="M12 21v-8"/><path d="M12 13c0-4 2.6-6.5 7-6.5 0 4-2.6 6.5-7 6.5z"/><path d="M12 15c0-3-2-5-5.5-5 0 3 2 5 5.5 5z"/>'),

 biz:CM_SVG('<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5.9 1.1.9 1.7V16h5.4v-.5c0-.6.3-1.2.9-1.7A6 6 0 0 0 12 3z"/>'),
 dir:CM_SVG('<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.9 3.1-6.5 7-6.5s7 2.6 7 6.5"/>')
},CM_LABEL={home:'Community',today:'Today',news:'News',motiv:'Motivation',gal:'Gallery',msg:'Messages',me:'My activity',biz:'Business proposal'};
function cmBack(){
 if(cmTab==='msg'&&cmCast){cmCast=false;cmNew=true;cmPickMany=true;cmRe();jumpTop();return}
 if(cmTab==='msg'&&cmThread){cmThread='';atReset('dm');cmRe();jumpTop();return}
 cmSet('home');
}
const cmBar=()=>`<button type="button" class="cx-back" onclick="cmBack()" aria-label="Back to ${cmTab==='msg'&&cmThread?'messages':'Community home'}"><span aria-hidden="true">‹</span>${cmTab==='msg'&&cmThread?'Messages':'Community'}</button>`;
/* one dashboard tile: tone = navy | gold | blue */
const cmTile=(cls,tone,icon,title,sub,badge,go)=>`<button type="button" class="cx-tile ${cls||''} t-${tone}" onclick="${go}"><span class="cx-ti" aria-hidden="true">${icon}</span><span class="cx-tt"><b>${title}</b><small>${sub}</small></span>${badge?`<em class="cx-tb${tone==='feat'?'':' bl'}" aria-label="${badge}">${badge}</em>`:'<span class="cx-tg" aria-hidden="true">›</span>'}</button>`;
/* Meetings tile: shows "Live" while an audio meeting is on, otherwise the next one */
const cmMeetLive=()=>typeof mtList!=='undefined'&&mtList.some(m=>m.status==='live');
function cmMeetSub(){
 if(typeof mtList==='undefined')return 'Join audio meetings';
 if(mtList.some(m=>m.status==='live'))return 'A meeting is live now';
 const n=mtList.filter(m=>m.status==='scheduled'&&mtEnd(m)>Date.now()).sort((a,b)=>mtMs(a)-mtMs(b))[0];
 return n?'Next: '+esc(mtDay(mtMs(n)))+' · '+mtHM(mtMs(n)):'Join audio meetings';
}
function cmHome(D,need){
 const gc=gallery.length,ms=cmConvs().length,soc=cmCanSocial(),cur=D.A.length?cmCum(D.A,ym(new Date())):null,stg=cur?cmStage(cur.gp):0,nxt=CM_ST[stg+1];
 const twin=!cur?'Starts with your first entry':CM_ST[stg][1]+(nxt?' · '+(nxt[0]-cur.gp)+' pts to '+nxt[1].toLowerCase():' · fully grown');
 const nextEv=D.ev?esc(D.ev.title||'Next event'):'',nw=cmNewsList()[0];
 const twinIc=CM_TI.twin;
 return `<div class="cx-hero"><h2>Community</h2><p><span class="cx-dot${need?' n':''}" aria-hidden="true">${need||'✓'}</span>${need?`${vcPlural(need,'thing')} waiting for you today.`:'You are up to date.'}</p></div>
<div class="cx-grid">${cmTile(soc?'':'wide','navy',CM_TI.today,'Today',need?`${need} waiting${nextEv?' · next: '+nextEv:''}`:(nextEv?'Next: '+nextEv:'Surveys, votes and events'),need,"cmSet('today')")}${soc?cmTile('','navy',CM_TI.biz,'Business Proposal','Pitch an idea for investment',0,"cmSet('biz')"):''}</div>
<h3 class="cx-grp">Stay inspired</h3><div class="cx-grid">${cmTile('','navy',CM_TI.news,'News',D.al.news?vcPlural(D.al.news,'new update'):nw?esc(nw.title||'Latest update'):'Updates from the club',D.al.news,"cmSet('news')")}${cmTile('','navy',CM_TI.motiv,'Motivation','A thought to keep you going',0,"cmSet('motiv')")}</div>
<h3 class="cx-grp">Connect</h3><div class="cx-grid">${cmTile('','gold',CM_TI.gal,'Gallery',D.al.gal?vcPlural(D.al.gal,'new photo'):gc?vcPlural(gc,'photo'):'Photos from our community',D.al.gal,"cmSet('gal')")}${cmTile('','gold',CM_TI.msg,'Messages',!soc?'Members only':D.al.msg?D.al.msg+' new':ms?vcPlural(ms,'chat'):'Talk privately',D.al.msg,"cmSet('msg')")}${cmTile('','gold',CM_TI.dir,'Member directory','Find and meet fellow members',0,"goTab('ppl')")}${cmTile('','gold',CM_TI.mic,'Meetings',cmMeetSub(),cmMeetLive()?'Live':0,"goTab('meetings')")}</div>
<h3 class="cx-grp">Growth</h3><div class="cx-grid">${cmTile('wide','blue',CM_TI.me,'My activity',D.bd.length?vcPlural(D.bd.length,'badge'):'Earn your first badge',0,"cmSet('me')")}</div>`;
}
function cmFilt(f){cmFilter=f;render()}
function cmRing(p,val,lab,c){const r=26,L=2*Math.PI*r,d=Math.max(0,Math.min(1,p))*L;return `<div class="cm-ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="bg"/><circle cx="32" cy="32" r="${r}" class="fg" style="stroke:${c};stroke-dasharray:${d.toFixed(1)} ${L.toFixed(1)}${d<=0?';stroke-opacity:0':''}"/></svg><b>${val}</b><span>${lab}</span></div>`}
function cmData(){
 const now=new Date(),A=mine.filter(e=>e.status==='approved'),canV=cmCanVote();
 const sv=canV?svs.filter(s=>s.status==='open'&&!resp.some(r=>r.survey===s.id)).length:0;
 const pl=canV?polls.filter(p=>p.status==='open'&&!pollBallots.some(b=>b.id===p.id+'_'+U.uid)).length:0;
 const mt=canV?motions.filter(m=>m.status==='open'&&!ballots.some(b=>b.motion===m.id)).length:0;
 const ev=events.filter(e=>e.start&&e.start.toDate&&e.start.toDate()>now)[0];
 return{al:cmAlerts(),sv,vt:pl+mt,ev,A,bd:badges(A),canV,unread:cmConvs().filter(c=>c.un).length};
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
  if(!U||!me||rosterTried===U.uid||!['admin','treasurer','secretary','chairperson','vice','legal','publicity','projects'].includes(me.role))return;
  rosterTried=U.uid;
  const have=new Map(roster.map(r=>[r.id,r.name])),need=Object.values(members||{}).filter(m=>m&&m.id&&m.id!==U.uid&&m.status==='active'&&m.role!=='admin'&&m.name&&have.get(m.id)!==m.name);
  for(let i=0;i<need.length;i+=10){const b=db.batch();need.slice(i,i+10).forEach(m=>b.set(db.collection('roster').doc(m.id),{name:m.name,updatedAt:TS()}));await b.commit();need.slice(i,i+10).forEach(m=>{roster=[...roster.filter(r=>r.id!==m.id),{id:m.id,name:m.name}]})}
 }catch(e){console.warn('Member roster update skipped:',e&&e.code||e)}
}
function com(){
 cmRegister();
 if(cmUid!==U.uid){cmUid=U.uid;cmTab='home';cmFilter='all';cmFlash='';cmD={bt:'',ba:'',rt:'',rb:'',x:{}};cmOpen='';cmReply='';cmThread='';cmNew=false;cmCast=false;cmPickMany=false;cmSel={};cmCastAtt=null;cmCmp='';cmJi=-1;cmJc=''}else if(!cmNoSave)cmSave();
 cmNoSave=false;const D=cmData(),fl=cmFlash;cmFlash='';
 const need=D.sv+D.vt+D.unread;
 const page=cmTab==='news'?cmNews(D):cmTab==='motiv'?cmMotiv(D):cmTab==='me'?cmMe(D):cmTab==='gal'?cmGal(D):cmTab==='msg'?cmMsg(D):cmTab==='today'?cmToday(D,need):cmTab==='biz'?cmBiz(D):'';
 const flash=fl?`<div class="vc-flash" role="status">${esc(fl)}</div>`:'';
 if(cmTab==='home'||!page)return `<div class="vc cm cx cx-home">${flash}${cmHome(D,need)}</div>`;
 if(cmTab==='msg'&&(cmThread||cmCast)&&cmCanSocial())return `<div class="vc cm cx cm-chat">${flash}${page}</div>`;
 return `<div class="vc cm cx cx-page">${cmBar()}<div role="region" aria-label="${CM_LABEL[cmTab]||'Community'}">${flash}${page}</div></div>`;
}
function cmToday(D,need){
 const rows=[];
 if(D.canV){
  rows.push(cmRow('survey',1,'Surveys',D.sv?'Takes about a minute each':'Nothing waiting',D.sv,"goTab('voice')"));
  rows.push(cmRow('vote',2,'Votes and polls',D.vt?'Motions and polls need your vote':'Nothing open',D.vt,"goTab('vote')"));
 }
 if(cmCanSocial())rows.push(cmRow('msg',5,'Messages',D.unread?'New messages from members':'Talk privately with a member',D.unread,"cmSet('msg')"));
 const when=D.ev?D.ev.start.toDate():null,
 ev=`<div class="cx-card cx-when"><div class="cx-date" aria-hidden="true"><i>${when?when.toLocaleDateString('en-GB',{month:'short'}).toUpperCase():'NEXT'}</i><b>${when?when.getDate():'–'}</b></div><div><h3>${D.ev?esc(D.ev.title||'Next event'):'Nothing scheduled'}</h3><p>Events and meetings</p></div><button type="button" class="vc-btn ghost sm cx-cal" onclick="goTab('cal')">Calendar</button></div>`;
 return `<div class="cm-head t"><span>TODAY</span><b>${need?vcPlural(need,'thing')+' waiting':'All caught up'}</b><small>${need?'Take a minute to clear these.':'Nothing needs you right now.'}</small></div>
<h3 class="cx-sec first">Needs your attention</h3><div class="cx-card cx-list">${rows.join('')}</div>
<h3 class="cx-sec">Coming up</h3>${ev}`;
}
/* ---------- News and Motivation ---------- */
const CM_QUOTES=[
 ['Do not save what is left after spending, but spend what is left after saving.','Warren Buffett'],
 ['The best time to plant a tree was twenty years ago. The second best time is now.','Proverb'],
 ['It does not matter how slowly you go as long as you do not stop.','Confucius'],
 ['Beware of little expenses; a small leak will sink a great ship.','Benjamin Franklin'],
 ['An investment in knowledge pays the best interest.','Benjamin Franklin'],
 ['If you want to go fast, go alone. If you want to go far, go together.','African proverb'],
 ['Alone we can do so little; together we can do so much.','Helen Keller'],
 ['Little by little, a little becomes a lot.','African proverb'],
 ['Fall seven times, stand up eight.','Japanese proverb'],
 ['The stock market is a device for transferring money from the impatient to the patient.','Warren Buffett'],
 ['Success is the sum of small efforts, repeated day in and day out.','Robert Collier'],
 ['Start where you are. Use what you have. Do what you can.','Arthur Ashe'],
 ['A journey of a thousand miles begins with a single step.','Lao Tzu'],
 ['Wealth consists not in having great possessions, but in having few wants.','Epictetus'],
 ['Risk comes from not knowing what you are doing.','Warren Buffett'],
 ['Well done is better than well said.','Benjamin Franklin'],
 ['Many hands make light work.','Proverb'],
 ['Discipline is the bridge between goals and accomplishment.','Jim Rohn'],
 ['Never spend your money before you have earned it.','Thomas Jefferson'],
 ['Rome was not built in a day.','Proverb']
];
/* ---------- News ----------
   Reads up to newsLim announcements (30, "Show older" adds 30 more). Pinned posts stay on top. New posts since the member's last visit show a
   "New" chip and add to the Community badge. Officers (Administrator, Secretary, Publicity, Chairperson) post here; only the Administrator edits, pins or deletes.
   Optional announcement fields: authorName, important, pinned (see firestore.rules). Older posts without them display as before. */
let newsAll=[],newsLim=30,newsMore=false,cmNf='all',cmNq='',cmNOpen={},cmNForm=false,cmNEdit='',cmNBusy=false,cmNSince=0;
const cmNewsCan=()=>!!me&&['admin','secretary','publicity','chairperson'].includes(me.role);
const cmNewsBase=()=>(newsAll.length?newsAll:(anns||[])).filter(a=>a&&a.kind!=='book'&&annVisible(a));
const cmNewsList=()=>cmNewsBase().slice().sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||annTime(b)-annTime(a));
const cmNewsFresh=(a,since)=>!!U&&a.createdBy!==U.uid&&annTime(a)>since;
const cmRel=ms=>{if(!ms)return'';const m=Math.floor((Date.now()-ms)/6e4);if(m<1)return'Just now';if(m<60)return m+' min ago';const h=Math.floor(m/60);if(h<24)return h+' h ago';const d=new Date(ms),n=new Date();return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'})};
const cmLink=s=>esc(s).replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g,u=>`<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
function cmNewsSeen(){let m=0;cmNewsBase().forEach(a=>{m=Math.max(m,cmMs(a))});if(m)cmSs('news',m)}
function cmNewsFiltered(){
 const q=cmNq.toLowerCase().trim();
 return cmNewsList().filter(a=>(cmNf==='all'||(cmNf==='new'?cmNewsFresh(a,cmNSince):cmNf==='imp'?!!a.important:a.kind===cmNf))&&(!q||((a.title||'')+' '+(a.body||'')).toLowerCase().includes(q)));
}
/* Modern news layout: a featured story, a grid of story cards (photo, headline, excerpt), and a full article view (cmNArt). */
let cmNArt='';
const cmNPlain=t=>String(t||'').replace(/\s+/g,' ').trim();
const cmNMins=a=>Math.max(1,Math.round(cmNPlain(a.body).split(' ').length/200));
const cmNWho=a=>a.authorName||(roster.find(r=>r.id===a.createdBy)||{}).name||'Club office';
function cmNWhen(a,long){const ms=annTime(a);if(!ms)return'';return long?new Date(ms).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'}):(Date.now()-ms<864e5?cmRel(ms):new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))}
function cmNChips(a){return [a.pinned?'<span class="vc-chip">📌 Pinned</span>':'',a.important?'<span class="vc-chip is-wait">Important</span>':'',a.tpl==='payment'?'<span class="vc-chip is-anon">Payment</span>':a.kind==='meeting'?'<span class="vc-chip is-anon">Meeting</span>':'<span class="vc-chip is-anon">News</span>',annScheduled(a)?'<span class="vc-chip is-wait">Scheduled</span>':'',annExpired(a)?'<span class="vc-chip">Expired</span>':'',cmNewsFresh(a,cmNSince)?'<span class="vc-chip is-ok">New</span>':''].join('')}
function cmNThumb(a){return a.hasPhoto?`<figure class="nw-thumb ap-fig"><img data-annphoto="${esc(a.id)}" alt=""  decoding="async"></figure>`:`<div class="nw-thumb ph k-${a.kind==='meeting'?'meeting':'news'}" aria-hidden="true"><span>${a.kind==='meeting'?'📅':'📰'}</span></div>`}
function cmNewsCard(a,feat){
 const ex=cmNPlain(a.body),cut=feat?240:130,txt=ex.length>cut?ex.slice(0,cut).trimEnd()+'…':ex;
 return `<article class="nw-card${feat?' feat':''}${a.important?' imp':''}" onclick="cmNOpenArt('${a.id}')">${cmNThumb(a)}<div class="nw-txt"><div class="nw-chips">${cmNChips(a)}</div><h3><button type="button" class="nw-t" onclick="event.stopPropagation();cmNOpenArt('${a.id}')">${esc(a.title)}</button></h3><p class="nw-ex">${esc(txt)}</p><div class="nw-meta">${esc([cmNWho(a),cmNWhen(a),cmNMins(a)+' min read'].filter(Boolean).join(' · '))}</div>${annCardStats(a)}</div></article>`;
}
function cmNewsCards(){
 const L=cmNewsFiltered();
 if(!L.length)return `<p class="vc-empty">${cmNq||cmNf!=='all'?'No stories match. Clear the search or choose All.':'No news yet. Announcements from the club appear here.'}</p>`;
 const lead=cmNf==='all'&&!cmNq,top=lead?L[0]:null,rest=lead?L.slice(1):L;
 return (top?cmNewsCard(top,true):'')+(rest.length?`${top?'<h2 class="nw-sec">Latest stories</h2>':''}<div class="nw-grid">${rest.map(x=>cmNewsCard(x,false)).join('')}</div>`:'');
}
function cmNArticle(a){
 const adm=!!me&&me.role==='admin',paras=String(a.body||'').split(/\n{2,}/).filter(x=>x.trim()).map(x=>`<p>${cmLink(x.trim())}</p>`).join('');
 const tools=adm?`<div class="cn-tools"><button type="button" class="vc-btn sm ghost" onclick="cmNPin('${a.id}',${a.pinned?'false':'true'})">${a.pinned?'Unpin':'Pin'}</button><button type="button" class="vc-btn sm ghost" onclick="cmNEditOpen('${a.id}')">Edit</button><button type="button" class="vc-btn sm ghost" onclick="cmNDel('${a.id}')">Delete</button></div>`:'';
 return `<article class="nw-art${a.important?' imp':''}"><button type="button" class="nw-back" onclick="cmNBack()">‹ All news</button><div class="nw-chips">${cmNChips(a)}</div><h1>${esc(a.title)}</h1><div class="nw-meta big">${esc(['By '+cmNWho(a),cmNWhen(a,true),cmNMins(a)+' min read'+(a.editedAt?' · edited':'')].filter(Boolean).join(' · '))}</div>${annPhotoHtml(a)}${annGalleryHtml(a)}<div class="nw-body">${paras}</div>${a.file&&typeof c2Link==='function'?`<div class="nw-att">${c2Link(a)}</div>`:''}${annArticleExtras(a)}${tools}</article>${annRelated(a)}`;
}
function cmNOpenArt(id){if(typeof ccCloseThread==='function')ccCloseThread();cmNArt=id;cmNForm=false;cmNEdit='';annMarkRead(id);cmRe();jumpTop()}
function cmNBack(){if(typeof ccCloseThread==='function')ccCloseThread();cmNArt='';cmRe();jumpTop()}
function cmNewsForm(){
 const x=cmD.x,adm=!!me&&me.role==='admin',k=x.nwk==='meeting'?'meeting':'news',n=(x.nwb||'').length;
 return `<section class="vc-card cn-form"><h3>${cmNEdit?'Edit announcement':'New announcement'}</h3>
<label class="cn-lb" for="nwk">Type</label><select id="nwk" data-d="1"><option value="news"${k==='news'?' selected':''}>News</option><option value="meeting"${k==='meeting'?' selected':''}>Meeting</option></select>
<label class="cn-lb" for="nwt">Title</label><input id="nwt" data-d="1" maxlength="120" autocomplete="off" value="${esc(x.nwt||'')}" placeholder="Short headline">
<label class="cn-lb" for="nwb">Message</label><textarea id="nwb" data-d="1" rows="5" maxlength="1000" oninput="cmNCount(this)" placeholder="What do members need to know?">${esc(x.nwb||'')}</textarea><small id="nwc" class="cn-count">${n}/1000</small>
<label class="cn-ck"><input type="checkbox" id="nwi" ${x.nwi?'checked':''} onchange="cmD.x.nwi=this.checked?'1':''"> Mark as important</label>
${adm?`<label class="cn-ck"><input type="checkbox" id="nwp" ${x.nwp?'checked':''} onchange="cmD.x.nwp=this.checked?'1':''"> Pin to the top</label>`:''}
${cmNEdit?'':annFormExtras('cm')}
<p class="cn-hint">Members see it on their Home screen and in News.</p>
<div class="vc-row"><button type="button" class="vc-btn ghost sm" onclick="cmNCancel()">Cancel</button><span class="vc-gap"></span><button type="button" class="vc-btn sm p" onclick="cmNPost()" ${cmNBusy?'disabled':''}>${cmNEdit?'Save changes':'Post to all members'}</button></div><div id="nwm" class="msg" role="status"></div></section>`;
}
function cmNews(D){
 cmNewsSeen();annLoadSocial();
 if(cmNArt){const art=cmNewsBase().find(x=>x.id===cmNArt);if(art&&!cmNForm)return cmNArticle(art);cmNArt=''}
 const all=cmNewsList(),fresh=all.filter(a=>cmNewsFresh(a,cmNSince)).length,imp=all.filter(a=>a.important).length,can=cmNewsCan();
 const chip=(id,lb,n)=>`<button type="button" aria-pressed="${cmNf===id}" onclick="cmNFilt('${id}')">${lb}${n?` <em>${n}</em>`:''}</button>`;
 const bar=all.length>3?`<div class="cn-search"><label class="dr-search cn-sr" for="cmnq">Search news</label><input id="cmnq" type="search" autocomplete="off" placeholder="Search stories" value="${esc(cmNq)}" oninput="cmNSearch(this.value)"></div>`:'';
 return `<header class="nw-mast"><h1>Junior Investors News</h1><p>${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${fresh?', '+fresh+' new':''}</p></header>
${can?`<div class="vc-row"><button type="button" class="vc-btn ${cmNForm?'ghost':'p'}" onclick="cmNToggle()">${cmNForm?'Close':'Post an announcement'}</button></div>`:''}
${can&&cmNForm?cmNewsForm():''}
${bar}${all.length>1||cmNf!=='all'?`<div class="vc-chips nw-tabs" role="group" aria-label="Filter news">${chip('all','All',0)}${chip('new','New',fresh)}${chip('news','News',0)}${chip('meeting','Meetings',0)}${imp?chip('imp','Important',imp):''}</div>`:''}
<div id="cmnl" class="nw-list">${cmNewsCards()}</div>${newsMore?`<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ghost sm" onclick="cmNOlder()">Show older</button><span class="vc-gap"></span></div>`:''}`;
}
function cmNFilt(f){cmNf=f;cmRe()}
function cmNSearch(v){cmNq=v;const e=$('cmnl');if(e)e.innerHTML=cmNewsCards()}
function cmNMore(id){cmNOpenArt(id)}
function cmNCount(t){const e=$('nwc');if(e)e.textContent=t.value.length+'/1000'}
function cmNToggle(){cmSave();cmNForm=!cmNForm;if(!cmNForm)cmNClear();cmRe()}
function cmNClear(){['nwt','nwb','nwk','nwi','nwp'].forEach(k=>{delete cmD.x[k]});cmNEdit='';annReset('cm')}
function cmNCancel(){cmNClear();cmNForm=false;cmRe()}
function cmNEditOpen(id){const a=cmNewsBase().find(x=>x.id===id);if(!a)return;cmD.x={...cmD.x,nwt:a.title||'',nwb:a.body||'',nwk:a.kind==='meeting'?'meeting':'news',nwi:a.important?'1':'',nwp:a.pinned?'1':''};cmNEdit=id;cmNArt='';cmNForm=true;cmRe();jumpTop()}
async function cmNOlder(){newsLim+=30;try{await cmReload()}catch(e){}cmRe()}
async function cmNPost(){
 if(cmNBusy)return;cmSave();const x=cmD.x,t=(x.nwt||'').trim(),b=(x.nwb||'').trim(),k=x.nwk==='meeting'?'meeting':'news',adm=!!me&&me.role==='admin';
 try{
  if(!cmNewsCan())throw'You do not have permission to post news.';
  if(!t)throw'Add a title.';if(!b)throw'Write the announcement.';cmNBusy=true;
  if(cmNEdit){
   if(!adm)throw'Only the Administrator can edit an announcement.';
   await db.collection('announcements').doc(cmNEdit).update({title:t.slice(0,120),body:b.slice(0,1000),kind:k,important:!!x.nwi,pinned:!!x.nwp,editedAt:TS()});
  }else{
   const d={title:t.slice(0,120),body:b.slice(0,1000),kind:k,createdBy:U.uid,createdAt:TS(),authorName:me.name,important:!!x.nwi};
   if(adm&&x.nwp)d.pinned=true;
   annCheckText(d.title,d.body);
   await annPublish(d,'cm');
  }
  const edited=!!cmNEdit;cmNClear();cmNForm=false;await cmReload();cmFlash=edited?'Announcement updated.':'Announcement posted.';cmRe();jumpTop();
 }catch(e){if($('nwm'))note('nwm',(e&&e.code==='permission-denied')?'Not allowed. Publish the updated Firestore rules, then try again.':e)}
 finally{cmNBusy=false}
}
async function cmNPin(id,on){try{await db.collection('announcements').doc(id).update({pinned:!!on});await cmReload();cmRe()}catch(e){alert('Could not change the pin. '+(e&&e.code==='permission-denied'?'Only the Administrator can do this.':'Try again.'))}}
async function cmNDel(id){
 if(!confirm('Delete this announcement for every member? This cannot be undone.'))return;
 try{const b=db.batch();b.delete(db.collection('announcements').doc(id));{const n=Math.max(1,Math.min(4,+((cmNewsBase().find(x=>x.id===id)||{}).photoCount)||1));if((cmNewsBase().find(x=>x.id===id)||{}).hasPhoto)for(let i=1;i<=n;i++)b.delete(db.collection('annPhotos').doc(i===1?id:id+'_'+i))}await b.commit();cmNArt='';newsAll=newsAll.filter(a=>a.id!==id);anns=(anns||[]).filter(a=>a.id!==id);await cmReload();cmFlash='Announcement deleted.';cmRe()}catch(e){alert('Could not delete. '+(e&&e.code==='permission-denied'?'Only the Administrator can do this.':'Try again.'))}
}
function cmMoNext(){cmMoI=(cmMoI<0?cmQuoteDay():cmMoI)+1;cmRe();jumpTop()}
const cmQuoteDay=()=>{const n=new Date();return Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(n.getFullYear(),0,0))/864e5)};
function cmMotiv(D){
 const N=CM_QUOTES.length,i=((cmMoI<0?cmQuoteDay():cmMoI)%N+N)%N,q=CM_QUOTES[i],more=[1,2,3].map(k=>CM_QUOTES[(i+k)%N]);
 return `<div class="cm-head q"><span>${cmMoI<0?'THOUGHT FOR TODAY':'MOTIVATION'}</span><blockquote class="cm-quote">“${esc(q[0])}”</blockquote><small>${esc(q[1])}</small></div><div class="vc-row"><button type="button" class="vc-btn p" onclick="cmMoNext()">Another thought</button></div>
<h3 class="vc-sec">More to keep you going</h3>${more.map(m=>`<article class="vc-item"><p class="vc-text">“${esc(m[0])}”</p><div class="vc-who"><span>${esc(m[1])}</span></div></article>`).join('')}`;
}
function cmMe(D){
 const nSv=svs.length,aSv=resp.filter(r=>r.uid===U.uid).length,vt=ballots.length+pollBallots.filter(b=>b.uid===U.uid).length;
 return `<div class="cm-head m"><span>MY ACTIVITY</span><b>${D.bd.length} badge${D.bd.length===1?'':'s'}</b><small>earned from saving, shares and attendance</small></div>
<div class="cm-rings">${(()=>{const a=D.A.filter(e=>e.type==='attendance'),pr=a.filter(e=>/^present/i.test(e.detail||'')).length;return cmRing(a.length?pr/a.length:0,pr+'/'+a.length,'Meetings attended','#5AB2EC')})()}${cmRing(nSv?aSv/nSv:0,aSv+'/'+nSv,'Surveys answered','#1673BB')}${cmRing(motions.length?Math.min(1,ballots.length/motions.length):0,vt,'Votes cast','#0E1A66')}</div>
<h3 class="vc-sec">Badges <span>${D.bd.length}</span></h3>${D.bd.length?`<div class="cm-badges">${D.bd.map(b=>`<div><span aria-hidden="true">${b[0]}</span><b>${esc(b[1])}</b></div>`).join('')}</div>`:'<p class="vc-empty">No badges yet. Save regularly or attend meetings to earn them.</p>'}`;
}

/* ================= SECTION B: Twin journey, comments and reactions, gallery, private messages =================
   New collections (see firestore.rules): reactions, messages, gallery.
   Comments and replies reuse posts (kind 'comment', parent = reflection id; a reply has title 're:<comment id>'). */
const CM_RX=[['like','👍','Like'],['inspiring','✨','Inspiring'],['helpful','💡','Helpful']];
const cmMs=p=>p&&p.createdAt&&p.createdAt.toMillis?p.createdAt.toMillis():0;
const cmHue=n=>{let h=0;String(n||'?').split('').forEach(c=>{h=(h*31+c.charCodeAt(0))%360});return h};
const cmAv=n=>`<span class="vc-av" style="--av-h:${cmHue(n)}" aria-hidden="true">${esc(((n||'?').trim()[0]||'?').toUpperCase())}</span>`;
const cmT=p=>p.createdAt&&p.createdAt.toDate?p.createdAt.toDate().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'sending…';
const cmRe=()=>{cmSave();cmNoSave=true;render()};
const cmMon=k=>{const[y,m]=k.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('en-GB',{month:'short',year:'numeric'})};
const cmComposer=(key,ph,go,mid,btn)=>cmCanSocial()?`<div class="cc-comp"><textarea id="${key}" data-d="1" rows="2" maxlength="600" placeholder="${ph}" aria-label="${ph}">${esc(cmD.x[key]||'')}</textarea><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" onclick="${go}">${btn||'Post'}</button></div><div id="${mid}" class="msg" role="status"></div></div>`:'';
async function cmReload(){
 const g=c=>db.collection(c),m=x=>x.docs.map(d=>({id:d.id,...d.data()})),s=q=>q.get().catch(()=>null);
 const r=await Promise.all([s(g('posts').orderBy('createdAt','desc').limit(500)),s(g('reactions')),s(g('gallery').orderBy('createdAt','desc').limit(200)),s(g('messages').where('to','==',U.uid)),s(g('messages').where('from','==',U.uid)),s(g('roster')),s(g('announcements').orderBy('createdAt','desc').limit(newsLim))]);
 if(r[0])posts=m(r[0]);if(r[1])reacts=m(r[1]);if(r[2])gallery=m(r[2]);if(r[3]&&r[4])msgs=[...m(r[3]),...m(r[4])];if(r[5])roster=m(r[5]);if(r[6]){newsAll=m(r[6]);newsMore=r[6].docs.length>=newsLim}
}

/* ---------- Twin journey ---------- */
/* Stage thresholds are PROPOSED (not final policy): validate against real approved records before adoption. */
const CM_ST=[[0,'Seed','Your Twin has just been planted. Every approved contribution from here helps it grow.'],[10,'Sprout','Your Twin has broken through the soil.'],[30,'Sapling','Your Twin is standing on its own now.'],[60,'Young tree','Your Twin is putting out branches.'],[100,'Strong tree','Your Twin is rooted and giving shade.'],[160,'Grove','Your Twin has become a grove that others can rest in.']];
/* Contribution Equivalents (CE): one CE = one month's applicable savings target. CE are a recognition measure ONLY:
   not shares, not ownership, not a cash balance and not a claim on any property. */
const CE_MONTH_CAP=2;                                   /* most CE one calendar month can add (a lump sum cannot buy a high stage) */
const CE_POINTS=[[1,1],[3,2],[6,3],[12,5],[24,8],[36,12]]; /* [CE reached, achievement points]; points are cumulative */
const CE_PTS_MONTH=2,CE_PTS_MEETING=1;
const CM_MS={sv:[5e5,1e6,2e6,5e6,1e7,2e7,5e7],ce:CE_POINTS.map(x=>x[0]),at:[3,6,12,24]};
const CE_BANDS=[[90,'Excellent'],[75,'Good'],[60,'Developing'],[0,'Needs attention']];
function cmMonths(A){
 const ks=A.map(e=>(e.date||'').slice(0,7)).filter(Boolean).sort(),end=ym(new Date());
 if(!ks.length||ks[0]>end)return[end];
 const out=[];let[y,m]=ks[0].split('-').map(Number),k=ks[0];
 while(k<=end&&out.length<240){out.push(k);m++;if(m>12){m=1;y++}k=y+'-'+String(m).padStart(2,'0')}
 return out;
}
/* Tier that applied in a month: uses me.savingsTierHistory [{from:'YYYY-MM',tier:1|2}] when the Treasurer has recorded one, otherwise the current tier. */
function ceTierIn(k){
 const h=Array.isArray(me&&me.savingsTierHistory)?me.savingsTierHistory.filter(x=>x&&x.from&&x.from<=k).sort((a,b)=>a.from<b.from?-1:1):[];
 return h.length?(Number(h[h.length-1].tier)===2?2:1):jiTierOf(me);
}
const ceTarget=k=>{const[y,m]=k.split('-').map(Number);return jiMonthly(ceTierIn(k),new Date(y,m-1,1))};
/* Net approved savings per month. A reversal row counts in the month of the entry it reverses, so reversals reduce recognised contribution. */
function ceNetMonths(A,k){
 const byId={};A.forEach(e=>{if(e.id)byId[e.id]=e});
 const M={};
 A.filter(e=>e.type==='saving'&&e.date&&e.date.slice(0,7)<=k).forEach(e=>{
  const o=e.reverses&&byId[e.reverses]?byId[e.reverses]:e,mk=(o.date||e.date).slice(0,7),d=Number((o.date||e.date).slice(8,10))||31;
  const r=M[mk]||(M[mk]={net:0,by15:0});
  r.net+=Number(e.amount)||0;if(d<=15)r.by15+=Number(e.amount)||0;
 });
 return M;
}
function cmCum(A,k){
 const u=A.filter(e=>(e.date||'').slice(0,7)<=k&&e.date),M=ceNetMonths(A,k),mk=Object.keys(M).sort();
 let savings=0,svM=0,ce=0;
 mk.forEach(m=>{const n=M[m].net;savings+=n;if(n>0){svM++;ce+=Math.min(CE_MONTH_CAP,n/ceTarget(m))}});
 ce=Math.round(ce*100)/100;
 const cePts=CE_POINTS.reduce((a,x)=>a+(ce+1e-9>=x[0]?x[1]:0),0),
  att=u.filter(e=>e.type==='attendance'&&/^present/i.test(e.detail||'')).length,
  rev=new Set(u.filter(e=>e.type==='dividend'&&e.reverses).map(e=>e.reverses)),
  divs=u.filter(e=>e.type==='dividend'&&!e.reverses&&(Number(e.amount)||0)>0&&!rev.has(e.id)),
  div=divs.reduce((a,e)=>a+(Number(e.amount)||0),0);
 return{savings,svM,ce,cePts,att,div,fruits:divs.length,gp:svM*CE_PTS_MONTH+cePts+att*CE_PTS_MEETING,disc:ceDiscipline(A,k)};
}
/* Rolling 12-month savings discipline: two checks per eligible month (target reached by the 15th; full target reached in the month).
   Starts at the member's first approved entry. The current month counts its first check only after the 15th and its second only once the month has ended.
   This measures SAVINGS discipline only; it is not yet a complete financial-responsibility score. */
function ceDiscipline(A,k){
 const first=A.filter(e=>e.date).map(e=>e.date.slice(0,7)).sort()[0];if(!first)return null;
 const M=ceNetMonths(A,k),now=new Date(),cur=ym(now),[ky,km]=k.split('-').map(Number);
 let earned=0,elig=0;
 for(let j=0;j<12;j++){
  const d=new Date(ky,km-1-j,1),mk=ym(d);if(mk<first)break;
  const t=ceTarget(mk),r=M[mk]||{net:0,by15:0},live=mk===cur&&k===cur;
  if(!live||now.getDate()>15){elig++;if(r.by15>=t)earned++}
  if(!live){elig++;if(r.net>=t)earned++}
 }
 if(!elig)return null;
 const pct=Math.round(earned*100/elig);
 return{pct,earned,elig,band:CE_BANDS.find(b=>pct>=b[0])[1]};
}
const cmStage=gp=>{let i=0;CM_ST.forEach((s,j)=>{if(gp>=s[0])i=j});return i};
function cmTree(st,fruits,ce){
 /* Stages: 0 seed, 1 sprout, 2 sapling, 3 young tree, 4 strong tree, 5 grove. Gold fruit = dividends received (up to 12). Roots = Contribution Equivalents (more, longer and connected roots as CE milestones are reached). */
 const GY=168,TH=[0,0,38,60,76,86][st],TW=[0,0,5,8,12,15][st],CR=[0,0,22,29,38,42][st];
 const defs='<defs><radialGradient id="twF" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#7FD99A"/><stop offset=".55" stop-color="#2E9A5B"/><stop offset="1" stop-color="#17603A"/></radialGradient><radialGradient id="twF2" cx="38%" cy="28%" r="80%"><stop offset="0" stop-color="#9BE6B0"/><stop offset=".6" stop-color="#3FB06F"/><stop offset="1" stop-color="#1F7A4D"/></radialGradient><linearGradient id="twT" x1="0" x2="1"><stop offset="0" stop-color="#5E290A"/><stop offset=".5" stop-color="#1684C2"/><stop offset="1" stop-color="#431D07"/></linearGradient><radialGradient id="twSun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#C5E4F7"/><stop offset="1" stop-color="#C5E4F7" stop-opacity="0"/></radialGradient><linearGradient id="twGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9CCF8E"/><stop offset="1" stop-color="#5FA86B"/></linearGradient></defs>';
 let g=defs+'<circle cx="206" cy="34" r="30" fill="url(#twSun)"/><circle cx="206" cy="34" r="11" fill="#C5E4F7"/>';
 g+='<path d="M0 172c30-12 70-14 120-10s90 2 120 10v42H0z" fill="url(#twGr)"/><path d="M0 178c30-8 70-10 120-7s90 2 120 7v36H0z" fill="#5E3A1E" opacity=".22"/><ellipse cx="120" cy="171" rx="62" ry="6" fill="#2A5D3A" opacity=".18"/>';
 const crown=(x,cy,r,f)=>`<g><circle cx="${x}" cy="${cy}" r="${r}" fill="url(#${f})"/><circle cx="${x-r*.62}" cy="${cy+r*.28}" r="${r*.62}" fill="url(#${f})"/><circle cx="${x+r*.62}" cy="${cy+r*.28}" r="${r*.62}" fill="url(#${f})"/><circle cx="${x-r*.25}" cy="${cy-r*.55}" r="${r*.55}" fill="url(#${f})"/><circle cx="${x+r*.3}" cy="${cy-r*.45}" r="${r*.5}" fill="url(#${f})"/><ellipse cx="${x-r*.3}" cy="${cy-r*.35}" rx="${r*.28}" ry="${r*.16}" fill="#FFFFFF" opacity=".18"/></g>`;
 const trunk=(x,th,tw,roots)=>`<path d="M${x-tw*.5} ${GY}C${x-tw*.4} ${GY-th*.5} ${x-tw*.3} ${GY-th*.8} ${x-tw*.22} ${GY-th}L${x+tw*.22} ${GY-th}C${x+tw*.3} ${GY-th*.8} ${x+tw*.4} ${GY-th*.5} ${x+tw*.5} ${GY}z" fill="url(#twT)"/>${roots?`<path d="M${x-tw*.5} ${GY}c-${tw*.5} 1-${tw*.9} 3-${tw*1.2} 5M${x+tw*.5} ${GY}c${tw*.5} 1 ${tw*.9} 3 ${tw*1.2} 5" stroke="#532409" stroke-width="${Math.max(2,tw*.25)}" fill="none" stroke-linecap="round"/>`:''}`;
 if(st===0){
  g+='<ellipse cx="120" cy="168" rx="26" ry="8" fill="#632B0B"/><ellipse cx="120" cy="165" rx="18" ry="5" fill="#1583C1"/><ellipse cx="114" cy="163" rx="5" ry="3" fill="#431D07" transform="rotate(-20 114 163)"/><path d="M122 163c2-8 7-12 13-12" stroke="#4FBF7E" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="137" cy="150" rx="6" ry="3.4" fill="#4FBF7E" transform="rotate(-20 137 150)"/>';
 }else if(st===1){
  g+='<ellipse cx="120" cy="168" rx="24" ry="6" fill="#632B0B"/><path d="M120 167c0-14 0-24 1-34" stroke="#3F9F63" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="106" cy="134" rx="15" ry="7.5" fill="url(#twF2)" transform="rotate(-28 106 134)"/><ellipse cx="136" cy="130" rx="15" ry="7.5" fill="url(#twF)" transform="rotate(28 136 130)"/>';
 }else{
  if(st===5){
   [[48,.5],[194,.58]].forEach(t=>{const sc=t[1];g+=`<g transform="translate(${t[0]} ${GY}) scale(${sc}) translate(${-t[0]} ${-GY})">${trunk(t[0],70,9,false)}${crown(t[0],GY-70-14,34,'twF2')}</g>`});
  }
  const cy=GY-TH-CR*.3;
  g+=trunk(120,TH,TW,st>=4);
  if(st>=3)g+=`<path d="M120 ${GY-TH*.55}l-${CR*.5} -${TH*.22}M120 ${GY-TH*.62}l${CR*.5} -${TH*.26}" stroke="#5E290A" stroke-width="${Math.max(2,TW*.3)}" stroke-linecap="round" fill="none"/>`;
  g+=crown(120,cy,CR,'twF');
  const dots=[[-.6,-.1],[.15,-.62],[.62,.05],[-.2,.35],[.45,.5],[-.7,.4],[0,-.15],[.3,-.3],[-.4,-.55],[.7,.38],[-.05,.62],[.2,.15]];
  dots.slice(0,Math.min(fruits||0,12)).forEach(d=>{const x=(120+d[0]*CR*.95).toFixed(1),y=(cy+d[1]*CR*.85).toFixed(1);g+=`<circle cx="${x}" cy="${y}" r="3.8" fill="#F2B632" stroke="#FFFFFF" stroke-width="1.2"/><circle cx="${(x*1-1).toFixed(1)}" cy="${(y*1-1.2).toFixed(1)}" r="1.1" fill="#FFFFFF" opacity=".8"/>`});
 }
 /* Roots: one more root for each CE milestone reached; from 3 CE the roots reach out and join a shared network, showing collective participation. */
 const lvl=CE_POINTS.filter(x=>(ce||0)+1e-9>=x[0]).length;
 if(lvl){
  const R=[[-1,22,26],[1,24,27],[-1,40,34],[1,42,36],[-1,58,42],[1,62,44]];let r='';
  R.slice(0,Math.min(lvl,6)).forEach((q,i)=>{const dx=q[0]*q[1],dy=q[2],w=Math.max(1.4,3.4-i*.35);r+=`<path d="M${120+q[0]*3} ${GY+2}C${120+q[0]*3} ${GY+dy*.4} ${120+dx*.7} ${GY+dy*.5} ${120+dx} ${GY+dy}" stroke="#8A5A32" stroke-width="${w}" fill="none" stroke-linecap="round"/>`});
  if(lvl>=3)r+=`<path d="M${120-R[0][1]} ${GY+R[0][2]}C${120-R[0][1]-24} ${GY+R[0][2]+4} 20 ${GY+30} 6 ${GY+34}M${120+R[1][1]} ${GY+R[1][2]}C${120+R[1][1]+24} ${GY+R[1][2]+4} 220 ${GY+30} 234 ${GY+34}" stroke="#B88A5A" stroke-width="1.6" fill="none" stroke-dasharray="3 4" stroke-linecap="round" opacity=".85"/>`;
  g+=r;
 }
 return `<svg viewBox="0 0 240 214" class="cj-tree tw-svg" role="img" aria-label="${CM_ST[st][1]}, your Digital Twin">${g}</svg>`;
}
function cmMoments(A){
 const E=A.filter(e=>e.date).sort((a,b)=>a.date<b.date?-1:1),out=[];let sv=0,at=0,dv=0;
 const push=(d,ic,t)=>out.push({k:d.slice(0,7),ic,t});
 E.forEach(e=>{
  if(e.type==='saving'){const b=sv;sv+=Number(e.amount)||0;if(!b&&sv)push(e.date,'🌱','You made your first saving.');CM_MS.sv.forEach(t=>{if(b<t&&sv>=t)push(e.date,'💰','Your savings passed '+NF(t)+'.')})}
  if(e.type==='dividend'&&!e.reverses&&(Number(e.amount)||0)>0){dv++;if(dv===1)push(e.date,'🍎','You received your first dividend.')}
  if(e.type==='attendance'&&/^present/i.test(e.detail||'')){at++;if(CM_MS.at.includes(at))push(e.date,'🤝','You attended '+at+' meetings.')}
 });
 {let pc=0;cmMonths(A).forEach(k=>{const c=cmCum(A,k).ce;CE_POINTS.forEach(([t])=>{if(pc+1e-9<t&&c+1e-9>=t)push(k+'-01','🌳',t===1?'You earned your first Contribution Equivalent.':'You reached '+t+' Contribution Equivalents.')});pc=c})}
 out.sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0);
 return out;
}
const cmNext=(a,v)=>a.find(x=>x>v);
const CM_STI={sv:'<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>',ce:'<path d="M12 4v8M12 12c-3 0-5 2-6 5M12 12c3 0 5 2 6 5M12 12v8"/>',at:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 5.5M18 14.3c1.8.8 3 2.7 3 5.7"/>'};
function cmStat(id,A,c,k){
 const P={
  sv:['Savings',NF(c.savings),CM_MS.sv,c.savings,n=>NF(n),'t-navy'],
  ce:['Collective participation',c.ce.toFixed(1)+' CE',CM_MS.ce,c.ce,n=>n+' CEs','t-gold'],
  at:['Meetings',String(c.att),CM_MS.at,c.att,n=>n+' attended','t-navy']
 }[id],nx=cmNext(P[2],P[3]),pc=nx?Math.max(3,Math.round(P[3]*100/nx)):100;
 return `<div class="tz-stat ${P[5]}"><div class="tz-ring" style="--p:${pc}" role="img" aria-label="${pc}% of the way to the next milestone"><span>${CM_SVG(CM_STI[id])}</span></div><div class="tz-sb"><small>${P[0]}</small><b>${esc(P[1])}</b><em>${nx?'Next: '+esc(P[4](nx)):'All milestones reached'}</em></div></div>`;
}
function cmSpark(A,ms,i){
 if(ms.length<2)return '';
 const vals=ms.map(m=>cmCum(A,m).savings),mx=Math.max(1,...vals),pts=vals.map((v,j)=>[(j*296/(ms.length-1)+2).toFixed(1),(70-v*60/mx).toFixed(1)]),line=pts.map(p=>p.join(',')).join(' ');
 return `<section class="tz-card"><div class="tz-ch"><div><small>SAVINGS OVER TIME</small><b>${NF(vals[i])}</b></div><span class="tz-pill">${esc(cmMon(ms[i]))}</span></div><div class="tz-plot"><svg viewBox="0 0 300 78" class="tz-spark" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="tzA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1B2A8F" stop-opacity=".28"/><stop offset="1" stop-color="#1B2A8F" stop-opacity="0"/></linearGradient></defs><polygon points="2,74 ${line} 298,74" fill="url(#tzA)"/><polyline points="${line}" fill="none" stroke="#1B2A8F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="tz-mark" style="left:${(pts[i][0]/3).toFixed(1)}%;top:${(pts[i][1]/78*100).toFixed(1)}%"><i></i></div></div><p class="tz-ax"><span>${cmMon(ms[0])}</span><span>${cmMon(ms[ms.length-1])}</span></p></section>`;
}
function cmJView(A){
 const ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),st=cmStage(c.gp),nxs=CM_ST[st+1],
  pc=nxs?Math.round((c.gp-CM_ST[st][0])*100/(nxs[0]-CM_ST[st][0])):100;
 return `<div class="tz-top"><span class="tz-chip">${esc(cmMon(k))}</span><span class="tz-chip g">Stage ${st+1} of ${CM_ST.length}</span></div>
<div class="tz-grid"><div class="tz-tree">${cmTree(st,c.fruits,c.ce)}<p class="tz-legend"><i class="r"></i>Roots: your Collective Investment Participation (CE)</p>${c.fruits?`<p class="tz-legend"><i></i>Each gold fruit is a dividend you have received</p>`:''}</div>
<div class="tz-info"><span class="tz-eye">YOUR GROWING TOGETHER</span><p class="tz-name">${CM_ST[st][1]}</p><p class="tz-desc">${esc(CM_ST[st][2])}</p>
<div class="tz-gp"><div class="tz-gpt"><b>${pc}%</b><span>${nxs?`${nxs[0]-c.gp} more growth points to become a ${nxs[1].toLowerCase()}`:'Fully grown'}</span></div><div class="tz-bar" aria-hidden="true"><i style="width:${Math.max(3,pc)}%"></i></div></div>
<div class="tz-kpis"><div><small>Lifetime points</small><b>${c.gp}</b></div><div><small>Participation</small><b>${c.ce.toFixed(1)} CE</b></div><div><small>Discipline</small><b>${c.disc?c.disc.pct+'%':'–'}</b></div></div>${c.disc?`<p class="tz-disc"><b>${c.disc.band}</b> · savings discipline over the last 12 months (${c.disc.earned} of ${c.disc.elig} checks). It covers savings only.</p>`:''}<p class="tz-fine">Contribution Equivalents are a recognition measure. They are not shares, ownership or a claim on any property.</p></div></div>
<ol class="tz-road" aria-label="Growth stages">${CM_ST.map((x,j)=>`<li class="${j<st?'done':j===st?'now':''}"><i aria-hidden="true"></i><span>${x[1].split(' ')[0]}</span></li>`).join('')}</ol>`;
}
function cmJStats(A,ms,i){const k=ms[i],c=cmCum(A,k);return `<div class="tz-stats">${['sv','ce','at'].map(id=>cmStat(id,A,c,k)).join('')}</div>${cmSpark(A,ms,i)}`}
function cmJourney(D){
 const A=D.A,ms=cmMonths(A),i=cmJi<0?ms.length-1:Math.min(cmJi,ms.length-1),k=ms[i],c=cmCum(A,k),pend=mine.filter(e=>e.status==='pending').length;
 if(!A.length)return `<section class="tz-hero"><div class="tz-top"><span class="tz-chip g">Stage 1 of ${CM_ST.length}</span></div><div class="tz-grid"><div class="tz-tree">${cmTree(0,0,0)}</div><div class="tz-info"><span class="tz-eye">YOUR GROWING TOGETHER</span><p class="tz-name">Your journey starts here</p><p class="tz-desc">Your Twin grows from approved savings, your participation in our collective investment, and meeting attendance.</p><p class="tz-empty">Nothing has been approved yet. ${pend?`${vcPlural(pend,'entry')} waiting for approval will plant your Twin. Bank payments count only after the Treasurer has confirmed the money in the bank.`:'Once your first entry is approved, your Twin will appear here.'}</p></div></div></section>`;
 const mom=cmMoments(A).reverse(),cand=[['sv',c.savings,CM_MS.sv],['ce',c.ce,CM_MS.ce],['at',c.att,CM_MS.at]].map(x=>({id:x[0],f:cmNext(x[2],x[1])?x[1]/cmNext(x[2],x[1]):1,nx:cmNext(x[2],x[1])})).filter(x=>x.nx).sort((a,b)=>b.f-a.f)[0];
 const hint={sv:'Your next saving moves your Twin toward its next savings milestone.',ce:'Saving your full monthly target adds to your Collective Investment Participation and grows your roots.',at:'Attending the next meeting brings you closer to your next attendance milestone.'};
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
 return `<div class="vc cm cx cx-page tz"><button type="button" class="cx-back" onclick="goTab('home')" aria-label="Back to Overview"><span aria-hidden="true">‹</span>Overview</button>${typeof hdNextSaving==='function'?hdNextSaving(D.A):''}<div role="region" aria-label="My Twin">${cmJourney(D)}</div></div>`;
}
function cmTwinCard(D){
 /* Homescreen My Twin card: one calm card - picture, stage, progress, one line of guidance. */
 const empty=!D.A.length,c=empty?null:cmCum(D.A,ym(new Date())),st=empty?0:cmStage(c.gp),nx=CM_ST[st+1],
  pc=empty?0:nx?Math.round((c.gp-CM_ST[st][0])*100/(nx[0]-CM_ST[st][0])):100,
  name=empty?'Your journey starts here':CM_ST[st][1],
  cap=empty?'Your Twin starts growing once your first entry is approved.':nx?`${nx[0]-c.gp} more points to become a ${nx[1].toLowerCase()}`:'Fully grown';
 return `<button type="button" class="tm" onclick="goTab('twin')" aria-label="My Twin: ${esc(name)}. ${esc(cap)} Open my journey"><span class="tm-pic">${cmTree(st,empty?0:c.fruits,empty?0:c.ce)}</span><span class="tm-body"><small class="tm-eye">MY TWIN</small><b class="tm-name${empty?' sm':''}">${esc(name)}</b>${empty?'':`<span class="tm-bar" aria-hidden="true"><i style="width:${Math.max(4,pc)}%"></i></span>`}<span class="tm-cap">${esc(cap)}</span></span><span class="tm-go" aria-hidden="true">›</span></button>`;
}


/* ---------- Gallery ----------
   Photos added by the Administrator and the Secretary (collection gallery + files in Storage under gallery/<uid>/).
   Every active member sees them here. Photos are reduced to 1600 px JPEG in the browser before upload. */
/* Cloudinary (free plan) hosts the gallery images. Fill these two values from your Cloudinary dashboard:
   CLD_CLOUD = "Cloud name"; CLD_PRESET = name of an UNSIGNED upload preset (Settings > Upload > Upload presets). */
const CLD_CLOUD='rrccbmzf',CLD_PRESET='Gallery-JI';
async function cmGalCloud(blob){
 if(/^YOUR_/.test(CLD_CLOUD)||/^YOUR_/.test(CLD_PRESET))throw'Photo hosting is not set up yet. Add the Cloudinary cloud name and upload preset in js/community.js.';
 const fd=new FormData();fd.append('file',blob,'photo.jpg');fd.append('upload_preset',CLD_PRESET);fd.append('folder','gallery');
 let r;try{r=await fetch('https://api.cloudinary.com/v1_1/'+CLD_CLOUD+'/image/upload',{method:'POST',body:fd})}catch(e){throw'Could not reach the photo host. Check your connection and try again.'}
 const j=await r.json().catch(()=>({}));
 if(!r.ok||!j.secure_url){console.error('Cloudinary upload failed',r.status,j);throw'Photo upload failed'+(j&&j.error&&j.error.message?': '+j.error.message:'. Try again.')}
 return{url:j.secure_url,id:j.public_id}}
let galBusy=false,galFiles=[],cmGalSel='';
const cmGalManage=()=>!!me&&['admin','secretary'].includes(me.role);
const cmGalList=()=>gallery.slice().sort((a,b)=>cmMs(b)-cmMs(a));
function cmGalSeen(){let m=0;gallery.forEach(g=>{m=Math.max(m,cmMs(g))});if(m)cmSs('gal',m)}
function cmGal(D){
 const can=cmGalManage(),list=cmGalList(),sel=cmGalSel&&list.find(g=>g.id===cmGalSel);
 if(cmGalSel&&!sel)cmGalSel='';
 const form=can?`<section class="vc-card gl-up"><h3>Add photos</h3><p class="vc-help">Photos you add here are shown to every member in the Community Gallery. Large photos are reduced automatically.</p><div class="gl-pickrow"><input type="file" id="glFiles" class="gl-file" accept="image/*" multiple onchange="cmGalPick()"><label for="glFiles" class="vc-btn ghost sm gl-pick">Choose photos</label><span id="glPicked" class="gl-picked">${galFiles.length?vcPlural(galFiles.length,'photo')+' selected':'No photos chosen'}</span></div><label class="vc-help" for="glCap">Caption (optional, shared by the photos you upload together)</label><input id="glCap" data-d="1" type="text" maxlength="200" placeholder="Caption" value="${esc(cmD.x.glCap||'')}"><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" id="glGo" onclick="cmGalAdd()">Upload</button></div><div id="glMsg" class="msg" role="status"></div></section>`:'';
 const grid=list.length?`<div class="gl-grid">${list.map(g=>`<figure class="gl-item"><button type="button" class="gl-th" onclick="cmGalOpen('${esc(g.id)}')" aria-label="Open photo${g.caption?': '+esc(g.caption):''}"><img src="${esc(g.url)}" alt="${esc(g.caption||'Gallery photo')}" loading="lazy"></button>${g.caption?`<figcaption>${esc(g.caption)}</figcaption>`:''}</figure>`).join('')}</div>`:`<p class="vc-help gl-empty">${can?'No photos yet. Add the first one above.':'No photos have been added yet. Check back soon.'}</p>`;
 const i=sel?list.indexOf(sel):-1,mine=sel&&(me.role==='admin'||sel.uid===U.uid);
 const lb=sel?`<div class="gl-lb" role="dialog" aria-modal="true" aria-label="Photo viewer" onclick="cmGalClose()"><button type="button" class="gl-x" onclick="cmGalClose()" aria-label="Close">×</button>${i>0?`<button type="button" class="gl-nav l" onclick="event.stopPropagation();cmGalOpen('${esc(list[i-1].id)}')" aria-label="Newer photo">‹</button>`:''}${i<list.length-1?`<button type="button" class="gl-nav r" onclick="event.stopPropagation();cmGalOpen('${esc(list[i+1].id)}')" aria-label="Older photo">›</button>`:''}<figure onclick="event.stopPropagation()"><img src="${esc(sel.url)}" alt="${esc(sel.caption||'Gallery photo')}"><figcaption>${sel.caption?`<b>${esc(sel.caption)}</b>`:''}<span>Added by ${esc(sel.name||'the officers')} · ${cmT(sel)}</span>${mine?`<button type="button" class="vc-btn ghost sm" onclick="cmGalDel('${esc(sel.id)}')">Delete photo</button>`:''}</figcaption></figure></div>`:'';
 return `<div class="cm-head b"><span>GALLERY</span><b>${list.length}</b><small>moments from our community</small></div>${form}${grid}${lb}`;
}
function cmGalOpen(id){cmGalSel=id;cmRe()}
function cmGalClose(){cmGalSel='';cmRe()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cmGalSel&&typeof cmTab!=='undefined'&&cmTab==='gal')cmGalClose()});
function cmGalPick(){const f=$('glFiles');galFiles=[...(f&&f.files||[])].filter(x=>/^image\//.test(x.type));const s=$('glPicked');if(s)s.textContent=galFiles.length?vcPlural(galFiles.length,'photo')+' selected':'No photos chosen'}
const cmGalShrink=(file,max=1600,q=.82)=>new Promise((res,rej)=>{
 const u=URL.createObjectURL(file),im=new Image();
 im.onload=()=>{try{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);b?res(b):rej(new Error('Could not prepare '+file.name+'.'))},'image/jpeg',q)}catch(e){URL.revokeObjectURL(u);rej(e)}};
 im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error((file.name||'This file')+' could not be read as a photo.'))};
 im.src=u});
async function cmGalAdd(){
 if(galBusy)return;const m=$('glMsg'),btn=$('glGo'),say=t=>{if(m)m.textContent=t};
 try{
  if(!cmGalManage())throw'Only the Administrator and the Secretary can add photos.';
    const files=galFiles.slice(0,20);if(!files.length)throw'Choose at least one photo.';
  const cap=(($('glCap')||{}).value||'').trim().slice(0,200);
  galBusy=true;if(btn)btn.disabled=true;let n=0;
  for(const f of files){
   say('Uploading photo '+(n+1)+' of '+files.length+'…');
   const blob=await cmGalShrink(f),up=await cmGalCloud(blob),url=up.url,path='gallery/'+U.uid+'/'+String(up.id).split('/').pop();
   await db.collection('gallery').add({url,path,caption:cap,uid:U.uid,name:me.name||'Administrator',createdAt:TS()});
   n++;
  }
  galFiles=[];cmD.x.glCap='';cmFlash=vcPlural(n,'photo')+' added to the Gallery.';await cmReload();galBusy=false;cmRe();
 }catch(e){galBusy=false;if(btn)btn.disabled=false;say(typeof e==='string'?e:(e&&(e.code==='storage/unauthorized'||e.code==='permission-denied'))?'You do not have permission to add photos.':(e&&e.code==='storage/unknown')?(console.error('Gallery upload failed',e,e.customData&&e.customData.serverResponse),'Photo storage is not reachable. Check your connection and try again. If it keeps happening, tell the administrator: Firebase Storage may not be enabled or its rules not published.'):(e&&e.message)||'The photos could not be uploaded. Try again.')}
}
async function cmGalDel(id){
 const g=gallery.find(x=>x.id===id);if(!g||!cmGalManage())return;
 if(!confirm('Delete this photo for all members?'))return;
 try{await db.collection('gallery').doc(id).delete();if(g.path&&storage&&/firebasestorage/.test(g.url||''))await storage.ref(g.path).delete().catch(()=>{});cmGalSel='';cmFlash='Photo deleted.';await cmReload();cmRe()}
 catch(e){alert((e&&e.code==='permission-denied')?'You can only delete photos you added.':'The photo could not be deleted. Try again.')}
}

/* ---------- New-activity badges: messages, likes, comments and new gallery photos ---------- */
const cmBoot=Date.now();
const cmSk=k=>'ji_cmseen_'+U.uid+'_'+k;
function cmSg(k){try{let v=localStorage.getItem(cmSk(k));if(v===null){v=String(cmBoot);localStorage.setItem(cmSk(k),v)}return Number(v)||cmBoot}catch(e){return cmBoot}}
function cmSs(k,v){try{if(v>cmSg(k))localStorage.setItem(cmSk(k),String(v))}catch(e){}}
function cmAlerts(){
 const z={msg:0,gal:0,news:0,total:0};
 if(!U||!me||!cmCanSocial())return z;
 z.msg=cmConvs().reduce((a,c)=>a+c.un,0);
 z.gal=gallery.filter(g=>g.uid!==U.uid&&cmMs(g)>cmSg('gal')).length;const ns=cmSg('news');z.news=cmNewsBase().filter(a=>cmNewsFresh(a,ns)).length;z.total=z.msg+z.gal+z.news;return z;
}
/* paint a blue number at the top right of the Services button and of every Community entry (Services page, menu, drawer) */
function cmBadgeSync(){
 try{
  if(typeof U==='undefined'||!U||!me)return;
  const al=cmAlerts(),set=(el,n)=>{let b=el.querySelector(':scope>.ji-nb');if(!n){if(b)b.remove();return}if(!b){b=document.createElement('em');b.className='ji-nb';el.appendChild(b)}b.textContent=n>99?'99+':String(n);b.setAttribute('aria-label',n+' new')};
  document.querySelectorAll('.bottom-nav-item[onclick*="ovServices"],[onclick*="goTab(\'com\')"]').forEach(e=>set(e,al.total));
 }catch(_){}
}
async function cmAlertPoll(){
 if(!U||!me||document.hidden||!cmCanSocial())return;
 try{await cmReload()}catch(e){return}
 cmBadgeSync();
 const a=document.activeElement;
 if(typeof tab!=='undefined'&&tab==='com'&&cmTab==='home'&&!(a&&/INPUT|TEXTAREA/.test(a.tagName)))render();
 else if(typeof tab!=='undefined'&&tab==='com'&&cmTab==='news'&&!cmNForm&&!(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))&&$('cmnl')){cmNewsSeen();$('cmnl').innerHTML=cmNewsCards()}
}
setInterval(cmAlertPoll,45000);
(function(){const r=render;render=function(){const x=r.apply(this,arguments);cmBadgeSync();return x}})();

/* ---------- Private messages ---------- */
let cmMq='',cmMf='all',cmNewFrom=0,cmNewFromId='';
const cmDayKey=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()};
const cmDayLabel=ms=>{const d=new Date(ms),n=new Date(),y=new Date(n.getFullYear(),n.getMonth(),n.getDate()-1);return cmDayKey(ms)===cmDayKey(n.getTime())?'Today':cmDayKey(ms)===cmDayKey(y.getTime())?'Yesterday':d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'})};
const cmHM=ms=>new Date(ms).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
/* time shown in the conversation list: clock time today, "Yesterday", otherwise the date */
const cmListT=m=>{const ms=cmMs(m);if(!ms)return'sending…';const l=cmDayLabel(ms);return l==='Today'?cmHM(ms):l==='Yesterday'?l:new Date(ms).toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
const cmSeenKey=o=>'ji_cmseen_'+U.uid+'_'+o;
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
 roster.forEach(p=>add(p.id,p.name));profs.forEach(p=>add(p.id,p.name));posts.forEach(p=>add(p.uid,p.name));cmConvs().forEach(c=>add(c.id,c.name));
 return Object.entries(map).map(x=>({id:x[0],name:x[1]})).sort((a,b)=>a.name.localeCompare(b.name));
}
function cmConvList(){
 const all=cmConvs(),q=cmMq.toLowerCase().trim(),cs=all.filter(c=>(cmMf!=='unread'||c.un)&&(!q||c.name.toLowerCase().includes(q)||c.list.some(m=>String(m.body||'').toLowerCase().includes(q))));
 if(all.length&&!cs.length)return `<p class="vc-empty">${q?'No conversation matches “'+esc(cmMq.trim())+'”.':'You have no unread messages.'}</p>`;
 return cs.length?cs.map(c=>`<button type="button" class="cc-conv${c.un?' un':''}" onclick="cmOpenT('${c.id}')">${cmAv(c.name)}<span class="cc-mid"><span class="cc-top"><b>${esc(c.name)}</b><time>${cmListT(c.last)}</time></span><span class="cc-bot"><small>${c.last.from===U.uid?cmTick(c.last)+'':''}<span class="cc-pv">${c.last.from===U.uid?'You: ':''}${esc(String(c.last.body||(c.last.att||c.last.file||c.last.audio?'Attachment':'')).slice(0,80))}</span></small>${c.un?`<em>${c.un}</em>`:''}</span></span></button>`).join(''):'<div class="mi-empty"><span class="mi-eico" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M8 12h32a3 3 0 013 3v16a3 3 0 01-3 3H22l-8 7v-7H8a3 3 0 01-3-3V15a3 3 0 013-3z"/><path d="M14 22h20M14 28h12"/></svg></span><h3>No messages yet</h3><p>Start a private conversation with a fellow member.</p><button type="button" class="mi-new solid" onclick="cmNew=true;cmPq=\'\';cmRe()"><i aria-hidden="true">+</i>New message</button></div>';
}
function cmPeopleList(q){
 q=(q||'').toLowerCase().trim();const l=cmPeople().filter(p=>!q||p.name.toLowerCase().includes(q));
 return l.length?l.map(p=>`<button type="button" class="cc-conv" onclick="cmOpenT('${p.id}')">${cmAv(p.name)}<span><b>${esc(p.name)}</b><small>Send a private message</small></span></button>`).join(''):'<p class="vc-empty">No members found.</p>';
}
function cmBubbles(){
 const c=cmConvs().find(x=>x.id===cmThread);
 if(!c)return '<p class="vc-empty">No messages yet. Say hello.</p>';
 let out='',day='',marked=false;
 c.list.forEach(m=>{
  const ms=cmMs(m);
  if(ms){const k=cmDayKey(ms);if(k!==day){day=k;out+=`<div class="cc-day"><span>${cmDayLabel(ms)}</span></div>`}}
  if(!marked&&cmNewFromId===c.id&&m.to===U.uid&&ms>cmNewFrom){marked=true;out+='<div class="cc-newline" role="separator"><span>New messages</span></div>'}
  const mine=m.from===U.uid,tm=ms?cmHM(ms):'sending…';
  out+=`<div class="cc-b${mine?' me':''}${m.file?' has-doc':''}${m.audio?' has-vm':''}${atPh(m)||!m.body?'':' has-txt'}" ${mine||m.readAt?'':`data-pm="${m.id}"`}>${atPh(m)?'':`<p>${cmLink(m.body)}</p>`}${atView(m)}<button type="button" class="vc-btn sm" onclick="jiQuote('${m.id}')">Reply</button>${mine?`<div class="cc-mt"><small>${tm}</small>${cmTick(m)}</div>`:`<small>${tm}</small>`}</div>`;
 });
 return out;
}
function cmMsg(D){
 if(!cmCanSocial())return `<div class="cm-head r"><span>MESSAGES</span><b>Members only</b><small>Private messages are between members.</small></div>`;
 if(cmCast&&cmSelN())return cmCastPage();
 if(cmThread){
  const nm=(cmConvs().find(c=>c.id===cmThread)||cmPeople().find(p=>p.id===cmThread)||{}).name||'Member';
  const lead=CC_LEAD.includes(me.role),n0=(cmD.x.cmdm||'').length;
  return `<div class="cm-chat-h"><button type="button" class="cm-chat-back" onclick="cmBack()" aria-label="Back to messages">‹</button>${cmAv(nm)}<span><b>${esc(nm)}</b><small class="mi-lock">Private conversation</small></span></div><div class="cc-bubbles" id="cmthread" role="log" aria-live="polite">${cmBubbles()}</div><div class="cm-comp">${atTools('dm',true)}<div id="cmdmm" class="msg" role="status"></div>${lead?`<div class="cm-meta"><label><input type="checkbox" ${cmD.x.cmimp?'checked':''} onchange="cmD.x.cmimp=this.checked"> Mark as important</label><small id="cmdmc" class="cc-count" aria-live="off">${n0}/500</small></div>`:`<small id="cmdmc" class="cc-count cm-count" aria-live="off">${n0>400?n0+'/500':''}</small>`}<div class="cm-row">${atIcons('dm')}<textarea id="cmdm" data-d="1" rows="1" maxlength="500" placeholder="Write a message" aria-label="Write a message" data-lead="${lead}" oninput="cmMc(this)" onfocus="cmFocus()" onkeydown="cmKey(event)">${esc(cmD.x.cmdm||'')}</textarea><button type="button" class="cm-send" onclick="cmSend()" aria-label="Send message">${AT_SVG.send}</button></div></div>`;
 }
 const nC=cmConvs().length,nU=D.unread||0;
 return `<div class="cm-head r cm-inbox"><div class="mi-top"><div class="mi-title"><b>Messages</b><small>${nC?`${nC} ${nC===1?'conversation':'conversations'}${nU?` · <i class="mi-unr">${nU} unread</i>`:''}`:'Private conversations with fellow members'}</small></div><button type="button" class="mi-new" aria-expanded="${cmNew?'true':'false'}" onclick="cmNew=!cmNew;cmPq='';cmRe()">${cmNew?'<i aria-hidden="true">✕</i>Close':'<i aria-hidden="true">+</i>New'}</button></div></div>
${typeof pushCard==='function'?pushCard():''}
${cmNew?cmNewPanel():''}
${nC>3?`<div class="cn-search mi-search"><label class="dr-search cn-sr" for="cmmq">Search conversations</label><span class="mi-sico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg></span><input id="cmmq" type="search" autocomplete="off" placeholder="Search names or messages" value="${esc(cmMq)}" oninput="cmMSearch(this.value)"></div>`:''}
${nC?`<div class="vc-chips mi-seg" role="group" aria-label="Filter conversations"><button type="button" aria-pressed="${cmMf==='all'}" onclick="cmMFilt('all')">All</button><button type="button" aria-pressed="${cmMf==='unread'}" onclick="cmMFilt('unread')">Unread${nU?` <em>${nU}</em>`:''}</button>${nU?'<button type="button" class="mi-read" onclick="cmMReadAll()">Mark all as read</button>':''}</div>`:''}
<div id="cmconv" class="cc-convs">${cmConvList()}</div>`;
}
function cmMSearch(v){cmMq=v;const e=$('cmconv');if(e)e.innerHTML=cmConvList()}
function cmMFilt(f){cmMf=f;cmRe()}
function cmMReadAll(){cmConvs().forEach(c=>cmMark(c.id));cmBadgeSync();cmRe()}
function cmMc(t){const e=$('cmdmc');if(e)e.textContent=(t.dataset.lead==='true'||t.value.length>400)?t.value.length+'/500':'';t.style.height='auto';t.style.height=Math.min(t.scrollHeight,120)+'px'}
/* tapping the box: keep the newest message in view above the keyboard */
function cmFocus(){[150,400,800].forEach(ms=>setTimeout(cmScroll,ms))}
/* Ctrl+Enter (or Cmd+Enter) sends; plain Enter stays a new line so phone keyboards behave as usual */
function cmKey(e){if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();if(cmCast)cmSendMany();else cmSend()}}
function cmPf(v){cmPq=v;const e=$('cmpl');if(e)e.innerHTML=cmPickMany?cmPeopleMany(v):cmPeopleList(v)}
/* ---------- One message to many members ---------- */
const cmSelIds=()=>Object.keys(cmSel).filter(k=>cmSel[k]),cmSelN=()=>cmSelIds().length,CM_MAXCAST=100;
function cmPeopleShown(q){q=(q||'').toLowerCase().trim();return cmPeople().filter(p=>!q||p.name.toLowerCase().includes(q))}
function cmPeopleMany(q){
 const l=cmPeopleShown(q);
 return l.length?l.map(p=>{const on=!!cmSel[p.id];return `<button type="button" class="cc-conv${on?' sel':''}" aria-pressed="${on}" onclick="cmTog('${p.id}')">${cmAv(p.name)}<span><b>${esc(p.name)}</b><small>${on?'Selected':'Tap to select'}</small></span><span class="cm-ck" aria-hidden="true">${on?'✓':''}</span></button>`}).join(''):'<p class="vc-empty">No members found.</p>';
}
function cmNewPanel(){
 const many=cmPickMany,n=cmSelN();
 return `<section class="vc-card mi-panel"><div class="vc-chips mi-seg" role="group" aria-label="Who to message"><button type="button" aria-pressed="${!many}" onclick="cmPickMode(false)">One member</button><button type="button" aria-pressed="${many}" onclick="cmPickMode(true)">Several members</button></div><h3>${many?'Choose members':'Choose a member'}</h3><label class="dr-search" for="cmpq">Search members</label><input id="cmpq" type="search" autocomplete="off" placeholder="Name" value="${esc(cmPq)}" oninput="cmPf(this.value)">${many?`<div class="vc-row cm-pickbar"><button type="button" class="vc-btn ghost sm" onclick="cmSelAll()">Select all shown</button><button type="button" class="vc-btn ghost sm" onclick="cmSelClear()">Clear</button><span class="vc-gap"></span><button type="button" class="vc-btn sm" id="cmsgo" onclick="cmCastOpen()" ${n?'':'disabled'}>Continue (${n})</button></div>`:''}<div id="cmpl" class="cc-convs">${many?cmPeopleMany(cmPq):cmPeopleList(cmPq)}</div></section>`;
}
function cmPickMode(m){cmPickMany=!!m;cmPq='';cmRe()}
function cmSelSync(){const b=$('cmsgo');if(b){const n=cmSelN();b.textContent='Continue ('+n+')';b.disabled=!n}const l=$('cmpl');if(l)l.innerHTML=cmPeopleMany(cmPq)}
function cmTog(id){if(cmSel[id])delete cmSel[id];else cmSel[id]=1;cmSelSync()}
function cmSelAll(){cmPeopleShown(cmPq).forEach(p=>{cmSel[p.id]=1});cmSelSync()}
function cmSelClear(){cmSel={};cmSelSync()}
function cmCastOpen(){if(!cmSelN())return;cmCast=true;cmNew=false;cmRe();jumpTop()}
function cmUnsel(id){delete cmSel[id];if(!cmSelN()){cmCast=false;cmNew=true;cmPickMany=true}cmRe()}
function cmCastPage(){
 const ids=cmSelIds(),names={};cmPeople().forEach(p=>names[p.id]=p.name);
 const lead=CC_LEAD.includes(me.role),n0=(cmD.x.cmbc||'').length;
 return `<div class="cm-chat-h"><button type="button" class="cm-chat-back" onclick="cmBack()" aria-label="Back to choosing members">‹</button><span><b>New message</b><small>To ${ids.length} member${ids.length===1?'':'s'}</small></span></div><div class="cm-cast" role="list" aria-label="Recipients">${ids.map(id=>`<button type="button" class="cm-chip" role="listitem" onclick="cmUnsel('${id}')" aria-label="Remove ${esc(names[id]||'member')}">${esc(names[id]||'Member')} <i aria-hidden="true">✕</i></button>`).join('')}<p class="cm-hint">Each member gets this as a private message from you. Their replies come back to you privately, one conversation per person.</p></div><div class="cm-comp">${atTools('bc',true)}<div id="cmdmm" class="msg" role="status"></div>${lead?`<div class="cm-meta"><label><input type="checkbox" ${cmD.x.cmimp?'checked':''} onchange="cmD.x.cmimp=this.checked"> Mark as important</label><small id="cmdmc" class="cc-count" aria-live="off">${n0}/500</small></div>`:`<small id="cmdmc" class="cc-count cm-count" aria-live="off">${n0>400?n0+'/500':''}</small>`}<div class="cm-row">${atIcons('bc')}<textarea id="cmbc" data-d="1" rows="1" maxlength="500" placeholder="Write a message to ${ids.length} member${ids.length===1?'':'s'}" aria-label="Write a message" data-lead="${lead}" oninput="cmMc(this)" onfocus="cmFocus()" onkeydown="cmKey(event)">${esc(cmD.x.cmbc||'')}</textarea><button type="button" class="cm-send" onclick="cmSendMany()" aria-label="Send to ${ids.length} member${ids.length===1?'':'s'}">${AT_SVG.send}</button></div></div>`;
}
async function cmSendMany(){
 if(cmBusy)return;cmSave();const t=(cmD.x.cmbc||'').trim(),ids=cmSelIds();
 try{
  if(atRecording('bc'))throw'Stop the recording first.';
  if(!ids.length)throw'Choose at least one member.';
  if(ids.length>CM_MAXCAST)throw'Choose up to '+CM_MAXCAST+' members at a time.';
  if(!t&&!atHas('bc'))throw'Write a message, add a document or record a voice message first.';
  const names={};cmPeople().forEach(p=>names[p.id]=p.name);
  if(ids.some(id=>!names[id]))throw'Could not find some of the selected members.';
  cmBusy=true;
  const body=(t||atBody('bc')).slice(0,500),imp=!!(cmD.x.cmimp&&CC_LEAD.includes(me.role));
  let att={};
  if(atHas('bc')){
   if($('cmdmm'))note('cmdmm','Uploading…',true);
   /* the file is stored once; the batch record tells Storage who may open it */
   if(!cmCastAtt||!ids.every(id=>cmCastAtt.to.includes(id))){
    const r=db.collection('msgBatches').doc();await r.set({from:U.uid,to:ids,createdAt:TS()});
    cmCastAtt={batch:r.id,to:ids.slice(),fields:await atUpload('bc',{kind:'dmb',to:ids.slice()})};
   }
   att={...cmCastAtt.fields,batch:cmCastAtt.batch};
  }
  if($('cmdmm'))note('cmdmm','Sending…',true);
  const sent=[],failed=[];
  for(let i=0;i<ids.length;i+=8)await Promise.all(ids.slice(i,i+8).map(id=>db.collection('messages').add({from:U.uid,fromName:me.name,to:id,toName:names[id],body,createdAt:TS(),...att,...(imp?{important:true}:{})}).then(()=>sent.push(id),()=>failed.push(id))));
  if(!failed.length){
   {const ta=$('cmbc');if(ta)ta.value=''}
   cmCast=false;cmSel={};cmCastAtt=null;cmPickMany=false;cmNew=false;cmThread='';atReset('bc');cmD.x.cmbc='';delete cmD.x.cmimp;
   cmFlash='Message sent to '+sent.length+' member'+(sent.length===1?'':'s')+'.';
   try{await cmReload()}catch(e){}cmRe();jumpTop();return;
  }
  /* some did not go: keep the draft and the file, leave only the failed members selected so Send tries them again */
  cmSel={};failed.forEach(id=>{cmSel[id]=1});
  try{await cmReload()}catch(e){}cmRe();
  throw'Sent to '+sent.length+' of '+ids.length+'. Not sent to: '+failed.map(id=>names[id]).join(', ')+'. Tap Send to try those again.';
 }catch(e){if($('cmdmm'))note('cmdmm',e)}finally{cmBusy=false}
}
function cmOpenT(id){if(cmThread!==id)atReset('dm');cmNewFrom=cmSeen(id);cmNewFromId=id;cmThread=id;cmNew=false;cmMark(id);cmRe();cmScroll();cmReceipts();{const ta=$('cmdm');if(ta)cmMc(ta)}}
function cmScroll(){setTimeout(()=>{const t=$('cmthread');if(t)t.scrollTop=t.scrollHeight},0)}
async function cmSend(){
 if(cmBusy)return;cmSave();const t=(cmD.x.cmdm||'').trim(),to=cmThread;
 try{
  if(atRecording('dm'))throw'Stop the recording first.';
  if(!t&&!atHas('dm'))throw'Write a message, add a document or record a voice message first.';
  const nm=(cmConvs().find(c=>c.id===to)||cmPeople().find(p=>p.id===to)||{}).name;if(!nm)throw'Could not find that member.';cmBusy=true;
  const body=(t||atBody('dm')).slice(0,500);
  /* clear the box at once (cmRe() re-reads the box, so an old text there would come back); restored below if sending fails */
  {const ta=$('cmdm');if(ta){ta.value='';cmMc(ta)}cmD.x.cmdm=''}
  let att={};if(atHas('dm')){if($('cmdmm'))note('cmdmm','Uploading…',true);att=await atUpload('dm',{kind:'dm',to:[to]})}
  await db.collection('messages').add({from:U.uid,fromName:me.name,to,toName:nm,body,createdAt:TS(),...att,...(cmD.x.cmimp&&CC_LEAD.includes(me.role)?{important:true}:{})});
  delete cmD.x.cmimp;atReset('dm');if(typeof jiReplied==='function')jiReplied(to);
  cmD.x.cmdm='';await cmReload();cmMark(to);cmRe();cmScroll();
 }catch(e){if(t&&cmBusy){const ta=$('cmdm');if(ta){ta.value=t;cmMc(ta)}cmD.x.cmdm=t}if($('cmdmm'))note('cmdmm',e)}finally{cmBusy=false}
}
async function cmPoll(){
 if(!U||!me||typeof tab==='undefined'||tab!=='com'||cmTab!=='msg'||document.hidden)return;
 const n=msgs.length;try{await cmReload()}catch(e){return}cmBadgeSync();
 if(msgs.length===n)return;
 const t=$('cmthread');
 if(t&&atPlaying(t))return;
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
   const rd=reading&&m.from===cmThread&&(typeof jiReadDone==='undefined'||jiReadDone.has(m.id));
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
   if(t&&atPlaying(t))return;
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
