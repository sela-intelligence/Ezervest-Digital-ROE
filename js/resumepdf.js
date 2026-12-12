/* Employer-ready resume PDF (A4, single column, selectable text). No libraries, so it also works offline. */
const RPDF_W=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
const RPDF_MAP={'€':128,'‚':130,'„':132,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'™':153,'Š':138,'Œ':140,'Ž':142,'š':154,'œ':156,'ž':158,'Ÿ':159};
function rpdfEnc(s){let o='';for(const ch of String(s==null?'':s).normalize('NFC').replace(/ŋ/g,"ng'").replace(/Ŋ/g,"Ng'").replace(/\t/g,' ')){const c=ch.codePointAt(0),m=RPDF_MAP[ch];if(m)o+=String.fromCharCode(m);else if((c>=32&&c<127)||(c>=160&&c<256))o+=ch;else if(c>=256&&c<0x2000)o+='?'}return o}
function rpdfWidth(s,size,bold){let t=0;for(let i=0;i<s.length;i++)t+=RPDF_W[bold?1:0][s.charCodeAt(i)-32]||556;return t*size/1000}
function rpdfWrap(text,size,bold,max){const lines=[];let line='';for(let word of rpdfEnc(text).split(/\s+/).filter(Boolean)){const t=line?line+' '+word:word;if(rpdfWidth(t,size,bold)<=max){line=t;continue}if(line)lines.push(line);while(rpdfWidth(word,size,bold)>max){let n=word.length;while(n>1&&rpdfWidth(word.slice(0,n),size,bold)>max)n--;lines.push(word.slice(0,n));word=word.slice(n)}line=word}if(line)lines.push(line);return lines}

/* d = {name, email, resume} -> PDF file as a byte string */
function resumePdfBuild(d){
 const r=d.resume||{},W=595.28,H=841.89,M=52,CW=W-2*M,NAVY='0.024 0.169 0.447',INK='0.12 0.14 0.18',GREY='0.36 0.39 0.45',GOLD='0.784 0.565 0.129';
 const pages=[[]];let y=H-M;
 const out=s=>pages[pages.length-1].push(s);
 const text=(s,x,yy,size,font,color)=>out(`BT /F${font} ${size} Tf ${color} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td (${s.replace(/[\\()]/g,'\\$&')}) Tj ET`);
 const rule=(x,yy,w,color,t)=>out(`${color} RG ${t} w ${x} ${yy.toFixed(2)} m ${(x+w).toFixed(2)} ${yy.toFixed(2)} l S`);
 const need=h=>{if(y-h<M+14){pages.push([]);y=H-M}};
 const para=(s,o)=>{o=Object.assign({size:10.5,font:1,color:INK,x:M,w:CW,lead:14.5},o);rpdfWrap(s,o.size,o.font===2,o.w).forEach(l=>{need(o.lead);y-=o.lead;text(l,o.x,y,o.size,o.font,o.color)})};
 const bullet=s=>{rpdfWrap(s,10.5,false,CW-14).forEach((l,i)=>{need(14.5);y-=14.5;if(!i)text(rpdfEnc('•'),M+2,y,10.5,1,NAVY);text(l,M+14,y,10.5,1,INK)})};
 const lines=s=>String(s||'').split('\n').map(l=>l.replace(/^\s*[•*\-–]\s*/,'').trim()).filter(Boolean);
 const section=t=>{need(70);y-=28;text(rpdfEnc(t.toUpperCase()),M,y,11,2,NAVY);y-=6;rule(M,y,CW,'0.82 0.85 0.91',0.8);y-=3};
 /* title on the left, dates on the right */
 const entry=(title,period,sub)=>{const p=rpdfEnc(period),pw=p?rpdfWidth(p,10,false):0,t=rpdfWrap(title,11,true,CW-(pw?pw+16:0));need(15*t.length+(sub?14:0)+16);t.forEach((l,i)=>{y-=15;text(l,M,y,11,2,INK);if(!i&&p)text(p,W-M-pw,y,10,1,GREY)});if(sub)para(sub,{font:3,color:GREY,lead:14})};

 rpdfWrap(d.name||'Resume',24,true,CW).forEach(l=>{y-=26;text(l,M,y,24,2,NAVY)});
 if(r.headline){y-=3;para(r.headline,{size:12,color:GREY,lead:16})}
 let row='';const rows=[];[d.email,r.phone,r.location,r.links].filter(Boolean).forEach(x=>{const t=row?row+'   |   '+x:x;if(row&&rpdfWidth(rpdfEnc(t),9.5,false)>CW){rows.push(row);row=x}else row=t});if(row)rows.push(row);
 y-=4;rows.forEach(l=>rpdfWrap(l,9.5,false,CW).forEach(s=>{y-=13.5;text(s.replace(/ \| /g,'   |   '),M,y,9.5,1,INK)}));
 y-=11;rule(M,y,CW,NAVY,1.2);rule(M,y-2.5,70,GOLD,2.2);y-=2;

 if(r.summary){section('Professional Summary');lines(r.summary).forEach((l,i)=>{if(i)y-=4;para(l)})}
 const ex=r.experience||[],ed=r.education||[],rf=r.referees||[],ce=lines(r.certifications),sk=lines(r.skills);
 if(ex.length){section('Work Experience');ex.forEach((x,i)=>{if(i)y-=9;entry(x.title||x.org,x.period,x.title?x.org:'');const dl=lines(x.details);if(dl.length){y-=2;dl.forEach(bullet)}})}
 if(ed.length){section('Education');ed.forEach((x,i)=>{if(i)y-=7;entry(x.qualification||x.school,x.period,x.qualification?x.school:'')})}
 if(ce.length){section('Certifications and Training');ce.forEach(bullet)}
 if(sk.length){section('Skills');sk.forEach(bullet)}
 if((r.languages||[]).length){section('Languages');r.languages.forEach(x=>bullet(x.name+' - '+x.level))}
 (r.extra||[]).forEach(s=>{section(s.title);lines(s.text).forEach(bullet)});
 if(rf.length){
  const col=(CW-20)/2,cell=x=>[[x.name,2],[x.occupation,3],[x.phone&&'Tel: '+x.phone,1],[x.email,1]].filter(a=>a[0]).flatMap(a=>rpdfWrap(a[0],10,a[1]===2,col).map(l=>[l,a[1]]));
  const pairs=[];for(let i=0;i<rf.length;i+=2)pairs.push(rf.slice(i,i+2).map(cell));
  const ph=p=>Math.max(...p.map(c=>c.length))*13.5;
  need(40+ph(pairs[0]));section('Referees');
  pairs.forEach((p,i)=>{if(i)y-=9;need(ph(p));p.forEach((c,j)=>c.forEach((a,k)=>text(a[0],M+j*(col+20),y-13.5*(k+1),10,a[1],a[1]===3?GREY:INK)));y-=ph(p)});
 }
 if(pages.length>1)pages.forEach((p,i)=>{const s=rpdfEnc(`${d.name||''}  |  Page ${i+1} of ${pages.length}`);p.push(`BT /F1 8.5 Tf ${GREY} rg ${(W-M-rpdfWidth(s,8.5,false)).toFixed(2)} 28 Td (${s.replace(/[\\()]/g,'\\$&')}) Tj ET`)});

 const objs=['<</Type/Catalog/Pages 2 0 R>>',''];
 ['Helvetica','Helvetica-Bold','Helvetica-Oblique'].forEach(f=>objs.push(`<</Type/Font/Subtype/Type1/BaseFont/${f}/Encoding/WinAnsiEncoding>>`));
 const kids=[];
 pages.forEach(p=>{const s=p.join('\n'),n=objs.length+1;kids.push(n+' 0 R');objs.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</Font<</F1 3 0 R/F2 4 0 R/F3 5 0 R>>>>/Contents ${n+1} 0 R>>`,`<</Length ${s.length}>>\nstream\n${s}\nendstream`)});
 objs[1]=`<</Type/Pages/Kids[${kids.join(' ')}]/Count ${kids.length}>>`;
 const hex=s=>'<FEFF'+Array.from({length:s.length},(_,i)=>s.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
 objs.push(`<</Title ${hex((d.name||'')+' - Resume')}/Author ${hex(d.name||'')}>>`);
 let pdf='%PDF-1.4\n';const off=objs.map((o,i)=>{const at=pdf.length;pdf+=`${i+1} 0 obj\n${o}\nendobj\n`;return at});
 const x=pdf.length;pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n${off.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${objs.length+1}/Root 1 0 R/Info ${objs.length} 0 R>>\nstartxref\n${x}\n%%EOF`;
 return pdf}

function resumePdfDownload(d){const pdf=resumePdfBuild(d),bytes=Uint8Array.from(pdf,c=>c.charCodeAt(0)),a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 a.download=(String(d.name||'My').replace(/[^\p{L}\p{N}\- ]+/gu,'').trim().replace(/\s+/g,'_')||'My')+'_Resume.pdf';
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
