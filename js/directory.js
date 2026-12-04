/* DIRECTORY: the "Member directory" page (route ppl).
   Tabs: Directory (search, filters, suggested mentors, request an introduction), My profile, Introductions.
   Uses the existing collections profiles and intros and the same stored fields as before:
   no change to firestore.rules or saved data. Admin and Auditor browse only (the rules let only members write a profile). */
let drTab='dir',drFilter='all',drOpen='',drFlash='',drBusy=false,drUid='',drNoSave=false,drD={p:null,im:{},ic:{}};
const drCan=()=>!['admin','auditor'].includes(me.role);
const drSent=id=>intros.some(i=>i.from===U.uid&&i.to===id);
const drTags=(a,c)=>(a||[]).length?`<div class="dr-tags ${c}">${a.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:'';
function drSave(){
 if(!document.querySelector('.dr'))return;const g=id=>document.getElementById(id);
 if(g('pbio'))drD.p={bio:g('pbio').value,sk:g('psk').value,ln:g('pln').value,mt:g('pmt').checked,se:g('pse').checked,ls:g('pls').checked};
 document.querySelectorAll('.dr textarea[id^="dim_"]').forEach(e=>{drD.im[e.id.slice(4)]=e.value});
 document.querySelectorAll('.dr input[id^="dic_"]').forEach(e=>{drD.ic[e.id.slice(4)]=e.value});
}
['input','change'].forEach(t=>document.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('.dr'))drSave()}));
function drSet(t){drTab=t;drOpen='';render()}
function drFilt(f){drFilter=f;drOpen='';render()}
function drMatch(p){
 const my=myProf||{},q=(dirq||'').toLowerCase().trim();
 if(q&&!(p.name+' '+(p.skills||[]).join(' ')+' '+(p.learn||[]).join(' ')+' '+(p.bio||'')).toLowerCase().includes(q))return false;
 return drFilter==='mentor'?!!p.mentor:drFilter==='seek'?!!p.seek:drFilter==='match'?ovl(p.skills,my.learn)>0:true;
}
function drCard(p){
 const me2=p.id===U.uid,my=myProf||{},match=ovl(p.skills,my.learn),sent=drSent(p.id);
 const act=me2||!drCan()?'':sent?`<span class="vc-chip is-ok">Request sent</span>`:drOpen===p.id
  ?`<div class="vc-rform"><label for="dim_${p.id}">Introduce yourself to ${esc(p.name)}</label><textarea id="dim_${p.id}" rows="3" maxlength="300" placeholder="Who you are and what you would like help with" oninput="vcCount('dim_${p.id}','dimc_${p.id}',300)">${esc(drD.im[p.id]||'')}</textarea><span id="dimc_${p.id}" class="vc-count">${(drD.im[p.id]||'').length} / 300</span>
<label for="dic_${p.id}">Phone or email you are happy to share (optional)</label><input id="dic_${p.id}" maxlength="60" autocomplete="off" value="${esc(drD.ic[p.id]||'')}"><p class="vc-help">${esc(p.name)} sees your name, message and this contact detail. Nobody else does.</p>
<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn ghost sm" onclick="drOpen='';render()">Cancel</button><button type="button" class="vc-btn sm" onclick="sendIntro('${p.id}')">Send request</button></div><div id="dimm_${p.id}" class="msg" role="status"></div></div>`
  :`<button type="button" class="vc-btn ghost sm" onclick="drAsk('${p.id}')">Request introduction</button>`;
 return `<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc((p.name||'?').trim()[0].toUpperCase())}</span><div class="vc-who"><b>${esc(p.name)}${me2?' (you)':''}</b><span>${[p.mentor?'Can mentor':'',p.seek?'Looking for a mentor':'',match?'Shares '+vcPlural(match,'skill')+' you want to learn':''].filter(Boolean).join(' · ')||'Member'}</span></div>${p.mentor?'<span class="vc-chip is-ok">Mentor</span>':''}</div>${p.bio?`<p class="vc-text">${esc(p.bio)}</p>`:''}${drTags(p.skills,'can')}${drTags(p.learn,'learn')}${act}</article>`;
}
function drAsk(id){drOpen=id;render();setTimeout(()=>{const t=$('dim_'+id);if(t)t.focus()},0)}
function drList(){const l=profs.filter(drMatch);return l.length?l.map(drCard).join(''):'<p class="vc-empty">No members match. Try a different search or filter.</p>'}
function drSearch(v){dirq=v;const e=$('drl');if(e)e.innerHTML=drList();const c=$('drn');if(c)c.textContent=profs.filter(drMatch).length+' shown'}
function ppl(){
 if(drUid!==U.uid){drUid=U.uid;drTab='dir';drFilter='all';drOpen='';drFlash='';drD={p:null,im:{},ic:{}}}else if(!drNoSave)drSave();
 drNoSave=false;const fl=drFlash;drFlash='';
 const my=myProf||{},rc=intros.filter(i=>i.to===U.uid).sort((a,b)=>vcMs(b)-vcMs(a)),sn=intros.filter(i=>i.from===U.uid).sort((a,b)=>vcMs(b)-vcMs(a));
 if(drTab==='me'&&!drCan())drTab='dir';
 const tabs=[['dir','Directory',0]].concat(drCan()?[['me','My profile',0]]:[]).concat([['intro','Introductions',rc.length]]);
 const mentors=profs.filter(p=>p.mentor).length;
 return `<div class="vc dr"><div class="institution-hero"><span class="eyebrow">MEMBER DIRECTORY</span><h2>Meet fellow members</h2><p>Find members by skill, ask for a mentor and share what you can teach.</p><div class="institution-metrics"><div><b>${profs.length}</b><span>Members listed</span></div><div><b>${mentors}</b><span>Mentors</span></div><div><b>${rc.length}</b><span>Requests for you</span></div></div></div>
<nav class="vc-tabs" role="tablist" aria-label="Directory sections">${tabs.map(t=>`<button type="button" role="tab" aria-selected="${drTab===t[0]}" class="${drTab===t[0]?'is-on':''}" onclick="drSet('${t[0]}')">${t[1]}${t[2]?`<em>${t[2]}</em>`:''}</button>`).join('')}</nav>
<div role="tabpanel">${fl?`<div class="vc-flash" role="status">${esc(fl)}</div>`:''}${drTab==='me'?drProfile(my):drTab==='intro'?drIntros(rc,sn):drDir(my)}</div></div>`;
}
function drDir(my){
 const sg=drCan()&&my.seek&&drFilter==='all'&&!(dirq||'').trim()?profs.filter(p=>p.id!==U.uid&&p.mentor).map(p=>({p,n:ovl(p.skills,my.learn)})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,3):[];
 const fl=[['all','All'],['mentor','Can mentor'],['seek','Seeking a mentor']].concat(drCan()&&(my.learn||[]).length?[['match','Teach what I want to learn']]:[]);
 const hint=drCan()&&!my.listed?`<div class="vc-clear"><b>You are not listed yet.</b><span>Other members cannot find you. <button type="button" class="vc-link" onclick="drSet('me')">Set up your profile</button></span></div>`:'';
 return hint+(sg.length?`<h3 class="vc-sec">Suggested mentors <span>${sg.length}</span></h3>${sg.map(x=>drCard(x.p)).join('')}`:'')
 +`<section class="vc-list"><label class="dr-search" for="drq">Search members</label><input id="drq" type="search" placeholder="Name, skill or interest" autocomplete="off" value="${esc(dirq)}" oninput="drSearch(this.value)">
<div class="vc-chips" role="group" aria-label="Filter members">${fl.map(f=>`<button type="button" aria-pressed="${drFilter===f[0]}" onclick="drFilt('${f[0]}')">${f[1]}</button>`).join('')}</div><p class="vc-count" id="drn" aria-live="polite">${profs.filter(drMatch).length} shown</p><div id="drl">${drList()}</div></section>`;
}
function drProfile(my){
 const d=drD.p,v=(k,f)=>d?d[k]:f,bio=v('bio',my.bio||''),sk=v('sk',(my.skills||[]).join(', ')),ln=v('ln',(my.learn||[]).join(', ')),mt=v('mt',!!my.mentor),se=v('se',!!my.seek),ls=v('ls',!!my.listed);
 const done=[bio.trim(),sk.trim(),ln.trim(),ls].filter(Boolean).length,pct=done*25;
 return `<section class="vc-card"><h3>My profile</h3><p class="vc-help">Share your skills and learning interests so members can find you.</p><div class="vc-prog" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="vc-progt">${pct}% complete</p>
<label for="pbio">About you</label><textarea id="pbio" rows="3" maxlength="300" placeholder="Profession, interests" oninput="vcCount('pbio','pbc',300)">${esc(bio)}</textarea><span id="pbc" class="vc-count">${bio.length} / 300</span>
<label for="psk">Skills you can share</label><input id="psk" placeholder="Comma separated, up to 8" value="${esc(sk)}"><label for="pln">Skills you want to learn</label><input id="pln" placeholder="Comma separated, up to 8" value="${esc(ln)}">
<label class="vc-anon"><input id="pmt" type="checkbox"${mt?' checked':''}><span><b>I can mentor others</b><small>Shows a Mentor badge on your card.</small></span></label>
<label class="vc-anon"><input id="pse" type="checkbox"${se?' checked':''}><span><b>I would like a mentor</b><small>You will see suggested mentors who share skills you want to learn.</small></span></label>
<label class="vc-anon"><input id="pls" type="checkbox"${ls?' checked':''}><span><b>List me in the member directory</b><small>Other active members can see your name, about text, skills and mentoring choices. Leave unticked to stay hidden.</small></span></label>
<div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn" onclick="saveProf()">Save profile</button></div><div id="pmg" class="msg" role="status"></div></section>`;
}
async function saveProf(){
 if(drBusy)return;drSave();const d=drD.p;if(!d)return;
 try{drBusy=true;await db.collection('profiles').doc(U.uid).set({name:me.name,bio:d.bio.trim().slice(0,300),skills:csvl(d.sk).slice(0,8),learn:csvl(d.ln).slice(0,8),mentor:d.mt,seek:d.se,listed:d.ls,updatedAt:TS()});
  drD.p=null;drNoSave=true;drFlash=d.ls?'Profile saved. You are listed in the directory.':'Profile saved. You are not listed in the directory.';drTab='dir';await refresh();render()}
 catch(e){note('pmg',e)}finally{drBusy=false}
}
async function sendIntro(to){
 if(drBusy)return;drSave();const p=profs.find(x=>x.id===to),m=(drD.im[to]||'').trim(),c=(drD.ic[to]||'').trim();
 if(!p)return;if(m.length<5)return note('dimm_'+to,'Write a short introduction first.');
 try{drBusy=true;await db.collection('intros').add({from:U.uid,fromName:me.name,to,toName:p.name,message:m.slice(0,300),contact:c.slice(0,60),createdAt:TS()});
  delete drD.im[to];delete drD.ic[to];drOpen='';drNoSave=true;drFlash='Request sent to '+p.name+'.';await refresh();render()}
 catch(e){note('dimm_'+to,e)}finally{drBusy=false}
}
function drIntros(rc,sn){
 const row=(i,out)=>`<article class="vc-item"><div class="vc-ih"><span class="vc-av" aria-hidden="true">${esc(((out?i.toName:i.fromName)||'?').trim()[0].toUpperCase())}</span><div class="vc-who"><b>${esc((out?'To ':'From ')+(out?i.toName:i.fromName))}</b><span>${when(i)}</span></div></div><p class="vc-text">${esc(i.message)}</p>${i.contact?`<div class="vc-reply"><b>${out?'Contact you shared':'Contact shared with you'}</b><p>${esc(i.contact)}</p></div>`:out?'':'<p class="vc-meta">No contact detail was shared, so you cannot reply from here.</p>'}</article>`;
 return `<h3 class="vc-sec">Received <span>${rc.length}</span></h3>${rc.length?rc.map(i=>row(i,false)).join(''):'<p class="vc-empty">No introduction requests yet.</p>'}${drCan()?`<h3 class="vc-sec">Sent <span>${sn.length}</span></h3>${sn.length?sn.map(i=>row(i,true)).join(''):'<p class="vc-empty">You have not asked anyone for an introduction. Open the Directory and tap Request introduction.</p>'}`:''}`;
}
