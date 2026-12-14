(() => {
  'use strict';
  const el = s => document.querySelector(s);
  const dialog = el('dialog');
  const form = el('form');
  const people = el('#people');
  const search = el('#query');
  const notice = el('#notice');
  let key, editing, snapshot, signedIn=false;
  const read = () => {
    const data=JSON.parse(localStorage.getItem(key)) || {};
    if(!Array.isArray(data.people))data.people=[];
    return data;
  };
  const node=(type,text,parent)=>{
    const item=document.createElement(type);
    item.textContent=text;
    parent.append(item);
    return item;
  };
  function render(){
    if(!key)return;
    const {people:list, profile}=read();
    const today=new Date();
    const iso=new Date(+today-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
    const urgent=location.hash==='#due',due=urgent||location.hash==='#notifications';
    const pending=list.filter(p=>p.date&&p.date<=iso).length;
    el('#summary').textContent=list.length?list.length+' contact'+(list.length===1?'':'s')+' · '+pending+' follow-up'+(pending===1?'':'s')+' due':'Keep track of the next conversation.';
    el('#due').setAttribute('aria-current',String(urgent));
    const query=search.value.trim().toLowerCase();
    el('#profile').hidden=location.hash!=='#profile';
    el('#bio').textContent=[profile?.name,profile?.headline,profile?.city,profile?.bio].filter(Boolean).join(' · ') || 'No profile shared from Lyfe.';
    el('#everyone').setAttribute('aria-current',String(!due));
    el('#follow').setAttribute('aria-current',String(due&&!urgent));
    el('#export').hidden=!list.length;
    const results=list.filter(p=>(!due||p.date&&(!urgent||p.date<=iso))&&[p.name,p.project,p.note,p.email].join(' ').toLowerCase().includes(query));
    results.sort((a,b)=>due?a.date.localeCompare(b.date):a.name.localeCompare(b.name));
    people.replaceChildren();
    if(!results.length){
      const empty=node('div','',people);
      empty.className='empty';
      node('h2',query?'No matches':urgent?'You’re all caught up':due?'No follow-ups scheduled':'Add your first contact',empty);
      node('p',query?'Try another name or project.':due?'Choose a date when editing a contact.':'Keep a note about your work together and a date for your next conversation.',empty);
    }
    const now=new Date();
    now.setHours(0,0,0,0);
    for(const person of results){
      const line=node('article','',people);
      const heading=node('div','',line);
      const initials=node('span',person.name.split(/\s+/).slice(0,2).map(t=>t[0]||'').join('').toUpperCase(),heading);
      initials.className='initials';
      initials.setAttribute('aria-hidden','true');
      node('h2',person.name,heading);
      if(person.project)node('p',person.project,heading);
      if(person.email)node('a',person.email,heading).href='mailto:'+encodeURIComponent(person.email);
      node('p',person.note,line).className='note';
      const actions=node('div','',line);
      const task=node('a','Create task ↗',actions);
      task.href='/lyfe/?follow='+encodeURIComponent(person.id);
      if(person.date){
        const date=new Date(person.date+'T00:00:00');
        const time=node('time',date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}),actions);
        time.dateTime=person.date;
        if(date<=now)time.className='due';
        const done=node('button','Mark done',actions);
        done.onclick=()=>{try{
          const book=read(),contact=book.people.find(c=>c.id===person.id);
          if(!contact||contact.date!==person.date){render();return}
          contact.date='';
          save(book);
          notice.textContent='Follow-up completed.';
        }catch{notice.textContent='Could not save this change.'}};
      }
      const edit=node('button','Edit',actions);
      edit.setAttribute('aria-label','Edit '+person.name);
      edit.onclick=()=>open(person);
    }
  }
  function open(person){
    editing=person?.id;
    snapshot=JSON.stringify(person);
    el('#editor-title').textContent=editing?'Edit contact':'Add contact';
    el('#delete').hidden=!editing;
    el('#error').textContent=notice.textContent='';
    form.reset();
    if(person)for(const field of form.querySelectorAll('[name]'))field.value=person[field.name]||'';
    dialog.showModal();
    form.elements.namedItem('name').focus();
  }
  function save(book){
    localStorage.setItem(key,JSON.stringify(book));
    render();
  }
  function commit(remove=false){
    try{
      const book=read();
      const current=book.people.find(p=>p.id===editing);
      if(editing&&JSON.stringify(current)!==snapshot){
        el('#error').textContent='This contact changed in another tab. Close and open it again.';
        return;
      }
      const contact=Object.fromEntries(new FormData(form));
      contact.name=contact.name.trim();
      if(!remove&&!contact.name){el('#error').textContent='Enter a name.';return}
      if(remove)book.people=book.people.filter(p=>p.id!==editing);
      else if(current)Object.assign(current,contact);
      else book.people.push({...contact,id:crypto.randomUUID()});
      search.value='';
      if(!contact.date&&location.hash==='#notifications')history.replaceState(null,'','#people');
      save(book);
      dialog.close();
      notice.textContent=remove?'Contact deleted.':'Contact saved.';
    }catch{el('#error').textContent='Could not save. Check the storage available in this browser.'}
  }
  function download(name,data){
    const file=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download=name+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  el('#export').onclick=()=>download('Aero-contacts',read().people);
  el('#restore').onclick=()=>el('#restore-file').click();
  el('#restore-file').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file||!key)return;
    try{
      if(file.size>2000000)throw Error();
      const rows=JSON.parse(await file.text());
      if(!Array.isArray(rows)||!rows.length||rows.length>1000)throw Error();
      const book=read(),seen=new Set(book.people.map(p=>JSON.stringify([p.name,p.email||'',p.project||'',p.note||'',p.date||''])));
      const fresh=[];
      for(const p of rows){
        const fields=['name','email','project','note','date'].map(k=>p[k]??'');
        if(!fields.every(f=>typeof f==='string'&&f.length<=4000)||!fields[0].trim()||fields[0].length>120||fields[4]&&!/^\d{4}-\d{2}-\d{2}$/.test(fields[4]))throw Error();
        const signature=JSON.stringify(fields);
        if(seen.has(signature))continue;
        seen.add(signature);
        const [name,email,project,note,date]=fields;
        fresh.push({name,email,project,note,date,id:crypto.randomUUID()});
      }
      if(!fresh.length){notice.textContent='All these contacts are already saved.';return}
      if(!confirm('Add '+fresh.length+' contacts to this browser? Existing records will stay as they are.'))return;
      book.people.push(...fresh);save(book);
      notice.textContent='Contacts imported.';
    }catch{notice.textContent='Choose a Connect contacts export under 2 MB with up to 1,000 entries.'}
  };
  el('#archive').onclick=async()=>{
    try{
      const data=signedIn?(await LyfeCloud.pullConnect())?.data:{
        core:JSON.parse(localStorage.getItem('lyfe.connect.preview.v1')),
        suite:JSON.parse(localStorage.getItem('lyfe.connect.suite.v1'))
      };
      if(!data){notice.textContent='No previous workspace found.';return}
      download('Lyfe-previous-workspace',data);
    }catch{notice.textContent='Could not retrieve the earlier workspace.'}
  };
  el('#close').onclick=()=>dialog.close();
  el('#delete').onclick=()=>{if(confirm('Delete this contact and its notes from this browser?'))commit(true)};
  form.onsubmit=e=>{e.preventDefault();commit()};
  el('#new').onclick=()=>open();
  search.oninput=render;
  addEventListener('hashchange',render);
  addEventListener('storage',e=>{if(e.key===key)render()});
  addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
  (async()=>{
    try {
      const host=window.LYFE_SUPABASE?.url;
      const session=host&&localStorage.getItem('sb-'+new URL(host).hostname.split('.')[0]+'-auth-token');
      signedIn=!!session&&window.LyfeCloud && await LyfeCloud.init()==='cloud';
      key='lyfe.people.1.'+(signedIn?'lyfe.cloud.'+LyfeCloud.user.id:'lyfe.v1');
      el('#mode').textContent=signedIn?'Account · On this device':'Guest · On this device';
      el('#archive').hidden=!signedIn&&!localStorage.getItem('lyfe.connect.preview.v1')&&!localStorage.getItem('lyfe.connect.suite.v1');
      render();
      el('#new').disabled=false;
    }catch{notice.textContent='This browser could not open contact storage. Check site data permissions.'}
  })();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js?v=lyfe-12').catch(()=>{});
})();
