/* Resume experience: most recent first (screen, editor, print and PDF). Load AFTER member.js and resumepdf.js. */
(function(){
 const M={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
 const NOW=1e7, OPEN=/\b(present|current(ly)?|now|to ?date|till date|ongoing|since)\b|[-–—]\s*$|\bto\s*$/i;
 /* a date becomes year*13+month, so a bare year sorts after any month of the year before */
 function dates(s){
  const out=[],re=/(?:\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?,?\s*|\b(0?[1-9]|1[0-2])[\/.])?\b((?:19|20)\d\d)\b(?:\s*[-–—\/]\s*(\d\d)\b(?![\/.\d]))?/gi;
  let m;while((m=re.exec(s))){
   const mo=m[1]?M[m[1].toLowerCase()]:m[2]?+m[2]:0,y=+m[3];
   out.push(y*13+mo);
   if(m[4])out.push((Math.floor(y/100)*100+ +m[4])*13);
  }
  return out;
 }
 function key(x){
  const s=String(x&&x.period||'').trim(),d=dates(s);
  if(!d.length&&!OPEN.test(s))return [0,0];
  return [OPEN.test(s)?NOW:Math.max(...d), d.length?Math.min(...d):0];
 }
 const newest=list=>(list||[]).slice().sort((a,b)=>{const p=key(a),q=key(b);return q[0]-p[0]||q[1]-p[1]});
 const fix=r=>r&&r.experience?Object.assign({},r,{experience:newest(r.experience)}):r;
 window.resumeNewestFirst=newest;

 const html=pdCvHtml, pdf=resumePdfDownload, save=pdSave, view=pdResume, print=pdPrintResume;
 pdCvHtml=(r,...a)=>html(fix(r),...a);
 resumePdfDownload=d=>pdf(Object.assign({},d,{resume:fix(d.resume)}));
 pdSave=(o,...a)=>save(o&&o.resume?Object.assign({},o,{resume:fix(o.resume)}):o,...a);
 const inPlace=r=>{if(r&&r.experience)r.experience=newest(r.experience)};
 pdResume=(...a)=>{inPlace(pdDraft||pd.resume);return view(...a)};
 pdPrintResume=(download,who)=>{inPlace(who?who.resume:pd.resume);return print(download,who)};
})();
