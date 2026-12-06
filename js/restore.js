/* RESTORE MEMBER ACCESS (loaded before state.js).
   Problem it solves: an account that can sign in but has no member record (for example, one that was removed) used to hit a
   dead-end "Missing or insufficient permissions" screen.
   1) That account now leaves ONE access request for the Administrator (collection accessRequests) and sees a clear message.
   2) The Administrator reviews requests on "Restore member access" (Members dashboard and menu), optionally enters the person's
      existing membership number (for example EZV-006), and restores them as an ACTIVE ordinary member. Their earlier records
      (payments, shares, certificates) are keyed by account ID and show again as soon as the same account is restored.
   3) The Administrator can also decline a request. Roles other than member are set afterwards with the usual admin tools.
   Only the verified administrative email can restore or decline (enforced in firestore.rules). */
let rsReqs=null,rsMsg='',rsBusy='',rsLoading=false;
const rsNorm=x=>String(x||'').toLowerCase().replace(/\s+/g,' ').trim();
const rsNum=m=>String(m.membershipNumber||m.memberNumber||m.memberNo||'').toUpperCase();
const rsBtns='<span class="rs-gate-btns"><button type="button" class="vc-btn p" onclick="location.reload()">Check again</button> <button type="button" class="vc-btn ghost" onclick="auth.signOut()">Sign out</button></span>';

/* ----- the locked-out person ----- */
async function accessRequestGate(u,sub,email){
 const ref=db.collection('accessRequests').doc(u.uid);let cur=null;
 try{cur=await ref.get()}catch(e){}
 const who='<br><small>Signed in as <b>'+esc(email||u.email||'')+'</b></small><p style="margin-top:14px">'+rsBtns+'</p>';
 if(cur&&cur.exists&&cur.data().status==='declined')return gate('<b>Your access request was not approved.</b> Please contact the Administrator.'+who);
 try{
  if(!(cur&&cur.exists))await ref.set({uid:u.uid,name:String((sub&&sub.name)||'').slice(0,120),email:email||u.email||'',lockPeriod:String((sub&&sub.lockPeriod)||'').slice(0,20),status:'waiting',requestedAt:TS()});
 }catch(e){return gate('<b>Could not send your access request.</b> '+esc((e&&e.message)||e)+who)}
 return gate('<b>Your access request has been sent to the Administrator.</b> This sign-in is not yet linked to a member record. You will be able to enter as soon as the Administrator restores your access. Use "Check again" later.'+who);
}

/* ----- the Administrator ----- */
function rsCss(){
 if(document.getElementById('rsCss'))return;
 const st=document.createElement('style');st.id='rsCss';
 st.textContent='#app .rs-card{margin:0 0 14px;padding:16px;border:1px solid #E1E9F7;border-radius:16px;background:#fff;box-shadow:0 2px 10px rgba(13,57,144,.05)}'
 +'#app .rs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}#app .rs-head b{display:block;font-size:17px;color:#062B72}#app .rs-head small{display:block;margin-top:2px;color:#56688A;font-size:13px;overflow-wrap:anywhere}'
 +'#app .rs-chip{flex:none;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:#FBF0D3;color:#8A5F0E}#app .rs-chip.no{background:#F1F2F5;color:#5B6B8C}'
 +'#app .rs-same{margin:12px 0 0;padding:11px 12px;border-radius:12px;background:#FEF8E8;border:1px solid #F0DCA6;font-size:13px;color:#33436A}#app .rs-same b{display:block;margin-bottom:4px;color:#8A5F0E}#app .rs-same span{display:block;overflow-wrap:anywhere}'
 +'#app .rs-form{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}@media(max-width:520px){#app .rs-form{grid-template-columns:1fr}}'
 +'#app .rs-form label{display:block;font-size:13px;font-weight:600;color:#0B1B3F}#app .rs-form input,#app .rs-form select{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:11px 12px;border:1px solid #CFDAF0;border-radius:12px;background:#fff;font:inherit;font-weight:400;color:#0B1B3F}'
 +'#app .rs-form i{font-style:normal;font-weight:400;color:#7A88A6;font-size:12px}'
 +'#app .rs-act{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}'
 +'#app .rs-msg{margin:0 0 14px;padding:11px 13px;border-radius:12px;background:#EEF3FC;color:#062B72;font-size:14px}'
 +'#app .rs-note{margin:0 0 14px;color:#56688A;font-size:13.5px;line-height:1.5}';
 document.head.appendChild(st);
}
function rsLoad(){
 if(rsLoading)return;rsLoading=true;
 db.collection('accessRequests').get().then(sn=>{rsReqs=sn.docs.map(d=>({id:d.id,...d.data()}))}).catch(e=>{rsReqs=[];rsMsg='Could not load requests: '+((e&&e.message)||e)}).then(()=>{rsLoading=false;render()});
}
function rsDate(r){return r.requestedAt&&r.requestedAt.toDate?r.requestedAt.toDate().toLocaleString('en-GB',{timeZone:'Africa/Kampala',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Just now'}
function rsCard(r){
 const same=Object.values(members).filter(m=>rsNorm(m.name)&&rsNorm(m.name)===rsNorm(r.name)),declined=r.status==='declined',busy=rsBusy===r.id;
 const sameHtml=same.length?`<div class="rs-same"><b>Already in the member list under this name</b>${same.map(m=>`<span>${esc(m.name)} · ${esc(rsNum(m)||'no number')} · ${esc(m.email||'no email')} · ${esc(m.status||'')}</span>`).join('')}</div>`:'';
 const form=declined?'':`<div class="rs-form"><label>Membership number <i>(optional)</i><input id="rsn_${r.id}" placeholder="e.g. EZV-006" maxlength="12" autocapitalize="characters"></label><label>Lock period<select id="rsl_${r.id}">${['2 years','3 years','5 years'].map(x=>`<option${(r.lockPeriod||'2 years')===x?' selected':''}>${x}</option>`).join('')}</select></label></div>`;
 const acts=declined?`<div class="rs-act"><button type="button" class="vc-btn ghost" onclick="rsRemove('${r.id}')"${busy?' disabled':''}>Remove request</button></div>`:`<div class="rs-act"><button type="button" class="vc-btn p" onclick="rsRestore('${r.id}')"${busy?' disabled':''}>${busy?'Restoring…':'Restore access'}</button><button type="button" class="vc-btn ghost" onclick="rsDecline('${r.id}')"${busy?' disabled':''}>Decline</button></div>`;
 return `<article class="rs-card"><div class="rs-head"><div><b>${esc(r.name||'(no name)')}</b><small>${esc(r.email||'')}</small><small>Requested ${rsDate(r)}</small></div><span class="rs-chip${declined?' no':''}">${declined?'Declined':'Waiting'}</span></div>${sameHtml}${form}${acts}</article>`;
}
function restoreMembersPage(){
 if(!me||me.role!=='admin')return `<div class="workspace-page">${workspacePageIntro('ACCESS CONTROL','Page unavailable','Only the Administrator can restore member access.')}</div>`;
 rsCss();
 if(rsReqs===null){rsLoad();return `<div class="workspace-page">${workspacePageIntro('ADMINISTRATIVE REGISTER','Restore member access','Loading access requests…')}</div>`}
 const waiting=rsReqs.filter(r=>r.status!=='declined'),declined=rsReqs.filter(r=>r.status==='declined');
 return `<div class="workspace-page">${workspacePageIntro('ADMINISTRATIVE REGISTER','Restore member access','Approve accounts that can sign in but have no member record.')}<div class="workspace-kpi-grid"><div class="workspace-kpi"><span>WAITING</span><b>${waiting.length}</b></div><div class="workspace-kpi"><span>DECLINED</span><b>${declined.length}</b></div></div>
${rsMsg?`<div class="rs-msg" role="status">${esc(rsMsg)}</div>`:''}
<p class="rs-note">A person appears here after they sign in and find they have no member record. Restoring makes them an active member again. Enter their existing membership number if they had one, so the same number is kept and their earlier records show again. Check the "already in the member list" note first so the same person is not registered twice.</p>
<section class="workspace-section">${waiting.map(rsCard).join('')||'<p class="s">No one is waiting for access.</p>'}</section>
${declined.length?`<section class="workspace-section"><h3>Declined</h3>${declined.map(rsCard).join('')}</section>`:''}
<div class="rs-act"><button type="button" class="vc-btn ghost" onclick="rsReqs=null;rsMsg='';render()">Refresh list</button></div></div>`;
}
const rsAdminOk=()=>{if(typeof isCertificateAdmin==='function'&&isCertificateAdmin())return true;alert('Only the verified administrative email can restore or decline access.');return false};
async function rsRestore(uid){
 if(rsBusy||!rsAdminOk())return;
 const r=(rsReqs||[]).find(x=>x.id===uid);if(!r)return;
 const nEl=$('rsn_'+uid),lEl=$('rsl_'+uid),num=((nEl&&nEl.value)||'').trim().toUpperCase(),lock=(lEl&&lEl.value)||r.lockPeriod||'2 years';
 if(num&&!/^EZV-\d{3,}$/.test(num)){rsMsg='Enter a valid membership number such as EZV-006, or leave it empty.';render();return}
 const name=String(r.name||'').trim()||String(r.email||'').split('@')[0]||'Member';
 if(!confirm('Restore '+name+' ('+(r.email||'')+') as an active member'+(num?' with membership number '+num:'')+'?'))return;
 rsBusy=uid;rsMsg='';render();
 try{
  if((await db.collection('members').doc(uid).get()).exists)throw new Error('This account already has a member record.');
  if(num){
   if(Object.values(members).some(m=>m.id!==uid&&rsNum(m)===num))throw new Error(num+' is already assigned to another member.');
   const dup=await db.collection('members').where('membershipNumber','==',num).get();
   if(dup.docs.some(d=>d.id!==uid))throw new Error(num+' is already assigned to another member.');
  }
  const batch=db.batch(),doc={name:name.slice(0,120),email:String(r.email||'').slice(0,200),lockPeriod:lock,role:'member',status:'active',createdAt:TS(),restoredBy:U.uid,restoredAt:TS()};
  if(num)doc.membershipNumber=num;
  batch.set(db.collection('members').doc(uid),doc);
  if(num){
   const cref=db.collection('settings').doc('membershipSequence'),c=await cref.get(),cur=Number(c.exists?c.data().lastMembershipNumber:0)||0,n=parseInt(num.slice(4),10);
   if(n>cur)batch.set(cref,{lastMembershipNumber:n,updatedBy:U.uid,updatedAt:TS()},{merge:true});
  }
  batch.delete(db.collection('accessRequests').doc(uid));
  await batch.commit();
  rsMsg=name+' has been restored'+(num?' as '+num:'')+'. They can sign in now.';
  try{await refresh()}catch(e){}
  rsReqs=null;
 }catch(e){rsMsg='Could not restore: '+((e&&e.message)||e)}
 rsBusy='';render();
}
async function rsDecline(uid){
 if(rsBusy||!rsAdminOk())return;
 const r=(rsReqs||[]).find(x=>x.id===uid);if(!r||!confirm('Decline access for '+(r.name||r.email||'this account')+'? They will be told their request was not approved.'))return;
 rsBusy=uid;rsMsg='';render();
 try{await db.collection('accessRequests').doc(uid).update({status:'declined',decidedBy:U.uid,decidedAt:TS()});rsMsg='Request declined.';rsReqs=null}catch(e){rsMsg='Could not decline: '+((e&&e.message)||e)}
 rsBusy='';render();
}
async function rsRemove(uid){
 if(rsBusy||!rsAdminOk())return;
 rsBusy=uid;rsMsg='';render();
 try{await db.collection('accessRequests').doc(uid).delete();rsMsg='Request removed. That account can ask again the next time it signs in.';rsReqs=null}catch(e){rsMsg='Could not remove: '+((e&&e.message)||e)}
 rsBusy='';render();
}
