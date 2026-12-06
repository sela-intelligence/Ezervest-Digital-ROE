/* BUSINESS PROPOSALS (member side): Community > Business Proposal.
   A short four-step form based on a simplified Business Model Canvas. Saved to the businessProposals collection;
   the Investment Officer reads each one on the "Member proposals" page (js/cio.js). Loaded after js/community.js. */
let bz={step:0,d:{},msg:'',busy:false,done:false};
const BZ_STATUS={submitted:['Received','is-new'],'under-review':['Under review','is-rev'],shortlisted:['Shortlisted','is-ok'],declined:['Not taken forward','is-no'],'moved-to-pipeline':['In investment pipeline','is-ok']};
const BZ_STAGE=[['idea','Just an idea','Not started yet'],['prototype','Testing it','Early trial or prototype'],['operating','Already running','Has customers or income']];
const BZ_SECTORS=['Agriculture & agribusiness','Real estate & construction','Retail & trade','Manufacturing','Technology & digital','Transport & logistics','Education & training','Health & wellness','Hospitality & tourism','Financial services','Energy & environment','Other'];
const BZ_STEPS=[
 {t:'Your idea',s:'Tell us what you have in mind.',f:[
  ['title','text','Business name or working title','e.g. Fresh Greens Greenhouse Farm',120,1],
  ['summary','area','Describe it in one or two sentences','What will the business do?',240,1],
  ['sector','select','Sector'],['stage','stage','Where is it today?']]},
 {t:'Customers & value',s:'Who is it for and why will they choose it?',f:[
  ['customers','area','Who are your customers?','Who will buy or use it? Where are they?',700,1],
  ['problem','area','What problem do they have?','What is difficult, costly or missing for them today?',700,1],
  ['value','area','What do you offer them?','Why is your offer better than what they use now?',700,1]]},
 {t:'How it works',s:'How you reach customers and how the money flows.',f:[
  ['channels','area','How will you reach customers?','e.g. shop, WhatsApp, agents, online (optional)',700,0],
  ['revenue','area','How will it earn money?','What will customers pay for, and roughly how much?',700,1],
  ['costs','area','Main costs','Rent, stock, staff, transport... (optional)',700,0],
  ['resources','area','Key people, partners or assets','Who or what do you need to make it work? (optional)',700,0]]},
 {t:'Funding',s:'What you are asking Ezervest to consider.',f:[
  ['funding','number','Amount you are seeking (UGX)','0',0,0],
  ['fundingUse','area','What would the money be used for?','Equipment, stock, land, working capital... (optional)',700,0],
  ['contribution','area','What will you contribute yourself?','Your time, skills, savings or assets (optional)',700,0]]}];
const bzIn=(k,v)=>{bz.d[k]=v};
function bzPick(k,v){bz.d[k]=v;render()}
function bzCheck(i){
 for(const f of BZ_STEPS[i].f){if(f[5]&&!String(bz.d[f[0]]||'').trim())return 'Please fill in: '+f[2].replace(/\?$/,'')+'.'}
 return ''}
function bzNext(){const e=bzCheck(bz.step);if(e){bz.msg=e;render();return}bz.msg='';bz.step++;render();jumpTop()}
function bzPrev(){bz.msg='';if(bz.step>0)bz.step--;render();jumpTop()}
function bzNew(){bz={step:0,d:{},msg:'',busy:false,done:false};render();jumpTop()}
async function bzSubmit(){
 if(bz.busy)return;
 for(let i=0;i<BZ_STEPS.length;i++){const e=bzCheck(i);if(e){bz.step=i;bz.msg=e;render();return}}
 bz.busy=true;bz.msg='';render();
 try{
  const d=bz.d,t=k=>String(d[k]||'').trim(),doc={uid:U.uid,name:me.name,title:t('title').slice(0,120),summary:t('summary').slice(0,240),stage:d.stage||'idea',problem:t('problem').slice(0,700),customers:t('customers').slice(0,700),value:t('value').slice(0,700),revenue:t('revenue').slice(0,700),status:'submitted',createdAt:TS()};
  ['sector','channels','costs','resources','fundingUse','contribution'].forEach(k=>{if(t(k))doc[k]=t(k).slice(0,k==='sector'?60:700)});
  const amt=Math.max(0,Math.round(Number(d.funding)||0));if(amt>0)doc.funding=amt;
  await db.collection('businessProposals').add(doc);
  await refresh();bz={step:0,d:{},msg:'',busy:false,done:true};
 }catch(e){bz.busy=false;bz.msg='Could not submit your proposal: '+(e&&e.message||e);}
 render();jumpTop()}
const bzDate=p=>p.createdAt&&p.createdAt.toDate?p.createdAt.toDate().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Just now';
function bzField(f){
 const [k,type,label,ph,max]=f,v=bz.d[k]||'',req=f[5]?'':' <i>optional</i>';
 if(type==='select')return `<label class="bz-l">${label}<select onchange="bzIn('${k}',this.value)"><option value="">Choose a sector</option>${BZ_SECTORS.map(x=>`<option${v===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
 if(type==='stage')return `<div class="bz-l">${label}<div class="bz-stages" role="group" aria-label="${label}">${BZ_STAGE.map(x=>`<button type="button" class="bz-stage${(bz.d.stage||'idea')===x[0]?' on':''}" aria-pressed="${(bz.d.stage||'idea')===x[0]}" onclick="bzPick('stage','${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div></div>`;
 if(type==='number')return `<label class="bz-l">${label}${req}<input type="number" inputmode="numeric" min="0" step="1000" value="${esc(v)}" placeholder="${ph}" oninput="bzIn('${k}',this.value)"></label>`;
 if(type==='text')return `<label class="bz-l">${label}<input maxlength="${max}" value="${esc(v)}" placeholder="${esc(ph)}" oninput="bzIn('${k}',this.value)"></label>`;
 return `<label class="bz-l">${label}${f[5]?'':req}<textarea rows="3" maxlength="${max}" placeholder="${esc(ph)}" oninput="bzIn('${k}',this.value)">${esc(v)}</textarea></label>`}
function bzReview(){
 const d=bz.d,row=(a,b)=>String(b||'').trim()?`<div class="bz-r"><span>${a}</span><p>${esc(b)}</p></div>`:'';
 return row('Business',d.title)+row('In short',d.summary)+row('Sector',d.sector)+row('Stage',(BZ_STAGE.find(x=>x[0]===(d.stage||'idea'))||[])[1])+row('Customers',d.customers)+row('Problem',d.problem)+row('Offer',d.value)+row('Reaching customers',d.channels)+row('Earning',d.revenue)+row('Costs',d.costs)+row('Key people & assets',d.resources)+row('Amount sought',Number(d.funding)>0?NF(Number(d.funding)):'')+row('Use of funds',d.fundingUse)+row('Your contribution',d.contribution)}
function bzMine(){
 const mine=bizProps.filter(p=>p.uid===U.uid);if(!mine.length)return '';
 return `<h3 class="cx-sec">Your proposals</h3><div class="cx-card bz-mine">${mine.map(p=>{const s=BZ_STATUS[p.status||'submitted']||BZ_STATUS.submitted;return `<div class="bz-m"><div><b>${esc(p.title)}</b><small>Sent ${bzDate(p)}${p.funding?' · '+NF(p.funding):''}</small>${p.officerNote?`<p class="bz-note"><i>Investment Officer:</i> ${esc(p.officerNote)}</p>`:''}</div><span class="bz-chip ${s[1]}">${s[0]}</span></div>`}).join('')}</div>`}
function cmBiz(D){
 const head=`<div class="cm-head t bz-head"><span>BUSINESS PROPOSAL</span><b>Bring a business idea to Ezervest</b><small>Answer a few short questions. The Investment Officer will review your idea.</small></div>`;
 if(!cmCanSocial())return head+'<p class="vc-empty">Your role does not submit business proposals.</p>';
 if(bz.done)return head+`<div class="cx-card bz-done"><div class="bz-tick" aria-hidden="true">✓</div><h3>Proposal sent</h3><p>Thank you. The Investment Officer has received your idea and will review it. You can follow its status below.</p><button type="button" class="vc-btn p" onclick="bzNew()">Propose another idea</button></div>`+bzMine();
 const n=BZ_STEPS.length,st=BZ_STEPS[bz.step],last=bz.step===n-1;
 const dots=`<div class="bz-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${bz.step+1}" aria-label="Step ${bz.step+1} of ${n}">${BZ_STEPS.map((x,i)=>`<i class="${i<bz.step?'done':i===bz.step?'now':''}"></i>`).join('')}</div>`;
 const msg=bz.msg?`<div class="bz-msg" role="alert">${esc(bz.msg)}</div>`:'';
 return head+`<section class="cx-card bz-card">${dots}<p class="bz-step">Step ${bz.step+1} of ${n}</p><h3>${st.t}</h3><p class="bz-sub">${st.s}</p><div class="bz-form">${st.f.map(bzField).join('')}</div>${last?`<div class="bz-review"><h4>Review before sending</h4>${bzReview()}</div>`:''}${msg}<div class="bz-actions">${bz.step>0?'<button type="button" class="vc-btn ghost" onclick="bzPrev()">Back</button>':'<span></span>'}${last?`<button type="button" class="vc-btn p" onclick="bzSubmit()"${bz.busy?' disabled':''}>${bz.busy?'Sending…':'Submit proposal'}</button>`:'<button type="button" class="vc-btn p" onclick="bzNext()">Next</button>'}</div></section>`+bzMine();
}
