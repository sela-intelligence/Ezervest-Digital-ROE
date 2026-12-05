/* NowPay bank transfer instructions screen — modern professional styling (self-injected) */
(function(){if(document.getElementById('np-ins-style'))return;const st=document.createElement('style');st.id='np-ins-style';st.textContent=`
.np-page .np-ins{max-width:720px;margin:14px 0 28px;padding:26px;border:1px solid #dde6f6;border-radius:22px;background:#fff;box-shadow:0 1px 2px rgba(6,43,114,.05),0 14px 36px rgba(6,43,114,.09)}
.np-page .np-ins .np-back{display:inline-flex;align-items:center;margin:0 0 20px;padding:8px 14px;border:1px solid #dde6f6;border-radius:30px;background:#f5f8ff;color:#0D3990;font-size:12.5px;font-weight:700}
.np-page .np-ins-head{display:flex;align-items:center;gap:16px}
.np-page .np-ins-logo{flex:none;display:grid;place-items:center;width:64px;height:64px;border-radius:18px;background:#fff;border:1px solid #e6edf9;box-shadow:0 4px 12px rgba(6,43,114,.08)}
.np-page .np-ins-logo svg{width:44px;height:44px;display:block}
.np-page .np-ins-head h2{margin:8px 0 0;font-size:clamp(22px,4.6vw,28px);line-height:1.15;letter-spacing:-.03em;color:#062B72}
.np-page .np-ins .np-step{display:inline-block;margin-left:8px;padding:3px 9px;border-radius:30px;background:#e8effc;color:#0D3990;font-size:10px;font-weight:700;letter-spacing:.05em;vertical-align:1px}
.np-page .np-ins-lead{margin:18px 0 26px!important;font-size:14.5px!important;line-height:1.6;color:#5d6b82!important}
.np-page .np-ins-block{display:flex;gap:16px;align-items:flex-start;margin:0 0 26px}
.np-page .np-ins-num{flex:none;display:grid;place-items:center;width:30px;height:30px;margin-top:2px;border-radius:50%;background:linear-gradient(145deg,#062B72,#0D3990);color:#EDBB4A;font-size:13px;font-weight:800;box-shadow:0 4px 10px rgba(6,43,114,.25)}
.np-page .np-ins-body{flex:1;min-width:0}
.np-page .np-ins .np-copy-warning{margin:0 0 16px;padding:18px;border:1px solid #f1cdc9;border-left:5px solid #c9342d;border-radius:14px;background:linear-gradient(180deg,#fff6f5,#fff0ef)}
.np-page .np-ins .np-copy-warning b{font-size:12.5px;letter-spacing:.04em}
.np-page .np-ins .np-copy-warning p{margin:5px 0 0;font-size:13px;line-height:1.5}
.np-page .np-ins .np-copy-account{margin:0 0 12px;padding:18px;gap:14px;border:1px solid #dde6f6;border-radius:16px;background:#f8faff}
.np-page .np-ins .np-copy-account small{font-size:10.5px}
.np-page .np-ins .np-copy-account input{font-size:22px;letter-spacing:.05em;font-variant-numeric:tabular-nums}
.np-page .np-ins .np-copy-button{min-height:46px;padding:0 20px;border-radius:12px;background:linear-gradient(135deg,#062B72,#0D3990);color:#fff;font-size:13px;box-shadow:0 6px 14px rgba(6,43,114,.22)}
.np-page .np-ins .np-confirm-copy{min-height:48px;margin:0;border:1.5px solid #cbdaf3;border-radius:12px;background:#fff;color:#0D3990;font-size:13.5px}
.np-page .np-ins .np-confirm-copy:not(:disabled):hover{border-color:#0D3990;background:#f5f8ff}
.np-page .np-ins .np-ussd-code{margin:0;padding:20px 22px;gap:10px;border:0;border-radius:16px;background:linear-gradient(135deg,#041a4a 0%,#062B72 60%,#0D3990 100%);box-shadow:0 10px 24px rgba(6,43,114,.22)}
.np-page .np-ins .np-ussd-code small{color:#EDBB4A;font-size:10.5px}
.np-page .np-ins .np-ussd-code strong{color:#fff;font-size:clamp(24px,6vw,34px);letter-spacing:.05em}
.np-page .np-ins a.np-ussd-dial{display:grid;text-decoration:none;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
.np-page .np-ins a.np-ussd-dial:hover{transform:translateY(-2px);box-shadow:0 14px 30px rgba(6,43,114,.3)}
.np-page .np-ins a.np-ussd-dial:active{transform:scale(.99)}
.np-page .np-ins a.np-ussd-dial:focus-visible{outline:3px solid #EDBB4A;outline-offset:3px}
.np-page .np-dial-hint{display:inline-flex;align-items:center;justify-self:start;gap:6px;margin-top:2px;padding:6px 12px;border-radius:30px;background:rgba(237,187,74,.16);border:1px solid rgba(237,187,74,.35);color:#EDBB4A;font-size:12px;font-weight:650}
.np-page .np-dial-hint::before{content:"☎";font-size:13px}
.np-page .np-ins-actions{padding-top:22px;border-top:1px solid #e6edf9}
.np-page .np-ins .np-continue-button{width:100%;min-height:54px;margin:0;display:flex;align-items:center;justify-content:space-between;padding:0 22px;border:0;border-radius:14px;background:linear-gradient(135deg,#062B72,#0D3990);color:#fff;font-size:15px;font-weight:750;box-shadow:0 10px 22px rgba(6,43,114,.25);cursor:pointer}
.np-page .np-ins .np-continue-button span{color:#EDBB4A;font-size:20px}
.np-page .np-ins .np-continue-button:disabled{background:#e4eaf6;color:#8a97ad;box-shadow:none;cursor:not-allowed}
.np-page .np-ins .np-continue-button:disabled span{color:#b4bfd2}
.np-page .np-ins .np-usdd-note{margin:14px 0 0!important;font-size:12px!important;line-height:1.5;color:#7a879b!important}
@media(max-width:700px){
.np-page .np-ins{padding:20px 16px;border-radius:18px}
.np-page .np-ins-block{gap:12px;margin-bottom:22px}
.np-page .np-ins-num{width:26px;height:26px;font-size:12px}
.np-page .np-ins .np-copy-account{flex-direction:column;align-items:stretch;padding:16px}
.np-page .np-ins .np-copy-button{width:100%}
.np-page .np-ins-logo{width:56px;height:56px;border-radius:16px}
.np-page .np-ins-logo svg{width:40px;height:40px}
}

#app .np-page .np-cat-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:14px 0 16px}
#app .np-page .np-cat{appearance:none;-webkit-appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:74px;padding:10px 6px;border:1.5px solid #D5E0F5;border-radius:14px;background:#fff;color:#0F1F3D;font:inherit;text-align:center;cursor:pointer;transition:transform .15s,border-color .2s,background .2s,box-shadow .2s;-webkit-tap-highlight-color:transparent}
#app .np-page .np-cat b{font-size:14px;font-weight:750}
#app .np-page .np-cat small{font-size:10.5px;line-height:1.3;color:#64748B;font-weight:500}
#app .np-page .np-cat:active{transform:scale(.96)}
#app .np-page .np-cat.on{border-color:#0D3990;background:#EEF3FD;box-shadow:0 0 0 3px rgba(13,57,144,.12)}
#app .np-page .np-cat:disabled{opacity:.6;cursor:not-allowed}
#app .np-page .np-success-note{margin:12px 0 0;padding:11px 13px;border-radius:12px;background:#E5F6EA;color:#14532D;font-size:13px;line-height:1.5}
#app .np-page .np-continue-button{width:100%;margin:6px 0 10px}
@media(max-width:560px){#app .np-page .np-cat small{display:none}#app .np-page .np-cat{min-height:56px}}
`;document.head.appendChild(st)})();
/* NowPay network screen and activity card — modern professional styling (self-injected) */
(function(){if(document.getElementById('np-modern-style'))return;const st=document.createElement('style');st.id='np-modern-style';st.textContent=`
.np-page .np-intro-net{padding:14px 0 30px}
.np-page .np-intro-net .np-eyebrow{display:inline-block}
.np-page .np-step{display:inline-block;margin-left:10px;padding:4px 10px;border-radius:30px;background:#e8effc;color:#0D3990;font-size:10.5px;font-weight:700;letter-spacing:.06em;vertical-align:1px}
.np-page .np-intro-net h1{margin:12px 0 10px;font-size:clamp(30px,5vw,40px);line-height:1.12;letter-spacing:-.035em;color:#062B72}
.np-page .np-intro-net p{max-width:520px;font-size:15px;line-height:1.6;color:#5d6b82}
.np-page .np-net-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin:6px 0 42px}
.np-page .np-network-card.np-net{position:relative;overflow:hidden;min-height:132px;padding:26px 26px 26px 30px;gap:20px;border:1px solid #dde6f6;border-radius:20px;background:linear-gradient(180deg,#fff 0%,#f8faff 100%);box-shadow:0 1px 2px rgba(6,43,114,.05),0 10px 30px rgba(6,43,114,.08);transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease}
.np-page .np-network-card.np-net::before{content:"";position:absolute;left:0;top:0;bottom:0;width:6px}
.np-page .np-network-mtn.np-net::before{background:#FFCC00}
.np-page .np-network-airtel.np-net::before{background:#E40000}
.np-page .np-network-card.np-net:hover{transform:translateY(-3px);box-shadow:0 2px 4px rgba(6,43,114,.06),0 18px 40px rgba(6,43,114,.14)}
.np-page .np-network-mtn.np-net:hover{border-color:#FFCC00}
.np-page .np-network-airtel.np-net:hover{border-color:#E40000}
.np-page .np-network-card.np-net:focus-visible{outline:3px solid #C89021;outline-offset:2px}
.np-page .np-net-logo{flex:none;display:grid;place-items:center;width:68px;height:68px;border-radius:18px;background:#fff;border:1px solid #e6edf9;box-shadow:0 4px 12px rgba(6,43,114,.08)}
.np-page .np-net-logo svg{display:block;width:46px;height:46px}
.np-page .np-net-text{display:grid;gap:6px;flex:1;min-width:0}
.np-page .np-network-card.np-net b{font-size:21px;font-weight:800;letter-spacing:-.02em;color:#062B72}
.np-page .np-network-card.np-net small{font-size:13px;line-height:1.4;color:#6b7a92}
.np-page .np-net-go{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;background:#eef3fd;color:#0D3990;font-size:18px;font-weight:700;transition:background .2s ease,color .2s ease}
.np-page .np-network-card.np-net:hover .np-net-go{background:#062B72;color:#EDBB4A}
.np-page .np-history{margin:12px 0 24px;padding:0;border:1px solid #dde6f6;border-radius:20px;background:#fff;box-shadow:0 1px 2px rgba(6,43,114,.05),0 10px 30px rgba(6,43,114,.07);overflow:hidden}
.np-page .np-history .np-section-head{margin:0;padding:22px 26px;background:linear-gradient(135deg,#062B72 0%,#0D3990 100%);border-bottom:3px solid #C89021;align-items:center}
.np-page .np-history .np-section-head h3{margin:4px 0 0;font-size:20px;letter-spacing:-.02em;color:#fff}
.np-page .np-history .np-eyebrow{color:#EDBB4A}
.np-page .np-history .np-count{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.18)}
.np-page .np-history .np-table-wrap{padding:8px 14px 14px}
.np-page .np-history .np-empty-copy{margin:26px;padding:34px 20px;border:1.5px dashed #cdd9ee;border-radius:16px;background:#f8faff;text-align:center;font-size:14px;color:#6b7a92}
.np-page .np-history .np-empty-copy::before{content:"▤";display:grid;place-items:center;width:46px;height:46px;margin:0 auto 12px;border-radius:14px;background:#e8effc;color:#0D3990;font-size:20px}
@media(max-width:700px){
.np-page .np-intro-net{padding:8px 0 24px}
.np-page .np-net-grid{grid-template-columns:1fr;gap:18px;margin:4px 0 34px}
.np-page .np-network-card.np-net{min-height:110px;padding:20px 18px 20px 24px;gap:16px;border-radius:18px}
.np-page .np-net-logo{width:60px;height:60px;border-radius:16px}
.np-page .np-net-logo svg{width:42px;height:42px}
.np-page .np-network-card.np-net b{font-size:19px}
.np-page .np-history{border-radius:18px}
.np-page .np-history .np-section-head{padding:18px 20px}
.np-page .np-history .np-empty-copy{margin:18px;padding:28px 16px}
}
@media(prefers-reduced-motion:reduce){.np-page .np-network-card.np-net,.np-page .np-net-go{transition:none}.np-page .np-network-card.np-net:hover{transform:none}}
`;document.head.appendChild(st)})();
/* NowPay modern layout v2 — logo-only network row, gold activity heading (self-injected) */
(function(){if(document.getElementById('np-modern2-style'))return;const st=document.createElement('style');st.id='np-modern2-style';st.textContent=`
#app .np-page{max-width:760px;padding:22px 18px 120px}
#app .np-page .np-intro-net{padding:6px 0 18px}
#app .np-page .np-intro-net h1{margin:14px 0 8px;font-size:clamp(30px,8vw,40px);font-weight:800;letter-spacing:-.04em;color:#062B72}
#app .np-page .np-intro-net p{margin:0;max-width:460px;font-size:15px;line-height:1.55;color:#5d6b82}
#app .np-page .np-progress{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:260px;margin:14px 0 4px}
#app .np-page .np-progress i{display:block;height:5px;border-radius:5px;background:#dfe7f6}
#app .np-page .np-progress i.on{background:linear-gradient(90deg,#C89021,#EDBB4A)}
#app .np-page .np-net-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:8px 0 34px}
#app .np-page .np-net-row .np-network-card.np-net{display:grid;place-items:center;min-height:0;aspect-ratio:3/2;padding:0;gap:0;border:1px solid #dde6f6;border-radius:22px;background:#fff;box-shadow:0 1px 2px rgba(6,43,114,.05),0 14px 34px rgba(6,43,114,.10);-webkit-tap-highlight-color:transparent}
#app .np-page .np-net-row .np-network-card.np-net::before{left:0;right:0;top:0;bottom:auto;width:auto;height:7px}
#app .np-page .np-net-row .np-net-logo{width:auto;height:auto;border:0;border-radius:0;background:transparent;box-shadow:none}
#app .np-page .np-net-row .np-net-logo svg{width:min(24vw,104px);height:min(24vw,104px);max-width:100%}
#app .np-page .np-net-row .np-network-card.np-net:active{transform:scale(.97)}
#app .np-page .np-history{margin:8px 0 24px;border-radius:24px;border:1px solid #dde6f6;box-shadow:0 14px 34px rgba(6,43,114,.10)}
#app .np-page .np-history .np-section-head{padding:24px 26px 22px;background:linear-gradient(135deg,#041a4a 0%,#062B72 55%,#0D3990 100%);border-bottom:3px solid #C89021}
#app .np-page .np-history .np-section-head .np-eyebrow{color:#fff;opacity:.75}
#app .np-page .np-history .np-section-head h3{margin:6px 0 0!important;font-size:22px;font-weight:800;letter-spacing:-.02em;color:#EDBB4A!important;-webkit-text-fill-color:#EDBB4A!important}
#app .np-page .np-history .np-empty-copy{margin:22px;padding:34px 18px;border-radius:18px}
@media(max-width:700px){#app .np-page{padding:16px 16px 120px}#app .np-page .np-net-row{gap:14px}#app .np-page .np-net-row .np-network-card.np-net{border-radius:22px}#app .np-page .np-history .np-section-head{padding:20px 20px 18px}}
#app .np-page .np-ins{position:relative}
#app .np-page .np-ins>.np-ins-logo{position:absolute;top:14px;right:16px;width:52px;height:52px;border-radius:15px;margin:0}
#app .np-page .np-ins>.np-ins-logo svg{width:36px;height:36px}
#app .np-page .np-ins .np-ins-head{display:block;text-align:center}
#app .np-page .np-ins .np-ins-head .np-eyebrow,#app .np-page .np-ins .np-ins-head .np-step{display:inline-block}
#app .np-page .np-ins .np-ins-head .np-progress{margin:10px auto 0;max-width:150px}
#app .np-page .np-ins .np-ins-head h2{text-align:center}
#app .np-page .np-ins .np-copied-note{margin:10px 2px 0;font-size:13.5px;font-weight:700;color:#16794a;display:flex;align-items:center;gap:6px}
#app .np-page .np-ins{overflow-x:clip}
@media(prefers-reduced-motion:reduce){#app .np-page .np-net-row .np-network-card.np-net:active{transform:none}}
`;document.head.appendChild(st)})();
/* NowPay Step 2 modern layout v3 (self-injected) */
(function(){if(document.getElementById('np-modern3-style'))return;const st=document.createElement('style');st.id='np-modern3-style';st.textContent=`
#app .np-page .np-ins{margin:10px 0 40px;padding:22px 18px}
#app .np-page .np-ins .np-ins-head{gap:14px;align-items:center;margin-bottom:4px}
#app .np-page .np-ins .np-ins-logo{width:60px;height:60px;border-radius:18px}
#app .np-page .np-ins .np-ins-head h2{margin:8px 0 0;font-size:clamp(20px,5.6vw,26px);line-height:1.15;letter-spacing:-.03em}
#app .np-page .np-ins .np-ins-head .np-progress{margin:10px 0 0;max-width:150px}
#app .np-page .np-ins .np-ins-lead{margin:14px 0 20px!important;font-size:14px!important}
#app .np-page .np-ins .np-ins-block{position:relative;display:block;margin:0 0 16px}
#app .np-page .np-ins .np-ins-num{position:absolute;z-index:2;top:-11px;left:-7px;width:26px;height:26px;margin:0;font-size:12px}
#app .np-page .np-ins .np-ins-body{width:100%}
#app .np-page .np-ins .np-copy-warning{display:flex;gap:10px;margin:0 0 10px;padding:16px 14px 14px 16px}
#app .np-page .np-ins .np-warning-icon{width:24px;height:24px;flex-basis:24px;font-size:15px}
#app .np-page .np-ins .np-copy-warning b{font-size:11.5px;line-height:1.35}
#app .np-page .np-ins .np-copy-warning p{font-size:12.5px;line-height:1.45}
#app .np-page .np-ins .np-copy-account{padding:14px;gap:10px;margin:0}
#app .np-page .np-ins .np-copy-account input{width:100%;padding:12px 14px;border:1px solid #dde6f6;border-radius:12px;background:#fff;font-size:20px}
#app .np-page .np-ins .np-copy-button{width:100%;min-height:48px;border:0!important;border-radius:12px;background:linear-gradient(135deg,#062B72,#0D3990)!important;color:#fff!important;font-size:14px;font-weight:750;box-shadow:0 6px 14px rgba(6,43,114,.25)}
#app .np-page .np-ins .np-copy-button.np-copied{background:linear-gradient(135deg,#16794a,#1f9a60)!important}
#app .np-page .np-ins a.np-pay-dial{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:54px;margin:0;padding:0 22px;border:0;border-radius:14px;background:linear-gradient(135deg,#C89021,#EDBB4A);box-shadow:0 8px 18px rgba(200,144,33,.32);text-decoration:none}
#app .np-page .np-ins a.np-pay-dial strong{margin:0;font-size:17px;font-weight:800;letter-spacing:.02em;color:#062B72}
#app .np-page .np-ins a.np-pay-dial .np-pay-arrow{font-size:20px;font-weight:800;color:#062B72}
#app .np-page .np-ins .np-ins-actions{padding-top:18px;margin-top:6px}
#app .np-page .np-ins a.np-pay-dial{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;width:92px;height:92px;min-height:0;aspect-ratio:1/1;margin:6px auto 4px;padding:0;border:0;border-radius:50%;background:radial-gradient(circle at 32% 26%,#F8DC86 0%,#EDBB4A 40%,#C89021 100%);box-shadow:0 0 0 6px rgba(237,187,74,.2),0 0 0 13px rgba(237,187,74,.09),0 14px 26px rgba(200,144,33,.4),inset 0 2px 3px rgba(255,255,255,.55);-webkit-tap-highlight-color:transparent}
#app .np-page .np-ins a.np-pay-dial strong{font-size:21px;line-height:1;letter-spacing:.03em}
#app .np-page .np-ins a.np-pay-dial .np-pay-arrow{font-size:19px;line-height:1}
#app .np-page .np-ins a.np-pay-dial:active{transform:scale(.95)}
`;document.head.appendChild(st)})();
/* NOWPAY — member payment instructions and auditable payment journey submissions.
   This module records a member's declared payment intent; it does not process or verify a bank transfer. */
let nowPayKind='',nowPayAmount='',nowPayJourney=null,nowPayBank=null,nowPayRows=[],nowPayBusy=false,nowPayLoaded=false,nowPayError='',nowPayNetwork='',nowPayCopied=false,nowPayStage='network';
const NOWPAY_TYPES={subscription:{label:'Subscribe',type:'subscription',hint:'Annual membership subscription'},saving:{label:'Save',type:'saving',hint:'Your savings contribution'},fine:{label:'Pay Fine',type:'fine',hint:'Payment of an Ezervest fine'}};
const nowPayOfficer=()=>!!(me&&((me.role==='cfo'&&me.status==='active')||(me.role==='admin'&&U&&(U.email||'').toLowerCase()===ADMIN&&U.emailVerified===true)));
const nowPayDate=v=>v&&v.toDate?v.toDate().toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'Just submitted';
const nowPayLoad=async()=>{
 if(nowPayLoaded||nowPayBusy)return;nowPayBusy=true;nowPayError='';
 try{
  const [bs,rs]=await Promise.all([
   db.collection('nowPaySettings').doc('bankAccount').get(),
   nowPayOfficer()?db.collection('nowPayJourneys').get():db.collection('nowPayJourneys').where('uid','==',U.uid).get()
  ]);
  nowPayBank=bs.exists?bs.data():null;
  nowPayRows=rs.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>{const x=a.createdAt&&a.createdAt.toMillis?a.createdAt.toMillis():0,y=b.createdAt&&b.createdAt.toMillis?b.createdAt.toMillis():0;return y-x});
  nowPayLoaded=true;
  await nowPayReconcile(nowPayRows);
 }catch(e){console.warn('NowPay records could not be loaded:',e);nowPayLoaded=true;nowPayError='Some NowPay information could not be loaded. Check your connection and try again.';}
 finally{nowPayBusy=false;if(tab==='nowpay')render();}
};
function nowPayHomeCard(){return `<button type="button" class="np-home-card" onclick="goTab('nowpay')" aria-label="Open NowPay"><span>NowPay</span></button>`}
function nowPaySelectNetwork(network){if(!['mtn','airtel'].includes(network))return;nowPayNetwork=network;nowPayCopied=false;nowPayAmount='';nowPayJourney=null;nowPayStage='instructions';render();window.scrollTo(0,0)}
function nowPayCopyAccount(){const account=String(nowPayBank?.accountNumber||'').trim();if(!account){alert('The bank account number has not been configured by the CFO or Administrator.');return;}const markCopied=()=>{nowPayCopied=true;render();};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(account).then(markCopied).catch(()=>{const box=$('npAccountCopyValue');if(box){box.focus();box.select();}alert('Your browser blocked automatic copying. Please press and hold the highlighted account number to copy it, then continue.');nowPayCopied=true;render();setTimeout(()=>{const b=$('npAccountCopyValue');if(b){b.focus();b.select();}},0);});}else{const box=$('npAccountCopyValue');if(box){box.focus();box.select();}alert('Your browser blocked automatic copying. Please press and hold the highlighted account number to copy it, then continue.');nowPayCopied=true;render();setTimeout(()=>{const b=$('npAccountCopyValue');if(b){b.focus();b.select();}},0);}}
function nowPayConfirmCopied(){if(!nowPayBank?.accountNumber)return;nowPayCopied=true;render()}
function nowPayStart(kind){if(!NOWPAY_TYPES[kind])return;nowPayKind=kind;nowPayAmount='';nowPayJourney=null;nowPayStage='amount';render();window.scrollTo(0,0)}
function nowPayBack(){if(nowPayStage==='amount'){nowPayJourney=null;nowPayStage='instructions';}else{nowPayNetwork='';nowPayCopied=false;nowPayStage='network';}render();window.scrollTo(0,0)}
function nowPayContinue(){nowPayStage='amount';render();window.scrollTo(0,0)}
function nowPaySetKind(k){if(!NOWPAY_TYPES[k]||nowPayJourney)return;const i=$('nowPayAmount');if(i)nowPayAmount=i.value;nowPayKind=k;render()}
function nowPayPage(){
 if(!nowPayLoaded&&!nowPayBusy)setTimeout(nowPayLoad,0);
 const officer=nowPayOfficer(),items=Object.entries(NOWPAY_TYPES),
 bank=nowPayBank,
 bankHtml=bank?`<section class="np-bank-card"><div class="np-section-head"><div><span class="np-eyebrow">PAYMENT DESTINATION</span><h3>Bank Account</h3></div><span class="np-secure">Bank details</span></div><div class="np-bank-grid"><div><small>Bank</small><b>${esc(bank.bankName||'—')}</b></div><div><small>Account name</small><b>${esc(bank.accountName||'—')}</b></div><div><small>Account number</small><b>${esc(bank.accountNumber||'—')}</b></div><div><small>Branch</small><b>${esc(bank.branch||'—')}</b></div></div>${bank.instructions?`<p class="np-instructions">${esc(bank.instructions)}</p>`:''}<p class="np-reminder">Use your member name and payment category as the transfer reference. Keep your bank confirmation for your records. Your payment remains pending until it is checked and recorded by Ezervest.</p></section>`:`<section class="np-empty"><b>Bank details are not available yet.</b><p>The CFO or Administrator must add the approved bank account before members can proceed.</p></section>`,
 history=nowPayRows.length?`<section class="np-history"><div class="np-section-head"><div><span class="np-eyebrow">ACTIVITY</span><h3>${officer?'Member payment journeys':'Your payment journey'}</h3></div><span class="np-count">${nowPayRows.length} record${nowPayRows.length===1?'':'s'}</span></div><div class="np-table-wrap"><table><thead><tr>${officer?'<th>Member</th>':''}<th>Payment</th><th>Amount</th><th>Submitted</th><th>Status</th></tr></thead><tbody>${nowPayRows.map(r=>`<tr>${officer?`<td><b>${esc(r.memberName||'Member')}</b><small>${esc(r.memberEmail||'')}</small></td>`:''}<td>${esc(NOWPAY_TYPES[r.category]?.label||r.category||'Payment')}</td><td><b>${NF(r.amount)}</b></td><td>${nowPayDate(r.createdAt)}</td><td>${nowPayStatusCell(r)}</td></tr>`).join('')}</tbody></table></div></section>`:`<section class="np-history"><div class="np-section-head"><div><span class="np-eyebrow">ACTIVITY</span><h3>${officer?'Member payment journeys':'Your payment journey'}</h3></div></div><p class="np-empty-copy">No payment journeys have been submitted yet.</p></section>`;
 const npLogo={mtn:`<svg viewBox="0 0 72 72" width="44" height="44" role="img" aria-label="MTN logo"><ellipse cx="36" cy="36" rx="33" ry="21" fill="#FFCC00"/><text x="36" y="43.5" text-anchor="middle" font-family="Arial Black,Arial,Helvetica,sans-serif" font-weight="900" font-size="21" fill="#0b0b0b" letter-spacing="-.5">MTN</text></svg>`,airtel:`<svg viewBox="0 0 72 72" width="44" height="44" role="img" aria-label="Airtel logo"><rect x="3" y="14" width="66" height="44" rx="12" fill="#E40000"/><text x="36" y="43" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="21" fill="#fff" letter-spacing="-.6">airtel</text></svg>`},
 networkScreen=`<section class="np-intro np-intro-net"><span class="np-eyebrow">EZERVEST · NOWPAY</span><span class="np-step">Step 1 of 3</span><div class="np-progress" aria-hidden="true"><i class="on"></i><i></i><i></i></div><h1>Choose your network</h1><p>Select the mobile money network you will use to make your bank transfer.</p></section><div class="np-network-grid np-net-grid np-net-row"><button type="button" class="np-network-card np-network-mtn np-net" onclick="nowPaySelectNetwork('mtn')" aria-label="Pay using MTN Mobile Money"><span class="np-net-logo">${npLogo.mtn}</span></button><button type="button" class="np-network-card np-network-airtel np-net" onclick="nowPaySelectNetwork('airtel')" aria-label="Pay using Airtel Money"><span class="np-net-logo">${npLogo.airtel}</span></button></div>`;
 const instructionScreen=nowPayStage==='instructions'?`<section class="np-instruction-card np-ins"><button type="button" class="np-back" onclick="nowPayBack()">← Choose network</button><span class="np-ins-logo">${npLogo[nowPayNetwork]||''}</span><div class="np-ins-head"><div><span class="np-eyebrow">${nowPayNetwork==='mtn'?'MTN MOBILE MONEY':'AIRTEL MONEY'}</span><span class="np-step">Step 2 of 3</span><div class="np-progress" aria-hidden="true"><i class="on"></i><i class="on"></i><i></i></div><h2>${nowPayNetwork==='mtn'?'MTN bank transfer menu':'Airtel bank transfer menu'}</h2></div></div><p class="np-ins-lead">Use this menu sequence on your phone to reach the Stanbic bank transfer option.</p><div class="np-ins-block"><span class="np-ins-num">1</span><div class="np-ins-body"><div class="np-copy-warning"><span class="np-warning-icon" aria-hidden="true">!</span><div><b>COPY THE BANK ACCOUNT NUMBER FIRST</b><p>Copy and keep the account number before leaving this screen to open your mobile money menu.</p></div></div>${bank?`<div class="np-copy-account"><div><small>STANBIC BANK ACCOUNT NUMBER</small><input id="npAccountCopyValue" value="${esc(bank.accountNumber||'')}" readonly aria-label="Bank account number"></div><button type="button" class="np-copy-button" onclick="nowPayCopyAccount()">Copy number</button></div>${nowPayCopied?`<p class="np-copied-note" role="status">✓ Account number copied</p>`:''}`:`<div class="np-empty"><b>Bank account not configured</b><p>The CFO or Administrator must add the approved bank account before members can continue.</p></div>`}</div></div><div class="np-ins-block"><span class="np-ins-num">2</span><div class="np-ins-body"><a class="np-ussd-code np-ussd-dial np-pay-dial" href="tel:${(nowPayNetwork==='mtn'?'*165*6*1*2*2#':'*185*7*1*7*2#').replace('#','%23')}" aria-label="Pay: open the USSD menu sequence in your phone dialer"><strong>Pay</strong></a></div></div><div class="np-ins-actions"><button type="button" class="np-pay-button np-continue-button" onclick="nowPayContinue()">I have paid · Continue <span>→</span></button><p class="np-usdd-note">The code is a menu sequence for guidance. Your mobile network may require you to select each menu option manually.</p></div></section>`:'';
 const catPick=Object.entries(NOWPAY_TYPES).map(([k,v])=>`<button type="button" class="np-cat${nowPayKind===k?' on':''}" aria-pressed="${nowPayKind===k}" onclick="nowPaySetKind('${k}')" ${nowPayJourney?'disabled':''}><b>${v.label}</b><small>${v.hint}</small></button>`).join(''),
 amountScreen=nowPayStage==='amount'?`<section class="np-form-card"><button type="button" class="np-back" onclick="nowPayBack()">← Instructions</button><span class="np-eyebrow">PAYMENT DETAILS</span><span class="np-step">Step 3 of 3</span><div class="np-progress" aria-hidden="true"><i class="on"></i><i class="on"></i><i class="on"></i></div><h2>Confirm your payment</h2><p>Choose what this payment is for, then enter the amount in Uganda Shillings.</p><div class="np-cat-row" role="group" aria-label="Payment category">${catPick}</div><label class="np-amount-label" for="nowPayAmount">Amount in UGX</label><div class="np-amount-input"><span>UGX</span><input id="nowPayAmount" type="number" min="1" max="1000000000" step="1" inputmode="numeric" placeholder="0" value="${esc(nowPayAmount)}" oninput="nowPayAmount=this.value" ${nowPayJourney?'disabled':''}></div><div class="np-pay-total"><span>${nowPayKind?esc(NOWPAY_TYPES[nowPayKind].label):'Select a category'}</span><b id="nowPayTotal">${NF(Number(nowPayAmount)||0)}</b></div><button type="button" class="np-pay-button" onclick="nowPaySubmit()" ${!bank||nowPayJourney||!nowPayKind?'disabled':''}>${nowPayJourney?'Payment recorded':'Record payment'} <span>→</span></button>${!bank?'<p class="np-inline-note">Payment cannot continue until the approved bank account is configured.</p>':''}${!nowPayKind&&!nowPayJourney?'<p class="np-inline-note">Choose Subscribe, Save or Pay Fine to continue.</p>':''}${nowPayJourney?`<p class="np-success-note" role="status">✓ Recorded as <b>${esc(NOWPAY_TYPES[nowPayJourney.category]?.label||nowPayJourney.category)}</b>. After the CFO confirms the money in the bank, it will appear in your statement under <b>${esc(LB[nowPayJourney.category]||nowPayJourney.category)}</b>.</p>`:''}</section>${nowPayJourney?bankHtml:''}`:'';
 const bankAdmin=officer?`<section class="np-admin-card"><div class="np-section-head"><div><span class="np-eyebrow">FINANCE CONTROL</span><h3>Bank account details</h3><p>Manage the account members see when they tap Pay.</p></div><span class="np-admin-badge">${me.role==='cfo'?'CFO':'Administrator'}</span></div><form class="np-bank-form" onsubmit="nowPaySaveBank(event)"><label>Bank name<input id="npBankName" maxlength="100" required value="${esc(bank?.bankName||'')}"></label><label>Account name<input id="npAccountName" maxlength="120" required value="${esc(bank?.accountName||'')}"></label><label>Account number<input id="npAccountNumber" maxlength="50" required value="${esc(bank?.accountNumber||'')}"></label><label>Branch (optional)<input id="npBranch" maxlength="100" value="${esc(bank?.branch||'')}"></label><label class="np-full">Payment instructions (optional)<textarea id="npInstructions" maxlength="500" rows="3">${esc(bank?.instructions||'')}</textarea></label><div class="np-full np-form-actions"><button type="submit" class="np-save-button" ${nowPayBusy?'disabled':''}>Save bank details</button><span id="npBankMessage" role="status"></span></div></form></section>`:'';
 return `<div class="np-page">${nowPayError?`<div class="np-alert">${esc(nowPayError)} <button type="button" onclick="nowPayLoaded=false;nowPayLoad()">Retry</button></div>`:''}${nowPayBusy&&!nowPayLoaded?'<div class="np-loading">Loading NowPay…</div>':''}${instructionScreen||(nowPayStage==='network'?networkScreen:amountScreen)}${bankAdmin}${history}</div>`;
}
async function nowPaySubmit(){
 const input=$('nowPayAmount'),amount=Number(input&&input.value);
 if(!Number.isSafeInteger(amount)||amount<=0||amount>1000000000){alert('Enter a valid whole-number amount in UGX.');return;}
 if(!nowPayBank){alert('The approved bank account has not been configured yet.');return;}
 if(!NOWPAY_TYPES[nowPayKind]){alert('Choose Subscribe, Save or Pay Fine first.');return;}
 if(nowPayBusy)return;nowPayBusy=true;
 try{
  const record={uid:U.uid,memberName:me.name||'Ezervest Member',memberEmail:U.email||'',category:nowPayKind,amount,currency:'UGX',status:'awaiting_bank_payment',createdAt:TS(),bankDetailsSnapshot:{bankName:nowPayBank.bankName||'',accountName:nowPayBank.accountName||'',accountNumber:nowPayBank.accountNumber||'',branch:nowPayBank.branch||'',instructions:nowPayBank.instructions||''}};
  const ref=await db.collection('nowPayJourneys').add(record);nowPayJourney={id:ref.id,...record};nowPayAmount=String(amount);nowPayRows.unshift(nowPayJourney);render();
 }catch(e){console.error('NowPay journey submission failed:',e);alert(e.code==='permission-denied'?'Your account is not authorised to submit this payment journey.':'Could not save your payment journey. Please try again.');}
 finally{nowPayBusy=false;}
}
async function nowPaySaveBank(e){
 e.preventDefault();if(!nowPayOfficer())return alert('Only the CFO or Administrator can manage bank details.');
 const bankName=$('npBankName').value.trim(),accountName=$('npAccountName').value.trim(),accountNumber=$('npAccountNumber').value.trim(),branch=$('npBranch').value.trim(),instructions=$('npInstructions').value.trim(),msg=$('npBankMessage');
 if(!bankName||!accountName||!accountNumber){msg.textContent='Complete the bank, account name and account number.';return;}
 const btn=e.submitter;if(btn){btn.disabled=true;btn.textContent='Saving…';}
 try{await db.collection('nowPaySettings').doc('bankAccount').set({bankName,accountName,accountNumber,branch,instructions,updatedBy:U.uid,updatedAt:TS()});nowPayBank={bankName,accountName,accountNumber,branch,instructions};msg.textContent='Bank details saved successfully.';msg.className='np-success';}
 catch(err){console.error('NowPay bank details save failed:',err);msg.textContent='Could not save bank details. Check your permissions and try again.';msg.className='np-error';}
 finally{if(btn){btn.disabled=false;btn.textContent='Save bank details';}}
}

/* NOWPAY <-> CFO RECONCILIATION
   Every member payment journey is mirrored as ONE pending ledger entry in the CFO space (id 'np'+journeyId, so it can never be duplicated).
   The entry stays pending until the CFO confirms the money reached the company bank account and approves it in Review & approvals.
   Approving credits the member's statement; rejecting records that the transfer was not confirmed. Only the CFO can create or approve it. */
let nowPayEntries={};
const nowPayEntryId=id=>'np'+id;
const nowPayIsEntry=e=>!!e&&String(e.id||'').startsWith('np');
function nowPayIndex(){nowPayEntries={};[...queue,...allA,...mine].forEach(e=>{if(nowPayIsEntry(e))nowPayEntries[e.id]=e})}
function nowPayPendingEntries(){return queue.filter(e=>nowPayIsEntry(e)&&e.status==='pending')}
function nowPayStatusCell(r){
 const e=nowPayEntries[nowPayEntryId(r.id)];
 let label='Awaiting bank payment',cls='';
 if(e&&e.status==='pending'){label='Recorded · awaiting CFO bank confirmation'}
 else if(e&&e.status==='approved'){label='Confirmed in bank · approved';cls=' approved'}
 else if(e&&e.status==='rejected'){label='Not confirmed'+(e.reviewNote?': '+e.reviewNote:'');cls=' rejected'}
 return `<span class="np-status${cls}">${esc(label)}</span>`;
}
function nowPayApprovalCard(){
 if(typeof nowPayIndex==='function')nowPayIndex();
 if(!isCfo())return '';
 const p=nowPayPendingEntries();if(!p.length)return '';
 const total=p.reduce((a,e)=>a+(Number(e.amount)||0),0);
 return `<section class="workspace-section"><h3>NowPay payments awaiting your bank confirmation (${p.length})</h3><p class="s">${NF(total)} declared by members through NowPay. Check the company bank account first. Approve only what has actually arrived, and reject anything that has not. Approved payments are reconciled to the member's statement.</p><button type="button" class="p" onclick="goTab('off')">Review &amp; approve</button></section>`;
}
async function nowPayReconcile(rows){
 nowPayIndex();
 if(!nowPayOfficer()||!Array.isArray(rows))return;
 let made=0;
 for(const r of rows){
  const eid=nowPayEntryId(r.id);if(nowPayEntries[eid])continue;
  try{
   const ex=await db.collection('entries').doc(eid).get();
   if(ex.exists){nowPayEntries[eid]={id:eid,...ex.data()};continue}
   if(!isCfo()||r.status!=='awaiting_bank_payment'||!r.uid||!(Number(r.amount)>0)||!['subscription','saving','fine'].includes(r.category))continue;
   const when=r.createdAt&&r.createdAt.toMillis?new Date(r.createdAt.toMillis()+3*3600*1000):new Date(),date=when.toISOString().slice(0,10),
   b=db.batch(),ref=db.collection('entries').doc(eid);
   b.set(ref,{uid:r.uid,type:r.category,date,amount:Number(r.amount),detail:('NowPay '+((NOWPAY_TYPES[r.category]||{}).label||r.category)+' payment declared by member. Verify '+NF(r.amount)+' in the company bank account before approving. Journey '+String(r.id).slice(0,8)).slice(0,300),status:'pending',createdBy:U.uid,createdAt:TS()});
   auditSet(b,'create','create','entries',eid,'NowPay '+r.category+' '+NF(r.amount)+' recorded pending bank confirmation');
   await b.commit();made++;
  }catch(e){console.warn('NowPay record could not be mirrored to the CFO ledger:',r.id,e&&e.code||e)}
 }
 if(made){await refresh();nowPayIndex();if(typeof render==='function')render()}
}
async function nowPayBootSync(){
 if(!isCfo()||window.__npBoot)return;window.__npBoot=1;
 try{const s=await db.collection('nowPayJourneys').get();await nowPayReconcile(s.docs.map(d=>({id:d.id,...d.data()})))}
 catch(e){console.warn('NowPay sync skipped:',e&&e.code||e)}
}
