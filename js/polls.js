/* ===== Member polls: constitutional amendment & leadership =====
   Set up by the Administrator, CFO, Secretary and Investment Officer (Voting hub > "Set up polls",
   or the "Polls & elections" menu item). Released polls appear in every member's Voting hub > Polls;
   each member votes once. Loaded after js/voting.js; uses its helpers (vtCanVote, vtReg, vtD, vtBar, vtClose, vtBusy...). */
let polls=[],pollBallots=[],ptForm=null,ptMsg='',ptBusy=false;
const PT_TZ='Africa/Kampala',PT_MAKERS=['admin','cfo','secretary','cio'];
const PT_TYPE={amendment:'Constitutional amendment',leadership:'Leadership election',investment:'Investment decision'};
const ptBin=p=>p.type==='amendment'||p.type==='investment';
const PT_OUT={passed:'Passed','not-passed':'Not passed','no-quorum':'No quorum',elected:'Elected',tie:'Tie','no-votes':'No votes'};
const ptMaker=()=>!!me&&PT_MAKERS.includes(me.role);
const ptReader=()=>ptMaker()||(!!me&&me.role==='auditor');
const ptDoc=k=>(DOCS.find(d=>d[0]===k)||[])[1]||k;
const ptMs=t=>t&&t.toMillis?t.toMillis():0;
const ptWhen=t=>t&&t.toDate?t.toDate().toLocaleString('en-GB',{timeZone:PT_TZ,day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' EAT':'';
const ptMy=p=>pollBallots.find(b=>b.id===p.id+'_'+U.uid);
const ptEnded=p=>!!(p.closesAt&&p.closesAt.toDate&&p.closesAt.toDate()<=new Date());
const ptLabel=(p,id)=>id==='abstain'?'Abstain':((p.labels||[])[(p.optionIds||[]).indexOf(id)]||id);
const ptCls=c=>c==='abstain'?'abstain':c==='against'?'against':'for';
const ptRule=p=>ptBin(p)?(p.threshold==='twothirds'?'Passes with at least two-thirds of valid votes (For + Against)':'Passes with more than half of valid votes (For + Against)'):'The candidate with the most votes is elected';
const ptPending=()=>vtCanVote()?polls.filter(p=>p.status==='open'&&!ptEnded(p)&&!ptMy(p)):[];
const ptPendingCount=()=>ptPending().length;

/* ---------- counting (run by the officer who closes the poll) ---------- */
function ptTally(p){
 const bs=pollBallots.filter(b=>b.poll===p.id),counts={};(p.optionIds||[]).forEach(id=>{counts[id]=0});let ab=0;
 bs.forEach(b=>{if(b.choice==='abstain')ab++;else if(Object.prototype.hasOwnProperty.call(counts,b.choice))counts[b.choice]++});
 const total=bs.length,reg=vtReg(),q=total*2>reg,r={counts,abstain:ab,total,reg,quorum:q,winner:null,pass:false};
 if(ptBin(p)){const f=counts.for||0,a=counts.against||0,v=f+a;r.pass=q&&v>0&&(p.threshold==='twothirds'?f*3>=v*2:f*2>v);r.outcome=!q?'no-quorum':r.pass?'passed':'not-passed'}
 else{const mx=Math.max(0,...Object.values(counts)),w=Object.keys(counts).filter(k=>mx>0&&counts[k]===mx);
  r.outcome=!total?'no-votes':!q?'no-quorum':w.length===1?'elected':w.length>1?'tie':'no-votes';r.winner=r.outcome==='elected'?w[0]:null}
 return r}

/* ---------- member-facing rendering ---------- */
function ptPill(p){
 if(p.status==='draft')return '<span class="vt-pill is-open">Draft</span>';
 if(p.status==='open')return ptEnded(p)?'<span class="vt-pill is-open">Voting ended</span>':'<span class="vt-pill is-open">Voting open</span>';
 const o=(p.result||{}).outcome,good=o==='passed'||o==='elected';
 return `<span class="vt-pill ${good?'is-pass':'is-fail'}">${esc(PT_OUT[o]||'Closed')}</span>`}
function ptOptions(p,preview){
 const dis=preview?' disabled':'',call=id=>preview?'':` onclick="ptAsk('${esc(p.id)}','${esc(id)}')"`;
 if(ptBin(p))return `<p class="vt-ask">Cast your vote. It is final once confirmed.</p><div class="vt-opts"><button type="button" class="vt-opt vt-for"${dis}${call('for')}><span>👍</span>For</button><button type="button" class="vt-opt vt-against"${dis}${call('against')}><span>👎</span>Against</button><button type="button" class="vt-opt vt-abstain"${dis}${call('abstain')}><span>✋</span>Abstain</button></div>`;
 return `<p class="vt-ask">Choose one candidate for ${esc(p.office)}, or abstain. It is final once confirmed.</p><div class="pt-cands">${(p.optionIds||[]).map(id=>`<button type="button" class="pt-cand"${dis}${call(id)}><span class="pt-radio"></span><b>${esc(ptLabel(p,id))}</b></button>`).join('')}</div><button type="button" class="vt-ghost pt-abs"${dis}${call('abstain')}>Abstain</button>`}
function ptResultHtml(p){
 const r=p.result;if(!r)return '';const turn=r.reg?Math.round(100*r.total/r.reg):0,c=r.counts||{};let body;
 if(ptBin(p)){const f=c.for||0,a=c.against||0,v=f+a,pc=v?Math.round(100*f/v):0;body=`<div class="vt-tally-h"><b>Final result</b><span>${v?pc+'% of valid votes in favour':'No valid votes'}</span></div>${vtBar(f,a,r.abstain||0)}`}
 else{const tot=r.total||0;body=`<div class="vt-tally-h"><b>Final result</b><span>${esc(p.office||'')}</span></div>`+(p.optionIds||[]).map(id=>{const n=c[id]||0,pc=tot?Math.round(100*n/tot):0,w=r.winner===id;return `<div class="pt-res${w?' is-win':''}"><div><b>${esc(ptLabel(p,id))}</b>${w?'<em>Elected</em>':''}</div><div class="pt-res-bar"><i style="width:${pc}%"></i></div><span>${n} <small>(${pc}%)</small></span></div>`}).join('')+`<p class="vt-note">Abstained: <b>${r.abstain||0}</b>${r.outcome==='tie'?' · The top candidates are tied, so no winner is declared.':''}</p>`}
 return `<div class="vt-tally">${body}<div class="vt-facts"><span>Voted <b>${r.total}</b> of ${r.reg} (${turn}%)</span><span>Quorum <b class="${r.quorum?'is-ok':'is-bad'}">${r.quorum?'met':'not met'}</b></span><span>${esc(ptRule(p))}</span></div></div>`}
function ptCard(p,o){
 o=o||{};const prev=!!o.preview,my=prev?null:ptMy(p),can=vtCanVote(),open=p.status==='open',ended=ptEnded(p),lead=p.type==='leadership';
 const meta=['Posted by '+esc(p.createdByName||'an officer')+(p.releasedAt?' on '+vtD(p.releasedAt):''),p.closesAt?(ended?'Voting ended '+ptWhen(p.closesAt):'Closes '+ptWhen(p.closesAt)):'No closing time set'].join(' · ');
 let act='';
 if(prev)act=ptOptions(p,true);
 else if(my)act=`<div class="vt-voted vt-c-${ptCls(my.choice)}"><span class="vt-tick">✓</span><div><b>You voted: ${esc(ptLabel(p,my.choice))}</b><small>Recorded ${vtD(my.createdAt)} · final, cannot be changed</small></div></div>`;
 else if(open&&can&&!ended)act=ptOptions(p,false);
 else if(open&&can&&ended)act='<div class="vt-lock"><span>⏱</span><div><b>Voting has ended</b><small>The result will appear once an officer closes the poll.</small></div></div>';
 else if(!can)act='<p class="vt-note">Your role observes polls and does not cast ballots.</p>';
 else if(p.status==='closed')act='<p class="vt-note">You did not vote in this poll.</p>';
 let live='';
 if(!prev&&open&&ptReader()){const n=pollBallots.filter(b=>b.poll===p.id).length;live=`<p class="vt-note">Voted so far: <b>${n}</b> of ${vtReg()} registered members. The split stays hidden until the poll is closed.</p>`}
 return `<article class="vt-motion pt-poll"><div class="vt-m-head"><span class="pt-chip${lead?' is-lead':''}">${PT_TYPE[p.type]||'Poll'}</span>${ptPill(p)}</div><h4>${esc(p.title)}</h4><p class="pt-sub">${lead?'Office: <b>'+esc(p.office)+'</b>':p.type==='investment'?'Investment decision'+(p.investmentTitle?': <b>'+esc(p.investmentTitle)+'</b>':''):'Amends: <b>'+esc(ptDoc(p.docKey))+'</b>'} · ${esc(ptRule(p))}</p>${p.description?`<p class="vt-desc">${esc(p.description)}</p>`:''}${act}${live}${p.status==='closed'?ptResultHtml(p):''}<p class="pt-meta">${meta}</p></article>`}
function vtPollsView(){
 const open=polls.filter(p=>p.status==='open').sort((a,b)=>ptMs(b.releasedAt)-ptMs(a.releasedAt)),closed=polls.filter(p=>p.status==='closed').sort((a,b)=>ptMs(b.closedAt)-ptMs(a.closedAt));
 if(!open.length&&!closed.length)return '<section class="vt-empty"><div class="vt-empty-i">🗳️</div><h3>No polls yet</h3><p>When an officer releases a poll on a constitutional amendment or a leadership election, it appears here and you can vote once.</p></section>';
 return (open.length?'<h3 class="pt-h">Open polls</h3>'+open.map(p=>ptCard(p)).join(''):'<section class="vt-empty"><h3>No open polls</h3><p>Nothing is waiting for your vote right now.</p></section>')+(closed.length?'<h3 class="pt-h">Closed polls</h3>'+closed.map(p=>ptCard(p)).join(''):'')}
function ptBanner(){
 const n=ptPendingCount();if(!n)return '';
 return `<div class="vt-action pt-banner" role="button" tabindex="0" onclick="vtSet('polls')" onkeydown="if(event.key==='Enter')vtSet('polls')"><b>${n} poll${n===1?'':'s'} waiting for your vote</b><span>Tap to read and vote. You can vote once in each poll.</span></div>`}
function ptRulesHtml(){
 const R=[['📜','Constitutional amendment polls','Members vote For, Against or Abstain on a proposed change to one of the governing documents. It passes only if more than half of members have voted (quorum) and the For votes reach the majority chosen for that poll. Abstentions do not count as valid votes.'],['👤','Leadership polls','Members choose one candidate for an office, or abstain. The candidate with the most votes is elected once quorum is met. If the top candidates tie, no winner is declared.'],['🔒','One vote, kept private','Each member votes once in each poll and the vote is final. Other members never see how you voted, and totals are shown only after the poll is closed.']];
 return R.map(r=>`<section class="vt-rulecard"><span>${r[0]}</span><div><h3>${r[1]}</h3><p>${r[2]}</p></div></section>`).join('')}

/* ---------- confirmation sheets ---------- */
function ptSheet(kicker,title,body,goLabel,goCall){
 vtClose();const d=document.createElement('div');d.id='vtModal';d.className='vt-modal';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',kicker);
 d.innerHTML=`<div class="vt-sheet"><p class="vt-sheet-k">${esc(kicker)}</p><h3>${esc(title)}</h3><div class="pt-sheet-body">${body}</div><div class="${goCall?'vt-row2':'pt-one'}"><button type="button" class="vt-ghost" onclick="vtClose()">${goCall?'Go back':'Close'}</button>${goCall?`<button type="button" class="vt-primary" id="vtGo" onclick="${goCall}">${esc(goLabel)}</button>`:''}</div></div>`;
 d.addEventListener('click',e=>{if(e.target===d)vtClose()});document.body.appendChild(d);document.addEventListener('keydown',vtKey);const g=document.getElementById('vtGo');if(g)g.focus()}
function ptAsk(pid,choice){
 const p=polls.find(x=>x.id===pid);if(!p||p.status!=='open'||ptMy(p)||ptEnded(p))return;
 ptSheet('Confirm your vote',p.title,`<div class="vt-sheet-c vt-c-${ptCls(choice)}">You are voting <b>${esc(ptLabel(p,choice))}</b></div><p class="vt-note">This is final. You cannot change or withdraw your vote after confirming, and no one else can vote for you.</p>`,'Confirm vote',`ptCast('${esc(pid)}','${esc(choice)}')`)}
async function ptCast(pid,choice){
 if(ptBusy)return;ptBusy=true;const g=document.getElementById('vtGo');if(g){g.disabled=true;g.textContent='Saving…'}
 try{await db.collection('pollBallots').doc(pid+'_'+U.uid).set({poll:pid,uid:U.uid,choice,createdAt:TS()});vtClose();await refresh();render()}
 catch(e){vtClose();alert('Could not record your vote. The poll may have closed, or you may already have voted.')}
 finally{ptBusy=false}}

/* ---------- officer: builder ---------- */
const ptBlank=()=>({id:'',investmentTitle:'',type:me&&me.role==='cio'?'investment':'amendment',title:'',description:'',docKey:'constitution',threshold:'majority',office:'',cands:['',''],closes:''});
const ptIn=(k,v)=>{ptForm[k]=v},ptCand=(i,v)=>{ptForm.cands[i]=v};
function ptSetType(t){ptForm.type=t;render()}
function ptAdd(){if(ptForm.cands.length<12){ptForm.cands.push('');render()}}
function ptDel(i){if(ptForm.cands.length>2){ptForm.cands.splice(i,1);render()}}
const ptCands=()=>ptForm.cands.map(x=>x.trim().slice(0,60)).filter(Boolean);
const ptClosesMs=()=>ptForm.closes?new Date(ptForm.closes.slice(0,16)+':00+03:00').getTime():NaN;
function ptReady(){
 const f=ptForm;
 if(f.title.trim().length<5)return 'Enter a title of at least 5 characters.';
 if(f.description.trim().length<10)return 'Add the details members need to decide (at least 10 characters).';
 if(me.role==='cio'&&f.type!=='investment')return 'The Investment Officer can set up investment polls only.';
 if(f.type==='investment'){}
 else if(f.type==='amendment'){if(!DOCS.some(x=>x[0]===f.docKey))return 'Choose the document to amend.'}
 else{if(f.office.trim().length<3)return 'Enter the office being elected.';const c=ptCands();if(c.length<2)return 'Add at least two candidates.';if(new Set(c.map(x=>x.toLowerCase())).size!==c.length)return 'Each candidate can be listed only once.';if(c.some(x=>x.toLowerCase()==='abstain'))return 'Abstain is added automatically. Remove it from the candidates.'}
 if(f.closes){const ms=ptClosesMs();if(isNaN(ms))return 'The closing time is not valid.';if(ms<=Date.now()+60000)return 'The closing time must be in the future.'}
 return ''}
function ptData(create){
 const f=ptForm,am=ptBin(f),cands=am?[]:ptCands(),D=firebase.firestore.FieldValue.delete(),d={type:f.type,title:f.title.trim(),description:f.description.trim(),optionIds:am?['for','against']:cands.map((_,i)=>'c'+(i+1)),labels:am?['In favour','Against']:cands};
 const put=(k,v)=>{if(v!==undefined)d[k]=v;else if(!create)d[k]=D};
 put('docKey',f.type==='amendment'?f.docKey:undefined);put('threshold',am?f.threshold:undefined);put('office',am?undefined:f.office.trim());put('investmentTitle',f.type==='investment'&&f.investmentTitle?f.investmentTitle.slice(0,150):undefined);
 put('closesAt',f.closes?firebase.firestore.Timestamp.fromDate(new Date(ptClosesMs())):undefined);
 return d}
function ptEdit(id){
 const p=polls.find(x=>x.id===id);if(!p||p.status!=='draft')return;
 const am=ptBin(p);
 ptForm={id,investmentTitle:p.investmentTitle||'',type:p.type,title:p.title||'',description:p.description||'',docKey:p.docKey||'constitution',threshold:p.threshold||'majority',office:p.office||'',cands:am?['','']:(p.labels||[]).slice(),closes:p.closesAt&&p.closesAt.toMillis?new Date(p.closesAt.toMillis()+3*3600e3).toISOString().slice(0,16):''};
 while(ptForm.cands.length<2)ptForm.cands.push('');
 render();jumpTop()}
function ptCancelEdit(){ptForm=null;render()}
function ptPreview(){
 const e=ptReady();if(e){alert(e);return}
 const f=ptForm,d=ptData(true),ms=ptClosesMs();
 ptSheet('Preview: how members will see it',d.title,`<div class="pt-sheet-scroll">${ptCard({...d,id:'preview',status:'open',createdByName:me.name,closesAt:isNaN(ms)?null:{toDate:()=>new Date(ms)}},{preview:true})}</div>`,'','')}
async function ptSave(){
 if(ptBusy)return;const e=ptReady();if(e){ptMsg='!'+e;render();return}
 ptBusy=true;
 try{if(ptForm.id)await db.collection('polls').doc(ptForm.id).update({...ptData(false),status:'draft'});
  else await db.collection('polls').add({...ptData(true),status:'draft',createdBy:U.uid,createdByName:me.name,createdAt:TS()});
  ptMsg='Draft saved. Members cannot see it until you release it.';ptForm=null;await refresh();render()}
 catch(x){ptMsg='!Could not save the poll: '+(x.message||x);render()}
 finally{ptBusy=false}}
function ptReleaseAsk(id){
 let title;
 if(id){const p=polls.find(x=>x.id===id);if(!p)return;title=p.title;if(p.closesAt&&ptEnded(p)){ptMsg='!The closing time of this draft has passed. Edit the draft and set a new closing time.';render();return}}
 else{const e=ptReady();if(e){ptMsg='!'+e;render();return}title=ptForm.title.trim()}
 ptSheet('Release to members',title,`<p class="vt-note">This sends the poll to every active member's portal straight away, and each member can vote once. After release you cannot edit it. You can only close it and record the result.</p>`,'Release poll',`ptRelease('${esc(id||'')}')`)}
async function ptRelease(id){
 if(ptBusy)return;ptBusy=true;const g=document.getElementById('vtGo');if(g){g.disabled=true;g.textContent='Releasing…'}
 try{
  if(id)await db.collection('polls').doc(id).update({status:'open',releasedAt:TS()});
  else if(ptForm.id)await db.collection('polls').doc(ptForm.id).update({...ptData(false),status:'open',releasedAt:TS()});
  else await db.collection('polls').add({...ptData(true),status:'open',releasedAt:TS(),createdBy:U.uid,createdByName:me.name,createdAt:TS()});
  vtClose();ptMsg='Poll released. Members can now vote in Voting & motions > Polls.';ptForm=null;await refresh();render()}
 catch(x){vtClose();ptMsg='!Could not release the poll: '+(x.message||x);render()}
 finally{ptBusy=false}}
function ptDelAsk(id){const p=polls.find(x=>x.id===id);if(!p)return;ptSheet('Delete draft',p.title,'<p class="vt-note">This draft will be removed. It was never visible to members.</p>','Delete draft',`ptDel2('${esc(id)}')`)}
async function ptDel2(id){
 if(ptBusy)return;ptBusy=true;
 try{await db.collection('polls').doc(id).delete();vtClose();if(ptForm&&ptForm.id===id)ptForm=null;ptMsg='Draft deleted.';await refresh();render()}
 catch(x){vtClose();ptMsg='!Could not delete the draft: '+(x.message||x);render()}
 finally{ptBusy=false}}

/* ---------- officer: close and record the result ---------- */
function ptCloseAsk(id){
 const p=polls.find(x=>x.id===id);if(!p)return;const n=pollBallots.filter(b=>b.poll===id).length,reg=vtReg();
 ptSheet('Close poll and record result',p.title,`<p class="vt-note"><b>${n}</b> of ${reg} registered members have voted${n*2>reg?'':' (quorum, over half, is not yet reached)'}. Closing stops further voting, records the final result and shows it to every member. This cannot be undone.</p>`,'Close poll',`ptClose('${esc(id)}')`)}
async function ptClose(id){
 if(ptBusy)return;ptBusy=true;const g=document.getElementById('vtGo');if(g){g.disabled=true;g.textContent='Counting…'}
 try{await refresh();const p=polls.find(x=>x.id===id);if(!p||p.status!=='open')throw new Error('This poll is no longer open.');
  await db.collection('polls').doc(id).update({status:'closed',result:ptTally(p),closedAt:TS(),closedBy:U.uid});
  vtClose();ptMsg='Poll closed. The result is now visible to every member.';await refresh();render()}
 catch(x){vtClose();ptMsg='!Could not close the poll: '+(x.message||x);render()}
 finally{ptBusy=false}}
function ptCsv(id){
 const p=polls.find(x=>x.id===id);if(!p||!p.result)return;const r=p.result,q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"',
 rows=[['Poll','Type','Subject','Option','Votes']].concat((p.optionIds||[]).map(o=>[p.title,PT_TYPE[p.type],p.type==='investment'?(p.investmentTitle||'Investment decision'):p.type==='amendment'?ptDoc(p.docKey):p.office,ptLabel(p,o),(r.counts||{})[o]||0]),[[p.title,PT_TYPE[p.type],'','Abstain',r.abstain||0],[p.title,PT_TYPE[p.type],'','Members voted',r.total],[p.title,PT_TYPE[p.type],'','Registered members',r.reg],[p.title,PT_TYPE[p.type],'','Quorum',r.quorum?'Met':'Not met'],[p.title,PT_TYPE[p.type],'','Outcome',PT_OUT[r.outcome]||r.outcome]]),
 blob=new Blob(['\uFEFF'+rows.map(x=>x.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='Ezervest poll result.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}

/* ---------- officer: set-up page ---------- */
function ptInvPick(id){const i=investments.find(x=>x.id===id);ptForm.investmentTitle=i?i.title:'';render()}
function ptBuilder(){
 const f=ptForm,cio=me.role==='cio';if(cio)f.type='investment';
 const inv=f.type==='investment',am=f.type==='amendment',bin=am||inv;
 const types=cio?'<div class="pt-types" role="group" aria-label="Poll type"><div class="pt-type is-on"><span>📈</span><b>Investment decision</b><small>Members vote For, Against or Abstain on an investment you are proposing</small></div></div>':`<div class="pt-types" role="group" aria-label="Poll type"><button type="button" class="pt-type${am?' is-on':''}" aria-pressed="${am}" onclick="ptSetType('amendment')"><span>📜</span><b>Constitutional amendment</b><small>For, Against or Abstain on a proposed change to a governing document</small></button><button type="button" class="pt-type${!am?' is-on':''}" aria-pressed="${!am}" onclick="ptSetType('leadership')"><span>👤</span><b>Leadership election</b><small>Members choose one candidate for an office, or abstain</small></button></div>`;
 const open=investments.filter(x=>!['closed','declined'].includes(x.status));
 const maj=`<label>Majority needed<select onchange="ptIn('threshold',this.value)"><option value="majority"${f.threshold==='majority'?' selected':''}>More than half</option><option value="twothirds"${f.threshold==='twothirds'?' selected':''}>Two-thirds</option></select></label>`;
 let mid;
 if(inv)mid=`<label>Linked opportunity (optional)<select onchange="ptInvPick(this.value)"><option value="">Not linked to a pipeline record</option>${open.map(i=>`<option value="${esc(i.id)}"${f.investmentTitle===i.title?' selected':''}>${esc(i.title)}</option>`).join('')}</select></label>${maj}<p class="vt-note">Investment motions above 25% of capital need at least two-thirds of valid votes. Member polls are indicative; binding approval follows the Constitution.</p>`;
 else if(am)mid=`<div class="vt-row2"><label>Document to amend<select onchange="ptIn('docKey',this.value)">${DOCS.map(d=>`<option value="${d[0]}"${f.docKey===d[0]?' selected':''}>${esc(d[1])}</option>`).join('')}</select></label>${maj}</div><p class="vt-note">Check the Constitution to see which majority this kind of amendment needs before you choose.</p>`;
 else mid=`<label>Office being elected<input maxlength="100" value="${esc(f.office)}" oninput="ptIn('office',this.value)" placeholder="e.g. Chairperson"></label>`;
 return `<section class="vt-card"><h3>${f.id?'Edit draft poll':cio?'Create an investment poll':'Create a poll'}</h3><p class="vt-note">${cio?'Set out the investment, preview it as members will see it, then release it.':'Choose the kind of poll, fill in the details, preview it as members will see it, then release it.'} Every active member can vote once, except Auditors and the Administrator, who observe.</p>
${types}
<div class="vt-form"><label>Poll title<input maxlength="150" value="${esc(f.title)}" oninput="ptIn('title',this.value)" placeholder="${inv?'e.g. Invest in a rental property in Entebbe':am?'e.g. Amend the quorum rule':'e.g. Election of the Chairperson'}"></label>
${mid}
<label>${inv?'Investment details (amount, expected income, risks, exit and your recommendation)':am?'Proposed amendment (clause, exact new wording and reason)':'About this election (term, duties, how candidates were nominated)'}<textarea rows="6" maxlength="3000" oninput="ptIn('description',this.value)">${esc(f.description)}</textarea></label>
${bin?'':`<div class="pt-candbox"><b>Candidates <small>(2 to 12)</small></b>${f.cands.map((c,i)=>`<div class="pt-candrow"><input maxlength="60" value="${esc(c)}" oninput="ptCand(${i},this.value)" placeholder="Candidate ${i+1} full name" aria-label="Candidate ${i+1}">${f.cands.length>2?`<button type="button" class="vt-ghost" onclick="ptDel(${i})" aria-label="Remove candidate ${i+1}">Remove</button>`:''}</div>`).join('')}${f.cands.length<12?'<button type="button" class="vt-ghost" onclick="ptAdd()">+ Add candidate</button>':''}</div>`}
<label>Voting closes (East Africa Time, optional)<input type="datetime-local" value="${esc(f.closes)}" oninput="ptIn('closes',this.value)" onchange="ptIn('closes',this.value)"></label></div>
<div class="pt-actions"><button type="button" class="vt-ghost" onclick="ptPreview()">Preview</button><button type="button" class="vt-ghost" onclick="ptSave()">${f.id?'Save changes':'Save as draft'}</button><button type="button" class="vt-primary" onclick="ptReleaseAsk('')">Release to members</button></div>${f.id?'<button type="button" class="vt-ghost pt-cancel" onclick="ptCancelEdit()">Cancel editing</button>':''}</section>`}
function ptManageCard(p){
 const owner=p.createdBy===U.uid||me.role==='admin',reg=vtReg(),n=pollBallots.filter(b=>b.poll===p.id).length,pc=reg?Math.min(100,Math.round(100*n/reg)):0,lead=p.type==='leadership';
 let body='';
 if(p.status==='open')body=`<div class="vt-att"><div><b>Turnout</b><small>Quorum needs over half</small></div><div class="vt-att-bar"><i class="${n*2>reg?'is-ok':'is-bad'}" style="width:${pc}%"></i><u></u></div><span>${n}/${reg} <small>(${pc}%)</small></span></div><div class="pt-actions">${owner?`<button type="button" class="vt-primary" onclick="ptCloseAsk('${esc(p.id)}')">Close poll and record result</button>`:'<p class="vt-note">Only the officer who created this poll, or the Administrator, can close it.</p>'}</div>`;
 else if(p.status==='draft')body=owner?`<div class="pt-actions pt-3"><button type="button" class="vt-ghost" onclick="ptEdit('${esc(p.id)}')">Edit</button><button type="button" class="vt-primary" onclick="ptReleaseAsk('${esc(p.id)}')">Release</button><button type="button" class="vt-ghost" onclick="ptDelAsk('${esc(p.id)}')">Delete</button></div>`:'<p class="vt-note">Draft by another officer.</p>';
 else body=ptResultHtml(p)+`<div class="pt-actions"><button type="button" class="vt-ghost" onclick="ptCsv('${esc(p.id)}')">Download result (CSV)</button></div>`+(p.type==='amendment'&&(p.result||{}).outcome==='passed'&&me.role==='admin'?`<p class="vt-note">To record this in the governing document editor, cite: <b>${esc('Member poll "'+p.title+'", closed '+vtD(p.closedAt)+': passed')}</b></p>`:'');
 return `<article class="vt-motion pt-poll"><div class="vt-m-head"><span class="pt-chip${lead?' is-lead':''}">${PT_TYPE[p.type]||'Poll'}</span>${ptPill(p)}</div><h4>${esc(p.title)}</h4><p class="pt-meta">By ${esc(p.createdByName||'an officer')} · ${p.status==='closed'?'closed '+vtD(p.closedAt):p.status==='open'?'released '+vtD(p.releasedAt):'saved '+vtD(p.createdAt)}${p.closesAt&&p.status!=='closed'?' · closes '+ptWhen(p.closesAt):''}</p>${body}${p.status!=='closed'?`<button type="button" class="vt-ghost pt-prev" onclick="ptPreviewPoll('${esc(p.id)}')">Preview as members see it</button>`:''}</article>`}
function ptPreviewPoll(id){const p=polls.find(x=>x.id===id);if(!p)return;ptSheet('Preview: how members see it',p.title,`<div class="pt-sheet-scroll">${ptCard({...p,status:'open'},{preview:true})}</div>`,'','')}
function vtPollManageView(){
 if(!ptMaker())return '<section class="vt-empty"><h3>Poll set-up is for officers</h3><p>The Administrator, CFO, Secretary and Investment Officer can set up polls.</p></section>';
 if(!ptForm)ptForm=ptBlank();
 const all=polls.filter(p=>me.role!=='cio'||p.type==='investment').sort((a,b)=>ptMs(b.createdAt)-ptMs(a.createdAt)),g=s=>all.filter(p=>p.status===s),m=ptMsg;ptMsg='';
 const note=m?(m[0]==='!'?`<div class="vt-lock" role="alert"><span>!</span><div><b>${esc(m.slice(1))}</b></div></div>`:`<div class="vt-checked" role="status">${esc(m)}</div>`):'';
 const sec=(t,l)=>l.length?`<h3 class="pt-h">${t} (${l.length})</h3>`+l.map(ptManageCard).join(''):'';
 return note+ptBuilder()+sec('Drafts',g('draft'))+sec('Open polls',g('open'))+sec('Closed polls',g('closed'))+(all.length?'':'<section class="vt-empty"><h3>No polls yet</h3><p>Polls you create appear here, so you can release, track and close them.</p></section>')}
/* menu entry for officers ("Polls & elections"): opens the hub on the set-up tab */
function pollsEntry(){vtView='pollmanage';return vting()}
