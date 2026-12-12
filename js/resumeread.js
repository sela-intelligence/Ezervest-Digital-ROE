/* RESUME READER: turns ANY resume file into lines of text for the importer in js/resumeimport.js.
   The file type is worked out from the file's own contents (not its name), so a wrong or missing extension does not matter.
   Supported: PDF (typed or scanned), Word .docx and old .doc, OpenDocument .odt, Apple Pages, RTF, HTML, Markdown, plain text
   in any common encoding, and photos or screenshots (JPG, PNG, WebP, GIF, BMP) that are read by OCR.
   Everything is read on the member's own device. Nothing is uploaded and nothing is saved until the member taps Save.
   Every reader returns an array of lines ("\t" marks a wide gap such as a right-aligned date). */

const RR_ZIP='https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js';
const RR_OCR='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const rrLoaded={};
function rrScript(src,ready){
 if(ready())return Promise.resolve();
 return rrLoaded[src]||(rrLoaded[src]=new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();delete rrLoaded[src];fail(new Error('Connect to the internet and try again.'))};document.head.appendChild(s)}));
}
const rrZipLib=()=>rrScript(RR_ZIP,()=>window.JSZip);
const rrOcrLib=()=>rrScript(RR_OCR,()=>window.Tesseract);
const rrNoteStyle=(line,key)=>{if(line&&key&&typeof rimpStyle!=='undefined')rimpStyle.set(line,key)};
const rrTidy=s=>String(s).replace(/[\u00a0\u2007\u202f]/g,' ').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[ ]{2,}/g,' ').replace(/ *\t */g,'\t').trim();

/* ---------- 1. what kind of file is this? ---------- */
function rrKind(b,name){
 const h=(i,s)=>s.split('').every((c,k)=>b[i+k]===c.charCodeAt(0)),x=(...v)=>v.every((n,k)=>b[k]===n);
 if(h(0,'%PDF')||b.slice(0,1024).some((_,i)=>i<1020&&h(i,'%PDF-')&&i<1000))return 'pdf';
 if(x(0x50,0x4b,3,4)||x(0x50,0x4b,5,6))return 'zip';
 if(h(0,'{\\rtf'))return 'rtf';
 if(x(0xd0,0xcf,0x11,0xe0))return 'doc';
 if(x(0xff,0xd8,0xff)||x(0x89,0x50,0x4e,0x47)||h(0,'GIF8')||h(0,'BM')||(h(0,'RIFF')&&h(8,'WEBP')))return 'image';
 if(h(4,'ftyp')&&/heic|heix|mif1|avif/.test(String.fromCharCode(...b.slice(8,16))))return 'heic';
 if(x(0x49,0x49,0x2a,0)||x(0x4d,0x4d,0,0x2a))return 'tiff';
 if(x(0x1f,0x8b)||h(0,'Rar!')||h(0,'7z'))return 'archive';
 const head=new TextDecoder('latin1').decode(b.slice(0,2048)).toLowerCase();
 if(/<!doctype html|<html|<body|<head/.test(head)||/\.html?$/i.test(name||''))return 'html';
 return 'text';
}

/* ---------- 2. plain text in any encoding ---------- */
function rrDecode(b){
 if(b[0]===0xff&&b[1]===0xfe)return new TextDecoder('utf-16le').decode(b);
 if(b[0]===0xfe&&b[1]===0xff)return new TextDecoder('utf-16be').decode(b);
 let z=0;for(let i=1;i<Math.min(b.length,400);i+=2)if(b[i]===0)z++;
 if(z>40)return new TextDecoder('utf-16le').decode(b);
 try{return new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(_){return new TextDecoder('windows-1252').decode(b)}
}
function rrText(b){
 return rrDecode(b).replace(/\r\n?/g,'\n').split('\n').map(l=>{
  let s=l.replace(/\t/g,'\t');const md=s.match(/^\s{0,3}(#{1,6})\s+(.*)$/);
  if(md){s=md[2].replace(/\s*#+\s*$/,'');rrNoteStyle(rrTidy(s.replace(/\*\*|__/g,'')),'H')}
  s=s.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\(([^)]+)\)/g,(m,a,u)=>/^mailto:|^tel:/.test(u)?a:(a===u?a:a+' '+u)).replace(/\*\*|__|`/g,'');
  if(/^\s*\|?[\s:|-]{3,}\|?\s*$/.test(s)&&s.includes('-'))return '';
  if(/^\s*\|.*\|\s*$/.test(s))s=s.trim().slice(1,-1).split('|').map(c=>c.trim()).filter(Boolean).join('\t');
  return rrTidy(s);
 }).filter(Boolean);
}

/* ---------- 3. HTML ---------- */
function rrHtml(b){
 const doc=new DOMParser().parseFromString(rrDecode(b),'text/html');doc.querySelectorAll('script,style,noscript,svg,head').forEach(n=>n.remove());
 const BLOCK=/^(p|div|section|article|header|footer|aside|main|nav|ul|ol|li|h[1-6]|tr|table|blockquote|pre|address|dl|dt|dd|figure|form)$/i;
 let out='';
 const walk=n=>{
  if(n.nodeType===3){out+=n.nodeValue.replace(/\s+/g,' ');return}
  if(n.nodeType!==1)return;const t=n.tagName.toLowerCase();
  if(t==='br'){out+='\n';return}
  const blk=BLOCK.test(t)||t==='td'||t==='th';
  if(blk&&!/\n$/.test(out)&&t!=='td'&&t!=='th')out+='\n';
  if(t==='li')out+='• ';
  if((t==='td'||t==='th')&&n.previousElementSibling)out+='\t';
  const start=out.length;n.childNodes.forEach(walk);
  if(/^h[1-6]$/.test(t)||t==='b'||t==='strong'){const line=rrTidy(out.slice(start).split('\n').pop());if(/^h[1-6]$/.test(t))rrNoteStyle(line,'H')}
  if(blk&&t!=='td'&&t!=='th'&&!/\n$/.test(out))out+='\n';
 };
 walk(doc.body||doc.documentElement);
 return out.split('\n').map(rrTidy).filter(Boolean);
}

/* ---------- 4. RTF ---------- */
function rrRtf(b){
 const s=new TextDecoder('latin1').decode(b);let out='',i=0,depth=0,skip=-1,uc=1;
 const cp1252=n=>{const m={0x80:'€',0x85:'…',0x91:'‘',0x92:'’',0x93:'“',0x94:'”',0x95:'•',0x96:'–',0x97:'—',0x99:'™'};return m[n]||String.fromCharCode(n)};
 const DEST=/^(fonttbl|colortbl|stylesheet|info|pict|header|footer|headerl|headerr|footerl|footerr|themedata|colorschememapping|latentstyles|datastore|listtable|listoverridetable|rsidtbl|generator|xmlnstbl|fldinst|bkmkstart|bkmkend|object|private|shpinst)$/;
 while(i<s.length){
  const c=s[i];
  if(c==='{'){depth++;i++;continue}
  if(c==='}'){if(depth===skip)skip=-1;depth--;i++;continue}
  if(c==='\\'){
   const n=s[i+1];
   if(n==="'"){const v=parseInt(s.substr(i+2,2),16);if(skip<0&&!isNaN(v))out+=cp1252(v);i+=4;continue}
   if(n==='\\'||n==='{'||n==='}'){if(skip<0)out+=n;i+=2;continue}
   if(n==='*'){if(skip<0)skip=depth;i+=2;continue}
   const m=s.slice(i+1).match(/^([a-zA-Z]+)(-?\d+)? ?/);
   if(!m){i+=2;continue}
   const w=m[1],p=m[2]===undefined?null:parseInt(m[2],10);i+=1+m[0].length;
   if(skip<0&&DEST.test(w)){skip=depth;continue}
   if(skip>=0)continue;
   if(w==='par'||w==='line'||w==='sect'||w==='page')out+='\n';
   else if(w==='tab'||w==='cell')out+='\t';
   else if(w==='row')out+='\n';
   else if(w==='bullet')out+='•';
   else if(w==='endash')out+='–';else if(w==='emdash')out+='—';
   else if(w==='lquote')out+='‘';else if(w==='rquote')out+='’';else if(w==='ldblquote')out+='“';else if(w==='rdblquote')out+='”';
   else if(w==='uc'&&p!==null)uc=p;
   else if(w==='u'&&p!==null){out+=String.fromCharCode(p<0?p+65536:p);i+=uc}
   continue;
  }
  if(skip<0&&c!=='\n'&&c!=='\r')out+=c;
  i++;
 }
 return out.split('\n').map(rrTidy).filter(Boolean);
}

/* ---------- 5. old Word .doc (best effort: reads the text the file stores, in either of its two encodings) ---------- */
function rrDoc(b){
 const runs=[];const take=(get,step)=>{let cur='',start=0;
  for(let i=0;i+step<=b.length;i+=step){const ch=get(i);
   const ok=ch===13||ch===9||ch===7||ch===10||ch===11||ch===12||(ch>=32&&ch<=126)||(ch>=160&&ch<=255)||(ch>=0x2010&&ch<=0x2026)||ch===0x2022||(ch>=0x80&&ch<=0x9f&&step===1);
   if(ok){if(!cur)start=i;cur+=ch>=0x80&&ch<=0x9f?({0x95:'•',0x96:'–',0x97:'—',0x92:'’',0x91:'‘',0x93:'“',0x94:'”',0x85:'…'}[ch]||' '):String.fromCharCode(ch)}
   else{if(cur.length>=150)runs.push({start,text:cur});cur=''}}
  if(cur.length>=150)runs.push({start,text:cur})};
 take(i=>b[i],1);take(i=>b[i]|(b[i+1]<<8),2);
 const good=runs.filter(r=>/[a-z]{3,}/i.test(r.text)&&(r.text.match(/[A-Za-z]/g)||[]).length>r.text.length*0.5).sort((a,c)=>a.start-c.start);
 const text=good.map(r=>r.text).join('\r').replace(/\u0007\r?\u0007?/g,'\n').replace(/\u0007/g,'\t').replace(/[\u000b\u000c]/g,'\n').replace(/\r\n?/g,'\n');
 return text.split('\n').map(rrTidy).filter(l=>l&&!/^(Normal|Times New Roman|Arial|Calibri|Default Paragraph Font|Table Normal|No List|Header|Footer)$/i.test(l));
}

/* ---------- 6. Word .docx / OpenDocument .odt / Pages, all of which are zip files ---------- */
const rrLocal=(n)=>n.localName||n.nodeName.replace(/^.*:/,'');
function rrXml(s){return new DOMParser().parseFromString(s,'application/xml')}
function rrDocx(zip,files){
 const out=[];
 const kids=(n,name)=>Array.from(n.childNodes).filter(c=>c.nodeType===1&&rrLocal(c)===name);
 const para=p=>{
  let txt='',bold=false,size=0,seen=false,heading=false;const boxes=[];
  const ps=kids(p,'pPr')[0];
  if(ps){const st=kids(ps,'pStyle')[0];const sv=st?st.getAttribute('w:val')||'':'';if(/head|title/i.test(sv))heading=true;
   if(kids(ps,'numPr').length||/list|bullet/i.test(sv))txt='• '}
  const walk=n=>{
   n.childNodes.forEach(c=>{
    if(c.nodeType!==1)return;const t=rrLocal(c);
    if(t==='Fallback'||t==='pPr'||t==='rPr')return;
    if(t==='txbxContent'){boxes.push(c);return}
    if(t==='t'){txt+=c.textContent;return}
    if(t==='tab'||t==='ptab'){txt+='\t';return}
    if(t==='br'||t==='cr'){txt+=(c.getAttribute('w:type')==='page'?'':'\n');return}
    if(t==='noBreakHyphen'){txt+='-';return}
    if(t==='r'){
     if(!seen&&Array.from(c.childNodes).some(k=>rrLocal(k)==='t'&&k.textContent.trim())){seen=true;const rp=kids(c,'rPr')[0];
      if(rp){const bd=kids(rp,'b')[0];bold=!!bd&&!/^(0|false|off)$/.test(bd.getAttribute('w:val')||'1');const sz=kids(rp,'sz')[0];size=sz?parseInt(sz.getAttribute('w:val'),10)||0:0}}
     walk(c);return}
    walk(c);
   });
  };
  walk(p);
  const line=txt.split('\n').map(x=>x.trim()===''?'':x).filter(x=>x!=='');
  const rows=[];line.forEach(l=>rows.push(rrTidy(l.replace(/\t+/g,'\t'))));
  rows.forEach((r,k)=>{if(k===0)rrNoteStyle(r,(heading?'H':'')+(bold?'b':'')+size)});
  return {rows,boxes};
 };
 const blocks=(parent,sink)=>{
  Array.from(parent.childNodes).forEach(n=>{
   if(n.nodeType!==1)return;const t=rrLocal(n);
   if(t==='p'){const r=para(n);r.rows.forEach(x=>x&&sink.push(x));r.boxes.forEach(bx=>blocks(bx,sink))}
   else if(t==='tbl')table(n,sink);
   else if(t==='sdt'||t==='sdtContent'||t==='body'||t==='AlternateContent'||t==='Choice'||t==='customXml'||t==='smartTag'||t==='ins'||t==='hyperlink')blocks(n,sink);
  });
 };
 const table=(tbl,sink)=>{
  kids(tbl,'tr').forEach(tr=>{
   const cells=kids(tr,'tc').map(tc=>{const l=[];blocks(tc,l);return l});
   const tall=cells.some(c=>c.length>3);
   if(cells.length>1&&tall){cells.slice().sort((a,b)=>b.join('').length-a.join('').length).forEach(c=>c.forEach(x=>sink.push(x)))}
   else{const row=cells.map(c=>c.join(' ')).filter(Boolean);if(row.length)sink.push(rrTidy(row.join('\t')))}
  });
 };
 const body=rrXml(files['word/document.xml']);
 const bd=body.getElementsByTagNameNS('*','body')[0];if(bd)blocks(bd,out);
 /* the page header and footer often carry the name and contact details */
 Object.keys(files).filter(k=>/^word\/(header|footer)\d*\.xml$/.test(k)).sort().reverse().forEach(k=>{const d=rrXml(files[k]),tmp=[];blocks(d.documentElement,tmp);const keep=tmp.filter(x=>!out.includes(x));if(/header/.test(k))out.unshift(...keep);else out.push(...keep)});
 return out;
}
function rrOdt(files){
 const d=rrXml(files['content.xml']),out=[];
 const text=n=>{let s='';n.childNodes.forEach(c=>{if(c.nodeType===3)s+=c.nodeValue;else if(c.nodeType===1){const t=rrLocal(c);if(t==='tab')s+='\t';else if(t==='line-break')s+='\n';else if(t==='s')s+=' '.repeat(parseInt(c.getAttribute('text:c')||'1',10)||1);else if(t==='note'||t==='annotation')return;else s+=text(c)}});return s};
 const walk=n=>n.childNodes.forEach(c=>{
  if(c.nodeType!==1)return;const t=rrLocal(c);
  if(t==='h'){text(c).split('\n').forEach(x=>{x=rrTidy(x);if(x){rrNoteStyle(x,'H');out.push(x)}})}
  else if(t==='p'){const pre=c.parentNode&&rrLocal(c.parentNode)==='list-item'?'• ':'';text(c).split('\n').forEach((x,k)=>{x=rrTidy(x);if(x)out.push((k===0?pre:'')+x)})}
  else if(t==='table-row'){const cells=Array.from(c.childNodes).filter(k=>k.nodeType===1&&rrLocal(k)==='table-cell').map(k=>{const l=[];const sub=[];const w2=m=>m.childNodes.forEach(z=>{if(z.nodeType===1){const q=rrLocal(z);if(q==='p'||q==='h')l.push(rrTidy(text(z)));else w2(z)}});w2(k);return l.filter(Boolean)});
   if(cells.length>1&&cells.some(x=>x.length>3))cells.sort((a,b)=>b.join('').length-a.join('').length).forEach(x=>out.push(...x));
   else{const row=cells.map(x=>x.join(' ')).filter(Boolean);if(row.length)out.push(row.join('\t'))}}
  else walk(c);
 });
 walk(d.documentElement);return out;
}
async function rrZip(buf,name){
 await rrZipLib();const zip=await JSZip.loadAsync(buf),names=Object.keys(zip.files);
 const read=async n=>zip.file(n).async('string');
 if(zip.file('word/document.xml')){const files={};for(const n of names)if(/^word\/(document|header\d*|footer\d*)\.xml$/.test(n))files[n]=await read(n);return {lines:rrDocx(zip,files)}}
 if(zip.file('content.xml')&&(zip.file('mimetype')||names.some(n=>/^META-INF\//.test(n)))){return {lines:rrOdt({'content.xml':await read('content.xml')})}}
 const pv=names.find(n=>/(^|\/)preview\.pdf$/i.test(n));
 if(pv)return {pdf:await zip.file(pv).async('arraybuffer')};
 const img=names.find(n=>/(^|\/)(preview|thumbnail)\.(jpe?g|png)$/i.test(n));
 if(img)return {image:await zip.file(img).async('arraybuffer')};
 const txt=names.find(n=>/\.(txt|md|html?|rtf)$/i.test(n)&&!zip.files[n].dir);
 if(txt)return {bytes:new Uint8Array(await zip.file(txt).async('arraybuffer'))};
 throw new Error('This compressed file does not contain a resume I can read. Upload the resume itself.');
}

/* ---------- 7. photos, screenshots and scanned pages (OCR) ---------- */
async function rrCanvasOf(blobOrCanvas){
 if(blobOrCanvas instanceof HTMLCanvasElement)return blobOrCanvas;
 const bmp=await createImageBitmap(blobOrCanvas),max=2600,k=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
 c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(bmp,0,0,c.width,c.height);
 try{const im=g.getImageData(0,0,c.width,c.height),d=im.data;let lo=255,hi=0;for(let i=0;i<d.length;i+=16){const v=(d[i]+d[i+1]+d[i+2])/3;if(v<lo)lo=v;if(v>hi)hi=v}
  const sp=Math.max(40,hi-lo);for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3,n=Math.max(0,Math.min(255,(v-lo)*255/sp));d[i]=d[i+1]=d[i+2]=n}g.putImageData(im,0,0)}catch(_){}
 return c;
}
async function rrOcr(sources,note){
 await rrOcrLib();const w=await Tesseract.createWorker('eng',1,{logger:m=>{if(note&&m.status==='recognizing text')note(Math.round(m.progress*100))}}),lines=[];
 try{for(let i=0;i<sources.length;i++){
   if(note)note(0,i+1,sources.length);
   const r=await w.recognize(await rrCanvasOf(sources[i]));
   r.data.text.split('\n').forEach(l=>{l=rrTidy(l.replace(/^[|¦]\s*/,''));if(l)lines.push(l)})}}
 finally{try{await w.terminate()}catch(_){}}
 return lines;
}

/* ---------- 8. the one entry point ---------- */
async function rimpReadAny(file,msg){
 const buf=await file.arrayBuffer(),b=new Uint8Array(buf);let kind=rrKind(b,file.name);
 const say=t=>{if(msg)msg(t)};
 if(kind==='heic'||kind==='tiff')throw new Error('Photos in this format cannot be opened in the browser. Save it as a JPG or PNG, or export the resume as a PDF, and try again.');
 if(kind==='archive')throw new Error('That is a compressed archive. Upload the resume file itself.');
 if(kind==='zip'){const z=await rrZip(buf,file.name);
  if(z.lines)return z.lines;
  if(z.pdf)return rrPdf(z.pdf,say);
  if(z.image)return rrOcr([new Blob([z.image])],(p)=>say('Reading the picture… '+p+'%'));
  return rrText(z.bytes)}
 if(kind==='pdf')return rrPdf(buf,say);
 if(kind==='image')return rrOcr([file],(p,i,n)=>say('Reading the picture… '+p+'%'));
 if(kind==='rtf')return rrRtf(b);
 if(kind==='doc')return rrDoc(b);
 if(kind==='html')return rrHtml(b);
 return rrText(b);
}
/* PDFs: use the typed text; if the PDF is only a picture of a page, read the pages by OCR instead */
async function rrPdf(buf,say){
 let lines=[];
 try{lines=await rimpReadPdf(buf)}catch(e){if(e&&e.name==='PasswordException')throw e;lines=[]}
 if(lines.join('').length>=80)return lines;
 say('This PDF is a picture of a page. Reading it by sight…');
 await rimpLoadLib();pdfjsLib.GlobalWorkerOptions.workerSrc=RIMP_LIB+'pdf.worker.min.js';
 const doc=await pdfjsLib.getDocument({data:buf instanceof ArrayBuffer?buf.slice(0):buf,isEvalSupported:false}).promise,pages=[];
 for(let n=1;n<=Math.min(doc.numPages,4);n++){const page=await doc.getPage(n),vp=page.getViewport({scale:2.2}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;pages.push(c)}
 return rrOcr(pages,(p,i,n)=>say('Reading page '+(i||1)+(n?' of '+n:'')+'… '+p+'%'));
}
