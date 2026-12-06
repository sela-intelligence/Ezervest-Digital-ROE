/* OFFLINE (loaded after nowpay.js): lets members open the portal and read what is saved on their device with no connection.
   1) Registers the service worker (firebase-messaging-sw.js) that stores the portal files on the device.
   2) Reads: while offline, Firestore reads come from the on-device cache that state.js turns on (enablePersistence).
   3) Writes: while offline, saving is refused straight away with a clear message instead of hanging on "Sending…".
   4) Shows an "Offline" notice at the top of the page and refreshes the data when the connection returns. */
(function(){
 var off=function(){return navigator.onLine===false};
 // 1) service worker
 if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  var reg=function(){navigator.serviceWorker.register('firebase-messaging-sw.js').then(function(r){try{r.update()}catch(e){}}).catch(function(e){try{console.warn('Offline mode unavailable:',e&&e.message||e)}catch(x){}})};
  if(document.readyState==='complete')reg();else window.addEventListener('load',reg);
 }
 // 2) + 3) Firestore behaviour while offline
 try{
  var fs=firebase.firestore;
  var wrap=function(proto,name,make){var f=proto&&proto[name];if(typeof f!=='function'||f.__ezOff)return;var g=make(f);g.__ezOff=1;proto[name]=g};
  var refuse=function(){var e=new Error('You are offline. Reconnect to the internet, then try again.');e.code='ez/offline';return Promise.reject(e)};
  var cacheRead=function(f){return function(o){if(off()&&!(o&&o.source))o={source:'cache'};return f.call(this,o)}};
  var blockWrite=function(f){return function(){return off()?refuse():f.apply(this,arguments)}};
  wrap(fs.Query.prototype,'get',cacheRead);
  wrap(fs.DocumentReference.prototype,'get',cacheRead);
  ['set','update','delete'].forEach(function(n){wrap(fs.DocumentReference.prototype,n,blockWrite)});
  wrap(fs.CollectionReference.prototype,'add',blockWrite);
  wrap(fs.WriteBatch.prototype,'commit',blockWrite);
  if(typeof db!=='undefined')wrap(Object.getPrototypeOf(db),'runTransaction',blockWrite);
 }catch(e){try{console.warn('Offline data guard not applied:',e&&e.message||e)}catch(x){}}
 // 4) notice + resync
 var bar=null;
 var paint=function(){
  if(off()){
   if(!bar){bar=document.createElement('div');bar.id='ezOffline';bar.setAttribute('role','status');bar.setAttribute('aria-live','polite');
    bar.style.cssText='position:relative;z-index:5;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px 14px;background:#062B72;color:#fff;font:600 13px/1.35 Inter,-apple-system,"Segoe UI",Arial,sans-serif;text-align:center';
    bar.innerHTML='<span aria-hidden="true" style="width:8px;height:8px;border-radius:50%;background:#E0A830;flex:none"></span><span>You are offline. You can read the information saved on this device; changes cannot be saved until you reconnect.</span>';
    document.body.insertBefore(bar,document.body.firstChild)}
  }else if(bar){bar.remove();bar=null}
 };
 window.addEventListener('offline',paint);
 window.addEventListener('online',function(){
  paint();
  try{if(typeof U!=='undefined'&&U&&typeof me!=='undefined'&&me&&typeof refresh==='function'&&typeof render==='function')refresh().then(function(){render()}).catch(function(){})}catch(e){}
 });
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paint);else paint();
})();
