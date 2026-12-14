(() => {
  'use strict';
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const root = document.documentElement, menu = one('.menu'), panel = one('#index');
  const toggle = one('.motion'), film = one('.hfilm video'), media = matchMedia('(prefers-reduced-motion: reduce)');
  let off = media.matches || !!navigator.connection?.saveData;
  try { off ||= sessionStorage.getItem('sonne.motion') === 'off' } catch {}
  let visible = true, tick = 0;
  const effects = new Set();
  function animate(el, frames, duration, delay=0) {
    if (off || !el?.animate) return;
    const motion = el.animate(frames, {duration, delay, fill:'backwards',easing:'cubic-bezier(.18,.76,.23,1)'});
    effects.add(motion);
    motion.finished.catch(()=>{}).finally(()=>effects.delete(motion));
  }
  function playback() {
    root.classList.toggle('paused',off);
    toggle.title=off?'Play motion':'Pause motion';
    toggle.setAttribute('aria-label',toggle.title);
    if(off) for(const a of effects)a.cancel();
    root.toggleAttribute('data-paused',off);
    if(!film)return;
    if (off || !visible || panel.open || document.hidden) return film.pause();
    if(!film.getAttribute('src'))film.src=film.dataset.film;
    film.play().catch(e=>{if(e.name==='NotAllowedError'){off=true;playback()}});
  }
  toggle.onclick=()=>{off=!off;try{sessionStorage.setItem('sonne.motion',off?'off':'on')}catch{} playback();draw()};
  media.addEventListener('change',()=>{off=media.matches;playback();draw()});
  document.addEventListener('visibilitychange',playback);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.open)panel.close()});
  menu.onclick=()=>{panel.showModal();menu.setAttribute('aria-expanded','true');one('.close').focus();playback()};
  one('.close').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target.closest('a')||e.clientY>panel.getBoundingClientRect().bottom)panel.close()};
  panel.onclose=()=>{menu.setAttribute('aria-expanded','false');menu.focus({preventScroll:true});playback()};
  for (const a of all('.mast nav a')) if(a.pathname===location.pathname)a.setAttribute('aria-current','page');
  const header=one('.mast'), bg=one('.hfilm');
  all('[data-surface]').forEach(b=>b.onclick=()=>{
    const paper=b.closest('dialog,.product-stage,#glasses').classList.toggle('paper');
    b.setAttribute('aria-pressed',String(paper));
    b.textContent=paper?'Black':'White';
    b.setAttribute('aria-label',b.textContent+' background');
  });
  const chapters=all('.strip a');
  if(chapters.length>4){
    const dropdown=document.createElement('select');
    dropdown.className='chapter-picker';
    dropdown.setAttribute('aria-label','Jump to section');
    for(const a of chapters)dropdown.add(new Option(a.textContent,a.hash));
    one('.strip').append(dropdown);
    dropdown.insertBefore(new Option('Jump to a section','',true,true),dropdown.firstChild);
    dropdown.onchange=()=>{if(dropdown.value)location.hash=dropdown.value};
    new MutationObserver(()=>{
      const active=one('.strip a[aria-current]');
      if(active)dropdown.value=active.hash;
    }).observe(one('.strip'),{subtree:true,attributes:true,attributeFilter:['aria-current']});
  }
  const reel=one('.reel'), nav=one('.scrub'), shots=all('.shot'), buttons=all('.scrub button'), ocean=one('.visual video');
  let rolling,previous=-1;
  function scene(){
    if(!reel)return;
    const enabled=!off && innerHeight>710 && innerWidth>=340 && innerWidth/innerHeight<2.35;
    if(rolling!==enabled){
      rolling=enabled;reel.classList.toggle('rolling',rolling);nav.hidden=!rolling;
      if(!rolling)for(const s of shots){
        s.inert=false;s.style.clipPath='';
        s.querySelector('.story').removeAttribute('style');s.querySelector('.visual').removeAttribute('style');
      }
    }
    const r=reel.getBoundingClientRect();
    if(!rolling||r.top>innerHeight||r.bottom<0){ocean.pause();return}
    const clamp=n=>Math.max(0,Math.min(1,n));
    const p=clamp(-r.top/Math.max(1,r.height-reel.firstElementChild.offsetHeight))*2.64;
    const active=Math.min(2,Math.floor(p+.17));
    if(active!==previous) {
      previous=active;
      if(shots.some(s=>s.contains(document.activeElement)))buttons[active].focus({preventScroll:true});
    }
    if(active===0&&!document.hidden&&!panel.open){
      if(!ocean.src)ocean.src=ocean.dataset.film;
      if(ocean.paused&&!ocean.dataset.blocked)ocean.play().catch(e=>{if(e.name==='NotAllowedError')ocean.dataset.blocked='1'});
    }else ocean.pause();
    shots.forEach((s,i)=>{
      const local=p-i, enter=i?clamp((local+.36)/.36):1;
      const eased=enter*enter*(3-2*enter),away=i<2?clamp((local-.63)/.35):0;
      const copy=s.querySelector('.story'),vis=s.querySelector('.visual');
      s.inert=i!==active;
      s.style.clipPath='inset('+(100-100*eased)+'% 0 0)';
      copy.style.transform='translateY('+((1-eased)*75-away*54)+'px)';
      copy.style.opacity=String(eased*(1-.8*away));
      vis.style.transform='scale('+(1.105-.088*clamp(local+.32))+') translateY('+(-2.5*clamp(local))+'%)';
      buttons[i].style.setProperty('--amount',String(clamp((local+.17)/.81)));
      buttons[i].setAttribute('aria-current',String(i===active));
    });
  }
  buttons.forEach((b,i)=>b.addEventListener('click',()=>{
    const r=reel.getBoundingClientRect();
    scrollTo({top:scrollY+r.top+(r.height-reel.firstElementChild.offsetHeight)*(i+.13)/2.64,behavior:'smooth'});
  }));
  if(reel)reel.addEventListener('keydown',e=>{
    if(!rolling||!buttons.includes(e.target)||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const next=buttons[(buttons.indexOf(e.target)+(e.key==='ArrowLeft'?2:1))%3];
    next.focus();next.click();
  });
  addEventListener('resize',()=>{if(!tick)tick=requestAnimationFrame(draw)});
  document.addEventListener('visibilitychange',scene);
  panel.addEventListener('close',scene);menu.addEventListener('click',scene);
  function draw(){
    scene();
    tick=0;
    header.classList.toggle('solid',scrollY>22);
    if(bg)bg.style.transform=off?'none':'translateY('+Math.min(innerHeight,Math.max(0,scrollY))*.21+'px)';
  }
  addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(draw)},{passive:true});
  addEventListener('pageshow',()=>{draw();playback()});
  draw();playback();
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
      if(target===film){visible=isIntersecting;playback();return}
      if(!isIntersecting)return;
      observer.unobserve(target);
      animate(target,[{opacity:.1,transform:'translateY(24px)'},{opacity:1,transform:'none'}],700);
      if(target.matches('.row,.product,.hardware'))[...target.querySelectorAll('.line,dt')].forEach((item,i)=>animate(item,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],450,60*i));
    }),{rootMargin:'0px 0px 40px'});
    if(film)observer.observe(film);
    all('.row,.product,.fullbleed .story,.feature,.paper-entry,.hardware,.concept,.poster,.headline h1').forEach(el=>observer.observe(el));
  }
  all('.frames button').forEach((b,i,buttons)=>b.onclick=()=>{
    if(b.getAttribute('aria-pressed')==='true')return;
    buttons.forEach(x=>x.setAttribute('aria-pressed',String(b===x)));
    film.pause();film.removeAttribute('src');
    film.poster='/assets/sonne-home/'+(i?'sea':'orbit')+'.webp';
    bg.style.backgroundImage='url('+film.poster+')';
    film.dataset.film='/assets/sonne-home/'+(i?'sea':'rise')+'.mp4';
    film.load();playback();animate(film,[{opacity:0},{opacity:1}],700);
  });
  all('.switches').forEach(bar=>{
    const target=bar.closest('.concept');
    const parts=[...bar.querySelectorAll('button')];
    parts.forEach((button,i)=>button.onclick=()=>{
      parts.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
      target.classList.toggle('apart',!!i);
      target.querySelector('output').textContent=button.dataset.note;
    });
  });

})();
