'use strict';
const deskZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
let deskDay='', deskDraft='', deskWaiting=0;
const aeroStarts=new Map([['plan','Plan my day'],['task','Add a task to '],['remind','Remind me in 20 minutes to ']]);
const aeroStart=aeroStarts.get(new URLSearchParams(location.search).get('start'));
if(location.pathname.startsWith('/aero/') && aeroStart) {
  const draftObserver=new MutationObserver(()=>{
    const input=document.getElementById('sol-input');
    if(!input)return;
    draftObserver.disconnect();
    if(!input.value&&!deskDraft){
      input.value=aeroStart;
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
    const url=new URL(location.href);
    url.searchParams.delete('start');
    history.replaceState(history.state,'',url.pathname+url.search+url.hash);
  });
  draftObserver.observe(document.body,{childList:true,subtree:true});
}
const deskMark='<img src="/assets/lyfe-aero.svg?v=14" width="26" height="26" alt="">';
const deskIcon=(name)=>{
  const paths={
    today:'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-13 5h3',
    tasks:'M4 5l2 2 4-4m3 3h7M4 12l2 2 4-4m3 3h7M4 19l2 2 4-4m3 3h7',
    library:'M3 4h4v16H3zm7 0h3v16h-3zm6 1 3-1 3 15-3 1z',
    people:'M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a8 7 0 0 1 16 0M16 4a4 4 0 0 1 0 7m3 3q3 1 3 6',
    profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 6 0 0 1 14 0',
    add:'M12 4v16M4 12h16',up:'M12 20V4M5 11l7-7 7 7',
    mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 11a7 7 0 0 0 14 0m-7 7v4',
    note:'M4 3h16v13l-5 5H4zM8 8h8m-8 4h6m1 9v-5h5',
    clock:'M12 21a9 9 0 1 0 0-18 9 9 0 1 0 0 18M12 7v5l4 2',
    import:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
    search:'M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14m5-2 6 6',
    memory:'M12 2 2 8l10 6 10-6zM2 13l10 6 10-6M2 17l10 6 10-6'
  };
  return '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>';
};
function deskNav(){
  const current=topSectionOf(state.view),chat=current==='sol';
  const items=[['today','Today','today'],['sol','Aero',''],['tracking','Tasks','tasks'],['library','Library','library'],['profile','Profile','profile']];
  const nav=items.map(([id,label,glyph])=>`<button data-action="nav" data-view="${id}" ${current===id?'aria-current="page"':''}>${glyph?deskIcon(glyph):deskMark}${label}</button>`).join('');
  document.getElementById('nav').innerHTML=`<a class="desk-brand" href="/lyfe/"><img src="/assets/lyfe.svg?v=12" alt="" width="30" height="30">Lyfe</a><div class="desk-tabs">${nav}<a href="/lyfe/connect.html">${deskIcon('people')}Connect</a></div>`;
  document.title=(chat?'Aero':(items.find(i=>i[0]===current)?.[1]||'Today')+' | Lyfe')+' · Sonne Systems';
  document.body.classList.toggle('in-chat',chat);
}
function deskWeek(){
  const chosen=new Date((deskDay||todayStr())+'T12:00:00'), first=new Date(chosen);
  first.setDate(chosen.getDate()-(chosen.getDay()+6)%7);
  const date=i=>{const d=new Date(first);d.setDate(d.getDate()+i);return d};
  return `<div class="desk-week"><div class="desk-row"><strong>${chosen.toLocaleDateString('en',{month:'long',year:'numeric'})}</strong><div><button data-desk="date" data-day="${isoOf(date(-7))}" aria-label="Previous week">‹</button><button data-desk="date" data-day="">Today</button><button data-desk="date" data-day="${isoOf(date(7))}" aria-label="Next week">›</button></div></div><div class="desk-dates">${Array.from({length:7},(_,i)=>{
    const d=date(i),key=isoOf(d),count=state.data.tasks.filter(t=>t.due===key&&t.status!=='done').length;
    return `<button aria-label="${d.toDateString()}, ${count} open tasks" aria-pressed="${key===(deskDay||todayStr())}" data-desk="date" data-day="${key}"><small>${d.toLocaleDateString('en',{weekday:'short'})}</small><span>${d.getDate()}</span>${count?'<i></i>':''}</button>`;
  }).join('')}</div></div>`;
}
function deskToday(){
  const data=state.data, day=deskDay||todayStr(),today=day===todayStr();
  const tasks=RexAero.orderedTasks(data.tasks,deskZone).filter(t=>t.due===day||today&&(!t.due||t.due<day));
  const notes=[...data.notes].sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||b.updatedAt-a.updatedAt).slice(0,3);
  const hour=new Date().getHours(),greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  const scheduled=data.tasks.filter(t=>t.due===day),done=scheduled.filter(t=>t.status==='done').length;
  const projects=data.projects.filter(p=>p.status!=="completed");
  return `<div class="desk-day">
  <section class="day-art"><div><p>${new Date(day+'T12:00:00').toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'})}</p>
  <h1>${today?greeting+(data.settings.name?', '+esc(data.settings.name):''):new Date(day+'T12:00:00').toLocaleDateString('en',{weekday:'long'})}</h1>
  <div class="day-shortcuts"><button data-action="new-task">${deskIcon('add')}New task</button><button data-action="new-pad" data-kind="notes">${deskIcon('note')}New note</button><button data-action="nav" data-view="sol">${deskMark}Ask Aero</button></div></div></section>
  <div class="desk-columns"><div>
  <section><div class="desk-row"><h2>${today?'Today’s tasks':'Scheduled tasks'}</h2><button data-action="nav" data-view="tasks">All tasks ↗</button></div>
  <form data-form="quick-task-today" class="desk-add">${deskIcon('add')}<input id="qa-title" name="title" aria-label="Add a task" required maxlength="200" autocomplete="off" placeholder="Add a task for ${today?'today':esc(fmtLongISO(day))}"><button type="submit">Add</button></form>
  ${tasks.length?`<ul class="task-list">${tasks.slice(0,8).map(t=>taskRow(t)).join('')}</ul>${tasks.length>8?'<button data-action="nav" data-view="tasks">Show all tasks →</button>':''}`:'<p class="desk-hint">No open tasks for this day.</p>'}</section>
  <section><div class="desk-row"><h2>Recent notes</h2><button data-action="nav" data-view="notes">Library ↗</button></div>
  ${notes.map(n=>`<button class="desk-entry" data-action="open-note" data-id="${esc(n.id)}">${deskIcon('note')}<strong>${esc(n.title||snippet(n.body)||'Untitled')}</strong><small>${new Date(n.updatedAt||n.createdAt).toLocaleDateString('en',{day:'numeric',month:'short'})}</small></button>`).join('')||'<button class="desk-entry" data-action="new-pad" data-kind="notes">＋ Write your first note</button>'}</section>
  ${window.LyfeCloud?.gmailToken?gmailRailHtml():'<button class="desk-entry inbox-link" data-action="settings">'+deskIcon('import')+'Connect Gmail <small>Settings ↗</small></button>'}
  </div><div><section>${deskWeek()}<p class="desk-hint">${scheduled.length?done+' of '+scheduled.length+' scheduled tasks completed':'Nothing scheduled for this date'}</p></section>
  <section><div class="desk-row"><h2>Projects</h2><button data-action="new-project">＋ New</button></div>
  ${projects.slice(0,4).map(p=>`<button class="desk-entry" data-action="nav" data-view="projects">${deskIcon('memory')}<strong>${esc(p.name)}</strong><small>${data.tasks.filter(t=>t.projectId===p.id&&t.status!=='done').length} open</small></button>`).join('')||'<p class="desk-hint">Group related tasks in a project.</p>'}
  <button class="desk-entry" data-desk="import">${deskIcon('import')}Import from Aero or a file</button>
  </section><a class="desk-entry" href="/lyfe/people.html#notifications">${deskIcon('people')}Follow-ups <small>${connectSummary().unread||0} due ↗</small></a></div></div></div>`;
}
function deskArt(){
  return '<div class="air-orbit"><img src="/assets/lyfe-aero.svg?v=14" alt=""><svg class="air" viewBox="0 0 320 134" fill="none" aria-hidden="true">'+Array.from({length:42},(_,i)=>{
    const a=i/41,offset=32*Math.sin(a*Math.PI),y=16+100*a;
    return `<path stroke="currentColor" stroke-width=".95" stroke-opacity="${.32+.65*Math.sin(a*Math.PI)}" d="M 24 74 C 30 ${146-y} 96 ${y-offset} 160 ${67-offset} S 273 ${y+13} 296 60 C 260 ${151-y} 231 ${133-y} 160 ${67+offset} S 52 ${y} 24 74 Z"/>`;
  }) .join('')+'</svg></div>';
}
function deskChat(){
  const d=state.data;
  const intro=['I’m Aero.','I use the Lyfe context you allow and preview changes before they happen.','Ask what matters now, or show me a workflow you repeat.'];
  const hasOldIntro=intro.every((line,i)=>d.chat[i]?.role==='sol'&&d.chat[i].text===line);
  const log=d.chat.slice(hasOldIntro?intro.length:0).map(bubbleHtml).join('');
  const provider=d.settings.provider||'auto';
  return `<div class="desk-chat ${log?'has-chat':''}"><div class="desk-row chat-top">
    <div class="desk-label">${deskMark}Aero</div><div class="chat-options">
    <button aria-label="Chat history" data-desk="threads">${deskIcon('clock')}<span>History</span></button><button aria-label="New chat" data-desk="fresh">${deskIcon('add')}<span>New chat</span></button><button data-desk="options" aria-label="Chat tools">•••</button></div></div>
    <div id="chat-log" aria-live="polite">${log}</div>
    <div class="desk-compose">
    <div class="desk-intro">${deskArt()}<h1>What should we work on?</h1></div>
    <form class="desk-prompt" data-form="sol">
    <textarea id="sol-input" maxlength="2000" rows="2" aria-label="Message Aero" placeholder="Ask Aero or plan your day…"></textarea>
    <div class="desk-row"><div><button type="button" data-desk="import" title="Import a file" aria-label="Import a file">${deskIcon('add')}</button>
    <button type="button" data-action="settings" title="Change model">${({offline:'Built-in tools',ollama:'Ollama',groq:'Groq',auto:'Auto'})[provider]||'Auto'} ⌄</button>
    <button type="button" data-action="aero-context">Sources</button></div><div>
    <button type="button" data-desk="dictate" aria-label="Dictate on device" title="Dictate on device">${deskIcon('mic')}</button>
    <button class="desk-send" aria-label="Send message" type="submit">${deskIcon('up')}</button></div></div></form>
    <div class="desk-prompts">
    <button data-action="sol-chip" data-t="Plan my day" data-send="1">${deskIcon('today')}Plan my day</button>
    <button data-action="sol-chip" data-t="Add a task to ">${deskIcon('tasks')}Add a task</button>
    <button data-action="sol-chip" data-t="Remind me in 20 minutes to ">${deskIcon('clock')}Remind me</button>
    <button data-desk="memory">${deskIcon('memory')}Memory</button></div>
    <p class="desk-disclose">${CLOUD_MODE?'Lyfe account':'Guest · Saved in this browser'} · <button data-desk="options">Models & connections</button></p></div>
  </div>`;
}
function deskPlan(text,context){
  if(!RexAero.acceptsPlannerRequest(text))return false;
  const now=Date.now(), policy=state.data.settings.aeroSources||{};
  if(policy.today===false&&/^(?:\/plan|(?:help me )?plan |what.+(?:next|agenda|calendar))/i.test(text)){
    pushChat('user',text);
    pushChat('sol','Today is turned off. Open Sources and enable Today to plan from your tasks.');
    return true;
  }
  const records=policy.today===false?[]:state.data.tasks.map(t=>({...t,type:'task',due:t.due&&t.dueTime?new Date(taskDueMs(t)).toISOString():t.due}));
  const memories=RexAero.rankMemory(text,context.memories.map(m=>({id:m.id,title:m.claim,body:'',tags:[],kind:m.type,enabled:true,confidence:m.confidence,importance:.5,updatedAt:new Date(m.updatedAt||now).toISOString()})));
  const result=RexAero.plannerReply({question:text,now:new Date(now).toISOString(),timezone:deskZone,context:{records,calendar:[],memories}},now);
  const actions=result.actions.map(a=>{
    if(a.type!=='reminder')return {type:'add_task',title:a.title};
    const at=new Date(Math.ceil(Date.parse(a.due)/60000)*60000);
    return {type:'add_task',title:a.title,due:isoOf(at),dueTime:at.toTimeString().slice(0,5),alarm:true};
  });
  pushChat('user',text);
  pushChat('sol',result.text,{route:{engine:'Aero Planner',reason:'On this device'},proposal:actions.length?{actions,status:'pending'}:null});
  return true;
}

function deskPanel(title,body){
  openModal(`<div class="desk-row"><h2>${title}</h2><button data-action="modal-close" aria-label="Close">✕</button></div>${body}`,'desk-panel');
}
function deskHistory(){
  const threads=state.data.threads||[];
  deskPanel('Chat history',threads.length?`<input aria-label="Search conversations" placeholder="Search conversations" id="chat-search" type="search">
    <div id="desk-results">${threads.map((chat,i)=>`<div class="desk-entry"><button data-desk="restore" data-index="${i}">${esc(chat.find(m=>m.role==='user')?.text?.slice(0,90)||'Conversation')}</button><button data-desk="forget" data-index="${i}" aria-label="Delete conversation">✕</button></div>`).join('')}</div>`:'<p>Start a new chat to save this conversation here.</p>');
  const input=document.getElementById('chat-search');
  if(input)input.oninput=()=>Array.from(document.getElementById('desk-results').children).forEach((row,i)=>{
    row.hidden=!threads[i].some(m=>String(m.text).toLowerCase().includes(input.value.toLowerCase().trim()));
  });
}
async function deskImport(file){
  if(!file)return;
  if(file.size>1500000)throw Error('Please choose a file under 1.5 MB.');
  const owner=ACTIVE_KEY;
  let records,choices=[];
  if(/\.json$/i.test(file.name)&&!Array.isArray(JSON.parse(await file.text()))){
    records=RexAero.prepareImport(await file.text(),file.name,uid).records;
  }else{
    const note=await RexAero.importAppFile(file);
    records=[{id:uid(),type:'note',title:note.title,body:note.text}];
    choices=RexAero.scheduleCandidates(note.text).filter(x=>validDate(x.date));
  }
  if(ACTIVE_KEY!==owner||!document.getElementById('desk-file'))return;
  deskPanel('Review import',`<p>Add ${records.length} item${records.length===1?'':'s'} to ${CLOUD_MODE?'your synced Lyfe account':'this browser'}. Tasks and projects keep their links. Other records become notes. Graph edges stay in the original file.</p>
    ${records.map(r=>`<div class="desk-entry">${esc(r.title)}<small>${r.type==='task'?'Task':r.type==='project'?'Project':'Note'}</small></div>`).join('')}
    ${choices.length?'<h3>Also create tasks</h3>'+choices.map((c,i)=>`<label class="desk-entry"><input type="checkbox" data-deadline="${i}">${esc(c.title)} · ${esc(c.date)}</label>`).join(''):''}
    <button id="desk-accept" class="btn btn-primary">Add to Lyfe</button>`);
  document.getElementById('desk-accept').onclick=()=>{
    if(ACTIVE_KEY!==owner)return closeModal();
    document.querySelectorAll('[data-deadline]:checked').forEach(el=>{
      const c=choices[el.dataset.deadline];
      records.push({id:uid(),type:'task',title:c.title,due:c.date});
    });
    const now=Date.now();
    for(const r of records){
      const common={id:r.id,createdAt:now,updatedAt:now},done=r.status==='done';
      if(r.type==='task'){
        const timed=typeof r.due==='string'&&r.due.includes('T')&&Number.isFinite(Date.parse(r.due))?new Date(r.due):null;
        state.data.tasks.push({...common,title:r.title,due:timed?isoOf(timed):validDate(r.due),dueTime:timed?timed.toTimeString().slice(0,5):'',projectId:r.projectId||null,notes:r.body||'',status:done?'done':'open',area:'Personal',priority:'Medium',completedAt:done?now:null});
      }else if(r.type==='project')state.data.projects.push({...common,name:r.title,description:r.body,area:'Work',status:done?'completed':'active',progress:done?100:0,targetDate:null});
      else state.data.notes.unshift({...common,title:r.title,body:r.body||'',tags:r.tags||[],pinned:false});
    }
    if(save(false,true)){closeModal();render();toast('Added to Lyfe')}else{state.data=loadData();toast('Could not import. Check available space or reload.');}
  };
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-desk]');
  if(!b)return;
  const d=state.data,index=Number(b.dataset.index);
  switch(b.dataset.desk){
    case 'date':deskDay=b.dataset.day;render();break;
    case 'threads':deskHistory();break;
    case 'fresh':case 'restore':{
      if(deskWaiting)return toast('Wait for the current reply.');
      const input=document.getElementById('sol-input');
      if(input?.value.trim())return toast('Send or clear the draft before switching chats.');
      const threads=d.threads||=[];
      const next=Number.isInteger(index)?threads.splice(index,1)[0]:[];
      if(d.chat.length)threads.unshift(d.chat);
      d.chat=next||[];
      if(!save(false,true)){state.data=loadData();toast('Could not switch chats. Check available space or reload.')}
      closeModal();render();break;
    }
    case 'forget':
      confirmDialog('Delete this saved conversation?',()=>{d.threads.splice(index,1);save(false,true);deskHistory()},'Delete');break;
    case 'memory':{
      const memories=AeroCore.normalize(d.aero).memories;
      deskPanel('Memory',`<p>Review what Aero remembers in Lyfe.</p><button class="btn" data-action="aero-teach">Add a memory</button>${memories.map(m=>`<div class="desk-entry">${esc(m.claim)}<button data-action="aero-forget" data-id="${esc(m.id)}">Forget</button></div>`).join('')||'<p>No saved memories yet.</p>'}`);break;
    }
    case 'options':
      deskPanel('Models & connections',`<p>The planner works in this browser. For open questions, connect Ollama or configure cloud AI in Settings.</p>
      <button class="desk-entry" data-action="settings">Model settings ↗</button><button class="desk-entry" data-action="aero-context">Choose sources ↗</button><button class="desk-entry" data-desk="memory">Memory ↗</button>
      <a class="desk-entry" href="/lyfe/connect.html">Lyfe Connect ↗</a><a class="desk-entry" href="/focus/">How Aero works ↗</a>
      <a class="desk-entry" href="/aerodeck/">Aerodeck ↗</a>
      <a class="desk-entry" href="/lyfe/people.html">Private contacts ↗</a>
      <a class="desk-entry" href="/downloads/#software">Apps and installation ↗</a>`);break;
    case 'import':
      deskPanel('Import to Lyfe','<p>Choose an Aero workspace export, a text or Markdown note, a saved email or a Slack day file. Review the contents before saving.</p><input id="desk-file" aria-label="Choose file" type="file" accept=".json,.md,.eml,.txt">');
      document.getElementById('desk-file').onchange=e=>deskImport(e.target.files[0]).catch(err=>toast(err.message));break;
    case 'dictate':{
      const input=document.getElementById('sol-input');
      if(b.recorder){b.recorder.stop();b.recorder=null;break}
      RexAero.startDictation({active:()=>input.isConnected,onState:msg=>{toast(msg);if(!msg.startsWith('Listening'))b.recorder=null},onText:words=>{input.value=(input.value+' '+words).trim().slice(0,2000);input.focus()}}).then(r=>b.recorder=r).catch(()=>toast('Dictation unavailable on this device.'));break;
    }
  }
});
document.addEventListener('keydown',e=>{
  if(e.target.id==='sol-input'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){
    e.preventDefault();e.target.form.requestSubmit();
  }
});
