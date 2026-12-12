/* Import an existing resume in ANY format (PDF, Word, photo or scan, text...): js/resumeread.js turns the file into lines of text,
   this file sorts the lines into resume sections and opens the resume form for checking. It all runs on the member's own device.
   Nothing is saved until the member taps Save. */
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
 ['summary',/^(professional |career |personal |executive |profile )?(summary|profile|objective|statement|overview)$|^about( me)?$|^career objectives?$|^(a )?brief (profile|introduction)$|^who i am$|^profil(e professionnel)?$|^resume$|^resumen( profesional)?$|^perfil( profesional)?$|^objetivo( profesional)?$|^sobre mim$|^objectif( professionnel)?$/],
 ['experience',/^((work|professional|employment|relevant|career|working) )?(experience|history)$|^employment$|^work experience and internships$|^internships?$|^volunteer(ing)?( experience)?$|^(professional|career|work|employment) (background|record)$|^(work|employment) (and|&) \w+$|^experience professionnelle$|^parcours professionnel$|^experiences? professionnelles?$|^experiencia( laboral| profesional)?$|^experiencia profissional$|^historial (laboral|profesional)$/],
 ['education',/^(education|academic)( (background|history|qualifications?|and training|record))?$|^qualifications?$|^academics$|^education (and|&) (training|qualifications?|certifications?)$|^(educational|academic) (background|qualifications?|profile)$|^formation(s)?( academique| et diplomes)?$|^etudes( et formations?)?$|^diplomes$|^educacion$|^formacion( academica)?$|^estudios$|^formacao( academica)?$|^educacao$/],
 ['certifications',/^(certifications?|certificates?|training|courses|professional (qualifications|development|training|certifications?)|licen[cs]es)( (and|&) (training|courses|certifications?|licen[cs]es|workshops))?$|^trainings?( (and|&) workshops)?$|^(courses|workshops|seminars)( (and|&) \w+)?$|^certificats?$|^certificaciones$|^cursos$/],
 ['languages',/^(languages?( (spoken|known|proficiency|skills))?|language (skills|proficiency))$|^langues?$|^idiomas?$|^sprachen$/],
 ['skills',/^((key|core|technical|professional|computer|soft|relevant|personal|additional|other) )?(skills|competenc(ies|es)|strengths|abilities|proficienc(y|ies))( (and|&) (abilities|competencies|languages|expertise|tools|strengths|attributes))?$|^(areas? of )?expertise$|^technical proficienc(y|ies)$|^tools( (and|&) technologies)?$|^technologies$|^skills? (summary|set)$|^competences$|^competences cles$|^competencias( clave)?$|^habilidades$|^aptitudes$|^habilidades (tecnicas|y competencias)$/],
 ['referees',/^(referees?|references?|professional references?|character references?)$|^references? (available )?on request$|^referencias?$|^references? professionnelles?$|^refer[eê]ncias$/],
 ['contact',/^(contact( (details|information|info|me))?|personal (details|information|data|particulars|profile)|bio ?data|particulars|get in touch)$|^coordonnees$|^datos personales$|^contacto$|^dados pessoais$/],
 ['other',/^(hobbies|interests|hobbies (and|&) interests|projects|awards|achievements|publications|memberships?|affiliations|declaration|leadership( experience)?|activities|key achievements|honou?rs( (and|&) awards)?|community( service| involvement)?|extracurricular( activities)?|volunteer work|centres? d interet|loisirs|intereses|aficiones|interesses)( (and|&) \w+)?$/]];
const RIMP_EMAIL=/[\w.+-]+@[\w-]+(\.[\w-]+)+/,RIMP_PHONE=/(\+?\(?\d[\d ()\-.]{7,}\d)/,RIMP_LINK=/(https?:\/\/\S+|www\.\S+|linkedin\.com\/\S+|github\.com\/\S+)/i;
const RIMP_MON='(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?,? *|\\d{1,2}[\\/.])?';
const RIMP_DATE=new RegExp('\\(?\\b'+RIMP_MON+'(?:19|20)\\d\\d(?:\\s*(?:-|–|—|to|until)\\s*(?:'+RIMP_MON+'(?:19|20)\\d\\d|present|current|date|now|today|to date))?\\b\\)?','i');
const RIMP_BULLET=/^\s*([•●▪◦‣∙·*o»➢✓\uf0b7\uf0a7-]|\d{1,2}\.)\s+/;
const rimpCut=(s,n)=>String(s||'').trim().slice(0,n);
const rimpClean=l=>l.replace(RIMP_BULLET,'').replace(/\t/g,' ').trim();
function rimpHeading(line){
 let s=line.replace(/\t/g,' ').trim();if(s.length>60)return null;
 if(/^(\S ){3,}\S/.test(s))s=s.replace(/ {2,}/g,'|').replace(/ /g,'').replace(/\|/g,' ');
 s=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’]/g,' ').replace(/^[^a-z]+|[^a-z]+$/g,'').replace(/\s+/g,' ');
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
  else if(rest.length<2&&!/^[^,\d]{3,70},\s+\S/.test(rest[0]||'')){if(short(end)&&!RIMP_DATE.test(lines[end+1]||''))parts.push(...split(lines[end++]));else if(start-1>=floor&&short(start-1)){start--;parts=split(lines[start]).concat(rest)}}
  floor=end;return{start,end,parts,period:d.m.replace(/[()]/g,'').trim()};
 });
 if(found.length&&found[0].start>0)found[0].lead=lines.slice(0,found[0].start);
 return found.map((e,k)=>Object.assign(e,{body:(e.lead||[]).concat(lines.slice(e.end,k+1<found.length?found[k+1].start:lines.length))}));
}
function rimpExperience(lines){
 let e=rimpEntries(lines);
 if(!e.length&&lines.length)e=[{parts:[rimpClean(lines[0])],period:'',body:lines.slice(1)}];
 e.forEach(x=>{if(x.parts.length===1){const m=x.parts[0].match(/^(.{3,70}?),\s+(.{3,})$/);if(m&&!/\d/.test(m[1]))x.parts=[m[1],m[2]]}});
 return e.map(x=>({title:rimpCut(x.parts[0],100),org:rimpCut(x.parts.slice(1).join(', '),100),period:rimpCut(x.period,40),details:rimpCut(rimpJoin(x.body).map(rimpClean).filter(Boolean).join('\n'),1500)})).filter(x=>x.title||x.org).slice(0,15);
}
function rimpEducation(lines){
 const school=/universit|school|college|institute|academy|polytechnic|seminary/i;
 let e=rimpEntries(lines);
 if(!e.length){e=[];const l=lines.map(rimpClean);for(let i=0;i<l.length;i+=2)e.push({parts:l.slice(i,i+2),period:'',body:[]})}
 return e.map(x=>{const p=(x.parts.length===1?x.parts[0].split(/,\s+/):x.parts).concat(x.body.map(rimpClean).filter(s=>s.length<=80)),s=p.find(v=>school.test(v))||'',q=p.find(v=>v!==s)||'';return{school:rimpCut(s,120),qualification:rimpCut(q,120),period:rimpCut(x.period,40)}}).filter(x=>x.school||x.qualification).slice(0,10);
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
 raw.forEach((line,i)=>{if(/(^|\|\s*)page \d+( of \d+)?$/i.test(line))return;let h=rimpHeading(line);
  /* a heading written in front of its content on one line, e.g. "Skills: Excel, Word, Budgeting" */
  if(!h){const m=line.match(/^([A-Za-zÀ-ÿ &/']{3,34}?)\s*[:\-–—]\s+(.{2,})$/);const hh=m&&rimpHeading(m[1]);
   if(hh&&hh.key!=='other'&&hh.key!=='contact'&&!own.has(i)){box=null;cur=hh.key;sec[cur]=sec[cur]||[];sec[cur].push(m[2]);return}}
  if(own.has(i)||(h&&h.key==='other')){box={title:rimpCut(rimpTitle(h?h.title:line.trim()),60),lines:[]};extra.push(box)}
  else if(h){box=null;cur=h.key;sec[cur]=sec[cur]||[];}
  else(box?box.lines:sec[cur]).push(line)});
 /* no recognisable headings at all (or experience and education never named): sort the dated entries by what they look like */
 if(!sec.experience&&!sec.education){
  const SCH=/universit|school|college|institute|academy|polytechnic|seminary|bachelor|master|\bb\.?sc\b|\bm\.?sc\b|\bph\.?d\b|\bdiploma\b|\bdegree\b|\bcertificate in\b|high school|secondary|\bsss?\b|\buace\b|\buce\b|a-level|o-level|\bmba\b/i;
  const all0=sec.head.filter((l,k)=>k>0&&!/^(tel|phone|mobile|e-?mail|address|dob|date of birth|nationality|gender|marital|linkedin)\b/i.test(l)&&!RIMP_EMAIL.test(l)),
   first=all0.findIndex(l=>RIMP_DATE.test(l)&&!RIMP_BULLET.test(l)&&l.length<120);
  if(first>=0){
   const hasText=all0[first].replace(RIMP_DATE,'').replace(/[\s\t|,–—()-]/g,'').length>3;let keep=0;
   if(!hasText)while(keep<2&&first-keep-1>=0&&all0[first-keep-1].length<=80&&!RIMP_BULLET.test(all0[first-keep-1])&&!/[.;]$/.test(all0[first-keep-1]))keep++;
   const body=all0.slice(first-keep),ents=rimpEntries(body);
   if(ents.length){const ex=[],ed=[];
    ents.forEach((e,k)=>{const seg=body.slice(k===0?0:e.start,k+1<ents.length?ents[k+1].start:body.length),head=seg.slice(0,3).join(' ');(SCH.test(head)&&!/\b(manager|officer|assistant|engineer|teacher|accountant|director|developer|analyst|supervisor)\b/i.test(seg[0]||'')?ed:ex).push(...seg)});
    if(ex.length)sec.experience=ex;if(ed.length)sec.education=ed;
    const used=new Set(ex.concat(ed));sec.head=sec.head.filter(l=>!used.has(l))}
  }
 }
 const top=sec.head.concat(sec.contact||[]),all=top.join('\n'),r={};
 const wide=raw.slice(0,25).join('\n'),email=(all.match(RIMP_EMAIL)||wide.match(RIMP_EMAIL)||[''])[0];
 const phone=((all.replace(email,'').match(RIMP_PHONE)||wide.replace(email,'').match(RIMP_PHONE))||[''])[0];if(phone)r.phone=rimpCut(phone,40);
 const links=all.match(new RegExp(RIMP_LINK.source,'ig'))||wide.match(new RegExp(RIMP_LINK.source,'ig'));if(links)r.links=rimpCut(Array.from(new Set(links.filter(l=>!RIMP_EMAIL.test(l)))).join(' '),400);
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
async function rimpReadPdf(src){
 await rimpLoadLib();pdfjsLib.GlobalWorkerOptions.workerSrc=RIMP_LIB+'pdf.worker.min.js';
 const data=src&&src.arrayBuffer?await src.arrayBuffer():(src instanceof ArrayBuffer?src.slice(0):src),doc=await pdfjsLib.getDocument({data,isEvalSupported:false}).promise,lines=[];
 for(let n=1;n<=Math.min(doc.numPages,10);n++){const page=await doc.getPage(n),tc=await page.getTextContent();
  lines.push(...rimpPage(tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({str:i.str,x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||i.height||10,font:i.fontName})),page.getViewport({scale:1}).width))}
 return lines;
}
async function pdImportResume(input){
 const file=input.files&&input.files[0];input.value='';if(!file)return;
 const msg=t=>{const m=document.getElementById('pdimp');if(m){m.className='msg';m.textContent=t}},uid=U.uid;
 if(file.size>20*1024*1024)return msg('That file is larger than 20 MB. Choose a smaller file.');
 try{msg('Your Digital Twin is reading your resume…');rimpStyle.clear();
  const lines=await rimpReadAny(file,msg);
  if(lines.join('').length<40)return msg('No readable text was found in that file. Try a clearer picture, or a PDF or Word file.');
  const found=rimpParse(lines),keys=Object.keys(found.resume);
  if(!keys.length)return msg('Could not recognise any resume sections in that file. You can fill in the form instead.');
  if(!U||U.uid!==uid||!pd)return;
  pdDraft=Object.assign({},pd.resume||{},found.resume);pdEdit=true;
  pdImportNote='Your resume has been sorted into the sections below. Check each one, correct anything out of place, then tap Save resume.'+(found.skipped.length?' Not imported: '+found.skipped.join(', ')+'.':'');
  render();jumpTop();
 }catch(e){msg('Could not read that file: '+(e&&e.name==='PasswordException'?'it is password protected.':(e&&e.message)||e))}
}
function pdImportCard(){return `<section class="ac-card"><h4 class="pd-h4">Already have a resume?</h4><p class="ac-muted">Upload it in any format: PDF, Word, a photo or scan, or plain text. Your Digital Twin will sort it into sections for you to check.</p><label class="mv-btn" style="display:inline-block;cursor:pointer">Upload your resume<input type="file" hidden onchange="pdImportResume(this)"></label><div id="pdimp" class="msg" role="status"></div></section>`}
