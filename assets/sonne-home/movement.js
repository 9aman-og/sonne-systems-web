(() => {
  const root=document.documentElement;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const sweep=document.getElementById('sweep');
  let timer;
  const reset=()=>{
    clearTimeout(timer);
    root.classList.remove('arrive','depart');
  };
  if(motion.matches)reset();
  sweep.addEventListener('animationend',e=>{if(e.animationName==='openScene')reset()});
  addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    reset();
    document.querySelector('#panel[open]')?.close();
    document.querySelector('button.menu')?.setAttribute('aria-expanded','false');
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||a.hasAttribute('download')||a.target||a.origin!==location.origin)return;
    const panel=document.querySelector('#panel[open]');
    if(a.pathname===location.pathname&&a.search===location.search){
      if(panel){
        panel.close();
        document.querySelector('button.menu')?.setAttribute('aria-expanded','false');
        if(!a.hash&&!location.hash){e.preventDefault();scrollTo({top:0,behavior:motion.matches?'instant':'smooth'})}
      }
      return;
    }
    if(motion.matches||!/(?:\.html|\/)$/.test(a.pathname))return;
    e.preventDefault();
    if(root.classList.contains('depart'))return;
    panel?.close();
    try{sessionStorage.setItem('sonne-enter',a.pathname)}catch{}
    root.classList.remove('arrive');
    root.classList.add('depart');
    timer=setTimeout(()=>{
      location.assign(a.href);
      timer=setTimeout(reset,3200);
    },370);
  });
})();
