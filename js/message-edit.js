/* Edit your own sent messages in Chats. Load AFTER community.js.
   Needs the matching "allow update" block in firestore.rules. */
(function(){
 const css=document.createElement('style');
 css.textContent=`.me-row{display:flex;justify-content:flex-end;align-items:center;gap:8px;font-size:12px;opacity:.85}
.me-btn{border:0;background:none;color:inherit;font-family:inherit;font-size:12px;font-weight:700;text-decoration:underline;padding:8px 0 2px 12px;cursor:pointer}
.me-back{position:fixed;inset:0;z-index:9999;background:rgba(6,20,54,.55);display:flex;align-items:flex-end;justify-content:center}
.me-box{width:100%;max-width:520px;background:#fff;color:#062B72;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom,0px));box-sizing:border-box}
.me-box textarea{width:100%;box-sizing:border-box;margin:10px 0;padding:12px;border:1px solid #C9D5EF;border-radius:14px;font-family:inherit;font-size:16px;line-height:1.45;color:#1D2E58;background:#fff}
.me-box p{margin:0 0 8px;color:#B3261E;font-size:13px}
.me-act{display:flex;gap:10px}.me-act button{flex:1;min-height:46px;border-radius:14px;border:1px solid #C9D5EF;background:#fff;color:#062B72;font-weight:700}
.me-act .save{background:#E6AE35;border-color:#E6AE35;color:#141414}`;
 document.head.appendChild(css);

 const base=cmBody;
 cmBody=function(m){
  const mine=U&&m.from===U.uid&&m.body&&m.id, edited='editedAt' in m;
  if(!mine&&!edited)return base(m);
  return base(m)+'<div class="me-row">'+(edited?'<em>Edited</em>':'')+(mine?`<button type="button" class="me-btn" data-edit="${esc(m.id)}">Edit</button>`:'')+'</div>';
 };

 function open(id,text,error){
  const old=document.querySelector('.me-back');if(old)old.remove();
  const w=document.createElement('div');w.className='me-back';
  w.innerHTML='<div class="me-box" role="dialog" aria-modal="true" aria-label="Edit message"><b>Edit message</b><textarea rows="4" maxlength="500" aria-label="Message"></textarea>'+(error?'<p></p>':'')+'<div class="me-act"><button type="button">Cancel</button><button type="button" class="save">Save</button></div></div>';
  document.body.appendChild(w);
  const box=w.querySelector('textarea'),[cancel,save]=w.querySelectorAll('button');
  box.value=text;if(error)w.querySelector('p').textContent=error;box.focus();
  cancel.onclick=()=>w.remove();
  save.onclick=()=>{
   const t=box.value.trim(),m=msgs.find(x=>x.id===id);
   if(!t)return box.focus();
   w.remove();
   if(!m||t===m.body)return;
   db.collection('messages').doc(id).update({body:t.slice(0,500),editedAt:TS()})
    .catch(e=>{console.warn('Edit not saved:',e&&e.code||e);open(id,t,'Your change was not saved. Check your connection and try again.')});
  };
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-edit]');if(!b)return;
  const m=msgs.find(x=>x.id===b.dataset.edit);if(m)open(m.id,m.body);
 });
})();
