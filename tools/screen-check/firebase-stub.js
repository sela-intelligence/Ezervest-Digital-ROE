// Fake Firebase used ONLY by the screen-check tools. It signs in a pretend user with
// the role in window.__ROLE and returns a few pretend members/entries. Nothing here touches your real data.
(()=>{
const ROLE=window.__ROLE||'member';
const now=Date.now(), day=864e5;
const ts=(d)=>({toDate:()=>new Date(d),toMillis:()=>d,seconds:Math.floor(d/1000)});
const M=(id,name,role,n)=>({id,name,email:name.split(' ')[0].toLowerCase()+'@example.com',role,status:'active',lockPeriod:'12 months',membershipNumber:n,createdAt:ts(now-200*day)});
const DATA={
 members:[M('u1',ROLE==='member'?'Test Member':'Test Officer',ROLE,'EZ-0001'),M('u2','Grace Nakato','member','EZ-0002'),M('u3','Peter Okello','member','EZ-0003'),M('u4','Sarah Namubiru','member','EZ-0004'),M('u5','David Mugisha','cfo','EZ-0005'),M('u6','Ruth Akello','secretary','EZ-0006')],
 entries:[],
 announcements:[{id:'a1',title:'Welcome to the Digital Twin',body:'Monthly meeting this Saturday.',createdAt:ts(now-2*day)}],
 events:[{id:'e1',title:'Monthly General Meeting',start:ts(now+5*day),loc:'Kampala',type:'meeting'}],
};
['saving','subscription','share'].forEach((t,i)=>{[0,1,2].forEach(k=>{['u1','u2','u3'].forEach((u,j)=>DATA.entries.push({id:`en${t}${k}${u}`,uid:u,type:t,amount:(i+1)*50000+k*10000,date:new Date(now-(k*30+j)*day).toISOString().slice(0,10),status:'approved',note:'Mock entry',createdAt:ts(now-(k*30+j)*day)}))})});
DATA.entries.push({id:'enp1',uid:'u2',type:'saving',amount:70000,date:new Date(now-day).toISOString().slice(0,10),status:'pending',createdAt:ts(now-day)});
function q(name,filters=[]){const o={
 where(f,op,v){return q(name,filters.concat([[f,v]]))},orderBy(){return o},limit(){return o},
 async get(){let d=(DATA[name]||[]).filter(x=>filters.every(([f,v])=>x[f]===v));return {docs:d.map(x=>({id:x.id,data:()=>{const c={...x};delete c.id;return c}})),empty:!d.length,size:d.length,forEach(fn){this.docs.forEach(fn)}}},
 onSnapshot(cb){o.get().then(cb);return()=>{}},
 doc(id){return {id,collection:(n)=>q(n),async get(){const x=(DATA[name]||[]).find(r=>r.id===id)||(name==='members'&&id==='u1'?DATA.members[0]:null);return {id,exists:!!x,data:()=>{const c={...x};delete c.id;return c}}},set:async()=>{},update:async()=>{},delete:async()=>{},onSnapshot(cb){this.get().then(cb);return()=>{}}}}
};return o}
const fs=()=>({collection:n=>q(n),batch:()=>({set(){},update(){},delete(){},commit:async()=>{}}),runTransaction:async()=>{}});
fs.FieldValue={serverTimestamp:()=>0,increment:n=>n,arrayUnion:(...a)=>a,arrayRemove:(...a)=>a};fs.Timestamp={fromDate:d=>ts(+d),now:()=>ts(Date.now())};
const user={uid:'u1',email:ROLE==='admin'?'kehosea7@gmail.com':'test@example.com',emailVerified:true,displayName:'Test'};
window.firebase={initializeApp(){},auth:()=>({onAuthStateChanged:cb=>setTimeout(()=>cb(user),0),signOut:async()=>{}}),firestore:fs,storage:()=>({ref:()=>({})})};
})();
