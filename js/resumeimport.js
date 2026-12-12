/* Import an existing PDF resume: read it on the member's own device, sort it into sections,
   and open the resume form for checking. Nothing is saved until the member taps Save. */
const RIMP_LIB='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdDraft=null,pdImportNote='';
const rimpStyle=new Map(); /* line text -> font and size, used to spot headings we don't know by name */

/* ---- 1. PDF -> lines of text in reading order (\t marks a wide gap) ---- */
function rimpRows(items){
 const rows=[];
 items.slice().sort((a,b)=>b.y-a.y||a.x-b.x).forEach(it=>{const row=rows[rows.length-1];if(row&&Math.abs(row.y-it.y)<=Math.max(2,it.h*0.4))row.items.push(it);else rows.push({y:it.y,items:[it]})});
 return rows.map(r=>{let s='',end=null;const f=r.items[0],style=(f.font||'')+'|'+Math.round(f.h*2);r.items.sort((a,b)=>a.x-b.x).forEach(it=>{if(end!==null){const g=it.x-end;s+=g>Math.max(18,it.h*1.8)?'\t':(g>it.h*0.18&&!/\s$/.test(s)&&!/^\s/.test(it.str)?' ':'')}s+=it.str;end=it.x+it.w});s=s.replace(/ {2,}/g,' ').trim();rimpStyle.set(s,style);return s}).filter(Boolean);
}
function rimpPage(items,width){
 const total=items.reduce((n,i)=>n+i.str.length,0);let best=null;
 for(let x=width*0.25;x<=width*0.72;x+=4){
  const L=[],R=[],C=[];items.forEach(i=>(i.x+i.w<=x?L:i.x>=x?R:C).push(i));
  const len=a=>a.reduce((n,i)=>n+i.str.length,0);
  if(len(L)<total*0.15||len(R)<total*0.2||C.length>items.length*0.08)continue;
  /* a real second column has many lines starting at the same left edge (right-aligned dates do not) */
  const edges={};R.forEach(i=>{const k=Math.round(i.x/4);edges[k]=(edges[k]||0)+1});
  if(Math.max(...Object.values(edges))<Math.max(5,R.length*0.3))continue;
  if(!best||C.length<best.C.length)best={L,R,C};
 }
 if(!best)return rimpRows(items);
 /* a name banner above either column comes first */
 const max=v=>Math.max(...v.map(i=>i.y)),cut=Math.min(max(best.L),max(best.R))+4,low=Math.max(0,...best.L.concat(best.R).map(i=>i.y));
 const top=best.L.concat(best.R,best.C).filter(i=>i.y>cut||(best.C.includes(i)&&i.y>=low-60)),rest=best.C.filter(i=>!top.includes(i));
 best.L=best.L.filter(i=>!top.includes(i));best.R=best.R.filter(i=>!top.includes(i));
 const narrowLeft=best.L.reduce((n,i)=>n+i.str.length,0)<best.R.reduce((n,i)=>n+i.str.length,0);
 const a=rimpRows(best.L),b=rimpRows(best.R.concat(rest));
 return rimpRows(top).concat(narrowLeft?b.concat(a):a.concat(b));
}

/* ---- 2. lines -> resume fields ---- */
const RIMP_HEADS=[
 ['summary',/^(professional |career |personal |executive )?(summary|profile|objective|statement)$|^about( me)?$/],
 ['experience',/^((work|professional|employment|relevant|career|working) )?(experience|history)$|^employment$|^work experience and internships$|^internships?$|^volunteer(ing)?( experience)?$/],
 ['education',/^(education|academic)( (background|history|qualifications?|and training))?$|^qualifications?$|^academics$/],
 ['certifications',/^(certifications?|certificates?|training|courses|professional (qualifications|development|training|certifications?)|licen[cs]es)( (and|&) (training|courses|certifications?|licen[cs]es|workshops))?$|^trainings?( (and|&) workshops)?$/],
 ['languages',/^(languages?( (spoken|known|proficiency|skills))?|language (skills|proficiency))$/],
 ['skills',/^((key|core|technical|professional|computer|soft) )?(skills|competenc(ies|es)|strengths)( (and|&) (abilities|competencies|languages))?$/],
 ['referees',/^(referees?|references?)$/],
 ['contact',/^(contact( (details|information|me))?|personal (details|information|data)|bio ?data)$/],
 ['other',/^(hobbies|interests|hobbies (and|&) interests|projects|awards|achievements|publications|memberships?|affiliations|declaration|leadership( experience)?|activities)( (and|&) \w+)?$/]];
const RIMP_EMAIL=/[\w.+-]+@[\w-]+(\.[\w-]+)+/,RIMP_PHONE=/(\+?\(?\d[\d ()\-.]{7,}\d)/,RIMP_LINK=/(https?:\/\/\S+|www\.\S+|linkedin\.com\/\S+|github\.com\/\S+)/i;
const RIMP_MON='(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,? *|\\d{1,2}[\\/.])?';
const RIMP_DATE=new RegExp('\\(?\\b'+RIMP_MON+'(?:19|20)\\d\\d(?:\\s*(?:-|–|—|to|until)\\s*(?:'+RIMP_MON+'(?:19|20)\\d\\d|present|current|date|now|today|to date))?\\b\\)?','i');
const RIMP_BULLET=/^\s*([•●▪◦‣∙·*o»➢✓\uf0b7\uf0a7-]|\d{1,2}\.)\s+/;
const rimpCut=(s,n)=>String(s||'').trim().slice(0,n);
const rimpClean=l=>l.replace(RIMP_BULLET,'').replace(/\t/g,' ').trim();
function rimpHeading(line){
 let s=line.replace(/\t/g,' ').trim();if(s.length>60)return null;
 if(/^(\S ){3,}\S/.test(s))s=s.replace(/ {2,}/g,'|').replace(/ /g,'').replace(/\|/g,' ');
 s=s.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g,'').replace(/\s+/g,' ');
 const h=RIMP_HEADS.find(h=>h[1].test(s)||(h[0]!=='other'&&h[1].test(s.replace(/ /g,''))));return h?{key:h[0],title:s}:null;
}
/* join lines that the PDF wrapped */
function rimpJoin(lines){const out=[];lines.forEach(l=>{const prev=out[out.length-1];if(prev&&!RIMP_BULLET.test(l)&&(/^[a-z(]/.test(l)||/(,| and| of| the| to| with| for| in)$/i.test(prev)))out[out.length-1]=prev+' '+l;else out.push(l)});return out}

/* work and education entries, anchored on their date ranges */
function rimpEntries(lines){
 const dated=[];lines.forEach((l,i)=>{const m=l.match(RIMP_DATE);if(m&&!RIMP_BULLET.test(l)&&l.length<120)dated.push({i,m:m[0]})});
 const short=i=>i>=0&&i<lines.length&&!RIMP_BULLET.test(lines[i])&&!RIMP_DATE.test(lines[i])&&lines[i].length<=80&&!/[.;,:]$/.test(lines[i])&&/^[A-Z0-9(]/.test(lines[i]);
 const split=s=>s.split(/\t|\s+[|•·—–-]\s+|\s+at\s+|\s*\|\s*/).map(x=>x.replace(/^[\s,()|–—-]+|[\s,(|–—-]+$/g,'')).filter(Boolean);
 let floor=0;const found=dated.map(d=>{
  const rest=split(lines[d.i].replace(d.m,'\t'));let parts=rest.slice(),start=d.i,end=d.i+1;
  if(!rest.length){while(start-1>=floor&&d.i-start<2&&short(start-1))start--;parts=lines.slice(start,d.i).flatMap(split);
   while(parts.length<2&&end<d.i+3&&short(end)&&!(parts.length&&RIMP_DATE.test(lines[end+1]||'')))parts.push(...split(lines[end++]))}
  else if(rest.length<2){if(short(end)&&!RIMP_DATE.test(lines[end+1]||''))parts.push(...split(lines[end++]));else if(start-1>=floor&&short(start-1)){start--;parts=split(lines[start]).concat(rest)}}
  floor=end;return{start,end,parts,period:d.m.replace(/[()]/g,'').trim()};
 });
 if(found.length&&found[0].start>0)found[0].lead=lines.slice(0,found[0].start);
 return found.map((e,k)=>Object.assign(e,{body:(e.lead||[]).concat(lines.slice(e.end,k+1<found.length?found[k+1].start:lines.length))}));
}
function rimpExperience(lines){
 let e=rimpEntries(lines);
 if(!e.length&&lines.length)e=[{parts:[rimpClean(lines[0])],period:'',body:lines.slice(1)}];
 return e.map(x=>({title:rimpCut(x.parts[0],100),org:rimpCut(x.parts.slice(1).join(', '),100),period:rimpCut(x.period,40),details:rimpCut(rimpJoin(x.body).map(rimpClean).filter(Boolean).join('\n'),1500)})).filter(x=>x.title||x.org).slice(0,15);
}
function rimpEducation(lines){
 const school=/universit|school|college|institute|academy|polytechnic|seminary/i;
 let e=rimpEntries(lines);
 if(!e.length){e=[];const l=lines.map(rimpClean);for(let i=0;i<l.length;i+=2)e.push({parts:l.slice(i,i+2),period:'',body:[]})}
 return e.map(x=>{const p=x.parts.concat(x.body.map(rimpClean).filter(s=>s.length<=80)),s=p.find(v=>school.test(v))||'',q=p.find(v=>v!==s)||'';return{school:rimpCut(s,120),qualification:rimpCut(q,120),period:rimpCut(x.period,40)}}).filter(x=>x.school||x.qualification).slice(0,10);
}
function rimpReferees(lines){
 const left=[],right=[];lines.forEach(l=>{const p=l.split('\t');left.push(p[0]);if(p[1])right.push(p.slice(1).join(' '))});
 const out=[];let c=null;
 left.concat([''],right).forEach(raw=>{
  const l=rimpClean(raw);if(!l){c=null;return}if(/available (up)?on request/i.test(l))return;
  const email=(l.match(RIMP_EMAIL)||[''])[0],phone=((l.replace(email,'').match(RIMP_PHONE))||[''])[0];
  const text=l.replace(email,'').replace(phone,'').replace(/\b(tel(ephone)?|phone|mobile|contact|cell|e-?mail|name)\b\s*[:.]?/ig,'').replace(/^[\s|,:–—-]+|[\s|,:–—/-]+$/g,'');
  const person=/^((mr|mrs|ms|dr|prof|eng|rev|hon)\.? )?[A-Z][\w'’.-]+( [A-Z][\w'’.-]+){1,3}$/i.test(text)&&!/manager|director|officer|lecturer|university|ltd|limited|company|head|bank|school|accountant|engineer/i.test(text);
  if(!c||(person&&c.name&&(c.phone||c.email))){if(!text)return;c={name:rimpCut(text,100),occupation:'',phone:'',email:''};out.push(c)}
  else if(text)c.occupation=rimpCut([c.occupation,text].filter(Boolean).join(', '),100);
  if(email&&!c.email)c.email=rimpCut(email,120);if(phone&&!c.phone)c.phone=rimpCut(phone,40);
 });
 return out.slice(0,5);
}
/* headings written the same way as the known ones are sections of the member's own */
function rimpOwnHeads(raw){
 const known=raw.filter(rimpHeading),styles=new Set(known.map(l=>rimpStyle.get(l)).filter(Boolean)),caps=s=>s===s.toUpperCase(),allCaps=known.length&&known.every(caps);
 const count={};raw.forEach(l=>{const k=rimpStyle.get(l);count[k]=(count[k]||0)+1});const body=Object.keys(count).sort((a,b)=>count[b]-count[a])[0];
 let started=false;const own=new Set();
 raw.forEach((l,i)=>{if(rimpHeading(l)){started=true;return}
  if(!started||l.length<4||l.length>45||l.split(/\s+/).length>5||/[\d@\t:,.;|]/.test(l)||RIMP_BULLET.test(l)||!/^[A-Z]/.test(l))return;
  const st=rimpStyle.get(l),like=allCaps?caps(l)&&(!st||styles.has(st)):st!==body&&styles.has(st);
  if(like&&!raw.slice(i+1,i+4).some(n=>RIMP_DATE.test(n)))own.add(i)});
 return own;
}
const rimpTitle=s=>s.toLowerCase().replace(/(^|[\s/(-])([a-z])/g,(m,a,b)=>a+b.toUpperCase()).replace(/ (And|Of|The|In|For) /g,m=>m.toLowerCase());
/* Languages section -> [{name, level}]. Reads "English (Fluent)", "English - native", "Swahili: basic" or a bare name. */
function rimpLanguages(lines){
 const lv=t=>{t=(t||'').toLowerCase();return /native|mother|first language|bilingual/.test(t)?'Native':/fluent|excellent|advanced|proficient|c[12]\b/.test(t)?'Fluent':/professional|working|good|upper|b2/.test(t)?'Professional':/conversation|intermediate|fair|b1/.test(t)?'Conversational':/basic|beginner|elementary|limited|a[12]\b/.test(t)?'Basic':''};
 const out=[];rimpJoin(lines).map(rimpClean).filter(Boolean).forEach(l=>l.split(/[,;\u2022]|\s{2,}/).forEach(p=>{p=p.trim();if(!p)return;
  const m=p.match(/^([A-Za-z][A-Za-z .'-]{1,38}?)\s*(?:[(:\u2013\u2014-]\s*(.+?)\)?)?$/);if(!m)return;
  const name=m[1].trim();if(name.split(/\s+/).length>3||out.some(x=>x.name.toLowerCase()===name.toLowerCase()))return;
  out.push({name,level:lv(m[2])||'Conversational'})}));
 return out.slice(0,15);
}
function rimpParse(raw){
 const sec={head:[]},skipped=[],extra=[],own=rimpOwnHeads(raw);let cur='head',box=null;
 raw.forEach((line,i)=>{if(/(^|\|\s*)page \d+( of \d+)?$/i.test(line))return;const h=rimpHeading(line);
  if(own.has(i)||(h&&h.key==='other')){box={title:rimpCut(rimpTitle(h?h.title:line.trim()),60),lines:[]};extra.push(box)}
  else if(h){box=null;cur=h.key;sec[cur]=sec[cur]||[];}
  else(box?box.lines:sec[cur]).push(line)});
 const top=sec.head.concat(sec.contact||[]),all=top.join('\n'),r={};
 const email=(all.match(RIMP_EMAIL)||[''])[0];
 const phone=((all.replace(email,'').match(RIMP_PHONE))||[''])[0];if(phone)r.phone=rimpCut(phone,40);
 const links=all.match(new RegExp(RIMP_LINK.source,'ig'));if(links)r.links=rimpCut(links.join(' '),400);
 const bits=top.flatMap(l=>l.split(/\t|\s*[|•·●♦]\s*/)).map(s=>s.trim()).filter(Boolean);
 const contactish=s=>RIMP_EMAIL.test(s)||RIMP_PHONE.test(s)||RIMP_LINK.test(s)||/^(tel|phone|mobile|e-?mail|dob|date of birth|nationality|gender|marital|religion|curriculum vitae|resume|c\.?v\.?)\b/i.test(s);
 const loc=bits.find(s=>/^(address|location|residence)\s*:/i.test(s))||bits.find(s=>!contactish(s)&&s.length<60&&/^[A-Z][\w .'-]+,\s*[A-Z][\w .'-]+$/.test(s));
 if(loc)r.location=rimpCut(loc.replace(/^(address|location|residence)\s*:\s*/i,''),120);
 const prose=sec.head.slice(1).filter(l=>!contactish(l)&&l!==loc&&l.length>60);
 const hl=sec.head.slice(1,4).find(l=>!contactish(l)&&!l.includes(loc||'\0')&&l.length>3&&l.length<=120&&!prose.includes(l));
 if(hl)r.headline=rimpCut(hl.replace(/\t/g,' '),120);
 const summary=sec.summary&&sec.summary.length?sec.summary:prose;
 if(summary.length)r.summary=rimpCut(summary.map(rimpClean).join(' '),1500);
 const ex=rimpExperience(sec.experience||[]),ed=rimpEducation(sec.education||[]),rf=rimpReferees(sec.referees||[]);
 if(ex.length)r.experience=ex;if(ed.length)r.education=ed;if(rf.length)r.referees=rf;
 const list=(k,n)=>{const v=rimpJoin(sec[k]||[]).map(rimpClean).filter(Boolean).join('\n');if(v)r[k]=rimpCut(v,n)};
 list('certifications',800);list('skills',800);
 const lg=rimpLanguages(sec.languages||[]);if(lg.length)r.languages=lg;
 const more=extra.map(x=>({title:x.title,text:rimpCut(rimpJoin(x.lines).map(rimpClean).filter(Boolean).join('\n'),2000)})).filter(x=>x.text);
 if(more.length)r.extra=more.slice(0,8);more.slice(8).forEach(x=>skipped.push(x.title));
 return{resume:r,skipped};
}

/* ---- 3. the upload button ---- */
function rimpLoadLib(){return window.pdfjsLib?Promise.resolve():new Promise((ok,fail)=>{const s=document.createElement('script');s.src=RIMP_LIB+'pdf.min.js';s.onload=ok;s.onerror=()=>{s.remove();fail(new Error('Connect to the internet and try again.'))};document.head.appendChild(s)})}
async function rimpReadPdf(file){
 await rimpLoadLib();pdfjsLib.GlobalWorkerOptions.workerSrc=RIMP_LIB+'pdf.worker.min.js';
 const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise,lines=[];
 for(let n=1;n<=Math.min(doc.numPages,8);n++){const page=await doc.getPage(n),tc=await page.getTextContent();
  lines.push(...rimpPage(tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||i.height||10,font:i.fontName})),page.getViewport({scale:1}).width))}
 return lines;
}
async function pdImportResume(input){
 const file=input.files&&input.files[0];input.value='';if(!file)return;
 const msg=t=>{const m=document.getElementById('pdimp');if(m){m.className='msg';m.textContent=t}},uid=U.uid;
 if(file.size>8*1024*1024)return msg('That file is larger than 8 MB. Choose a smaller PDF.');
 try{msg('Your Digital Twin is reading your resume…');rimpStyle.clear();
  const lines=await rimpReadPdf(file);
  if(lines.join('').length<80)return msg('No text found. This PDF looks like a scan or photo. Upload one exported from Word, Google Docs or a CV builder.');
  const found=rimpParse(lines),keys=Object.keys(found.resume);
  if(!keys.length)return msg('Could not recognise any resume sections in this PDF. You can fill in the form instead.');
  if(!U||U.uid!==uid||!pd)return;
  pdDraft=Object.assign({},pd.resume||{},found.resume);pdEdit=true;
  pdImportNote='Your resume has been sorted into the sections below. Check each one, correct anything out of place, then tap Save resume.'+(found.skipped.length?' Not imported: '+found.skipped.join(', ')+'.':'');
  render();jumpTop();
 }catch(e){msg('Could not read that PDF: '+(e&&e.name==='PasswordException'?'it is password protected.':(e&&e.message)||e))}
}
function pdImportCard(){return `<section class="ac-card"><h4 class="pd-h4">Already have a resume?</h4><p class="ac-muted">Upload it as a PDF and your Digital Twin will sort it into sections for you to check.</p><label class="mv-btn" style="display:inline-block;cursor:pointer">Upload PDF resume<input type="file" accept="application/pdf,.pdf" hidden onchange="pdImportResume(this)"></label><div id="pdimp" class="msg" role="status"></div></section>`}
