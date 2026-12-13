(() => {
  const one = (s, p=document) => p.querySelector(s);
  const all = (s, p=document) => [...p.querySelectorAll(s)];
  const html = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const arrive = () => html.classList.remove('arrive', 'depart');
  if (reducedMotion.matches) arrive();
  const mark = (items, target) => items.forEach(b => b.setAttribute('aria-pressed', String(b === target)));
  const replay = el => {
    el.classList.remove('reveal');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('reveal')));
  };
  let navigationTimer;
  const sweep = one('#sweep');
  sweep.addEventListener('animationend', e => {if(e.animationName==='openScene')arrive()});
  window.addEventListener('pageshow', e => {
    if(e.persisted) {
      clearTimeout(navigationTimer);
      arrive();
      if(one('dialog').open)one('dialog').close();
      one('.menu').setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a || e.defaultPrevented || e.button!==0 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey ||
        a.hasAttribute('download') || a.target || a.origin!==location.origin) return;
    if(a.pathname===location.pathname && a.search===location.search){
      if(!a.hash && one('dialog').open) {
        e.preventDefault();
        one('dialog').close();
        one('.menu').setAttribute('aria-expanded','false');
        window.scrollTo({top:0,behavior:reducedMotion.matches?'instant':'smooth'});
      }
      return;
    }
    if(reducedMotion.matches || !a.pathname.match(/(?:\.html|\/)$/))return;
    e.preventDefault();
    if(html.classList.contains('depart'))return;
    if(one('dialog').open)one('dialog').close();
    try {sessionStorage.setItem('sonne-enter',a.pathname)} catch {}
    html.classList.remove('arrive');
    html.classList.add('depart');
    navigationTimer = setTimeout(()=>{
      location.assign(a.href);
      setTimeout(arrive,2200);
    },345);
  });

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry=>{
      if(entry.isIntersecting) {
        entry.target.classList.add('seen');
        observer.unobserve(entry.target);
      }
    }), {rootMargin:'0px 0px 5% 0px'});
    html.classList.add('observe');
    all('.lift').forEach(item=>{
      observer.observe(item);
      item.addEventListener('focusin',()=>item.classList.add('seen'));
    });
  }
  const choices = all('[data-index]'), photos = all('.plates a');
  const showChoice = i => [choices,photos].forEach(list=>list.forEach((el,n)=>el.classList.toggle('on', n===i)));
  choices.forEach((item,i)=>{
    item.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showChoice(i)});
    item.addEventListener('focus',()=>showChoice(i));
  });
  all('.hardware figure').forEach(el=>{
    const photo=one('.photo',el), buttons=all('[data-pic]',el);
    if(buttons.length){
      const switchPhoto = i => {
        mark(buttons, buttons[i]);
        all('img',photo).forEach((img,j)=>{
          img.classList.toggle('shown',i===j);
          img.setAttribute('aria-hidden',String(i!==j));
        });
      };
      let startX=0;
      photo.addEventListener('touchstart',e=>startX=e.touches[0].clientX,{passive:true});
      photo.addEventListener('touchend',e=>{
        const dx=e.changedTouches[0].clientX-startX;
        if(Math.abs(dx)>42)switchPhoto(dx<0?1:0);
      });
      buttons.forEach((b,i)=>b.onclick=()=>switchPhoto(i));
      switchPhoto(0);
    }else{
      const zoom=one('[data-detail]',el);
      zoom.onclick=()=>{
        const on=photo.classList.toggle('zoomed');
        zoom.setAttribute('aria-pressed',String(on));
        zoom.textContent=on?'Show full view':'Inspect detail';
      };
      photo.addEventListener('pointermove',e=>{
        if(!photo.classList.contains('zoomed'))return;
        const r=photo.getBoundingClientRect();
        photo.style.setProperty('--point',((e.clientX-r.left)*100/r.width)+'% '+((e.clientY-r.top)*100/r.height)+'%');
      });
    }
  });

  all('[data-flow]').forEach(box=>{
    const samples=[
      ['When are the lab notes due?','The project checklist says Friday at 4 pm. Would you like a reminder?','Send lab notes','Friday',16,'Lab project'],
      ['When do we review the frame?','The hardware calendar lists a review on Tuesday at 2 pm.','Review the frame','Tuesday',14,'Hardware'],
      ['When does my train leave?','The saved ticket lists departure on Sunday at 10 am.','Catch the train','Sunday',10,'Travel']
    ];
    const tabs=all('[data-ask]',box),act=one('[data-review]',box),quote=one('[data-quote]',box),reply=one('[data-reply]',box);
    let step=0,index=0;
    function show(i){
      index=i;step=0;
      mark(tabs,tabs[i]);
      quote.textContent=samples[i][0];
      reply.textContent=samples[i][1];
      act.textContent='Prepare reminder';
      replay(one('.answer',box));
    }
    tabs.forEach((tab,i)=>tab.onclick=()=>show(i));
    one('[data-reset]',box).onclick=()=>show(index);
    act.onclick=()=>{
      const [,,task,day,hour,where]=samples[index];
      if(step===0){
        quote.textContent=task;
        reply.textContent='Draft in '+where+' · '+day;
        const choice=document.createElement('select');
        choice.setAttribute('aria-label','Reminder time');
        [2,1,0].forEach(offset=>{
          const t=hour-offset;
          choice.add(new Option((t%12||12)+(t>=12?' pm':' am'),String(t)));
        });
        choice.selectedIndex=1;
        reply.append(choice);
        act.textContent='Approve example';
        step++;
      }else if(step===1){
        const selected=one('select',box).selectedOptions[0].text;
        reply.textContent='Saved in this example · '+where+' · '+day+' at '+selected;
        act.textContent='Try another';
        step++;
      }else show((index+1)%samples.length);
      replay(one('.answer',box));
    };
  });
  const day=one('.day');
  if(day)day.onchange=()=>{
    const n=all('input:checked',day).length;
    one('progress',day).value=n;
    one('output',day).textContent=n+' of 3 complete';
  };
  const filters=all('[data-filter]');
  filters.forEach(button=>button.onclick=()=>{
    mark(filters,button);
    all('[data-category]').forEach(el=>{
      el.hidden=button.dataset.filter!=='All' && el.dataset.category!==button.dataset.filter;
      if(!el.hidden)replay(el);
    });
  });
  const query=one('#find-paper');
  if(query){
    const papers=all('.paper-entry');
    const find=()=>{
      const key=query.value.toLowerCase().trim();
      papers.forEach(item=>item.hidden=!item.textContent.toLowerCase().includes(key));
      const count=papers.filter(el=>!el.hidden).length;
      one('#paper-count').textContent=count?count+' of '+papers.length+' papers':'No matching papers. Try another keyword.';
      all('.vault-selection-note').forEach(note=>note.hidden=Boolean(key));
    };
    query.oninput=find;find();
  }
  const experiment=one('.experiment');
  if(experiment){
    const canvas=one('canvas',experiment),ctx=canvas.getContext('2d');
    const axes=()=>{
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.strokeStyle='#333842';
      ctx.lineWidth=1;
      ctx.beginPath();
      for(let i=20;i<360;i+=64){ctx.moveTo(20,i);ctx.lineTo(820,i)}
      for(let i=20;i<=820;i+=80){ctx.moveTo(i,20);ctx.lineTo(i,340)}
      ctx.stroke();
    };
    const plot=(pts,color,dash=[])=>{
      ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=3;
      pts.forEach((y,i)=>ctx.lineTo(20+i*800/(pts.length-1),y));
      ctx.stroke();ctx.setLineDash([]);
    };
    function simulate(){
      axes();
      if(canvas.id==='model'){
        const v=one('#speed').value/10;
        one('#speedval').textContent=v.toFixed(1);
        let x=0,estimate=0,velocity=1,loss=0,baseline=0;
        const fixed=[],adapt=[],truth=[];
        for(let t=0;t<=70;t++){
          if(t){x+=t>30?v:1;estimate+=velocity}
          if(t>30){loss+=Math.abs(estimate-x);baseline+=Math.abs(t-x)}
          truth.push(265-1.85*x);adapt.push(265-1.85*estimate);fixed.push(265-1.85*t);
          velocity+=.045*(x-estimate);
          estimate+=.14*(x-estimate);
        }
        plot(truth,'white');plot(fixed,'#f6be80',[14,9]);plot(adapt,'#81cdff',[7,5]);
        one('#model-result').textContent='Mean absolute error after step 30 in position units · Fixed '+(baseline/40).toFixed(2)+' · Adaptive '+(loss/40).toFixed(2);
      }else{
        let value=0,spikes=0;
        const points=[],threshold=one('#limit').value/100,amp=one('#amp').value/100;
        one('#ampval').textContent=amp.toFixed(2);
        one('#limitval').textContent=threshold.toFixed(2);
        plot([332-threshold*160,332-threshold*160],'#f6be80',[12,10]);
        for(let t=0;t<160;t++){
          value=value*.855+amp*(.75+.43*Math.sin(t/10)+.16*Math.cos(t*.51));
          if(value>=threshold){
            spikes++;
            ctx.fillStyle='#f6be80';ctx.fillRect(19+800*t/159,15,4,22);value=0;
          }
          points.push(332-value*160);
        }
        plot(points,'#95d5ff');
        one('#spikes').textContent=spikes+(spikes===1?' spike':' spikes')+' in 160 steps';
      }
    }
    all('input',experiment).forEach(r=>r.oninput=simulate);
    const reset=one('[data-defaults]');
    if(reset)reset.onclick=()=>{one('#limit').value=100;one('#amp').value=24;simulate()};
    simulate();
  }
  const pad=one('#pad');
  if(pad){
    const ctx=pad.getContext('2d'), pens=all('[data-tool]'),undo=one('#undo'),clear=one('#clear');
    let lines=[],stroke=null,pen='ink',pointer=null;
    const paint=(line,i)=>{
      const a=line.points[Math.max(0,i-1)],b=line.points[i];
      ctx.lineWidth=line.pen==='erase'?50:5;
      ctx.lineCap='round';ctx.strokeStyle={ink:'#18212d',blue:'#2054cd',erase:'#fff'}[line.pen];
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(b[0]+.001,b[1]);ctx.stroke();
    };
    function render(){
      ctx.fillStyle='white';ctx.fillRect(0,0,pad.width,pad.height);
      lines.forEach(line=>line.points.forEach((p,i)=>paint(line,i)));
      undo.disabled=clear.disabled=!lines.length;
    }
    pens.forEach(b=>b.onclick=()=>{pen=b.dataset.tool;mark(pens,b)});
    function draw(e){
      if(!stroke||pointer!==e.pointerId)return;
      const r=pad.getBoundingClientRect();
      stroke.points.push([(e.clientX-r.left)*pad.width/r.width,(e.clientY-r.top)*pad.height/r.height]);
      paint(stroke,stroke.points.length-1);
    }
    pad.onpointerdown=e=>{
      if(pointer!==null || e.button!==0)return;
      pointer=e.pointerId;pad.setPointerCapture(pointer);
      stroke={pen,points:[]};lines.push(stroke);draw(e);
      undo.disabled=clear.disabled=false;
    };
    pad.onpointermove=draw;
    pad.onlostpointercapture=()=>{pointer=null;stroke=null};
    undo.onclick=()=>{lines.pop();render()};
    clear.onclick=()=>{lines=[];render()};
    one('#save').onclick=()=>{
      const a=document.createElement('a');a.href=pad.toDataURL('image/png');a.download='Aerodeck.png';a.click();
    };
    render();
  }
})();
