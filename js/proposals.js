/* BUSINESS PROPOSALS (member side): Community > Business Proposal.
   A short four-step form based on a simplified Business Model Canvas. Saved to the businessProposals collection;
   the Investment Officer reads each one on the "Member proposals" page (js/cio.js). Loaded after js/community.js. */
let bz={step:0,d:{},msg:'',busy:false,done:false};
const BZ_STATUS={submitted:['Received','is-new'],'under-review':['Under review','is-rev'],shortlisted:['Shortlisted','is-ok'],declined:['Not taken forward','is-no'],'moved-to-pipeline':['In investment pipeline','is-ok']};
const BZ_STAGE=[['idea','Just an idea','Not started yet'],['prototype','Testing it','Early trial or prototype'],['operating','Already running','Has customers or income']];
const BZ_SECTORS=['Agriculture & agribusiness','Real estate & construction','Retail & trade','Manufacturing','Technology & digital','Transport & logistics','Education & training','Health & wellness','Hospitality & tourism','Financial services','Energy & environment','Other'];
/* Business Model Canvas blocks: [key, type, term, placeholder, max, required, number, plain-language meaning, example]. Number 0 = starting point (not a canvas block). */
const BZ_CV_SHORT={customers:'Customers',value:'Value',channels:'Channels',relationships:'Relationships',revenue:'Revenue',resources:'Resources',activities:'Activities',partnerships:'Partners',costs:'Costs'};
const BZ_CV_ORDER=['customers','value','channels','relationships','revenue','resources','activities','partnerships','costs'];
const BZ_STEPS=[
 {t:'Your idea',s:'Tell us what you have in mind.',f:[
  ['title','text','Business name or working title','e.g. Fresh Greens Greenhouse Farm',120,1],
  ['summary','area','Describe it in one or two sentences','What will the business do?',240,1],
  ['sector','select','Sector'],['stage','stage','Where is it today?']]},
 {t:'Who you serve',k:'Business Model Canvas · Part 1 of 3',intro:'The Business Model Canvas is a simple one-page way to describe how a business works. You will answer its nine building blocks over three short steps. Plain, short answers are enough, and you can leave optional blocks empty if you are not sure yet.',s:'Your customers, the problem they face and what you offer them.',f:[
  ['customers','canvas','Customer Segments','Write your answer here…',700,1,1,'The different groups of people or organisations you will serve. Be specific: “households in Kampala” is clearer than “everyone”.','Small restaurants in Mukono that buy vegetables every week.'],
  ['problem','canvas','The problem they face','Write your answer here…',700,1,0,'Start here: what is difficult, costly or missing for these customers today? A clear problem makes a strong business.','Restaurants struggle to find fresh vegetables all year round.'],
  ['value','canvas','Value Propositions','Write your answer here…',700,1,2,'What you offer that solves the problem or meets the need, and why customers would choose you over what they use now.','Fresh, pesticide-free vegetables delivered twice a week at a fair price.']]},
 {t:'Reaching & earning',k:'Business Model Canvas · Part 2 of 3',s:'How you reach customers, keep them and earn money.',f:[
  ['channels','canvas','Channels','Write your answer here…',700,0,3,'How customers will find out about you, buy from you and receive what you offer: a shop, WhatsApp, agents, markets or online.','WhatsApp orders, delivery by motorbike, a weekly market stall.'],
  ['relationships','canvas','Customer Relationships','Write your answer here…',700,0,4,'The kind of relationship you will build with customers: personal service, self-service, a loyal community or regular contracts.','A weekly call to each restaurant and a standing monthly order.'],
  ['revenue','canvas','Revenue Streams','Write your answer here…',700,1,5,'How the business earns money: what customers pay for, how they pay (sales, subscriptions, fees, rent) and roughly how much.','Vegetable sales at about UGX 5,000 per kilo, plus a small delivery fee.']]},
 {t:'Running the business',k:'Business Model Canvas · Part 3 of 3',s:'What you need, what you will do and what it will cost.',f:[
  ['resources','canvas','Key Resources','Write your answer here…',700,0,6,'The most important things you need to make the business work: people, money, equipment, land, technology or know-how.','Half an acre of land, a greenhouse, two workers and a water pump.'],
  ['activities','canvas','Key Activities','Write your answer here…',700,0,7,'The most important things you must do, day to day, to deliver your offer: producing, buying, selling, delivering or marketing.','Growing and harvesting, packing, delivering and collecting payments.'],
  ['partnerships','canvas','Key Partnerships','Write your answer here…',700,0,8,'The suppliers, partners or advisers you rely on, and what each one provides.','A seed supplier, a transporter and an agricultural extension officer.'],
  ['costs','canvas','Cost Structure','Write your answer here…',700,0,9,'The main costs of running the business: rent, stock, wages, transport, equipment and licences. Add one-off and monthly costs if you can.','Seeds and fertiliser, wages, fuel for deliveries, monthly water and repairs.']]},
 {t:'Funding',s:'What you are asking Ezervest to consider.',f:[
  ['funding','number','Amount you are seeking (UGX)','0',0,0],
  ['fundingUse','area','What would the money be used for?','Equipment, stock, land, working capital... (optional)',700,0],
  ['contribution','area','What will you contribute yourself?','Your time, skills, savings or assets (optional)',700,0]]}];
const bzDoneCount=()=>BZ_CV_ORDER.filter(k=>String(bz.d[k]||'').trim()).length;
function bzCv(k,el){bz.d[k]=el.value;const c=document.getElementById('bzn_'+k);if(c)c.textContent=el.value.length;const m=document.getElementById('bzm_'+k);if(m)m.classList.toggle('on',!!el.value.trim());const t=document.getElementById('bzmc');if(t)t.textContent=bzDoneCount()}
function bzMap(cur){
 return `<div class="bz-map" role="group" aria-label="Business Model Canvas progress"><div class="bz-map-h"><b>Your canvas</b><span><em id="bzmc">${bzDoneCount()}</em> of 9 blocks started</span></div><ol class="bz-map-g">${BZ_CV_ORDER.map((k,i)=>`<li id="bzm_${k}" class="${String(bz.d[k]||'').trim()?'on':''}${cur.includes(k)?' now':''}"><b>${i+1}</b><span>${BZ_CV_SHORT[k]}</span></li>`).join('')}</ol></div>`}
function bzCanvasField(f){
 const [k,,label,ph,max,req,num,mean,ex]=f,v=bz.d[k]||'';
 return `<div class="bz-cv${num===0?' is-start':''}"><label class="bz-cvh" for="bzf_${k}"><span class="bz-cvn" aria-hidden="true">${num||'★'}</span><span class="bz-cvt"><b>${label}</b><em class="${req?'req':''}">${req?'Required':'Optional'}</em></span></label><p class="bz-cvm">${mean}</p><textarea id="bzf_${k}" rows="4" maxlength="${max}" placeholder="${esc(ph)}" oninput="bzCv('${k}',this)">${esc(v)}</textarea><div class="bz-cvf"><span class="bz-cve"><b>Example:</b> ${ex}</span><span class="bz-cnt"><span id="bzn_${k}">${v.length}</span>/${max}</span></div></div>`}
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
  ['sector','channels','relationships','costs','resources','activities','partnerships','fundingUse','contribution'].forEach(k=>{if(t(k))doc[k]=t(k).slice(0,k==='sector'?60:700)});
  const amt=Math.max(0,Math.round(Number(d.funding)||0));if(amt>0)doc.funding=amt;
  await db.collection('businessProposals').add(doc);
  await refresh();bz={step:0,d:{},msg:'',busy:false,done:true};
 }catch(e){bz.busy=false;bz.msg='Could not submit your proposal: '+(e&&e.message||e);}
 render();jumpTop()}
const bzDate=p=>p.createdAt&&p.createdAt.toDate?p.createdAt.toDate().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'Just now';
function bzField(f){
 const [k,type,label,ph,max]=f,v=bz.d[k]||'',req=f[5]?'':' <i>optional</i>';
 if(type==='canvas')return bzCanvasField(f);
 if(type==='select')return `<label class="bz-l">${label}<select onchange="bzIn('${k}',this.value)"><option value="">Choose a sector</option>${BZ_SECTORS.map(x=>`<option${v===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
 if(type==='stage')return `<div class="bz-l">${label}<div class="bz-stages" role="group" aria-label="${label}">${BZ_STAGE.map(x=>`<button type="button" class="bz-stage${(bz.d.stage||'idea')===x[0]?' on':''}" aria-pressed="${(bz.d.stage||'idea')===x[0]}" onclick="bzPick('stage','${x[0]}')"><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div></div>`;
 if(type==='number')return `<label class="bz-l">${label}${req}<input type="number" inputmode="numeric" min="0" step="1000" value="${esc(v)}" placeholder="${ph}" oninput="bzIn('${k}',this.value)"></label>`;
 if(type==='text')return `<label class="bz-l">${label}<input maxlength="${max}" value="${esc(v)}" placeholder="${esc(ph)}" oninput="bzIn('${k}',this.value)"></label>`;
 return `<label class="bz-l">${label}${f[5]?'':req}<textarea rows="3" maxlength="${max}" placeholder="${esc(ph)}" oninput="bzIn('${k}',this.value)">${esc(v)}</textarea></label>`}
function bzReview(){
 const d=bz.d,row=(a,b)=>String(b||'').trim()?`<div class="bz-r"><span>${a}</span><p>${esc(b)}</p></div>`:'';
 return row('Business',d.title)+row('In short',d.summary)+row('Sector',d.sector)+row('Stage',(BZ_STAGE.find(x=>x[0]===(d.stage||'idea'))||[])[1])+row('Customer Segments',d.customers)+row('The problem they face',d.problem)+row('Value Propositions',d.value)+row('Channels',d.channels)+row('Customer Relationships',d.relationships)+row('Revenue Streams',d.revenue)+row('Key Resources',d.resources)+row('Key Activities',d.activities)+row('Key Partnerships',d.partnerships)+row('Cost Structure',d.costs)+row('Amount sought',Number(d.funding)>0?NF(Number(d.funding)):'')+row('Use of funds',d.fundingUse)+row('Your contribution',d.contribution)}
function bzMine(){
 const mine=bizProps.filter(p=>p.uid===U.uid);if(!mine.length)return '';
 return `<h3 class="cx-sec">Your proposals</h3><div class="cx-card bz-mine">${mine.map(p=>{const s=BZ_STATUS[p.status||'submitted']||BZ_STATUS.submitted;return `<div class="bz-m"><div><b>${esc(p.title)}</b><small>Sent ${bzDate(p)}${p.funding?' · '+NF(p.funding):''}</small>${p.officerNote?`<p class="bz-note"><i>Investment Officer:</i> ${esc(p.officerNote)}</p>`:''}</div><span class="bz-chip ${s[1]}">${s[0]}</span></div>`}).join('')}</div>`}
function cmBiz(D){
 const head=`<div class="cm-head t bz-head"><span>BUSINESS PROPOSAL</span><b>Bring a business idea to Ezervest</b><small>Describe your idea and complete the nine blocks of the Business Model Canvas. The Investment Officer will review it.</small></div>`;
 if(!cmCanSocial())return head+'<p class="vc-empty">Your role does not submit business proposals.</p>';
 if(bz.done)return head+`<div class="cx-card bz-done"><div class="bz-tick" aria-hidden="true">✓</div><h3>Proposal sent</h3><p>Thank you. The Investment Officer has received your idea and will review it. You can follow its status below.</p><button type="button" class="vc-btn p" onclick="bzNew()">Propose another idea</button></div>`+bzMine();
 const n=BZ_STEPS.length,st=BZ_STEPS[bz.step],last=bz.step===n-1;
 const dots=`<div class="bz-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${bz.step+1}" aria-label="Step ${bz.step+1} of ${n}">${BZ_STEPS.map((x,i)=>`<i class="${i<bz.step?'done':i===bz.step?'now':''}"></i>`).join('')}</div>`;
 const msg=bz.msg?`<div class="bz-msg" role="alert">${esc(bz.msg)}</div>`:'';
 return head+`<section class="cx-card bz-card">${dots}<p class="bz-step">Step ${bz.step+1} of ${n}</p>${st.k?`<span class="bz-kick">${st.k}</span>`:''}<h3>${st.t}</h3><p class="bz-sub">${st.s}</p>${st.k?`${st.intro?`<div class="bz-intro"><b>What is the Business Model Canvas?</b><p>${st.intro}</p></div>`:''}${bzMap(st.f.map(x=>x[0]))}`:''}<div class="bz-form${st.k?' bz-form-cv':''}">${st.f.map(bzField).join('')}</div>${last?`<div class="bz-review"><h4>Review before sending</h4>${bzReview()}</div>`:''}${msg}<div class="bz-actions">${bz.step>0?'<button type="button" class="vc-btn ghost" onclick="bzPrev()">Back</button>':'<span></span>'}${last?`<button type="button" class="vc-btn p" onclick="bzSubmit()"${bz.busy?' disabled':''}>${bz.busy?'Sending…':'Submit proposal'}</button>`:'<button type="button" class="vc-btn p" onclick="bzNext()">Next</button>'}</div></section>`+bzMine();
}
