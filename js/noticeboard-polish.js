/* Links become source cards; hashtags become pills. Load AFTER noticeboard.js */
(function(){
 const base=nbRich;
 const TAGS=/^(#+[A-Za-z]\w*\s*)+$/, URL_LINE=/^https?:\/\/\S+$/i;
 function source(u){
  let a;try{a=new URL(u)}catch(_){return base(u)}
  const host=a.hostname.replace(/^www\./,'');
  let file=a.pathname.split('/').filter(Boolean).pop()||'';
  try{file=decodeURIComponent(file)}catch(_){}
  file=file.replace(/\.(pdf|html?|php)$/i,'').replace(/[_-]+/g,' ');
  return `<a class="nb-src" href="${esc(a.href)}" target="_blank" rel="noopener noreferrer"><span><b>${esc(file||'Read the source')}</b><small>${esc(host)}</small></span><i>Open</i></a>`;
 }
 nbRich=function(body){
  const out=[],tags=[];let text=[];
  const flush=()=>{if(text.length){out.push(base(text.join('\n')));text=[]}};
  String(body||'').replace(/\r/g,'').split('\n').forEach(raw=>{
   const t=raw.trim();
   if(TAGS.test(t))tags.push(...t.match(/[A-Za-z]\w*/g));
   else if(URL_LINE.test(t)){flush();out.push(source(t))}
   else text.push(raw);
  });
  flush();
  const BRAND=['Ezervest','BuildingGenerationalWealth'],low=BRAND.map(x=>x.toLowerCase());
  const all=BRAND.concat(tags.filter((x,i)=>!low.includes(x.toLowerCase())&&tags.indexOf(x)===i));
  out.push('<div class="nb-tags">'+all.map(x=>'<span>#'+esc(x)+'</span>').join('')+'</div>');
  return out.join('');
 };
})();
