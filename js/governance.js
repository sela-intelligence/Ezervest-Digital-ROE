/* GOVERNING DOCUMENTS: online reader for every member + amendment editor for the verified administrative email.
   Text lives in Firestore `governingDocs/{key}` (current text) and `governingDocs/{key}/history/{revision}` (immutable record of each amendment).
   Until a document is first amended, the original approved text comes from governance-content.js (EZERVEST_GOV_SEEDS).
   Used by: docs() in member.js (buttons), render() route `govEdit` in core.js, refresh() in core.js (loads govDocs). */

let govDocs={},govEditKey='',govDraft=null,govHist={},govSavedRange=null,govBusy=false,govReadKey='';

/* ---------- helpers ---------- */
const govSeed=k=>((window.EZERVEST_GOV_SEEDS||{})[k]||{}).html||'';
const govDate=t=>t&&t.toDate?t.toDate().toLocaleDateString('en-GB',{timeZone:'Africa/Kampala',day:'numeric',month:'long',year:'numeric'}):'';
const govDocOf=k=>DOCS.find(d=>d[0]===k);
const govRev=k=>Number((govDocs[k]||{}).revision)||0;
/* Version label: the original approved text is DV (1.0); each amendment moves to the next version: 1.1, 1.2, 1.3 ... */
const govVerOf=r=>'1.'+r,govVersion=k=>govRev(k)?govVerOf(govRev(k)):DV;
function govStamp(html,ver){
 const d=document.createElement('div');d.innerHTML=html;
 d.querySelectorAll('.gov-lead').forEach(p=>{const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(/VERSION\s+\d+(\.\d+)*/i.test(n.nodeValue)){n.nodeValue=n.nodeValue.replace(/VERSION\s+\d+(\.\d+)*/i,'VERSION '+ver);break}}});
 return d.innerHTML;
}
const govFallback='<p>The text of this document is not available online. Please open the original PDF.</p>';
const govCurrentHtml=k=>govClean((govDocs[k]&&govDocs[k].html)||govSeed(k)||govFallback);
const govText=h=>String(h||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();

/* ---------- sanitiser (allow-list). Keeps headings, bold/italic/underline, lists, tables, alignment, font family/size/colour and the
   "gov-lead" line style; removes scripts, images, event handlers, Word/Google-Docs junk. Runs on paste, on save AND on every display. ---------- */
const GOV_FONTS={georgia:"Georgia,'Times New Roman',serif",times:"'Times New Roman',Times,serif",arial:'Arial,Helvetica,sans-serif',helvetica:'Arial,Helvetica,sans-serif',verdana:'Verdana,Geneva,sans-serif',tahoma:'Tahoma,Geneva,sans-serif',trebuchet:"'Trebuchet MS',sans-serif",courier:"'Courier New',monospace"};
const GOV_SIZES={1:'12px',2:'14px',3:'16px',4:'18px',5:'22px',6:'26px',7:'32px'};
const GOV_OK=new Set(['H1','H2','H3','H4','P','BR','HR','STRONG','EM','U','S','SUB','SUP','UL','OL','LI','BLOCKQUOTE','TABLE','THEAD','TBODY','TFOOT','TR','TH','TD','A','SPAN']);
const GOV_KILL=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','TITLE','HEAD','NOSCRIPT','SVG','MATH','FORM','INPUT','BUTTON','TEXTAREA','SELECT','OPTION','IMG','PICTURE','VIDEO','AUDIO','CANVAS','TEMPLATE','FRAME','FRAMESET']);
const GOV_BLOCK=new Set(['P','H1','H2','H3','H4','UL','OL','LI','TABLE','BLOCKQUOTE','DIV','HR','CENTER','TR','TD','TH','THEAD','TBODY','TFOOT']);
function govFontFamily(v){const s=String(v||'').toLowerCase();for(const k in GOV_FONTS)if(s.includes(k))return GOV_FONTS[k];return ''}
function govStyle(css){
 const out=[];
 String(css||'').split(';').forEach(p=>{
  const i=p.indexOf(':');if(i<0)return;
  const k=p.slice(0,i).trim().toLowerCase(),v=p.slice(i+1).trim().toLowerCase().replace(/\s*!important$/,'');let m;
  if(k==='text-align'&&/^(left|right|center|justify)$/.test(v))out.push('text-align:'+v);
  else if(k==='font-weight'&&/^(normal|bold|bolder|lighter|[1-9]00)$/.test(v))out.push('font-weight:'+v);
  else if(k==='font-style'&&/^(normal|italic|oblique)$/.test(v))out.push('font-style:'+(v==='oblique'?'italic':v));
  else if((k==='text-decoration'||k==='text-decoration-line')&&/^(none|underline|line-through|underline line-through|line-through underline)$/.test(v))out.push('text-decoration:'+v);
  else if(k==='font-size'){
   if((m=v.match(/^(\d+(?:\.\d+)?)(px|pt)$/))&&+m[1]>=(m[2]==='px'?10:8)&&+m[1]<=(m[2]==='px'?48:36))out.push('font-size:'+v);
   else if((m=v.match(/^(\d+(?:\.\d+)?)(em|rem)$/))&&+m[1]>=.6&&+m[1]<=3)out.push('font-size:'+v);
   else if(/^(x-small|small|medium|large|x-large|xx-large)$/.test(v))out.push('font-size:'+v);
  }
  else if(k==='font-family'){const f=govFontFamily(v);if(f)out.push('font-family:'+f)}
  else if(k==='color'&&(/^#[0-9a-f]{3,8}$/.test(v)||/^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/.test(v)))out.push('color:'+v);
 });
 return out.join(';');
}
function govClean(html){
 const doc=new DOMParser().parseFromString('<body>'+String(html||'')+'</body>','text/html'),out=document.createElement('div');
 const walk=(src,dst)=>{
  src.childNodes.forEach(n=>{
   if(n.nodeType===3){dst.appendChild(document.createTextNode(n.nodeValue));return}
   if(n.nodeType!==1)return;
   const t=n.tagName.toUpperCase();
   if(GOV_KILL.has(t))return;
   let tag=({B:'STRONG',I:'EM',STRIKE:'S',DEL:'S',INS:'U',FONT:'SPAN',DIV:'P',CENTER:'P',H5:'H4',H6:'H4'})[t]||t;
   if((t==='DIV'||t==='CENTER')&&[...n.children].some(c=>GOV_BLOCK.has(c.tagName.toUpperCase()))){walk(n,dst);return}
   if(!GOV_OK.has(tag)){walk(n,dst);return}
   let href='';
   if(tag==='A'){href=(n.getAttribute('href')||'').trim();if(!/^(https?:|mailto:|tel:)/i.test(href)){walk(n,dst);return}}
   const el=document.createElement(tag.toLowerCase());
   let css=govStyle(n.getAttribute('style'));
   if(t==='FONT'){
    const sz=GOV_SIZES[n.getAttribute('size')],ff=govFontFamily(n.getAttribute('face')),col=n.getAttribute('color');
    css=[sz?'font-size:'+sz:'',ff?'font-family:'+ff:'',col?govStyle('color:'+col):'',css].filter(Boolean).join(';');
   }
   if(t==='CENTER')css='text-align:center;'+css;
   const al=(n.getAttribute('align')||'').toLowerCase();if(/^(left|right|center|justify)$/.test(al)&&!/text-align/.test(css))css='text-align:'+al+(css?';'+css:'');
   if(css)el.setAttribute('style',css);
   if(/^(P|H1|H2|H3|H4)$/.test(tag)&&/(^|\s)gov-lead(\s|$)/.test(n.getAttribute('class')||''))el.className='gov-lead';
   if(tag==='A'){el.setAttribute('href',href);el.setAttribute('target','_blank');el.setAttribute('rel','noopener noreferrer')}
   if(tag==='TD'||tag==='TH')['colspan','rowspan'].forEach(a=>{const v=parseInt(n.getAttribute(a),10);if(v>1&&v<=20)el.setAttribute(a,v)});
   walk(n,el);
   if(tag==='SPAN'&&!el.getAttribute('style')){while(el.firstChild)dst.appendChild(el.firstChild);return}
   dst.appendChild(el);
  });
 };
 walk(doc.body,out);
 /* loose text / inline runs at the top level become paragraphs, so every line has a block style */
 let run=null;[...out.childNodes].forEach(n=>{
  const block=n.nodeType===1&&GOV_BLOCK.has(n.tagName.toUpperCase());
  if(block){run=null;return}
  if(n.nodeType===3&&!n.nodeValue.trim()&&!run)return;
  if(!run){run=document.createElement('p');out.insertBefore(run,n)}
  run.appendChild(n);
 });
 return out.innerHTML;
}

/* ---------- member side: documents list buttons + reader ---------- */
function govDocLinks(d){
 const g=govDocs[d[0]],amended=g&&Number(g.revision)>0;
 return `<button type="button" class="gov-readbtn" onclick="govRead('${d[0]}')">${amended?'Read current version':'Read online'}</button><a href="documents/${d[2]}" target="_blank" rel="noopener">${amended?'Original PDF · v'+DV+' (superseded) ↗':'Open / download ↗'}</a>${amended?`<span class="bd approved">Amended · Version ${esc(govVersion(d[0]))}</span>`:''}${isCertificateAdmin()?`<button type="button" class="gov-editbtn" onclick="govOpenEditor('${d[0]}')">Edit</button>`:''}`;
}
function govMetaLine(k){
 const g=govDocs[k];
 if(!g||!Number(g.revision))return `Original approved text · Version ${DV}`;
 return `Version ${esc(govVersion(k))} · amended ${govDate(g.updatedAt)}${g.authority?' · '+esc(g.authority):''}`;
}
function govRecordMarkup(k){
 const h=govHist[k],rows=[];
 if(!govRev(k))return '<p class="sub">This document has not been amended since it was approved.</p>';
 if(h===undefined)return '<p class="sub">Loading amendment record…</p>';
 h.forEach(r=>rows.push(`<li><b>Version ${esc(govVerOf(Number(r.revision)))}</b> · ${esc(govDate(r.updatedAt))}<br><span class="sub">Authority: ${esc(r.authority)}</span><br>${esc(r.summary)}</li>`));
 rows.push(`<li><b>Original</b> · Version ${esc(DV)}<br><span class="sub">As first approved by Ezervest.</span></li>`);
 return `<ul class="gov-record">${rows.join('')}</ul>`;
}
async function govLoadHist(k){
 try{const s=await db.collection('governingDocs').doc(k).collection('history').orderBy('revision','desc').limit(50).get();govHist[k]=s.docs.map(x=>x.data())}catch(e){console.warn('Amendment record:',e&&e.code||e);govHist[k]=[]}
 const a=$('govRecord');if(a&&govReadKey===k)a.innerHTML=govRecordMarkup(k);
 const b=$('govHistBox');if(b&&govEditKey===k)b.innerHTML=govHistEditorMarkup(k);
}
function govRead(k){
 const d=govDocOf(k);if(!d)return;
 govClose();govReadKey=k;
 const m=document.createElement('div');m.id='govModal';m.className='gov-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label',d[1]);
 m.innerHTML=`<div class="gov-modal-bar"><button type="button" onclick="govClose()">← Back</button><b>${esc(d[1])}</b><span><button type="button" onclick="govPrint('${k}')">Print / PDF</button>${isCertificateAdmin()?`<button type="button" class="p" onclick="govClose();govOpenEditor('${k}')">Edit</button>`:''}</span></div><article class="gov-sheet"><p class="gov-meta">${govMetaLine(k)}</p><div class="gov-body">${govCurrentHtml(k)}</div><section class="gov-record-box"><h3>Amendment record</h3><div id="govRecord">${govRecordMarkup(k)}</div></section></article>`;
 document.body.appendChild(m);document.body.style.overflow='hidden';m.scrollTop=0;
 if(govRev(k)&&govHist[k]===undefined)govLoadHist(k);
}
function govClose(){const m=$('govModal');if(m)m.remove();govReadKey='';document.body.style.overflow=''}
function govPrint(k){
 const d=govDocOf(k);if(!d)return;
 const w=window.open('','_blank');if(!w){alert('Please allow pop-ups to print or save this document as a PDF.');return}
 const css='body{font:12pt/1.55 Georgia,"Times New Roman",serif;color:#111;margin:22mm 20mm}h1{font:700 22pt Arial,sans-serif;color:#062B72;margin:0 0 4pt}h2{font:700 13pt Arial,sans-serif;color:#0D3990;margin:16pt 0 4pt;border-bottom:1.5pt solid #E0A830;padding-bottom:3pt}h3{font:700 11.5pt Arial,sans-serif;color:#0D3990}h4{font:700 11pt Arial,sans-serif}.gov-lead{font:700 9pt Arial,sans-serif;letter-spacing:.12em;color:#9A6B12;text-transform:uppercase}table{border-collapse:collapse;width:100%}td,th{border:.5pt solid #999;padding:4pt 6pt;text-align:left}.foot{margin-top:24pt;border-top:1pt solid #EDBB4A;padding-top:6pt;font:8.5pt Arial,sans-serif;color:#555}@page{margin:0}';
 const g=govDocs[k],foot='EZERVEST | BUILDING GENERATIONAL WEALTH · '+(g&&Number(g.revision)?'Version '+govVersion(k)+' · amended '+govDate(g.updatedAt):'Version '+DV);
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(d[1])+'</title><style>'+css+'</style></head><body>'+govCurrentHtml(k)+'<div class="foot">'+esc(foot)+'</div></body></html>');
 w.document.close();w.focus();setTimeout(()=>{try{w.print()}catch(e){}},350);
}

/* ---------- administrator side: list of documents, editor, amendment save ---------- */
function governingEditorPage(){
 const intro=workspacePageIntro('GOVERNANCE RECORDS','Edit governing documents','Amend the approved text after members have voted. Every change is saved as a numbered revision with the authority for it, and members see it immediately.');
 if(!isCertificateAdmin())return `<div class="workspace-page">${workspacePageIntro('ACCESS CONTROL','Page unavailable','Only the verified administrative email can amend governing documents.')}</div>`;
 if(!govEditKey||!govDraft||govDraft.key!==govEditKey)return `<div class="workspace-page">${intro}<section class="workspace-section"><div class="gov-list">${DOCS.map(d=>{const r=govRev(d[0]),g=govDocs[d[0]];return `<article class="gov-list-item"><div><b>${esc(d[1])}</b><span class="sub">${r?`Version ${esc(govVersion(d[0]))} · amended ${esc(govDate(g.updatedAt))}`:`Original approved text · Version ${esc(DV)}`}</span></div><div class="gov-list-actions"><button type="button" onclick="govRead('${d[0]}')">View</button><button type="button" class="p" onclick="govOpenEditor('${d[0]}')">Edit</button></div></article>`}).join('')}</div><p class="sub">After a document is amended, its original PDF is shown to members as superseded. Members read the current text online and can print it to PDF.</p></section></div>`;
 const k=govEditKey,d=govDocOf(k),passed=(typeof resolutions!=='undefined'?resolutions:[]).filter(r=>r.outcome==='passed').sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 const tb=(label,title,cmd,inner)=>`<button type="button" title="${title}" aria-label="${title}" onclick="${cmd}">${inner||label}</button>`;
 return `<div class="workspace-page">${intro}<section class="workspace-section gov-edit">
 <div class="gov-edit-head"><button type="button" onclick="govBack()">← All documents</button><div><h3>${esc(d[1])}</h3><span class="sub">${govMetaLine(k)}</span></div></div>
 <div class="gov-toolbar" role="toolbar" aria-label="Formatting" onmousedown="if(event.target.closest('button'))event.preventDefault()">
  <select id="govBlk" aria-label="Paragraph style" onchange="govBlock(this.value)"><option value="p">Body text</option><option value="lead">Lead line</option><option value="h1">Title (H1)</option><option value="h2">Heading (H2)</option><option value="h3">Subheading (H3)</option><option value="h4">Minor heading (H4)</option></select>
  <select aria-label="Font" onchange="if(this.value)govCmd('fontName',this.value);this.selectedIndex=0"><option value="">Font</option><option>Georgia</option><option>Arial</option><option>Times New Roman</option><option>Verdana</option><option>Tahoma</option></select>
  <select aria-label="Text size" onchange="if(this.value)govCmd('fontSize',this.value);this.selectedIndex=0"><option value="">Size</option><option value="2">Small</option><option value="3">Normal</option><option value="4">Large</option><option value="5">X-large</option></select>
  ${tb('B','Bold','govCmd(\'bold\')','<b>B</b>')}${tb('I','Italic','govCmd(\'italic\')','<i>I</i>')}${tb('U','Underline','govCmd(\'underline\')','<u>U</u>')}${tb('S','Strikethrough','govCmd(\'strikeThrough\')','<s>S</s>')}
  ${tb('','Align left','govCmd(\'justifyLeft\')','⇤')}${tb('','Centre','govCmd(\'justifyCenter\')','↔')}${tb('','Align right','govCmd(\'justifyRight\')','⇥')}${tb('','Justify','govCmd(\'justifyFull\')','☰')}
  ${tb('','Bulleted list','govCmd(\'insertUnorderedList\')','• List')}${tb('','Numbered list','govCmd(\'insertOrderedList\')','1. List')}${tb('','Link','govLink()','Link')}${tb('','Clear formatting of selection','govCmd(\'removeFormat\')','Clear')}${tb('','Undo','govCmd(\'undo\')','↶')}${tb('','Redo','govCmd(\'redo\')','↷')}
 </div>
 <div id="govEd" class="gov-body gov-editor" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Document text" oninput="govSync()" onpaste="govPaste(event)" ondrop="return false" onfocus="try{document.execCommand('defaultParagraphSeparator',false,'p')}catch(e){}">${govClean(govDraft.html)}</div>
 <div class="gov-amend"><h3>Authority for this amendment</h3><p class="sub">Saving publishes this document as <b>Version ${esc(govVerOf(govRev(k)+1))}</b> (currently ${esc(govVersion(k))}). The “VERSION” in the lead line at the top is updated automatically.</p>
  <label>Resolution or vote approving the change<select id="govAuth" onchange="govAuthChange()"><option value="">Select…</option>${passed.map(r=>`<option value="${esc(r.id)}">${esc(r.id)} · ${esc(r.title)}${r.date?' ('+esc(r.date)+')':''}</option>`).join('')}<option value="other">Other approved vote (describe below)</option></select></label>
  <input id="govAuthOther" style="display:none" maxlength="200" placeholder="e.g. Members' vote at the general meeting of 27 December 2026">
  <label>Summary of what changed<textarea id="govSum" rows="3" maxlength="1000" placeholder="e.g. Section 6: quorum changed from 50% to 60% of registered members."></textarea></label>
  <button type="button" class="p w" id="govSaveBtn" onclick="govSave()">Save as Version ${esc(govVerOf(govRev(k)+1))}</button><div class="msg" id="govMsg"></div>
 </div>
 <div id="govHistBox">${govHistEditorMarkup(k)}</div></section></div>`;
}
function govHistEditorMarkup(k){
 const h=govHist[k],rows=[];
 if(govRev(k)&&h===undefined)return '<h3>Version history</h3><p class="sub">Loading…</p>';
 (h||[]).forEach(r=>rows.push(`<li><b>Version ${esc(govVerOf(Number(r.revision)))}</b> · ${esc(govDate(r.updatedAt))}<br><span class="sub">${esc(r.authority)}</span><br>${esc(r.summary)}<br><button type="button" onclick="govLoadRev(${Number(r.revision)})">Load this text into the editor</button></li>`));
 rows.push(`<li><b>Original</b> · Version ${esc(DV)}<br><span class="sub">As first approved.</span><br><button type="button" onclick="govLoadRev(0)">Load the original text into the editor</button></li>`);
 return `<h3>Version history</h3><ul class="gov-record">${rows.join('')}</ul>`;
}
function govOpenEditor(k){
 if(!isCertificateAdmin())return alert('Only the verified administrative email can amend governing documents.');
 if(!govDocOf(k))return;
 if(govDraft&&govDraft.key!==k&&govDraft.dirty&&!confirm('You have unsaved changes to another document. Discard them?'))return;
 if(!govDraft||govDraft.key!==k)govDraft={key:k,html:govCurrentHtml(k),dirty:false};
 govEditKey=k;govClose();goTab('govEdit');window.scrollTo(0,0);
 if(govRev(k)&&govHist[k]===undefined)govLoadHist(k);
}
function govBack(){
 if(govDraft&&govDraft.dirty&&!confirm('Discard your unsaved changes to this document?'))return;
 govDraft=null;govEditKey='';render();
}
function govAuthChange(){const o=$('govAuthOther');if(o)o.style.display=$('govAuth').value==='other'?'block':'none'}
function govSync(){const e=$('govEd');if(e&&govDraft){govDraft.html=e.innerHTML;govDraft.dirty=true}}
function govLoadRev(r){
 const k=govEditKey,h=r?(govHist[k]||[]).find(x=>Number(x.revision)===r):null,html=r?(h&&h.html):govSeed(k);
 if(!html)return alert('That text is not available.');
 if(!confirm((r?'Replace the editor text with version '+govVerOf(r):'Replace the editor text with the original approved text')+'? Nothing is published until you save.'))return;
 const e=$('govEd');e.innerHTML=govClean(html);govSync();
}

/* ---------- editor commands ---------- */
function govSaveRange(){const s=getSelection(),e=$('govEd');if(e&&s.rangeCount&&e.contains(s.anchorNode))govSavedRange=s.getRangeAt(0).cloneRange()}
function govRestore(){const e=$('govEd');if(!e)return false;e.focus();if(govSavedRange&&e.contains(govSavedRange.commonAncestorContainer)){const s=getSelection();s.removeAllRanges();s.addRange(govSavedRange)}return true}
function govBlockEl(){
 const e=$('govEd'),s=getSelection();if(!e||!s.rangeCount)return null;
 let n=s.anchorNode;if(n&&n.nodeType===3)n=n.parentNode;
 while(n&&n!==e){if(/^(P|H1|H2|H3|H4|LI|BLOCKQUOTE|TD|TH)$/.test(n.tagName)&&n.parentNode)return n;n=n.parentNode}
 return null;
}
function govCmd(c,v){
 if(!govRestore())return;
 try{document.execCommand('styleWithCSS',false,false)}catch(e){}
 document.execCommand(c,false,v==null?null:v);govSaveRange();govSync();
}
function govBlock(v){
 if(!govRestore())return;
 document.execCommand('formatBlock',false,'<'+(v==='lead'?'p':v)+'>');
 const b=govBlockEl();if(b){b.classList.remove('gov-lead');if(v==='lead')b.classList.add('gov-lead');if(!b.getAttribute('class'))b.removeAttribute('class')}
 govSaveRange();govSync();
}
function govLink(){
 if(!govRestore())return;
 const u=(prompt('Link address (https://… or mailto:…). Leave empty to remove the link.')||'').trim();
 if(!u){document.execCommand('unlink');govSync();return}
 if(!/^(https?:\/\/|mailto:)/i.test(u))return alert('Use an address that starts with https:// or mailto:');
 document.execCommand('createLink',false,u);govSync();
}
function govPaste(ev){
 ev.preventDefault();
 const cd=ev.clipboardData||window.clipboardData;if(!cd)return;
 let h=cd.getData('text/html');
 if(h){const m=h.match(/<body[^>]*>([\s\S]*)<\/body>/i);h=govClean(m?m[1]:h)}
 else h=esc(cd.getData('text/plain')).split(/\n{2,}/).filter(x=>x.trim()).map(p=>'<p>'+p.replace(/\n/g,'<br>')+'</p>').join('');
 if(h)document.execCommand('insertHTML',false,h);
 govSync();
}
document.addEventListener('selectionchange',()=>{
 const e=$('govEd');if(!e)return;
 govSaveRange();
 const sel=$('govBlk'),b=govBlockEl();
 if(sel&&b){const t=b.tagName.toLowerCase();sel.value=/^h[1-4]$/.test(t)?t:(b.classList.contains('gov-lead')?'lead':'p')}
});

/* ---------- save ---------- */
async function govSave(){
 if(govBusy)return;
 const msg=$('govMsg'),say=(t,ok)=>{if(msg){msg.className='msg'+(ok?' ok':'');msg.textContent=t}};
 if(!isCertificateAdmin())return say('Only the verified administrative email can amend governing documents.');
 const k=govEditKey,d=govDocOf(k);if(!d||!govDraft)return;
 const html0=govClean($('govEd').innerHTML),sel=$('govAuth').value,summary=($('govSum').value||'').trim();
 let authority='';
 if(sel==='other')authority='Other: '+($('govAuthOther').value||'').trim();
 else if(sel){const r=(typeof resolutions!=='undefined'?resolutions:[]).find(x=>x.id===sel);authority='Resolution '+sel+(r&&r.title?' — '+r.title:'')}
 if(!sel)return say('Choose the resolution or vote that approved this amendment.');
 if(sel==='other'&&authority.length<12)return say('Describe the approved vote (date and meeting).');
 if(authority.length>250)authority=authority.slice(0,250);
 if(summary.length<10)return say('Write a short summary of what changed (at least 10 characters).');
 if(govText(html0).length<50)return say('The document text is too short to save.');
 if(html0.length>200000)return say('The document is too long to save. Remove some content.');
 if(html0===govCurrentHtml(k))return say('Nothing has changed yet.');
 const nextRev=govRev(k)+1,ver=govVerOf(nextRev),html=govStamp(html0,ver);
 if(!confirm('Publish this amendment as Version '+ver+' of '+d[1]+'? Every member will see the new text immediately, and the change is recorded with its authority.'))return;
 govBusy=true;const btn=$('govSaveBtn');if(btn)btn.disabled=true;say('Saving…',true);
 try{
  const ref=db.collection('governingDocs').doc(k);let rev=0;
  await db.runTransaction(async tx=>{
   const s=await tx.get(ref);rev=(s.exists?Number(s.data().revision)||0:0)+1;
   if(rev!==nextRev)throw new Error('This document was changed elsewhere. Reload the portal and try again.');
   const base={title:d[1],html,revision:rev,version:ver,authority,summary,updatedBy:U.uid,updatedAt:TS()};
   tx.set(ref,base);tx.set(ref.collection('history').doc(String(rev)),{...base,previousRevision:rev-1});
  });
  delete govHist[k];govDraft=null;govEditKey='';
  await refresh();render();alert(d[1]+' is now Version '+ver+'. Members now see the amended text.');
 }catch(e){govBusy=false;if(btn)btn.disabled=false;return say((e&&e.code==='permission-denied'?'Not permitted. Make sure the updated Firestore rules are deployed and you are signed in with the verified administrative email.':(e.message||e)))}
 govBusy=false;
}

/* close the reader if the person signs out; Escape closes it too */
window.addEventListener('load',()=>{try{auth.onAuthStateChanged(u=>{if(!u){govClose();govDraft=null;govEditKey='';govHist={};govDocs={}}})}catch(e){}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('govModal'))govClose()});
