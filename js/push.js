/* Message alerts when the portal is closed (web push). Dormant until EZ_VAPID_KEY is set.
   Firebase console > Project settings > Cloud Messaging > Web configuration > Web Push certificates > Generate key pair,
   then paste the PUBLIC key between the quotes below. Also deploy functions/ (see functions/index.js). */
const EZ_VAPID_KEY='';
const pushSupported=()=>!!EZ_VAPID_KEY&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&typeof cmCanSocial==='function'&&!!me&&cmCanSocial();
const pushTokKey=()=>'ez_push_tok_'+(U?U.uid:'');
let pushSdk=null,pushWrapped=false,pushBusy=false,pushErr='';
function pushLoadSdk(){
 if(window.firebase&&firebase.messaging)return Promise.resolve();
 if(pushSdk)return pushSdk;
 pushSdk=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js';s.onload=res;s.onerror=()=>{pushSdk=null;rej(new Error('Could not load the alerts library. Check your connection.'))};document.head.appendChild(s)});
 return pushSdk;
}
async function pushRegister(){
 await pushLoadSdk();
 const reg=await navigator.serviceWorker.register('firebase-messaging-sw.js');
 await navigator.serviceWorker.ready;
 const tok=await firebase.messaging().getToken({vapidKey:EZ_VAPID_KEY,serviceWorkerRegistration:reg});
 if(!tok)throw new Error('No alert token was issued.');
 await db.collection('pushTokens').doc(tok).set({uid:U.uid,updatedAt:TS()});
 try{localStorage.setItem(pushTokKey(),tok)}catch(e){}
 return tok;
}
/* On sign-out, stop this device receiving the signed-out person's alerts (shared phones). */
async function pushDetach(){
 try{const t=localStorage.getItem(pushTokKey());if(t){await db.collection('pushTokens').doc(t).delete();localStorage.removeItem(pushTokKey())}}catch(e){}
}
function pushInit(){
 try{
  if(!pushSupported())return;
  if(!pushWrapped){pushWrapped=true;const so=auth.signOut.bind(auth);auth.signOut=async function(){try{await Promise.race([pushDetach(),new Promise(r=>setTimeout(r,2500))])}catch(e){}return so()}}
  if(Notification.permission==='granted')pushRegister().catch(e=>console.warn('Message alerts not refreshed:',e&&e.message||e));
 }catch(e){}
}
async function pushEnable(){
 if(pushBusy)return;pushBusy=true;pushErr='';
 try{
  const p=await Notification.requestPermission();
  if(p==='granted')await pushRegister();
 }catch(e){pushErr=e&&e.message||'Could not turn on alerts.'}
 pushBusy=false;if(typeof cmRe==='function')cmRe();
}
function pushCard(){
 if(!pushSupported())return '';
 const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!(window.navigator.standalone||matchMedia('(display-mode: standalone)').matches);
 let body;
 if(Notification.permission==='granted')body='<small>✓ Message alerts are on. Senders see a gold double tick as soon as your device is online, even with the portal closed.</small>';
 else if(Notification.permission==='denied')body='<small>Alerts are blocked in your browser settings. Allow notifications for this site to turn them on.</small>';
 else body=`<small>${ios?'On iPhone, first add Ezervest to your Home Screen. ':''}Get an alert for new messages even when the portal is closed, and let senders see that your device received it.</small><div class="vc-row"><span class="vc-gap"></span><button type="button" class="vc-btn sm" onclick="pushEnable()" ${pushBusy?'disabled':''}>Turn on message alerts</button></div>`;
 return `<section class="vc-card"><h3>Message alerts</h3>${body}${pushErr?`<div class="msg" role="status">${esc(pushErr)}</div>`:''}</section>`;
}
