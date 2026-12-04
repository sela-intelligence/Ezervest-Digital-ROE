/* BROWSER HISTORY / native back-button handling (loaded after state.js).
   Top-level tabs are pushed by goTab() (core.js). This file also records the inner
   screen of pages that have steps or tabs (NowPay, Community, Directory, Voice, Voting),
   so the phone's back/forward buttons move between those screens too. */
(function(){
  const initialTab=window.location.hash==='#menu'?'menu':(window.location.hash?window.location.hash.slice(1):'home');
  history.replaceState({ezervest:true,tab:initialTab},'',window.location.href);

  function snap(){
    try{
      if(tab==='nowpay')return {np:[nowPayStage,nowPayNetwork,nowPayKind]};
      if(tab==='com')return {cm:cmTab};
      if(tab==='ppl')return {dr:drTab};
      if(tab==='voice')return {vc:[vcView,vcBuild]};
      if(tab==='vote')return {vt:vtView};
    }catch(_){}
    return null;
  }
  function apply(sv){
    try{
      if(!sv)return;
      if(sv.np){nowPayStage=sv.np[0];nowPayNetwork=sv.np[1];nowPayKind=sv.np[2];nowPayJourney=null}
      if(sv.cm!==undefined){cmTab=sv.cm;cmFilter='all'}
      if(sv.dr!==undefined){drTab=sv.dr;drOpen=''}
      if(sv.vc){vcView=sv.vc[0];vcBuild=!!sv.vc[1];vcFilter='all';vcReply='';vcCloseId=''}
      if(sv.vt!==undefined)vtView=sv.vt;
    }catch(_){}
  }
  function sync(){
    const s=snap(),st=history.state;
    if(!s||!st||!st.ezervest||st.tab!==tab)return;
    const key=JSON.stringify(s);
    if(st.sv===undefined){history.replaceState(Object.assign({},st,{sv:key}),'',window.location.href);return}
    if(st.sv!==key)history.pushState({ezervest:true,tab:tab,sv:key},'',window.location.href);
  }

  if(typeof render==='function'){
    const baseRender=render;
    render=function(){const r=baseRender.apply(this,arguments);try{sync()}catch(_){}return r};
  }

  window.addEventListener('popstate',function(e){
    const t=e.state&&e.state.ezervest?e.state.tab:'home';
    tab=t;
    try{pdView=(e.state&&e.state.pd)||'hub';pdEdit=false}catch(_){}
    if(e.state&&e.state.sv){try{apply(JSON.parse(e.state.sv))}catch(_){}}
    if(t!=='menu')menuReturnTab=t;
    toggleWorkspaceDrawer(false);
    if(typeof render==='function')render();
    window.scrollTo(0,0);
  });
})();
