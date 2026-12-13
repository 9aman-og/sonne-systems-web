const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const header = $('header');
const sections = [...document.querySelectorAll('main section')];
const films = [...document.querySelectorAll('video')];
const motion = $('.motion');
const panel = $('#panel');
const body = $('#panel-body');
const menu = $('.menu');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches || Boolean(navigator.connection?.saveData);
let last = 0, scheduled = false, current = '', returnHeader;

function playback() {
  root.toggleAttribute('data-paused', paused);
  motion.classList.toggle('playing',!paused);
  motion.title = paused ? 'Play motion' : 'Pause motion';
  motion.setAttribute('aria-label',motion.title);
  for(const film of films) {
    if(paused || !film.visible || film.unavailable || document.hidden || panel.open) {
      film.pause();
      continue;
    }
    if(!film.src)film.src=film.dataset.src;
    if(film.paused) film.play().catch(error=>{
      if(error.name==='NotAllowedError'){paused=true;playback()}
    });
  }
}
films.forEach(film=>film.addEventListener('error',()=>{
  film.unavailable=true;
  film.style.display='none';
}));
motion.addEventListener('click',()=>{paused=!paused;playback();draw()});
reduced.addEventListener('change',()=>{paused=reduced.matches;playback();draw()});
document.addEventListener('visibilitychange',playback);
const clamp=x=>Math.max(0,Math.min(1,x));
function draw() {
  scheduled=false;
  const y=Math.max(0,scrollY),h=innerHeight,end=root.scrollHeight-h;
  const bounds=sections.map(s=>s.getBoundingClientRect());
  if(Math.abs(y-last)>4) {
    header.classList.toggle('away',y>last && y>160 && y<end-10);
    last=y;
    clearTimeout(returnHeader);
    returnHeader=setTimeout(()=>header.classList.remove('away'),460);
  }
  header.classList.toggle('scrolled',y>60);
  header.style.setProperty('--read',clamp(y/end));
  let selected='home',changed=false;
  sections.forEach((item,i)=>{
    const r=bounds[i];
    if(r.top<h*.53 || y>=end-3)selected=item.id;
    if(!item.classList.contains('screen'))return;
    const onScreen=r.bottom>0 && r.top<h;
    const scene=item.firstElementChild;
    const player=scene.querySelector('video');
    if(player && player.visible!==onScreen) {player.visible=onScreen;changed=true}
    if(onScreen) {
      const steady=paused||reduced.matches;
      const t=clamp((h-r.top)/(h+r.height));
      scene.style.setProperty('--lift',(steady?0:Math.max(0,-r.top)*.21)+'px');
      if(item.id==='food')scene.style.setProperty('--dolly',steady?1:1.14-t*.14);
      if(item.id==='technology'||item.id==='leisure') {
        scene.style.setProperty('--reflection',steady?0:clamp((t-.18)*1.62));
      }
    }
    if(r.top<h*.84&&r.bottom>0)item.classList.add('active');
    if(!onScreen && r.top>=h)item.classList.remove('active');
  });
  if(selected!==current){
    current=selected;
    motion.hidden=current==='company';
    header.querySelectorAll('a').forEach(a=>a.hash==='#'+selected?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  if(changed)playback();
}
function update(){if(!scheduled){scheduled=true;requestAnimationFrame(draw)}}
addEventListener('scroll',update,{passive:true});
addEventListener('resize',update);
const hero=$('.hero');
hero.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||paused||reduced.matches)return;
  hero.style.setProperty('--mx',(e.clientX/innerWidth-.5)*-1.55+'%');
  hero.style.setProperty('--my',(e.clientY/innerHeight-.5)*-1.55+'%');
});
hero.addEventListener('pointerleave',()=>{hero.style.removeProperty('--mx');hero.style.removeProperty('--my')});

function preview(id){
  const slides=body.querySelectorAll('[data-scene]');
  const found=[...slides].find(s=>s.dataset.scene===id)||slides[0];
  slides.forEach(s=>s.classList.toggle('selected',s===found));
}
function showLink(event){
  const link=event.target.closest('.menuList > *');
  if(link)preview(link.hash?.slice(1));
}
body.addEventListener('pointerover',showLink);
body.addEventListener('focusin',showLink);
function openPanel(name){
  body.replaceChildren(document.getElementById(name).content.cloneNode(true));
  panel.classList.toggle('directory',name==='menu');
  menu.setAttribute('aria-expanded',String(name==='menu'));
  if(name==='menu'){
    preview(current);
    body.querySelectorAll('.menuList > *').forEach((el,i)=>el.style.setProperty('--row',i));
  }
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $('.close').focus({preventScroll:true});
  playback();
}
function closePanel(hash) {
  if(!panel.open||panel.classList.contains('out'))return;
  const finish=()=>{
    panel.close();panel.classList.remove('out');body.replaceChildren();
    menu.setAttribute('aria-expanded','false');
    if(hash) {
      const next=$(hash);
      if(location.hash!==hash)history.pushState(null,'',hash);
      next.setAttribute('tabindex','-1');
      next.focus({preventScroll:true});
      next.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
    }
    playback();
  };
  if(reduced.matches)finish();
  else{panel.classList.add('out');setTimeout(finish,280)}
}
document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-panel]');
  if(trigger){openPanel(trigger.dataset.panel);return}
  if(!panel.open)return;
  const a=e.target.closest('a[href^="#"]');
  if(a){e.preventDefault();closePanel(a.hash)}
  else if(e.target.closest('.close')||(e.target===panel&&e.clientX<panel.getBoundingClientRect().left))closePanel();
});
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
addEventListener('popstate',()=>{if(panel.open)closePanel()});
draw();root.classList.add('js');
