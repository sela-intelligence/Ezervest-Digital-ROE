/* ===== MEETINGS (Ezervest) =====
   Officers schedule an audio meeting; every active member sees it under Services > Meetings.
   The host starts it, members join by audio from the browser (no app, no extra cost).

   Screens
   - Meetings page: live now, next meeting (with countdown), upcoming by day, past meetings, add to calendar.
   - Lobby (before joining): microphone check with a live level meter, speaker or listener choice for officers.
   - Room: speaker stage, audience strip, floating control bar, side panel (People, Chat, Agenda, Minutes),
     emoji reactions, connection quality, meeting timer, keyboard shortcuts (M mic, H hand, C chat, P people, E react, Esc close).

   How the audio travels: WebRTC, directly between members' browsers. Firestore only carries the small
   connection-setup messages (audioMeetings/{id}/signals). A speaker sends audio to every other person who is
   in the room; listeners send nothing and only receive from speakers (so listeners cost each other nothing).
   Practical size: about 8 speakers and 30 people in the room (MT_MAX_PEOPLE).

   Data
   audioMeetings/{id}              { title,start,durationMin,agenda,speakers[{uid,name}],status,hostUid,hostName,createdBy,createdAt,
                                     startedAt,startedBy,endedAt,endedBy,cancelledAt,cancelledBy,minutes,minutesAt,minutesBy }
                                   status: scheduled | live | ended | cancelled
   audioMeetings/{id}/participants/{uid}  { uid,name,role:'speaker'|'listener',hand,handAt,mic,muted,joinedAt,lastSeen }
   audioMeetings/{id}/attendance/{uid}    { uid,name,joinedAt,lastSeen }
   audioMeetings/{id}/signals/{auto}      { from,to,sid,type:'offer'|'answer'|'ice'|'restart',data,createdAt }
   audioMeetings/{id}/chat/{auto}         { uid,name,text(1-500),createdAt }
   audioMeetings/{id}/reactions/{auto}    { uid,name,emoji:'thumb'|'clap'|'heart'|'laugh'|'wow'|'party',createdAt }  (deleted by the sender after 10 s)
   Times are East Africa Time (EAT, UTC+3), like the rest of the portal.
   Chat and reactions need the updated firestore.rules; without them the room still works and Chat says it is not available. */

const MT_TZ='Africa/Kampala',MT_OPEN_BEFORE=10,MT_ROOM_READY=true,MT_MAX_PEOPLE=30,MT_BITRATE=24000,MT_STALE_MS=75000;
/* MT_OPEN_BEFORE: the host can start the room this many minutes before the scheduled time.
   MT_ICE: STUN servers are free. For members on strict networks (about 1 in 10) add a TURN server here, e.g.
   {urls:'turn:turn.example.com:3478',username:'user',credential:'secret'}. */
let MT_ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'}];
/* Cloudflare TURN: short-lived credentials from the getTurnCredentials Cloud Function (see functions/index.js).
   If the call fails, the STUN servers above are still used, so nothing breaks. */
async function mtLoadIce(){
 try{
  if(!firebase.functions)return;
  const call=firebase.app().functions('us-central1').httpsCallable('getTurnCredentials');
  const r=await Promise.race([call(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),5000))]);
  const l=r&&r.data&&r.data.iceServers;
  if(Array.isArray(l)&&l.length)MT_ICE=l.concat(MT_ICE.filter(x=>/stun\.l\.google/.test(JSON.stringify(x.urls))));
 }catch(e){console.warn('turn',e&&e.code||e&&e.message||e)}
}
const MT_MAKERS=['admin','cfo','secretary','cio'];   /* officers who may schedule, host and speak. The Auditor joins as a listener (independent oversight). */
const MT_RX={thumb:'👍',clap:'👏',heart:'❤️',laugh:'😂',wow:'😮',party:'🎉'};
const MT_ROLES={admin:'Administrator',cfo:'CFO',secretary:'Secretary',auditor:'Auditor',cio:'CIO',committee:'Committee',member:'Member'};
let mtView='up';
const mtSetView=v=>{mtView=v;if(typeof render==='function')render()};
const mtRel=ms=>{const a=new Date(mtDayKey(ms)+'T00:00:00Z'),b=new Date(mtDayKey(Date.now())+'T00:00:00Z'),n=Math.round((a-b)/864e5);return n<=0?'Today':n===1?'Tomorrow':'In '+n+' days'};
let mtList=[],mtUn=null,mtKey='',mtFormOpen=false,mtBusy=false,mtTick=null,mtExp={},mtAtt={};

const mtMaker=()=>!!me&&MT_MAKERS.includes(me.role);
const mtRole=r=>MT_ROLES[r]||(String(r||'member').charAt(0).toUpperCase()+String(r||'member').slice(1));
const mtMs=m=>m&&m.start&&m.start.toDate?m.start.toDate().getTime():0;
const mtEnd=m=>mtMs(m)+(Number(m.durationMin)||60)*6e4;
const mtDay=ms=>new Date(ms).toLocaleDateString('en-GB',{timeZone:MT_TZ,weekday:'short',day:'numeric',month:'short'});
const mtHM=ms=>new Date(ms).toLocaleTimeString('en-GB',{timeZone:MT_TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const mtParts=ms=>({d:new Date(ms).toLocaleDateString('en-GB',{timeZone:MT_TZ,day:'numeric'}),m:new Date(ms).toLocaleDateString('en-GB',{timeZone:MT_TZ,month:'short'}).toUpperCase()});
const mtDayKey=ms=>new Date(ms).toLocaleDateString('en-CA',{timeZone:MT_TZ});
const mtDayLabel=ms=>{const k=mtDayKey(ms);return k===mtDayKey(Date.now())?'Today':k===mtDayKey(Date.now()+864e5)?'Tomorrow':mtDay(ms)};
const mtLeft=ms=>{const d=ms-Date.now();if(d<=0)return 'now';const mi=Math.ceil(d/6e4);if(mi<60)return 'in '+mi+' min';if(mi<1440){const h=Math.floor(mi/60),r=mi%60;return 'in '+h+' h'+(r?' '+r+' min':'')}const dd=Math.floor(mi/1440),h=Math.floor((mi%1440)/60);return 'in '+dd+(dd===1?' day':' days')+(h?' '+h+' h':'')};
const mtAgenda=m=>String(m.agenda||'').split('\n').map(x=>x.trim()).filter(Boolean);
const mtTS=()=>firebase.firestore.FieldValue.serverTimestamp();
const mtIsHost=m=>!!m&&!!U&&(m.hostUid===U.uid||(me&&me.role==='admin'));
const mtCanMinute=m=>mtIsHost(m)||(!!me&&me.role==='secretary');
const mtInit=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
const mtPermMsg=e=>e&&e.code==='permission-denied'?'Firestore denied this. Publish the updated Firestore rules first.':((e&&e.message)||String(e));
const mtLinkify=t=>t.replace(/(https?:\/\/[^\s<]+)/g,u=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+u+'</a>');
const mtPad=n=>String(n).padStart(2,'0');
const mtDur=sec=>{sec=Math.max(0,Math.floor(sec));const h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return (h?h+':'+mtPad(m):mtPad(m))+':'+mtPad(s)};

/* avatar colours: one steady colour per person */
const MT_AV=[['#0D3990','#6F95E8'],['#5B3FD1','#9B8CFF'],['#0F9D75','#4FD6AA'],['#C2410C','#F9A85F'],['#B4236B','#F58BC0'],['#1456C8','#9DB8F0']];
const mtAvStyle=u=>{let h=0;for(const c of String(u))h=(h*31+c.charCodeAt(0))>>>0;const c=MT_AV[h%MT_AV.length];return 'background:linear-gradient(135deg,'+c[0]+','+c[1]+')'};

/* line icons (24px grid) */
const MT_IC={
 mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 micoff:'<path d="M15 9.3V6a3 3 0 0 0-5.9-.8M9 9v2a3 3 0 0 0 4.7 2.5M5 11a7 7 0 0 0 11.2 5.6M19 11a7 7 0 0 1-.6 2.8M12 18v3M3 3l18 18"/>',
 hand:'<path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
 chat:'<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
 list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
 notes:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
 leave:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
 end:'<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>',
 close:'<path d="M18 6L6 18M6 6l12 12"/>',
 cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 chev:'<path d="M9 6l6 6-6 6"/>',
 arrowdown:'<path d="M12 5v14M19 12l-7 7-7-7"/>',
 volume:'<path d="M11 5L6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
 check:'<path d="M20 6L9 17l-5-5"/>',
 headset:'<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 15a2 2 0 0 1-2 2h-1v-5h1a2 2 0 0 1 2 2zM3 15a2 2 0 0 0 2 2h1v-5H5a2 2 0 0 0-2 2z"/>'
};
const mtI=(n,s)=>'<svg class="mti" viewBox="0 0 24 24" width="'+(s||22)+'" height="'+(s||22)+'" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(MT_IC[n]||'')+'</svg>';

/* ---------- live list (all roles) ---------- */
function meetingsWatch(){
 if(!U||!me)return;
 if(mtKey===U.uid)return;
 meetingsReset();mtKey=U.uid;
 mtUn=db.collection('audioMeetings').orderBy('start','desc').limit(40).onSnapshot(sn=>{
  mtList=sn.docs.map(d=>({id:d.id,...d.data()}));
  if(R&&R.id){const cur=mtList.find(x=>x.id===R.id);if(cur)mtRoomMeeting(cur)}
  if(tab==='meetings'&&!mtFormOpen&&typeof render==='function')render();
 },e=>console.warn('Audio meetings unavailable:',e&&e.code||e));
}
function meetingsReset(){
 if(R)mtCleanup();
 if(typeof L!=='undefined'&&L)mtLobbyClose();
 if(mtUn){try{mtUn()}catch(e){}}mtUn=null;mtKey='';mtList=[];mtFormOpen=false;mtExp={};mtAtt={};
 if(mtTick){clearInterval(mtTick);mtTick=null}
}

/* keep "Join" states and countdowns fresh while the page is open */
function mtStartTick(){
 if(mtTick)return;
 mtTick=setInterval(()=>{if(tab!=='meetings'){clearInterval(mtTick);mtTick=null;return}if(!mtFormOpen&&!R&&typeof render==='function')render()},20000);
}

/* ---------- what the button says ---------- */
function mtState(m){
 const now=Date.now(),s=mtMs(m),e=mtEnd(m);
 if(m.status==='cancelled')return {k:'cancelled',label:'Cancelled'};
 if(m.status==='ended')return {k:'ended',label:'Ended'};
 if(m.status==='live')return {k:'live',label:'Join now'};
 if(now>e)return {k:'ended',label:'Not held'};
 if(now>=s-MT_OPEN_BEFORE*6e4)return {k:'open',label:'Waiting for the host'};
 const mins=Math.ceil((s-now)/6e4);
 return {k:'wait',label:mins<60?'Opens in '+mins+' min':'Opens '+MT_OPEN_BEFORE+' min before'};
}
function mtAction(m,st,cls){
 const c=cls||'mt-join',inRoom=R&&R.id===m.id;
 if(st.k==='ended'||st.k==='cancelled')return `<span class="mt-tag ${st.k}">${st.label}</span>`;
 if(st.k==='live')return inRoom?`<button class="${c}" onclick="mtRoomShow()">Return to meeting</button>`
  :(MT_ROOM_READY?`<button class="${c}" onclick="mtJoin('${m.id}')">${mtI('headset',18)}Join now</button>`:`<span class="mt-tag wait">Audio room opens soon</span>`);
 if(st.k==='open')return mtIsHost(m)?`<button class="${c}" onclick="mtStart('${m.id}')">Start meeting</button>`:`<span class="mt-tag wait">${st.label}</span>`;
 return `<span class="mt-tag wait">${esc(st.label)}</span>`;
}

/* ---------- add to calendar ---------- */
const mtZ=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
function mtCalText(m){const ag=mtAgenda(m).map((x,i)=>(i+1)+'. '+x).join('\n');return 'Audio meeting on the Ezervest portal (Services > Meetings). Hosted by '+(m.hostName||'an officer')+'.'+(ag?'\n\nAgenda\n'+ag:'')}
function mtCal(id,kind){
 const m=mtList.find(x=>x.id===id);if(!m)return;
 const s=mtMs(m),e=mtEnd(m);
 if(kind==='g'){
  window.open('https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(m.title||'Meeting')+'&dates='+mtZ(s)+'/'+mtZ(e)+'&details='+encodeURIComponent(mtCalText(m)),'_blank','noopener');
  return;
 }
 const tx=t=>String(t||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
 const L2=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ezervest//Meetings//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+m.id+'@ezervest','DTSTAMP:'+mtZ(Date.now()),'DTSTART:'+mtZ(s),'DTEND:'+mtZ(e),'SUMMARY:'+tx(m.title||'Meeting'),'DESCRIPTION:'+tx(mtCalText(m)),'BEGIN:VALARM','TRIGGER:-PT15M','ACTION:DISPLAY','DESCRIPTION:Meeting starts in 15 minutes','END:VALARM','END:VEVENT','END:VCALENDAR'];
 try{
  const blob=new Blob([L2.join('\r\n')],{type:'text/calendar;charset=utf-8'}),a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=(String(m.title||'meeting').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'meeting')+'.ics';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},600);
 }catch(err){alert('Could not create the calendar file on this browser.')}
}
const mtCalPanel=m=>mtExp[m.id]==='cal'?`<div class="mt-calp"><button onclick="mtCal('${m.id}','g')">Google Calendar</button><button onclick="mtCal('${m.id}','ics')">Apple or Outlook (.ics)</button></div>`:'';

/* ---------- page ---------- */
function mtHero(m,isLive){
 const s=mtMs(m),st=mtState(m);
 const started=m.startedAt&&m.startedAt.toMillis?m.startedAt.toMillis():0;
 const top=isLive?`<span class="mt-pill live"><i class="mt-dot"></i>Live now</span>${started?`<span class="mt-chip">Started ${Math.max(1,Math.round((Date.now()-started)/6e4))} min ago</span>`:''}`
  :`<span class="mt-pill">Next meeting</span><span class="mt-chip">${mtI('clock',14)}Starts ${mtLeft(s)}</span>`;
 return `<article class="mt-hero${isLive?' live':''}"><div class="mt-hero-top">${top}</div>
 <h3>${esc(m.title||'Meeting')}</h3>
 <p class="mt-hero-when">${mtDayLabel(s)} · ${mtHM(s)}–${mtHM(mtEnd(m))} EAT · Hosted by ${esc(m.hostName||'an officer')}</p>
 <div class="mt-hero-act">${mtAction(m,st,'mt-cta')}${isLive?'':`<button class="mt-ghost" onclick="mtToggle('${m.id}','cal')">${mtI('cal',16)}Add to calendar</button>`}</div>${mtCalPanel(m)}</article>`;
}

function meetingsPage(){
 meetingsWatch();mtStartTick();
 const live=mtList.filter(m=>m.status==='live'),
  up=mtList.filter(m=>m.status==='scheduled'&&mtEnd(m)>Date.now()).sort((a,b)=>mtMs(a)-mtMs(b)),
  past=mtList.filter(m=>!live.includes(m)&&!up.includes(m)).sort((a,b)=>mtMs(b)-mtMs(a)).slice(0,12);
 const held=mtList.filter(m=>m.status==='ended').length,
  stats=`<div class="mt-stats"><div class="${live.length?'on':''}"><b>${live.length}</b><span>Live now</span></div><div><b>${up.length}</b><span>Upcoming</span></div><div><b>${held}</b><span>Held</span></div></div>`;
 const intro=workspacePageIntro('SERVICES','Meetings','Join club meetings by audio from your phone or computer, with no other app needed. Officers schedule the meetings.');
 const btn=mtMaker()?`<div class="mt-bar"><button class="mt-sched${mtFormOpen?' on':''}" onclick="mtToggleForm()">${mtFormOpen?'Close form':'＋ Schedule a meeting'}</button></div>`:'';
 const liveHero=live.map(m=>mtHero(m,true)).join(''),next=live.length?'':(up[0]?mtHero(up[0],false):'');
 const rest=live.length?up:up.slice(1);
 let groups='',last='';
 rest.forEach(m=>{const d=mtDayLabel(mtMs(m));if(d!==last){groups+=`<h4 class="mt-day">${d}</h4>`;last=d}groups+=mtCard(m)});
 const nothing=!live.length&&!up.length,view=mtView==='past'?'past':'up';
 const tabs=`<div class="mt-tabs" role="tablist"><div role="tab" tabindex="0" class="${view==='up'?'on':''}" aria-selected="${view==='up'}" onclick="mtSetView('up')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();mtSetView('up')}">${mtI('cal',16)}Upcoming<em>${up.length}</em></div><div role="tab" tabindex="0" class="${view==='past'?'on':''}" aria-selected="${view==='past'}" onclick="mtSetView('past')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();mtSetView('past')}">${mtI('notes',16)}Past meetings<em>${past.length}</em></div></div>`;
 const upBody=(nothing?`<div class="mt-empty"><span class="mt-empty-i">${mtI('cal',26)}</span><b>No meetings are scheduled yet</b><small>${mtMaker()?'Tap <b>Schedule a meeting</b> to add one.':'You will see new meetings here as soon as an officer schedules them.'}</small></div>`:'')+next+(rest.length?`<section class="mt-sec"><h3 class="mt-h">${live.length?'Upcoming':'Later'}</h3>${groups}</section>`:'');
 const pastBody=past.length?`<section class="mt-sec">${past.map(m=>mtCard(m)).join('')}</section>`:`<div class="mt-empty"><span class="mt-empty-i">${mtI('notes',26)}</span><b>No past meetings yet</b><small>Held meetings and their minutes will appear here.</small></div>`;
 return `<div class="workspace-page mt">${intro}${stats}${btn}${mtFormOpen&&mtMaker()?mtForm():''}${liveHero}${tabs}${view==='up'?upBody:pastBody}`+mtMore()+`</div>`;
}

/* Every other meeting feature, showing only what this person's role may open. */
const MT_LK={cal:'cal',minutes:'notes',vote:'check',resView:'list',secMeetings:'users',schedule:'clock',agenda:'list',secretaryAttendance:'check',checkin:'hand',absences:'clock',auditMeetings:'notes'};
function mtMore(){
 const L2=[['cal','Calendar & apologies','Meeting dates; send an apology'],['minutes','Meeting minutes','Read recorded minutes'],['vote','Check in & voting','Attendance and motions'],['resView','Resolutions & actions','Decisions from meetings'],['secMeetings','Meetings overview','Secretary tools'],['schedule','Schedule & send','Calendar invitations'],['agenda','Meeting agendas','Prepare agendas'],['secretaryAttendance','Attendance register','Record attendance'],['checkin','Start & end polls','Meeting check-in polls'],['absences','Absence & compliance','Missed meetings'],['auditMeetings','Meetings & minutes','Officer oversight']].filter(x=>canAccessTab(x[0]));
 if(!L2.length)return '';
 return `<section class="mt-sec"><h3 class="mt-h">More for meetings</h3><div class="mt-links">${L2.map(x=>`<button type="button" class="mt-lk" onclick="goTab('${x[0]}')"><span class="mt-lki">${mtI(MT_LK[x[0]]||'list',20)}</span><span class="mt-lkt"><b>${x[1]}</b><small>${x[2]}</small></span></button>`).join('')}</div></section>`;
}

function mtCard(m,isLive){
 const s=mtMs(m),st=mtState(m),p=mtParts(s),ag=mtAgenda(m),dim=st.k==='ended'||st.k==='cancelled';
 const canCancel=mtMaker()&&m.status==='scheduled'&&st.k!=='ended';
 const action=mtAction(m,st);
 const hasMin=!!(m.minutes&&String(m.minutes).trim());
 const pastBtns=(m.status==='ended')?`${hasMin?`<button class="mt-link2" onclick="mtToggle('${m.id}','min')">${mtExp[m.id]==='min'?'Hide minutes':'Minutes'}</button>`:''}${mtMaker()?`<button class="mt-link2" onclick="mtToggle('${m.id}','att')">${mtExp[m.id]==='att'?'Hide attendance':'Attendance'}</button>`:''}`:'';
 const calBtn=(!dim&&m.status==='scheduled')?`<button class="mt-link2" onclick="mtToggle('${m.id}','cal')">${mtExp[m.id]==='cal'?'Hide calendar':'Add to calendar'}</button>`:'';
 let more='';
 if(mtExp[m.id]==='min'&&hasMin)more=`<div class="mt-more"><h5>Minutes</h5><div class="mt-pre">${esc(m.minutes)}</div></div>`;
 if(mtExp[m.id]==='att'){
  const a=mtAtt[m.id];
  more=`<div class="mt-more"><h5>Attendance${a&&a!=='load'?' ('+a.length+')':''}</h5>${!a||a==='load'?'<p class="s">Loading…</p>':a.length?`<ul class="mt-att">${a.map(x=>`<li><b>${esc(x.name||'Member')}</b><span>joined ${mtHM(x.joinedMs)}${x.lastMs&&x.lastMs-x.joinedMs>6e4?' · about '+Math.max(1,Math.round((x.lastMs-x.joinedMs)/6e4))+' min':''}</span></li>`).join('')}</ul>`:'<p class="s">Nobody joined this meeting.</p>'}</div>`;
 }
 return `<article class="mt-card${isLive?' live':''}${dim?' dim':''}"><div class="mt-date"><b>${p.d}</b><span>${p.m}</span></div>
 <div class="mt-body">${!dim&&m.status==='scheduled'?`<span class="mt-rel">${mtRel(s)}</span>`:''}<h4>${esc(m.title||'Meeting')}</h4>
 <p class="mt-when">${mtDay(s)} · ${mtHM(s)}–${mtHM(mtEnd(m))} EAT · ${Number(m.durationMin)||60} min</p>
 <p class="mt-host"><span class="mt-hav" style="${mtAvStyle(m.hostUid||m.hostName)}">${esc(mtInit(m.hostName))}</span>Hosted by ${esc(m.hostName||'an officer')}${(m.speakers||[]).length>1?' · '+(m.speakers.length)+' speakers':''}</p>
 ${ag.length?`<ol class="mt-ag">${ag.slice(0,4).map(x=>`<li>${esc(x)}</li>`).join('')}${ag.length>4?`<li class="more">+${ag.length-4} more</li>`:''}</ol>`:''}
 <div class="mt-act">${action}${calBtn}${canCancel?`<button class="mt-link" onclick="mtCancel('${m.id}')">Cancel meeting</button>`:''}${pastBtns}</div>${mtCalPanel(m)}${more}</div></article>`;
}

async function mtToggle(id,what){
 mtExp[id]=mtExp[id]===what?'':what;
 if(mtExp[id]==='att'&&!mtAtt[id]){
  mtAtt[id]='load';
  try{
   const sn=await db.collection('audioMeetings').doc(id).collection('attendance').get();
   mtAtt[id]=sn.docs.map(d=>{const v=d.data();return {...v,joinedMs:v.joinedAt&&v.joinedAt.toMillis?v.joinedAt.toMillis():0,lastMs:v.lastSeen&&v.lastSeen.toMillis?v.lastSeen.toMillis():0}}).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
  }catch(e){mtAtt[id]=[];mtExp[id]='';alert(mtPermMsg(e))}
 }
 if(typeof render==='function')render();
}
/* ---------- officer scheduling form ---------- */
function mtForm(){
 const off=Object.values(typeof members!=='undefined'?members:{}).filter(x=>x&&x.status==='active'&&MT_MAKERS.includes(x.role)).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||'')));
 const mine=U&&U.uid;
 const pick=off.map(x=>`<label class="mt-pick"><input type="checkbox" class="mt-sp" value="${esc(x.id)}" data-name="${esc(x.name||'')}"${x.id===mine?' checked':''}><span><b>${esc(x.name||'Officer')}</b><small>${esc(x.role||'')}</small></span></label>`).join('');
 return `<section class="mt-form"><h3>Schedule an audio meeting</h3>
 <label>Title<input id="mtT" maxlength="150" placeholder="e.g. Monthly members meeting"></label>
 <div class="mt-row"><label>Date<input id="mtD" type="date"></label><label>Start (EAT)<input id="mtH" type="time"></label></div>
 <label>Length<select id="mtL"><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60" selected>1 hour</option><option value="90">1 hour 30 minutes</option><option value="120">2 hours</option><option value="180">3 hours</option></select></label>
 <label>Agenda <small>(one item per line)</small><textarea id="mtA" rows="5" maxlength="3000" placeholder="Opening and apologies&#10;CFO's report&#10;Any other business"></textarea></label>
 <fieldset class="mt-fs"><legend>Speakers <small>(you are the host)</small></legend>${pick||'<p class="s">Officer list is still loading.</p>'}</fieldset>
 <p class="mt-msg" id="mtMsg" role="status"></p>
 <div class="mt-fa"><button class="p" id="mtSave" onclick="mtSave()">Schedule meeting</button><button onclick="mtToggleForm()">Cancel</button></div></section>`;
}

function mtMsgSet(t,ok){const e=document.getElementById('mtMsg');if(e){e.textContent=t||'';e.className='mt-msg'+(t?(ok?' ok':' err'):'')}}
function mtToggleForm(){mtFormOpen=!mtFormOpen;if(typeof render==='function')render();if(mtFormOpen)setTimeout(()=>{const f=document.querySelector('.mt-form');if(f&&f.scrollIntoView)f.scrollIntoView({behavior:'smooth',block:'start'})},60)}

async function mtSave(){
 if(mtBusy||!mtMaker())return;
 const v=id=>((document.getElementById(id)||{}).value||'').trim();
 try{
  const title=v('mtT'),d=v('mtD'),h=v('mtH'),len=parseInt(v('mtL'),10),agenda=v('mtA');
  if(title.length<3)throw 'Enter a title for the meeting.';
  if(!d||!h)throw 'Choose the date and start time.';
  const when=new Date(d+'T'+h+':00+03:00');
  if(isNaN(when.getTime()))throw 'The date or time is not valid.';
  if(when.getTime()<Date.now()-5*6e4)throw 'The start time is already past. Choose a future time.';
  if(!(len>=15&&len<=240))throw 'Choose how long the meeting will run.';
  const sp=[...document.querySelectorAll('.mt-sp:checked')].map(x=>({uid:x.value,name:String(x.dataset.name||'').slice(0,100)}));
  if(!sp.some(x=>x.uid===U.uid))sp.unshift({uid:U.uid,name:String(me.name||'').slice(0,100)});
  if(sp.length>12)throw 'Choose at most 12 speakers. Other members can be promoted during the meeting.';
  mtBusy=true;const b=document.getElementById('mtSave');if(b){b.disabled=true;b.textContent='Scheduling…'}
  await db.collection('audioMeetings').add({title:title.slice(0,150),start:firebase.firestore.Timestamp.fromDate(when),durationMin:len,agenda:agenda.slice(0,3000),
   speakers:sp,status:'scheduled',hostUid:U.uid,hostName:String(me.name||'').slice(0,100),createdBy:U.uid,createdByName:String(me.name||'').slice(0,100),
   createdAt:mtTS()});
  mtFormOpen=false;mtBusy=false;if(typeof render==='function')render();
 }catch(e){
  mtBusy=false;const b=document.getElementById('mtSave');if(b){b.disabled=false;b.textContent='Schedule meeting'}
  mtMsgSet(typeof e==='string'?e:mtPermMsg(e)||'Could not schedule the meeting.');
 }
}

async function mtCancel(id){
 const m=mtList.find(x=>x.id===id);if(!m||!mtMaker())return;
 if(!confirm('Cancel "'+(m.title||'this meeting')+'"? Members will see it as cancelled.'))return;
 try{await db.collection('audioMeetings').doc(id).update({status:'cancelled',cancelledAt:mtTS(),cancelledBy:U.uid})}
 catch(e){alert(mtPermMsg(e))}
}


/* ---------- Secretary scheduler link (Schedule & send meetings) ----------
   saveMeeting() in js/secretary.js can open an audio room for the meeting it just scheduled, cancelMeeting() closes that room with it, and an edit of the meeting's title or time moves the room too. The calendar event stays as it is; the room is matched to it by title and start time. */
async function mtCreateForEvent(o){
 if(!mtMaker())throw new Error('Only the Administrator, CFO, Secretary or CIO can open an audio room.');
 const len=Math.min(240,Math.max(15,parseInt(o.durationMin,10)||90)),nm=String((me&&me.name)||'').slice(0,100);
 const ref=await db.collection('audioMeetings').add({title:String(o.title||'').slice(0,150),start:firebase.firestore.Timestamp.fromDate(o.start),durationMin:len,
  agenda:String(o.agenda||'').slice(0,3000),speakers:[{uid:U.uid,name:nm}],status:'scheduled',hostUid:U.uid,hostName:nm,createdBy:U.uid,createdByName:nm,createdAt:mtTS()});
 return ref.id;
}
const mtFindForEvent=ev=>{const s=ev&&ev.start&&ev.start.toDate?ev.start.toDate().getTime():0;return mtList.find(x=>x.status==='scheduled'&&x.title===ev.title&&mtMs(x)===s)||null};
async function mtUpdateForEvent(oldEv,title,start){
 const m=mtFindForEvent(oldEv);if(!m||!mtMaker())return false;
 await db.collection('audioMeetings').doc(m.id).update({title:String(title||'').slice(0,150),start:firebase.firestore.Timestamp.fromDate(start)});return true;
}
async function mtCancelForEvent(ev){
 const m=mtFindForEvent(ev);if(!m||!mtMaker())return false;
 await db.collection('audioMeetings').doc(m.id).update({status:'cancelled',cancelledAt:mtTS(),cancelledBy:U.uid});return true;
}


/* =====================================================================================
   START + LOBBY (before joining)
   L = the lobby this browser has open (or null). R = the room it is in (or null).
   ===================================================================================== */
let L=null,R=null;

async function mtStart(id){
 const m=mtList.find(x=>x.id===id);if(!m||!mtIsHost(m)||R||L)return;
 try{
  await db.collection('audioMeetings').doc(id).update({status:'live',startedAt:mtTS(),startedBy:U.uid});
  m.status='live';
  mtLobbyOpen(id);
 }catch(e){alert(mtPermMsg(e))}
}
function mtJoin(id,force){
 if(R){if(R.id===id){mtRoomShow();return}alert('Leave your current meeting before joining another one.');return}
 if(L)return;
 const m=mtList.find(x=>x.id===id);
 if(!m||(m.status!=='live'&&!force)){alert('This meeting is not live yet.');return}
 if(typeof RTCPeerConnection==='undefined'){alert('This browser does not support live audio. Please use a recent Chrome, Edge, Firefox or Safari.');return}
 mtLobbyOpen(id);
}

async function mtGetMic(){
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw new Error('This browser cannot use the microphone. Try Chrome or Safari, and open the portal over https.');
 try{return await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})}
 catch(e){
  if(e&&(e.name==='NotAllowedError'||e.name==='SecurityError'))throw new Error('Microphone access is blocked. Allow the microphone for this site in your browser settings, then try again.');
  if(e&&e.name==='NotFoundError')throw new Error('No microphone was found on this device.');
  throw new Error('The microphone could not start.');
 }
}

function mtLobbyOpen(id){
 const m=mtList.find(x=>x.id===id);if(!m)return;
 L={id,m,role:mtMaker()?'speaker':'listener',mic:null,ctx:null,an:null,buf:null,raf:0,err:'',busy:false,ok:false,joining:false};
 let el=document.getElementById('mtRoom');if(el)el.remove();
 el=document.createElement('div');el.id='mtRoom';el.className='mtr mtl';el.setAttribute('role','dialog');el.setAttribute('aria-label','Join meeting');
 document.body.appendChild(el);document.body.classList.add('mtr-open');
 mtLobbyPaint();
}
function mtLobbyPaint(){
 const el=document.getElementById('mtRoom');if(!el||!L)return;
 const m=L.m,s=mtMs(m),sp=L.role==='speaker',nm=String((me&&me.name)||'Member');
 const status=L.busy?'Checking…':L.ok?'Working. Say something':L.err?'Problem':'Not checked yet';
 el.innerHTML=`<div class="mtl-wrap"><div class="mtl-card">
 <button class="mtl-x" onclick="mtLobbyClose()" aria-label="Close">${mtI('close',20)}</button>
 <span class="mtl-eye">Ready to join?</span>
 <h2>${esc(m.title||'Meeting')}</h2>
 <p class="mtl-meta">${mtDayLabel(s)} · ${mtHM(s)}–${mtHM(mtEnd(m))} EAT · Hosted by ${esc(m.hostName||'an officer')}</p>
 <div class="mtl-me"><span class="mtl-av" style="${mtAvStyle(U.uid)}">${esc(mtInit(nm))}</span><div><b>${esc(nm)}</b><small>${esc(mtRole(me&&me.role))}</small></div></div>
 ${mtMaker()?`<div class="mtl-seg" role="group" aria-label="Join as"><button type="button" class="${sp?'on':''}" aria-pressed="${sp}" onclick="mtLobbySet('speaker')">${mtI('mic',16)}Speaker</button><button type="button" class="${sp?'':'on'}" aria-pressed="${!sp}" onclick="mtLobbySet('listener')">${mtI('volume',16)}Listener</button></div>`
  :`<p class="mtl-note">${mtI('volume',16)}<span>You join as a listener. Raise your hand during the meeting to ask to speak.</span></p>`}
 ${sp?`<div class="mtl-mic"><div class="mtl-mh"><span>${mtI('mic',16)}Microphone</span><b class="${L.ok?'ok':L.err?'err':''}">${status}</b></div><div class="mtl-meter"><i id="mtlBar"></i></div>${L.err?`<p class="mtl-err">${esc(L.err)}</p>`:''}<button type="button" class="mtl-test" onclick="mtLobbyMic()"${L.busy?' disabled':''}>${L.mic?'Test again':'Check my microphone'}</button></div>`:''}
 <button type="button" class="mtl-go" onclick="mtLobbyJoin()"${L.joining?' disabled':''}>${L.joining?'Joining…':'Join meeting'}</button>
 <p class="mtl-foot">Your name and join time are recorded as attendance.</p></div></div>`;
}
async function mtLobbyMic(){
 if(!L||L.busy)return;
 L.busy=true;L.err='';mtLobbyPaint();
 try{
  if(L.mic){try{L.mic.getTracks().forEach(t=>t.stop())}catch(e){}L.mic=null}
  L.mic=await mtGetMic();
  const AC=window.AudioContext||window.webkitAudioContext;
  if(AC&&!L.ctx)L.ctx=new AC();
  if(L.ctx){if(L.ctx.state==='suspended')L.ctx.resume().catch(()=>{});const src=L.ctx.createMediaStreamSource(L.mic);L.an=L.ctx.createAnalyser();L.an.fftSize=512;src.connect(L.an);L.buf=new Uint8Array(L.an.fftSize)}
  L.ok=true;
  if(!L.raf)mtLobbyLoop();
 }catch(e){L.err=e.message||'The microphone could not start.';L.ok=false}
 L.busy=false;mtLobbyPaint();
}
function mtLobbyLoop(){
 if(!L||!L.an){if(L)L.raf=0;return}
 L.an.getByteTimeDomainData(L.buf);
 let s=0;for(let i=0;i<L.buf.length;i++){const v=(L.buf[i]-128)/128;s+=v*v}
 const bar=document.getElementById('mtlBar');if(bar)bar.style.width=Math.min(100,Math.round(Math.sqrt(s/L.buf.length)*420))+'%';
 L.raf=requestAnimationFrame(mtLobbyLoop);
}
function mtLobbySet(r){
 if(!L||L.role===r)return;
 L.role=r;L.err='';
 if(r==='listener'){mtLobbyStop(false);L.ok=false}
 mtLobbyPaint();
}
function mtLobbyStop(keepMic){
 if(!L)return;
 if(L.raf){cancelAnimationFrame(L.raf);L.raf=0}
 L.an=null;
 if(!keepMic){
  if(L.mic){try{L.mic.getTracks().forEach(t=>t.stop())}catch(e){}L.mic=null}
  if(L.ctx){try{L.ctx.close()}catch(e){}L.ctx=null}
 }
}
function mtLobbyClose(){
 if(!L)return;
 mtLobbyStop(false);L=null;
 if(!R){const el=document.getElementById('mtRoom');if(el)el.remove();document.body.classList.remove('mtr-open')}
}
async function mtLobbyJoin(){
 if(!L||L.joining)return;
 if(L.role==='speaker'&&!L.mic){await mtLobbyMic();if(!L||!L.mic)return}
 L.joining=true;
 const {id,role}=L;let mic=L.mic,ctx=L.ctx;
 mtLobbyStop(true);L=null;
 if(role==='listener'&&mic){try{mic.getTracks().forEach(t=>t.stop())}catch(e){}mic=null}
 await mtEnter(id,role,mic,ctx);
}

/* =====================================================================================
   LIVE ROOM
   R = the one room this browser is in (or null).
   ===================================================================================== */
async function mtEnter(id,role,mic,ctx){
 const m=mtList.find(x=>x.id===id);
 if(!m){if(mic)try{mic.getTracks().forEach(t=>t.stop())}catch(e){}if(ctx)try{ctx.close()}catch(e){}const el=document.getElementById('mtRoom');if(el)el.remove();document.body.classList.remove('mtr-open');return}
 R={id,uid:U.uid,m,parts:{},pcs:{},tries:{},mic:mic||null,micErr:'',unsubs:[],q:Promise.resolve(),hb:null,hbAtt:0,level:{},meters:{},panel:'',pickOpen:false,tapNeeded:false,ended:false,joinedAt:Date.now(),seenSelf:false,prevRole:'',busyMic:false,
  chat:[],chatReady:false,chatErr:false,unread:0,minDraft:null,rtt:0,quality:0,lastRx:0,lastChat:0,offline:false,ctx:ctx||null};
 mtRoomOpen();
 try{
  if(!R.ctx){try{const AC=window.AudioContext||window.webkitAudioContext;R.ctx=AC?new AC():null;if(R.ctx&&R.ctx.state==='suspended')R.ctx.resume().catch(()=>{})}catch(e){R.ctx=null}}
  else if(R.ctx.state==='suspended')R.ctx.resume().catch(()=>{});
  if(R.mic)mtMeter(U.uid,R.mic);
  await mtLoadIce();
  const mid=db.collection('audioMeetings').doc(id);
  const pref=mid.collection('participants').doc(U.uid);
  try{await pref.delete()}catch(e){}
  const name=String(me.name||'Member').slice(0,100);
  await pref.set({uid:U.uid,name,role,hand:false,mic:false,muted:false,joinedAt:mtTS(),lastSeen:mtTS()});
  const aref=mid.collection('attendance').doc(U.uid);
  try{const a=await aref.get();if(a.exists)await aref.update({lastSeen:mtTS()});else await aref.set({uid:U.uid,name,joinedAt:mtTS(),lastSeen:mtTS()})}catch(e){console.warn('attendance',e&&e.code||e)}
  R.unsubs.push(mid.collection('participants').onSnapshot(sn=>{
   if(!R)return;const p={};sn.docs.forEach(d=>p[d.id]=d.data());R.parts=p;mtOnParts();
  },e=>mtRoomFail(e)));
  R.unsubs.push(mid.collection('signals').where('to','==',U.uid).onSnapshot(sn=>{
   if(!R)return;
   const add=sn.docChanges().filter(c=>c.type==='added').map(c=>c.doc);
   add.sort((a,b)=>{const x=a.data().createdAt,y=b.data().createdAt;return (x&&x.toMillis?x.toMillis():0)-(y&&y.toMillis?y.toMillis():0)});
   add.forEach(d=>{const s=d.data();d.ref.delete().catch(()=>{});R.q=R.q.then(()=>mtHandleSig(s)).catch(e=>console.warn('signal',e))});
  },e=>mtRoomFail(e)));
  /* chat and reactions are extras: if the rules are not published yet, the room keeps working */
  R.unsubs.push(mid.collection('chat').orderBy('createdAt','asc').limitToLast(200).onSnapshot(sn=>{
   if(!R)return;
   R.chatErr=false;
   R.chat=sn.docs.map(d=>{const v=d.data();return {id:d.id,uid:v.uid,name:v.name||'Member',text:String(v.text||''),ms:v.createdAt&&v.createdAt.toMillis?v.createdAt.toMillis():Date.now()}});
   if(R.chatReady)sn.docChanges().forEach(c=>{if(c.type==='added'&&c.doc.data().uid!==U.uid&&R.panel!=='chat')R.unread++});
   R.chatReady=true;
   mtChatPaint();mtPaintBar();
  },e=>{console.warn('chat',e&&e.code||e);if(R){R.chatErr=true;mtChatPaint()}}));
  R.unsubs.push(mid.collection('reactions').where('createdAt','>',firebase.firestore.Timestamp.fromMillis(Date.now()-3000)).onSnapshot(sn=>{
   if(!R)return;
   sn.docChanges().forEach(c=>{if(c.type!=='added')return;const v=c.doc.data();if(v.uid!==U.uid&&MT_RX[v.emoji])mtFloat(MT_RX[v.emoji],v.name||'Member')});
  },e=>console.warn('reactions',e&&e.code||e)));
  R.hb=setInterval(mtBeat,25000);
  R.clock=setInterval(mtClock,1000);
  R.meter=setInterval(mtLevels,200);
  R.qual=setInterval(mtQuality,6000);
  window.addEventListener('pagehide',mtPageHide);
  document.addEventListener('keydown',mtKeys);
  window.addEventListener('offline',mtNet);window.addEventListener('online',mtNet);
 }catch(e){
  const msg=mtPermMsg(e);mtCleanup();alert(msg);
 }
}

function mtRoomFail(e){console.warn('room',e&&e.code||e);if(R&&!R.ended){const m=mtPermMsg(e);mtCleanup();alert('The meeting connection was lost. '+m)}}
function mtPageHide(){if(R){try{db.collection('audioMeetings').doc(R.id).collection('participants').doc(U.uid).delete()}catch(e){}}}
function mtNet(){
 if(!R)return;
 R.offline=!navigator.onLine;
 if(!R.offline)mtRebuildAll();
 mtPaintHead();
}

function mtBeat(){
 if(!R)return;
 if(!U||U.uid!==R.uid){mtCleanup();return}
 const mid=db.collection('audioMeetings').doc(R.id);
 mid.collection('participants').doc(U.uid).update({lastSeen:mtTS()}).catch(()=>{});
 if(Date.now()-R.hbAtt>110000){R.hbAtt=Date.now();mid.collection('attendance').doc(U.uid).update({lastSeen:mtTS()}).catch(()=>{})}
 mtReconcile();
}

/* ----- the meeting document changed (ended, minutes saved…) ----- */
function mtRoomMeeting(m){
 if(!R||R.id!==m.id)return;
 R.m=m;
 if(m.status==='ended'&&!R.ended)mtEndedLocal();
 else if(m.status==='cancelled'&&!R.ended)mtEndedLocal();
}

/* ----- who is in the room changed ----- */
async function mtOnParts(){
 if(!R)return;
 const mine=R.parts[U.uid];
 if(!mine){
  if(R.seenSelf&&!R.ended){const t='You are no longer in this meeting.';mtCleanup();alert(t)}
  return;
 }
 R.seenSelf=true;
 if(mine.role!==R.prevRole){
  const was=R.prevRole;R.prevRole=mine.role;
  if(mine.role==='speaker'&&!R.mic&&was!=='')await mtAcquireMic();
  if(mine.role==='listener'&&R.mic&&was==='speaker')mtDropMic();
 }
 mtApplyMic();
 mtReconcile();mtPaint();
}

async function mtAcquireMic(){
 if(!R||R.busyMic)return;
 R.busyMic=true;
 try{R.mic=await mtGetMic();R.micErr='';mtMeter(U.uid,R.mic);R.busyMic=false;mtApplyMic();mtRebuildAll()}
 catch(e){R.busyMic=false;R.micErr=e.message;mtPaint()}
}
function mtDropMic(){
 if(!R||!R.mic)return;
 try{R.mic.getTracks().forEach(t=>t.stop())}catch(e){}
 R.mic=null;delete R.meters[U.uid];mtRebuildAll();
}
/* the microphone is live only if the speaker switched it on and the host has not muted them */
function mtApplyMic(){
 if(!R||!R.mic)return;
 const mine=R.parts[U.uid]||{};
 const on=!!mine.mic&&!mine.muted&&mine.role==='speaker';
 R.mic.getAudioTracks().forEach(t=>t.enabled=on);
}
async function mtToggleMic(){
 if(!R)return;
 const mine=R.parts[U.uid];if(!mine||mine.role!=='speaker')return;
 if(!R.mic){await mtAcquireMic();if(!R||!R.mic)return}
 if(mine.muted){return}
 try{await db.collection('audioMeetings').doc(R.id).collection('participants').doc(U.uid).update({mic:!mine.mic,lastSeen:mtTS()})}catch(e){console.warn(e)}
}
async function mtToggleHand(){
 if(!R)return;const mine=R.parts[U.uid];if(!mine||mine.role!=='listener')return;
 const patch={hand:!mine.hand,lastSeen:mtTS()};
 if(patch.hand)patch.handAt=mtTS();        /* the order hands were raised in */
 try{await db.collection('audioMeetings').doc(R.id).collection('participants').doc(U.uid).update(patch)}catch(e){console.warn(e)}
}
async function mtStepDown(){
 if(!R)return;
 try{await db.collection('audioMeetings').doc(R.id).collection('participants').doc(U.uid).update({role:'listener',mic:false,lastSeen:mtTS()})}catch(e){console.warn(e)}
}
/* host controls */
async function mtHostSet(uid,patch){
 if(!R||!mtIsHost(R.m))return;
 try{await db.collection('audioMeetings').doc(R.id).collection('participants').doc(uid).update(patch)}catch(e){alert(mtPermMsg(e))}
}
const mtMakeSpeaker=uid=>mtHostSet(uid,{role:'speaker',hand:false});
const mtMoveToAudience=uid=>mtHostSet(uid,{role:'listener',mic:false});
const mtMute=uid=>mtHostSet(uid,{muted:true,mic:false});
const mtUnmute=uid=>mtHostSet(uid,{muted:false});
const mtLowerHand=uid=>mtHostSet(uid,{hand:false});

async function mtSaveMinutes(){
 if(!R||!mtCanMinute(R.m))return;
 const ta=document.getElementById('mtrMin'),msg=document.getElementById('mtrMinMsg');
 const v=ta?ta.value:R.minDraft;if(v==null)return;
 try{
  await db.collection('audioMeetings').doc(R.id).update({minutes:String(v).slice(0,20000),minutesAt:mtTS(),minutesBy:U.uid});
  if(msg){msg.textContent='Saved.';msg.className='mtr-msg ok'}
 }catch(e){if(msg){msg.textContent=mtPermMsg(e);msg.className='mtr-msg err'}}
}

async function mtEndMeeting(){
 if(!R||!mtIsHost(R.m))return;
 if(!confirm('End this meeting for everyone?'))return;
 try{
  const ta=document.getElementById('mtrMin'),v=ta?ta.value:R.minDraft;
  if(mtCanMinute(R.m)&&v!=null&&v!==String(R.m.minutes||''))await mtSaveMinutes();
  await db.collection('audioMeetings').doc(R.id).update({status:'ended',endedAt:mtTS(),endedBy:U.uid});
 }catch(e){alert(mtPermMsg(e))}
}

async function mtLeave(){
 if(!R)return;
 const id=R.id;
 try{
  const mid=db.collection('audioMeetings').doc(id);
  await mid.collection('attendance').doc(U.uid).update({lastSeen:mtTS()}).catch(()=>{});
  await mid.collection('participants').doc(U.uid).delete().catch(()=>{});
 }catch(e){}
 mtCleanup();
}
function mtEndedLocal(){
 if(!R)return;
 R.ended=true;
 const cancelled=R.m&&R.m.status==='cancelled';
 const secs=Math.round((Date.now()-R.joinedAt)/1e3);
 /* keep a final attendance stamp, then stop all audio */
 try{const mid=db.collection('audioMeetings').doc(R.id);mid.collection('attendance').doc(U.uid).update({lastSeen:mtTS()}).catch(()=>{});mid.collection('participants').doc(U.uid).delete().catch(()=>{})}catch(e){}
 mtStopMedia();
 mtMiniRemove();
 const el=document.getElementById('mtRoom');
 if(el){el.style.display='';el.className='mtr mtl';document.body.classList.add('mtr-open');
  el.innerHTML=`<div class="mtl-wrap"><div class="mtl-card mtl-done"><div class="mtl-done-i${cancelled?' bad':''}">${mtI(cancelled?'close':'check',30)}</div><h2>${cancelled?'Meeting cancelled':'Meeting ended'}</h2><p class="mtl-meta">${esc((R.m&&R.m.title)||'')}</p>${cancelled?'':`<p class="mtl-meta">You were in the room for ${mtDur(secs)}.</p>`}<button type="button" class="mtl-go" onclick="mtCleanup()">Close</button></div></div>`}
}

/* ----- tear down everything this browser holds for the room ----- */
function mtStopMedia(){
 if(!R)return;
 ['hb','clock','meter','qual'].forEach(k=>{if(R[k]){clearInterval(R[k]);R[k]=null}});
 R.unsubs.forEach(u=>{try{u()}catch(e){}});R.unsubs=[];
 Object.values(R.pcs).forEach(c=>{try{c.pc.close()}catch(e){}});R.pcs={};
 const box=document.getElementById('mtrAudio');if(box)box.innerHTML='';
 if(R.mic){try{R.mic.getTracks().forEach(t=>t.stop())}catch(e){}R.mic=null}
 if(R.ctx){try{R.ctx.close()}catch(e){}R.ctx=null}
 window.removeEventListener('pagehide',mtPageHide);
 document.removeEventListener('keydown',mtKeys);
 window.removeEventListener('offline',mtNet);window.removeEventListener('online',mtNet);
}
function mtCleanup(){
 if(R)mtStopMedia();
 R=null;
 const el=document.getElementById('mtRoom');if(el)el.remove();
 mtMiniRemove();
 document.body.classList.remove('mtr-open');
 if(typeof render==='function'&&typeof tab!=='undefined'&&tab==='meetings')render();
}

/* =====================================================================================
   PEER CONNECTIONS (WebRTC)
   A pair is connected only if at least one of the two is a speaker.
   The person with the smaller uid makes the offer; the other answers.
   ===================================================================================== */
const mtNeed=(p)=>{const a=R.parts[U.uid],b=R.parts[p];return !!a&&!!b&&(a.role==='speaker'||b.role==='speaker')};
const mtStale=p=>{const t=p&&p.lastSeen&&p.lastSeen.toMillis?p.lastSeen.toMillis():0;return !!t&&Date.now()-t>MT_STALE_MS};
const mtSid=()=>Math.random().toString(36).slice(2,10);

function mtReconcile(){
 if(!R||R.ended)return;
 const mine=R.parts[U.uid];if(!mine)return;
 for(const uid in R.parts){
  if(uid===U.uid)continue;
  const p=R.parts[uid],c=R.pcs[uid];
  if(mtStale(p)||!mtNeed(uid)){if(c)mtClosePc(c);continue}
  const key=mine.role+'|'+p.role;
  if(U.uid<uid){                       /* I make the offer */
   if(c&&c.key!==key)mtClosePc(c);
   if(!R.pcs[uid]&&Object.keys(R.pcs).length<MT_MAX_PEOPLE)mtOffer(uid,key);
  }
 }
 for(const uid in R.pcs)if(!R.parts[uid])mtClosePc(R.pcs[uid]);
}

function mtRebuildAll(){
 if(!R)return;
 Object.values(R.pcs).slice().forEach(c=>{
  if(!c.offerer)mtSig(c.uid,c.sid,'restart',{}).catch(()=>{});
  mtClosePc(c);
 });
 mtReconcile();
}

function mtClosePc(c){
 if(!c)return;
 try{clearTimeout(c.timer);c.pc.onicecandidate=null;c.pc.ontrack=null;c.pc.onconnectionstatechange=null;c.pc.close()}catch(e){}
 if(c.audio){try{c.audio.srcObject=null;c.audio.remove()}catch(e){}}
 if(R&&R.pcs[c.uid]===c){delete R.pcs[c.uid];delete R.meters[c.uid];delete R.level[c.uid]}
 if(R)mtPaint();
}

function mtNewPc(uid,sid,offerer,key){
 const pc=new RTCPeerConnection({iceServers:MT_ICE});
 const c={uid,sid,pc,offerer,key,pend:[],qIce:[],rdy:false,timer:null,audio:null,state:'new'};
 pc.onicecandidate=e=>{
  if(e.candidate){c.pend.push(e.candidate.toJSON());clearTimeout(c.timer);c.timer=setTimeout(()=>mtFlushIce(c),300)}
  else mtFlushIce(c);
 };
 pc.ontrack=e=>mtAttachAudio(c,(e.streams&&e.streams[0])||new MediaStream([e.track]));
 pc.onconnectionstatechange=()=>{
  c.state=pc.connectionState;
  if(c.state==='connected')R&&(R.tries[uid]=0);
  if(c.state==='failed')setTimeout(()=>mtRetry(c),1500);
  mtPaint();
 };
 R.pcs[uid]=c;
 return c;
}
function mtRetry(c){
 if(!R||R.pcs[c.uid]!==c||c.pc.connectionState==='connected')return;
 R.tries[c.uid]=(R.tries[c.uid]||0)+1;
 if(R.tries[c.uid]>4)return;
 if(!c.offerer)mtSig(c.uid,c.sid,'restart',{}).catch(()=>{});
 mtClosePc(c);mtReconcile();
}
function mtAddLocal(c){
 const t=R.mic&&R.mic.getAudioTracks()[0];
 if(t)c.pc.addTrack(t,R.mic);
}
function mtCapBitrate(c){
 try{c.pc.getSenders().forEach(s=>{
  if(!s.track||s.track.kind!=='audio')return;
  const p=s.getParameters();if(!p.encodings||!p.encodings.length)p.encodings=[{}];
  p.encodings[0].maxBitrate=MT_BITRATE;s.setParameters(p).catch(()=>{});
 })}catch(e){}
}
function mtSig(to,sid,type,data){
 return db.collection('audioMeetings').doc(R.id).collection('signals').add({from:U.uid,to,sid,type,data:JSON.stringify(data||{}),createdAt:mtTS()});
}
function mtFlushIce(c){
 if(!R||!c.pend.length)return;
 const batch=c.pend.splice(0);
 mtSig(c.uid,c.sid,'ice',{c:batch}).catch(e=>console.warn('ice',e&&e.code||e));
}
async function mtOffer(uid,key){
 if(!R)return;
 const c=mtNewPc(uid,mtSid(),true,key);
 try{
  if(R.mic)mtAddLocal(c);else c.pc.addTransceiver('audio',{direction:'recvonly'});
  const off=await c.pc.createOffer();
  await c.pc.setLocalDescription(off);
  if(!R||R.pcs[uid]!==c)return;
  mtCapBitrate(c);
  await mtSig(uid,c.sid,'offer',{type:off.type,sdp:off.sdp});
 }catch(e){console.warn('offer',e);if(R&&R.pcs[uid]===c)mtClosePc(c)}
}
async function mtHandleSig(s){
 if(!R)return;
 let d={};try{d=JSON.parse(s.data||'{}')}catch(e){}
 const from=s.from;
 if(s.type==='offer'){
  const old=R.pcs[from];if(old)mtClosePc(old);
  const c=mtNewPc(from,s.sid,false,'');
  await c.pc.setRemoteDescription({type:'offer',sdp:d.sdp});
  c.rdy=true;
  if(R.mic)mtAddLocal(c);               /* after the offer, so it reuses the offered audio line */
  const ans=await c.pc.createAnswer();
  await c.pc.setLocalDescription(ans);
  mtCapBitrate(c);
  await mtSig(from,c.sid,'answer',{type:ans.type,sdp:ans.sdp});
  c.qIce.splice(0).forEach(x=>c.pc.addIceCandidate(x).catch(()=>{}));
 }else if(s.type==='answer'){
  const c=R.pcs[from];if(!c||c.sid!==s.sid||!c.offerer||c.rdy)return;
  await c.pc.setRemoteDescription({type:'answer',sdp:d.sdp});
  c.rdy=true;c.qIce.splice(0).forEach(x=>c.pc.addIceCandidate(x).catch(()=>{}));
 }else if(s.type==='ice'){
  const c=R.pcs[from];if(!c||c.sid!==s.sid)return;
  (d.c||[]).forEach(x=>{if(c.rdy)c.pc.addIceCandidate(x).catch(()=>{});else c.qIce.push(x)});
 }else if(s.type==='restart'){
  const c=R.pcs[from];
  if(c&&c.offerer)mtClosePc(c);
  mtReconcile();
 }
}

/* ----- playing and measuring what we hear ----- */
function mtAttachAudio(c,stream){
 const box=document.getElementById('mtrAudio');if(!box)return;
 if(c.audio)try{c.audio.remove()}catch(e){}
 const a=document.createElement('audio');a.autoplay=true;a.playsInline=true;a.setAttribute('playsinline','');a.dataset.u=c.uid;a.srcObject=stream;
 box.appendChild(a);c.audio=a;
 const pr=a.play();if(pr&&pr.catch)pr.catch(()=>{if(R){R.tapNeeded=true;mtPaint()}});
 mtMeter(c.uid,stream);
}
function mtTapToHear(){
 if(!R)return;R.tapNeeded=false;
 document.querySelectorAll('#mtrAudio audio').forEach(a=>a.play().catch(()=>{}));
 if(R.ctx&&R.ctx.state==='suspended')R.ctx.resume().catch(()=>{});
 mtPaint();
}
function mtMeter(uid,stream){
 if(!R||!R.ctx)return;
 try{
  const src=R.ctx.createMediaStreamSource(stream),an=R.ctx.createAnalyser();an.fftSize=512;src.connect(an);
  R.meters[uid]={an,buf:new Uint8Array(an.fftSize)};
 }catch(e){}
}
function mtLevels(){
 if(!R)return;
 const mine=R.parts[U.uid]||{};
 for(const uid in R.meters){
  const m=R.meters[uid];m.an.getByteTimeDomainData(m.buf);
  let s=0;for(let i=0;i<m.buf.length;i++){const v=(m.buf[i]-128)/128;s+=v*v}
  let on=Math.sqrt(s/m.buf.length)>0.03;
  if(uid===U.uid)on=on&&!!mine.mic&&!mine.muted;
  if(R.level[uid]!==on){R.level[uid]=on;document.querySelectorAll('#mtRoom [data-u="'+uid+'"]').forEach(el=>el.classList.toggle('talk',on))}
 }
}

/* connection quality: round-trip time of the connections that are up */
async function mtQuality(){
 if(!R||R.ended)return;
 let worst=0,any=false;
 for(const c of Object.values(R.pcs)){
  if(c.state!=='connected')continue;
  try{const st=await c.pc.getStats();st.forEach(r=>{if(r.type==='candidate-pair'&&r.state==='succeeded'&&(r.nominated||r.selected)&&typeof r.currentRoundTripTime==='number'){any=true;worst=Math.max(worst,r.currentRoundTripTime*1000)}})}catch(e){}
 }
 if(!R)return;
 R.rtt=any?Math.round(worst):0;R.quality=!any?0:worst<180?3:worst<450?2:1;
 mtPaintHead();
}

/* keyboard shortcuts: M mic, H hand, C chat, P people, E react, Esc close */
function mtKeys(ev){
 if(!R||R.ended||ev.ctrlKey||ev.metaKey||ev.altKey)return;
 const el=document.getElementById('mtRoom');if(!el||el.style.display==='none')return;
 const t=ev.target,typing=!!t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
 if(ev.key==='Escape'){if(R.pickOpen)mtPickClose();else if(R.panel)mtPanelClose();return}
 if(typing)return;
 const k=String(ev.key).toLowerCase();
 if(k==='m'){ev.preventDefault();mtToggleMic()}
 else if(k==='h'){ev.preventDefault();mtToggleHand()}
 else if(k==='c'){ev.preventDefault();mtPanelOpen('chat')}
 else if(k==='p'){ev.preventDefault();mtPanelOpen('people')}
 else if(k==='e'){ev.preventDefault();mtPickToggle()}
}

/* =====================================================================================
   ROOM SCREEN
   Lives on document.body so the portal's own re-rendering never disturbs it.
   ===================================================================================== */
function mtRoomOpen(){
 let el=document.getElementById('mtRoom');
 if(!el){el=document.createElement('div');el.id='mtRoom';document.body.appendChild(el)}
 el.className='mtr';el.style.display='';el.setAttribute('role','dialog');el.setAttribute('aria-label','Meeting');
 const m=R.m;
 el.innerHTML=`<div class="mtr-top"><div class="mtr-ti"><b>${esc(m.title||'Meeting')}</b><small id="mtrSub"></small></div>
 <span class="mtr-timer" id="mtrTimer" title="Time in meeting">00:00</span>
 <span class="mtr-net" id="mtrNet"><b class="mtr-bars q0"><i></i><i></i><i></i></b><span>Connecting…</span></span>
 <button type="button" class="mtr-min" onclick="mtRoomHide()" aria-label="Minimise meeting" title="Minimise">${mtI('down',22)}</button></div>
 <div id="mtrNote"></div>
 <div class="mtr-body"><div id="mtrStage"></div><div id="mtrPanel" role="complementary" aria-label="Meeting panel"></div></div>
 <div id="mtrScrim" onclick="mtPanelClose()"></div>
 <div id="mtrReact" aria-hidden="true"></div><div id="mtrPick" role="group" aria-label="Reactions"></div>
 <div id="mtrBar" role="toolbar" aria-label="Meeting controls"></div><div id="mtrAudio" hidden></div>`;
 document.body.classList.add('mtr-open');
 mtClock();mtPaint();
}
function mtRoomShow(){const el=document.getElementById('mtRoom');if(el)el.style.display='';document.body.classList.add('mtr-open');mtMiniRemove();if(R)mtPaint()}
function mtRoomHide(){const el=document.getElementById('mtRoom');if(el)el.style.display='none';document.body.classList.remove('mtr-open');mtMiniShow()}

/* a small pill that keeps the meeting one tap away while the room is minimised */
function mtMiniShow(){
 if(!R||R.ended)return;
 mtMiniRemove();
 const b=document.createElement('button');b.type='button';b.id='mtMini';b.className='mtr-mini';b.onclick=mtRoomShow;
 b.innerHTML=`<i class="mt-dot"></i><b>${esc(R.m.title||'Meeting')}</b><span id="mtMiniT">00:00</span><em>Return</em>`;
 document.body.appendChild(b);mtClock();
}
function mtMiniRemove(){const b=document.getElementById('mtMini');if(b)b.remove()}

/* ----- side panel: People, Chat, Agenda, Minutes ----- */
function mtPanelOpen(t){
 if(!R)return;
 if(R.panel===t){mtPanelClose();return}
 R.panel=t;if(t==='chat')R.unread=0;
 mtPickClose();
 const el=document.getElementById('mtRoom');if(el)el.classList.add('pnl');
 mtPanelBuild();mtPaintBar();
}
function mtPanelClose(){
 if(!R)return;
 if(R.panel==='min'){const ta=document.getElementById('mtrMin');if(ta)R.minDraft=ta.value}
 R.panel='';
 const el=document.getElementById('mtRoom');if(el)el.classList.remove('pnl');
 const p=document.getElementById('mtrPanel');if(p)p.innerHTML='';
 mtPaintBar();
}
function mtPanelBuild(){
 const p=document.getElementById('mtrPanel');if(!p||!R||!R.panel)return;
 const tabs=[['people','People','users'],['chat','Chat','chat'],['agenda','Agenda','list']];
 if(mtCanMinute(R.m))tabs.push(['min','Minutes','notes']);
 let body='';
 if(R.panel==='people')body='<div id="mtrPeople"></div>';
 else if(R.panel==='chat')body=`<div id="mtrChatList" class="mtr-cl"></div><div class="mtr-cc"><input id="mtrChatIn" maxlength="500" placeholder="Message everyone" autocomplete="off" enterkeyhint="send" aria-label="Message" onkeydown="if(event.key==='Enter'){event.preventDefault();mtChatSend()}"><button type="button" onclick="mtChatSend()" aria-label="Send message">${mtI('send',20)}</button></div>`;
 else if(R.panel==='agenda'){const ag=mtAgenda(R.m);body=`<div class="mtr-pad"><h4>Agenda</h4>${ag.length?`<ol class="mtr-ag">${ag.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p class="mtr-empty">No agenda was added.</p>'}</div>`}
 else if(R.panel==='min'){const v=R.minDraft!=null?R.minDraft:String(R.m.minutes||'');body=`<div class="mtr-pad"><h4>Minutes</h4><p class="mtr-hint">Type notes during the meeting. They are saved with the meeting and members can read them afterwards.</p><textarea id="mtrMin" maxlength="20000" placeholder="Attendance, decisions, action points…" oninput="R.minDraft=this.value">${esc(v)}</textarea><div class="mtr-msgrow"><button type="button" class="mtr-save" onclick="mtSaveMinutes()">Save minutes</button><span id="mtrMinMsg" class="mtr-msg"></span></div></div>`}
 p.innerHTML=`<div class="mtr-ph"><div class="mtr-tabs" role="tablist">${tabs.map(t=>`<button type="button" data-t="${t[0]}" class="${R.panel===t[0]?'on':''}" onclick="mtPanelSwitch('${t[0]}')">${mtI(t[2],16)}<span>${t[1]}</span></button>`).join('')}</div><button type="button" class="mtr-x" onclick="mtPanelClose()" aria-label="Close panel">${mtI('close',20)}</button></div><div class="mtr-pb">${body}</div>`;
 if(R.panel==='people')mtPaintPanel();
 if(R.panel==='chat'){R.chatStick=true;mtChatPaint();if(window.matchMedia&&matchMedia('(min-width:900px)').matches){const i=document.getElementById('mtrChatIn');if(i)i.focus()}}
}
function mtPanelSwitch(t){
 if(!R)return;
 if(R.panel==='min'){const ta=document.getElementById('mtrMin');if(ta)R.minDraft=ta.value}
 R.panel=t;if(t==='chat')R.unread=0;
 mtPanelBuild();mtPaintBar();
}

/* ----- chat ----- */
function mtChatPaint(){
 const l=document.getElementById('mtrChatList');if(!l||!R)return;
 if(R.chatErr){l.innerHTML='<p class="mtr-empty">Chat is not available yet. The administrator needs to publish the latest Firestore rules.</p>';return}
 const near=l.scrollHeight-l.scrollTop-l.clientHeight<90;
 let h='',prev=null;
 R.chat.forEach(c=>{
  const grp=prev&&prev.uid===c.uid&&c.ms-prev.ms<120000,mine=c.uid===U.uid;
  h+=`<div class="mtr-cm${mine?' me':''}${grp?' grp':''}">${grp?'':`<div class="mtr-chd"><b>${mine?'You':esc(c.name)}</b><small>${mtHM(c.ms)}</small></div>`}<div class="mtr-cb">${mtLinkify(esc(c.text))}</div></div>`;
  prev=c;
 });
 l.innerHTML=h||'<p class="mtr-empty">No messages yet. Say hello.</p>';
 if(near||R.chatStick){l.scrollTop=l.scrollHeight;R.chatStick=false}
}
async function mtChatSend(){
 if(!R)return;
 const inp=document.getElementById('mtrChatIn');if(!inp)return;
 const text=String(inp.value||'').trim().slice(0,500);if(!text)return;
 if(Date.now()-R.lastChat<500)return;R.lastChat=Date.now();
 inp.value='';R.chatStick=true;
 try{await db.collection('audioMeetings').doc(R.id).collection('chat').add({uid:U.uid,name:String(me.name||'Member').slice(0,100),text,createdAt:mtTS()})}
 catch(e){console.warn('chat send',e&&e.code||e);inp.value=text;R.chatErr=e&&e.code==='permission-denied';mtChatPaint()}
}

/* ----- reactions ----- */
function mtPickToggle(){if(!R)return;R.pickOpen?mtPickClose():mtPickOpen()}
function mtPickOpen(){
 if(!R)return;
 const p=document.getElementById('mtrPick');if(!p)return;
 p.innerHTML=Object.keys(MT_RX).map(k=>`<button type="button" onclick="mtReact('${k}')" aria-label="React ${k}">${MT_RX[k]}</button>`).join('');
 p.classList.add('open');R.pickOpen=true;mtPaintBar();
}
function mtPickClose(){
 if(!R)return;
 const p=document.getElementById('mtrPick');if(p)p.classList.remove('open');
 const was=R.pickOpen;R.pickOpen=false;if(was)mtPaintBar();
}
async function mtReact(k){
 if(!R||!MT_RX[k])return;
 const now=Date.now();if(now-R.lastRx<700)return;R.lastRx=now;
 mtFloat(MT_RX[k],'You');
 try{
  const r=await db.collection('audioMeetings').doc(R.id).collection('reactions').add({uid:U.uid,name:String(me.name||'Member').slice(0,100),emoji:k,createdAt:mtTS()});
  setTimeout(()=>{r.delete().catch(()=>{})},10000);
 }catch(e){console.warn('reaction',e&&e.code||e)}
}
function mtFloat(emoji,name){
 const box=document.getElementById('mtrReact');if(!box||box.childElementCount>24)return;
 const s=document.createElement('span');s.className='mtr-fl';
 s.style.left=(10+Math.random()*72)+'%';s.style.setProperty('--dx',Math.round(Math.random()*70-35)+'px');
 s.innerHTML=`<i>${emoji}</i><small>${esc(name)}</small>`;
 box.appendChild(s);setTimeout(()=>{try{s.remove()}catch(e){}},3300);
}

/* ----- painting ----- */
function mtPaint(){
 if(!R||R.ended)return;
 mtPaintStage();
 if(R.panel==='people')mtPaintPanel();
 mtPaintBar();mtPaintHead();
}
function mtPaintHead(){
 if(!R)return;
 const net=document.getElementById('mtrNet');
 const cs=Object.values(R.pcs),ok=cs.filter(c=>c.state==='connected').length,bad=cs.filter(c=>c.state==='failed').length;
 const down=R.offline||(bad&&!ok&&cs.length>0);
 if(net){
  const label=R.offline?'Offline':!cs.length?(Object.keys(R.parts).length>1?'In the room':'Waiting for others'):down?'Cannot connect':ok===cs.length?'Connected':'Connecting '+ok+'/'+cs.length;
  const q=R.offline||down?0:!cs.length?3:ok===cs.length?(R.quality||3):1;
  net.className='mtr-net'+(down?' bad':ok&&ok===cs.length?(q===1?' warn':' ok'):'');
  net.title=R.rtt?'Round trip '+R.rtt+' ms':label;
  net.innerHTML=`<b class="mtr-bars q${q}"><i></i><i></i><i></i></b><span>${label}</span>`;
 }
 const note=document.getElementById('mtrNote');
 if(note){
  let h='';
  if(R.offline||down)h+=`<div class="mtr-ban warn">${R.offline?'You are offline. Reconnecting when your internet returns…':'Connection problem. Trying to reconnect…'}</div>`;
  if(R.tapNeeded)h+=`<button type="button" class="mtr-ban" onclick="mtTapToHear()">${mtI('volume',18)}Tap here to turn on the sound</button>`;
  if(R.micErr)h+=`<div class="mtr-ban warn">${esc(R.micErr)}${(R.parts[U.uid]||{}).role==='speaker'?` <button type="button" class="mtr-lnk" onclick="mtAcquireMic()">Try again</button>`:''}</div>`;
  const mine=R.parts[U.uid];if(mine&&mine.muted&&mine.role==='speaker')h+=`<div class="mtr-ban warn">The host has muted you.</div>`;
  note.innerHTML=h;
 }
}
function mtClock(){
 if(!R)return;
 const st=R.m.startedAt&&R.m.startedAt.toMillis?R.m.startedAt.toMillis():R.joinedAt;
 const t=mtDur((Date.now()-st)/1e3);
 const tm=document.getElementById('mtrTimer');if(tm)tm.textContent=t;
 const mini=document.getElementById('mtMiniT');if(mini)mini.textContent=t;
 const sub=document.getElementById('mtrSub');if(!sub)return;
 const left=Math.round((mtEnd(R.m)-Date.now())/6e4);
 const n=Object.values(R.parts).filter(p=>!mtStale(p)).length;
 sub.textContent=n+(n===1?' person':' people')+' in the room'+(left>0&&left<=15?' · '+left+' min left':left<=0?' · past scheduled end':'');
}

function mtGroups(){
 const all=Object.entries(R.parts).filter(([u,p])=>u===U.uid||!mtStale(p));
 const byName=(a,b)=>String(a[1].name||'').localeCompare(String(b[1].name||''));
 const hAt=p=>p.handAt&&p.handAt.toMillis?p.handAt.toMillis():9e15;
 return {
  sp:all.filter(([,p])=>p.role==='speaker').sort((a,b)=>(b[0]===R.m.hostUid)-(a[0]===R.m.hostUid)||byName(a,b)),
  hands:all.filter(([,p])=>p.role==='listener'&&p.hand).sort((a,b)=>hAt(a[1])-hAt(b[1])||byName(a,b)),
  ls:all.filter(([,p])=>p.role==='listener'&&!p.hand).sort(byName)
 };
}

/* the stage: speakers as tiles, the audience as a strip under them */
function mtTile(uid,p){
 const mine=uid===U.uid,isHost=uid===R.m.hostUid,on=!!p.mic&&!p.muted;
 const conn=R.pcs[uid]?R.pcs[uid].state:'';
 return `<div class="mtr-p tile${R.level[uid]?' talk':''}" data-u="${esc(uid)}"><span class="mtr-av" style="${mtAvStyle(uid)}">${esc(mtInit(p.name))}</span>
 ${p.hand?`<span class="mtr-hb" title="Hand raised">${mtI('hand',16)}</span>`:''}
 ${isHost?'<span class="mtr-tag">Host</span>':''}${conn==='failed'?'<span class="mtr-warn" title="Connection problem">!</span>':''}
 <div class="mtr-tn"><span class="mtr-mi${on?' on':''}${p.muted?' lock':''}" title="${p.muted?'Muted by host':on?'Mic on':'Mic off'}">${mtI(on?'mic':'micoff',14)}</span><b>${esc(p.name||'Member')}${mine?' (You)':''}</b></div></div>`;
}
function mtPaintStage(){
 const st=document.getElementById('mtrStage');if(!st||!R)return;
 const g=mtGroups(),n=g.sp.length;
 const tiles=n?g.sp.map(([u,p])=>mtTile(u,p)).join(''):`<div class="mtr-wait"><div class="mtr-pulse"></div><b>Waiting for a speaker</b><small>The meeting begins as soon as a speaker joins.</small></div>`;
 const aud=g.ls.length+g.hands.length;
 const stack=g.hands.concat(g.ls).slice(0,6).map(([u,p])=>`<span class="mtr-sa" style="${mtAvStyle(u)}">${esc(mtInit(p.name))}</span>`).join('');
 const hc=g.hands.slice(0,2).map(([u,p])=>`<span class="mtr-hn">${mtI('hand',13)}${esc(String(p.name||'Member').split(/\s+/)[0])}</span>`).join('')+(g.hands.length>2?`<span class="mtr-hn">+${g.hands.length-2}</span>`:'');
 st.innerHTML=`<div class="mtr-tiles" data-n="${Math.min(Math.max(n,1),6)}">${tiles}</div>`
  +(aud?`<button type="button" class="mtr-aud" onclick="mtPanelOpen('people')" aria-label="Open the list of people"><span class="mtr-stack">${stack}</span><span class="mtr-ac"><b>${aud}</b> listening</span>${hc}</button>`:'');
}

/* a row in the People panel */
function mtPerson(uid,p){
 const mine=uid===U.uid,host=mtIsHost(R.m),isHostP=uid===R.m.hostUid;
 let state='';
 if(p.role==='speaker'){
  if(p.muted)state='<span class="mtr-st muted">Muted by host</span>';
  else state=p.mic?'<span class="mtr-st on">Mic on</span>':'<span class="mtr-st off">Mic off</span>';
 }
 const conn=R.pcs[uid]?R.pcs[uid].state:'';
 let acts='';
 if(host&&!mine){
  if(p.role==='listener')acts+=`<button type="button" onclick="mtMakeSpeaker('${esc(uid)}')">Make speaker</button>`;
  else acts+=`<button type="button" onclick="${p.muted?'mtUnmute':'mtMute'}('${esc(uid)}')">${p.muted?'Unmute':'Mute'}</button><button type="button" onclick="mtMoveToAudience('${esc(uid)}')">To audience</button>`;
  if(p.hand)acts+=`<button type="button" onclick="mtLowerHand('${esc(uid)}')">Lower hand</button>`;
 }
 if(mine&&p.role==='speaker'&&!host)acts+=`<button type="button" onclick="mtStepDown()">${mtI('arrowdown',14)}Step down</button>`;
 return `<div class="mtr-p row${R.level[uid]?' talk':''}" data-u="${esc(uid)}"><span class="mtr-av" style="${mtAvStyle(uid)}">${esc(mtInit(p.name))}</span><div class="mtr-pn"><b>${esc(p.name||'Member')}</b><small>${mine?'You':''}${mine&&isHostP?' · ':''}${isHostP?'Host':''}${conn==='failed'?' · connection problem':''}</small></div>${p.hand?`<span class="mtr-hand" title="Hand raised">${mtI('hand',18)}</span>`:''}${state}${acts?`<div class="mtr-acts">${acts}</div>`:''}</div>`;
}
function mtPaintPanel(){
 const box=document.getElementById('mtrPeople');if(!box||!R||R.panel!=='people')return;
 const g=mtGroups(),pb=box.parentNode,scroll=pb?pb.scrollTop:0;
 box.innerHTML=`<div class="mtr-pad"><h4>Speakers <small>${g.sp.length}</small></h4><div class="mtr-list">${g.sp.map(([u,p])=>mtPerson(u,p)).join('')||'<p class="mtr-empty">No speaker is in the room yet.</p>'}</div>`
  +(g.hands.length?`<h4>Hands raised <small>${g.hands.length}</small></h4><div class="mtr-list">${g.hands.map(([u,p],i)=>mtPerson(u,p)).join('')}</div>`:'')
  +`<h4>Listeners <small>${g.ls.length}</small></h4><div class="mtr-list">${g.ls.map(([u,p])=>mtPerson(u,p)).join('')||'<p class="mtr-empty">Nobody else is listening yet.</p>'}</div></div>`;
 if(pb)pb.scrollTop=scroll;
}

function mtPaintBar(){
 const bar=document.getElementById('mtrBar');if(!bar||!R)return;
 const mine=R.parts[U.uid];if(!mine){bar.innerHTML='';return}
 const host=mtIsHost(R.m);
 const b=(cls,ic,label,fn,hint,badge,pressed)=>`<button type="button" class="mtr-b ${cls}" onclick="${fn}" title="${label}${hint?' ('+hint+')':''}" aria-label="${label}"${pressed==null?'':' aria-pressed="'+pressed+'"'}>${mtI(ic,22)}<span>${label}</span>${badge?`<em>${badge}</em>`:''}</button>`;
 let first;
 if(mine.role==='speaker'){
  const on=!!mine.mic&&!mine.muted;
  first=b('mic'+(on?' on':'')+(mine.muted?' lock':''),on?'mic':'micoff',mine.muted?'Muted by host':on?'Mute':'Unmute','mtToggleMic()','M',0,on);
 }else first=b('hand'+(mine.hand?' on':''),'hand',mine.hand?'Lower hand':'Raise hand','mtToggleHand()','H',0,!!mine.hand);
 const g=mtGroups(),peopleBadge=host&&g.hands.length?g.hands.length:0;
 bar.innerHTML=first
  +b('react'+(R.pickOpen?' act':''),'smile','React','mtPickToggle()','E',0,R.pickOpen)
  +b('people'+(R.panel==='people'?' act':''),'users','People','mtPanelOpen(\'people\')','P',peopleBadge,R.panel==='people')
  +b('chat'+(R.panel==='chat'?' act':''),'chat','Chat','mtPanelOpen(\'chat\')','C',R.unread>0?(R.unread>9?'9+':R.unread):0,R.panel==='chat')
  +b('leave','leave','Leave','mtLeave()','',0)
  +(host?b('end','end','End for all','mtEndMeeting()','',0):'');
}
