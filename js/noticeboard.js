/* NOTICE BOARD: the compact "Important notices" banner at the top of every member's home page.
   - Shows ONE notice at a time: admin announcements first (important ones first), then the member's own reminders
     (monthly saving, annual subscription, fines, upcoming meeting). Members can step with Previous / Next or the dots;
     it also advances by itself every 9 seconds, and pauses while the member is hovering, touching or reading.
   - Reminders are calculated from records the member can already read. Nothing here writes financial data.
   - Admin: "Announcements" page (adminNotices) posts to the existing `announcements` collection.
   Edit-safe: this file only wraps home() and adds adminNoticesPage(); it does not change any other screen. */

window.NB=window.NB||{id:'',paused:0,open:0,all:null,loading:0};

/* ---------- small helpers ---------- */
const nbKey=()=>'ezNB:'+(U&&U.uid||'x');
function nbRead(){try{return JSON.parse(localStorage.getItem(nbKey())||'{}')||{}}catch(_){return {}}}
function nbWrite(o){try{const k=Object.keys(o);if(k.length>80)k.sort().slice(0,k.length-80).forEach(x=>delete o[x]);localStorage.setItem(nbKey(),JSON.stringify(o))}catch(_){}}
const nbDate=ts=>ts&&ts.toDate?ts.toDate():(ts instanceof Date?ts:null);
const nbFmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const NB_ICON={
 important:'<path d="M12 4 3 19.5h18z"/><path d="M12 10v4.5M12 17v.2"/>',
 news:'<path d="M4 9v6h3l5 4V5L7 9z"/><path d="M16 9.5a4 4 0 0 1 0 5"/>',
 book:'<path d="M4.5 5.5c2.8-.8 5.3-.5 7.5 1 2.2-1.5 4.7-1.8 7.5-1v12.5c-2.8-.8-5.3-.5-7.5 1-2.2-1.5-4.7-1.8-7.5-1z"/><path d="M12 6.5V19"/>',
 meeting:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3.5v3M16 3.5v3"/>',
 saving:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.5 10.2c0-1 1-1.7 2.5-1.7s2.5.7 2.5 1.7-1 1.5-2.5 1.8-2.5.8-2.5 1.8 1 1.7 2.5 1.7 2.5-.7 2.5-1.7"/>',
 subscription:'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10.5a.5.5 0 0 1-.5-.5V4a.5.5 0 0 1 .5-.5z"/><path d="M14 3.5V8h4M9 12.5h6M9 16h6"/>',
 fine:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12.5M12 16v.2"/>'
};
const nbSvg=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${NB_ICON[k]||NB_ICON.news}</svg>`;

/* ---------- announcements the member should see ---------- */
function nbAnnouncements(list){
 const now=Date.now(),out=[];
 (list||[]).forEach(a=>{
  const made=nbDate(a.createdAt),exp=nbDate(a.expiresAt),age=made?(now-made.getTime())/864e5:0,imp=a.kind==='important';
  if(exp?exp.getTime()<now:age>14)return;
  out.push({id:'ann-'+a.id,kind:a.kind||'news',tone:imp?'important':'news',
   label:imp?'IMPORTANT':({book:'BOOK OF THE MONTH',meeting:'MEETING'}[a.kind]||'ANNOUNCEMENT'),
   when:made?nbFmt(made):'',title:a.title||'Announcement',body:a.body||'',action:null,
   dismissible:!imp,rank:imp?0:1,t:made?made.getTime():now});
 });
 return out.sort((x,y)=>x.rank-y.rank||y.t-x.t);
}

/* ---------- reminders worked out from the member's own records (same formulas as the Overview page) ---------- */
function nbReminders(){
 if(!me||me.status!=='active')return [];
 const now=new Date(),A=mine.filter(e=>e.status==='approved'),out=[],mon=now.toLocaleDateString('en-GB',{month:'long',year:'numeric'}),day=now.toISOString().slice(0,10);
 const push=(o)=>out.push({tone:'reminder',dismissible:true,rank:2,t:0,when:'',action:null,...o});
 if(me.joinedAt&&me.joinedAt.toDate){
  const months=Math.max(0,Math.floor((now-me.joinedAt.toDate())/2629800000)),req=10000*(Math.floor(months/6)+1),
   paid=A.filter(e=>e.type==='saving'&&e.date&&e.date.startsWith(ym(now))).reduce((v,e)=>v+(Number(e.amount)||0),0),due=Math.max(0,req-paid);
  if(due>0)push({id:'rem-saving-'+ym(now),kind:'saving',label:'REMINDER · SAVINGS',title:'Monthly saving due',body:NF(due)+' remains to be saved for '+mon+'. Approved this month: '+NF(paid)+'.',action:['Open NowPay','nowpay']});
  const yrs=Math.floor(((now-me.joinedAt.toDate())/2629800000)/12),j=me.joinedAt.toDate(),st=new Date(j.getFullYear()+yrs,j.getMonth(),j.getDate()),en=new Date(j.getFullYear()+yrs+1,j.getMonth(),j.getDate()),need=5000*(yrs+1),
   sp=A.filter(e=>e.type==='subscription'&&(yrs===0||e.date>=st.toISOString().slice(0,10))&&e.date<en.toISOString().slice(0,10)).reduce((v,e)=>v+(Number(e.amount)||0),0);
  if(sp<need)push({id:'rem-sub-'+yrs+'-'+day,kind:'subscription',label:'REMINDER · SUBSCRIPTION',title:'Annual subscription',body:NF(need-sp)+' remains for your current membership year, ending '+nbFmt(en)+'.',action:['Open NowPay','nowpay']});
 }
 /* Fines: the system has no "fine owed" ledger, so this flags an unexcused absence (no accepted apology) from this or last month
    that has no fine record yet. The CFO decides whether a fine applies and records it. */
 try{
  const prev=ym(new Date(now.getFullYear(),now.getMonth()-1,1)),att=mine.filter(e=>e.type==='attendance'&&e.date&&(e.date.startsWith(ym(now))||e.date.startsWith(prev))),
   fines=mine.filter(e=>e.type==='fine'&&e.status!=='rejected'),
   miss=att.filter(e=>{const w=attWord(e);return w!=='present'&&w!=='excused'&&!apos.some(a=>a.uid===U.uid&&a.eventId===e.meetingId&&a.status==='accepted')&&!fines.some(f=>f.date&&f.date.slice(0,7)===e.date.slice(0,7))}).sort((a,b)=>b.date.localeCompare(a.date))[0];
  if(miss)push({id:'rem-fine-'+miss.id,kind:'fine',label:'REMINDER · FINES',title:'Absence recorded on '+nbFmt(new Date(miss.date+'T12:00:00')),body:'No accepted apology is on file for this meeting. If a fine applies, the CFO will record it and you can pay through NowPay. Questions? Ask the CFO.',action:['Ask a question','aud']});
 }catch(_){}
 /* Meeting in the next 7 days */
 const nx=events.filter(e=>e.start&&e.start.toDate&&e.start.toDate()>now).sort((a,b)=>a.start.toDate()-b.start.toDate())[0];
 if(nx){const d=nx.start.toDate(),days=Math.ceil((d-now)/864e5);
  if(days<=7)push({id:'rem-meet-'+nx.id,kind:'meeting',label:'REMINDER · MEETING',title:nx.title||'Upcoming meeting',body:(days<=1?'Tomorrow':days===0?'Today':'In '+days+' days')+' · '+d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+', '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})+(nx.location?' · '+(typeof meetWhere==='function'?meetWhere(nx.location):nx.location):'')+'.',action:['Open calendar','cal']});
 }
 return out;
}

function nbItems(){
 const gone=nbRead(),all=[...nbAnnouncements(anns),...nbReminders()];
 return all.filter(x=>!(x.dismissible&&gone[x.id]));
}

/* ---------- rendering ---------- */
function nbCard(x,i,n,preview){
 const long=(x.body||'').length>150,
  nav=n>1?`<span class="nb-navs"><button type="button" class="nb-nav" aria-label="Previous notice" onclick="nbStep(-1)">‹</button><button type="button" class="nb-nav" aria-label="Next notice" onclick="nbStep(1)">›</button></span>`:'',
  dots=n>1?`<div class="nb-dots" role="tablist" aria-label="Choose notice">${Array.from({length:n},(_,k)=>`<button type="button" class="nb-dot${k===i?' on':''}" role="tab" aria-selected="${k===i}" aria-label="Notice ${k+1} of ${n}" onclick="nbGo(${k})"></button>`).join('')}</div><span class="nb-count">${i+1} of ${n}</span>`:'',
  act=x.action&&!preview?`<button type="button" class="nb-act" onclick="goTab('${x.action[1]}')">${esc(x.action[0])} <span aria-hidden="true">→</span></button>`:'',
  more=long&&!preview?`<button type="button" class="nb-more" onclick="nbToggle()">${NB.open?'Show less':'Read more'}</button>`:'';
 return `${preview?'':`<div class="nb-head"><span class="nb-brand">${nbSvg('news')}<b>Notice board</b></span>${n>1?`<span class="nb-total">${n} notices</span>`:''}${nav}</div>`}
<div class="nb-card"><div class="nb-ico">${nbSvg(x.tone==='important'?'important':x.kind)}</div>
<div class="nb-main"><p class="nb-eyebrow"><span class="nb-chip">${esc(x.label)}</span>${x.when?`<i>${esc(x.when)}</i>`:''}</p><b class="nb-title">${esc(x.title)}</b><p class="nb-body${NB.open?' open':''}">${esc(x.body)}</p>${act||more?`<div class="nb-actions">${act}${more}</div>`:''}</div>
${x.dismissible&&!preview?`<button type="button" class="nb-x" aria-label="Dismiss this notice" onclick="nbDismiss('${esc(x.id)}')">×</button>`:''}</div>
${preview||!dots?'':`<div class="nb-foot">${dots}</div>`}`;
}
function nbInner(){
 const items=nbItems();if(!items.length)return null;
 let i=items.findIndex(x=>x.id===NB.id);if(i<0)i=0;NB.id=items[i].id;
 return {html:nbCard(items[i],i,items.length),tone:items[i].tone};
}
function nbHTML(){
 const r=nbInner();if(!r)return '';
 return `<section id="nb" class="nb nb-${r.tone}" role="region" aria-roledescription="carousel" aria-label="Important notices" onmouseenter="NB.paused=1" onmouseleave="NB.paused=0" onfocusin="NB.paused=1" onfocusout="NB.paused=0" ontouchstart="NB.paused=1" ontouchend="setTimeout(function(){NB.paused=0},6000)"><div class="nb-slide" aria-live="polite">${r.html}</div></section>`;
}
function nbPaint(){
 const el=$('nb');if(!el)return;const r=nbInner();
 if(!r){el.remove();return}
 el.className='nb nb-'+r.tone;const s=el.querySelector('.nb-slide');s.innerHTML=r.html;s.classList.remove('nb-in');void s.offsetWidth;s.classList.add('nb-in');
}
function nbStep(d){const it=nbItems();if(it.length<2)return;let i=it.findIndex(x=>x.id===NB.id);if(i<0)i=0;NB.id=it[(i+d+it.length)%it.length].id;NB.open=0;nbPaint()}
function nbGo(k){const it=nbItems();if(it[k]){NB.id=it[k].id;NB.open=0;nbPaint()}}
function nbToggle(){NB.open=NB.open?0:1;NB.paused=NB.open;nbPaint()}
function nbDismiss(id){const o=nbRead();o[id]=Date.now();nbWrite(o);NB.open=0;nbPaint()}
/* automatic rotation: one notice at a time, every 9 seconds; off for people who prefer reduced motion */
if(!window.__nbTimer){window.__nbTimer=setInterval(()=>{try{
 if(NB.paused||NB.open||document.hidden||!$('nb')||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))return;nbStep(1)}catch(_){}},9000)}

/* put the banner at the very top of the member Overview */
(function(){const base=home;home=function(){const h=base.apply(this,arguments);try{const b=nbHTML();return b?h.replace('<div class="mv">','<div class="mv">'+b):h}catch(e){console.warn('Notice board skipped:',e);return h}}})();

/* ---------- ADMIN: Announcements page ---------- */
const NB_KINDS=[['important','Important (cannot be dismissed)'],['news','News'],['book','Book of the month'],['meeting','Meeting']];
async function nbLoadAll(){if(NB.loading)return;NB.loading=1;try{const s=await db.collection('announcements').orderBy('createdAt','desc').limit(50).get();NB.all=s.docs.map(d=>({id:d.id,...d.data()}))}catch(e){NB.all=anns.slice()}NB.loading=0;if(tab==='adminNotices')render()}
function nbDraft(){
 const k=($('nbk')||{}).value||'important',t=(($('nbt')||{}).value||'').trim(),b=(($('nbb')||{}).value||'').trim();
 return {id:'draft',kind:k,tone:k==='important'?'important':'news',label:k==='important'?'IMPORTANT':({book:'BOOK OF THE MONTH',meeting:'MEETING'}[k]||'ANNOUNCEMENT'),when:nbFmt(new Date()),title:t||'Your title appears here',body:b||'Your message appears here.',dismissible:k!=='important'};
}
function nbPreview(){const p=$('nbPrev');if(!p)return;const d=nbDraft();p.className='nb nb-preview nb-'+d.tone;p.querySelector('.nb-slide').innerHTML=nbCard(d,0,1,true);const c=$('nbCnt');if(c)c.textContent=(($('nbb')||{}).value||'').length+' / 1000'}
async function nbPost(){
 try{
  if(me.role!=='admin'&&me.role!=='secretary')throw'Only the administrator can post announcements.';
  const k=$('nbk').value,t=$('nbt').value.trim(),b=$('nbb').value.trim(),days=parseInt($('nbd').value,10)||7;
  if(!t||!b)throw'Enter a title and a message.';if(t.length>120||b.length>1000)throw'Title: 120 characters, message: 1000 characters at most.';
  const btn=$('nbgo');if(btn)btn.disabled=true;
  await db.collection('announcements').add({title:t,body:b,kind:k,createdBy:U.uid,createdAt:TS(),expiresAt:firebase.firestore.Timestamp.fromDate(new Date(Date.now()+days*864e5))});
  NB.all=null;NB.id='';await refresh();render();
 }catch(e){const btn=$('nbgo');if(btn)btn.disabled=false;note('nbmsg',e&&e.code==='permission-denied'?'You are not allowed to post announcements. Deploy the updated firestore.rules, then try again.':e)}
}
async function nbRemove(id){
 if(me.role!=='admin')return;if(!confirm('Remove this announcement for every member?'))return;
 try{await db.collection('announcements').doc(id).delete();NB.all=null;await refresh();render()}catch(e){alert(e&&e.code==='permission-denied'?'You are not allowed to remove this announcement.':(e.message||e))}
}
function adminNoticesPage(){
 if(!['admin','secretary'].includes(me.role))return `<div class="workspace-page">${workspacePageIntro('ACCESS CONTROL','Page unavailable','Only the administrator can post announcements.')}</div>`;
 if(!NB.all&&!NB.loading)nbLoadAll();
 const list=NB.all||anns,now=Date.now();
 const isLive=a=>{const made=nbDate(a.createdAt),exp=nbDate(a.expiresAt);return exp?exp.getTime()>now:(made?(now-made.getTime())/864e5<=14:true)};
 const nLive=list.filter(isLive).length,nImp=list.filter(a=>isLive(a)&&a.kind==='important').length;
 const kindName=k=>k==='important'?'Important':({book:'Book of the month',meeting:'Meeting'}[k]||'News');
 const rows=list.map(a=>{const made=nbDate(a.createdAt),exp=nbDate(a.expiresAt),live=isLive(a);
  return `<div class="nbx-item"><span class="nbx-ico nbx-${esc(a.kind||'news')}">${nbSvg(a.kind==='important'?'important':(a.kind||'news'))}</span><div class="nbx-text"><b>${esc(a.title)}</b><span class="nbx-meta"><span class="nbx-chip nbx-${esc(a.kind||'news')}">${esc(kindName(a.kind))}</span>${made?nbFmt(made):'just now'}${exp?' · until '+nbFmt(exp):''}</span></div><div class="nbx-side"><span class="nbx-status ${live?'live':'ended'}">${live?'Live':'Ended'}</span>${me.role==='admin'?`<button type="button" class="nbx-remove" onclick="nbRemove('${esc(a.id)}')">Remove</button>`:''}</div></div>`}).join('')||'<p class="nbx-empty">No announcements yet. Post your first notice above.</p>';
 return `<div class="workspace-page nbx">${workspacePageIntro('COMMUNICATION','Announcements','Post a notice that appears at the top of every member’s home page. Members see one notice at a time, together with their own reminders.')}
<div class="nbx-stats"><div><b>${nLive}</b><span>Live now</span></div><div><b>${nImp}</b><span>Important</span></div><div><b>${list.length}</b><span>Total posted</span></div></div>
<section class="workspace-section nbx-compose"><div class="nbx-head"><span class="nbx-step">1</span><div><h3>New announcement</h3><p>Write it, check the preview, then post.</p></div></div>
<div class="nbx-grid"><label class="s nbx-wide">Type<select id="nbk" onchange="nbPreview()">${NB_KINDS.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select></label>
<label class="s nbx-wide">Title<input id="nbt" maxlength="120" placeholder="Short, clear headline" oninput="nbPreview()"></label>
<label class="s nbx-wide">Message <span id="nbCnt" class="nbx-cnt">0 / 1000</span><textarea id="nbb" rows="4" maxlength="1000" placeholder="What members need to know, and by when" oninput="nbPreview()"></textarea></label>
<label class="s nbx-wide">Keep it visible for<select id="nbd"><option value="1">1 day</option><option value="3">3 days</option><option value="7" selected>7 days</option><option value="14">14 days</option><option value="30">30 days</option></select></label></div>
<p class="nbx-prev-label">Preview <span>how members will see it</span></p>
<section id="nbPrev" class="nb nb-important nb-preview"><div class="nb-slide">${nbCard(nbDraft(),0,1,true)}</div></section>
<button id="nbgo" type="button" class="p w nbx-post" onclick="nbPost()">Post to all members</button><div id="nbmsg" class="msg"></div></section>
<section class="workspace-section nbx-posted"><div class="nbx-head"><span class="nbx-step">2</span><div><h3>Posted announcements</h3><p>${list.length?nLive+' live · '+(list.length-nLive)+' ended':'Nothing posted yet'}</p></div></div><div class="nbx-list">${rows}</div></section></div>`;
}
