/* BROWSER HISTORY / back-button handling (loaded after state.js). */
(function(){
  const initialTab=window.location.hash==='#menu'?'menu':(window.location.hash?window.location.hash.slice(1):'home');
  history.replaceState({ezervest:true,tab:initialTab},'',window.location.href);
  window.addEventListener('popstate',function(e){
    const t=e.state&&e.state.ezervest?e.state.tab:'home';
    tab=t;
    try{pdView=(e.state&&e.state.pd)||'hub';pdEdit=false}catch(_){}
    if(t!=='menu')menuReturnTab=t;
    toggleWorkspaceDrawer(false);
    if(typeof render==='function')render();
    window.scrollTo(0,0);
  });
})();
