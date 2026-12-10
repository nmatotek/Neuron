/* ---------- Projects Dendrite: an idea vault with statuses and a said-vs-done count ---------- */
const PJ={f:'active',cat:'All'};
const PJ_ST=[['idea','Idea','💡'],['doing','Doing','▶'],['parked','Parked','⏸'],['done','Done','✓']];
const PJ_CATS=['Work','Side project','Home','Learning','Creative'];
function pjSample(){const d=Date.now(),D=864e5;return[
 {id:'p1',title:'Sample: build a budgeting spreadsheet',cat:'Home',status:'doing',said:d-20*D,next:'Add a tab for yearly bills'},
 {id:'p2',title:'Sample: learn basic Spanish',cat:'Learning',status:'doing',said:d-40*D,next:'Ten minutes a day on lessons'},
 {id:'p3',title:'Sample: short story about a lighthouse',cat:'Creative',status:'idea',said:d-6*D,next:'Write the opening scene'},
 {id:'p4',title:'Sample: clean out the garage',cat:'Home',status:'done',said:d-30*D,done:d-3*D},
 {id:'p5',title:'Sample: weekend app for tracking houseplants',cat:'Side project',status:'parked',said:d-60*D,next:'Sketch three screens'},
 {id:'p6',title:'Sample: write up the team onboarding guide',cat:'Work',status:'done',said:d-25*D,done:d-10*D},
 {id:'p7',title:'Sample: plan a weekend trip',cat:'Home',status:'idea',said:d-2*D}]}
function pjList(){const a=get('projects','proj');return Array.isArray(a)?a:[]}
function pjCats(list){const s=new Set([...PJ_CATS,...list.map(p=>p.cat).filter(Boolean)]);return[...s]}
function pjSaid(list,days){const t=Date.now()-days*864e5;return{said:list.filter(p=>(p.said||0)>=t).length,done:list.filter(p=>p.status==='done'&&(p.done||0)>=t).length}}
async function pjSave(list){return put('projects',list,'proj')}
async function pjSet(id,patch){const list=pjList().map(p=>p.id===id?{...p,...patch,...(patch.status==='done'&&p.status!=='done'?{done:Date.now()}:{})}:p);await pjSave(list)}
function pjHTML(){const all=pjList();
 if(!all.length)return emptyCard('No projects yet','Write down anything you mean to do: a build, a trip, a skill to learn. Neuron keeps it with a status and shows how many you start against how many you finish.','<button class="btn a" data-pj-new>Add a project</button>'+sampleOffer('proj'))+pjQuick();
 const m30=pjSaid(all,30);const act=all.filter(p=>p.status==='doing').length;const cats=pjCats(all);
 const filt=all.filter(p=>(PJ.f==='all'||(PJ.f==='active'?p.status==='doing'||p.status==='idea':p.status===PJ.f))&&(PJ.cat==='All'||p.cat===PJ.cat)).sort((a,b)=>({doing:0,idea:1,parked:2,done:3}[a.status]-{doing:0,idea:1,parked:2,done:3}[b.status])||(b.said||0)-(a.said||0));
 return`<div class="hero"><div><div class="mute" style="font-size:13px">Last 30 days</div><div class="n" style="font-size:28px">${m30.said} said · ${m30.done} done</div><span class="mute">${act} in progress · ${all.filter(p=>p.status==='idea').length} ideas waiting</span></div><span class="tagp">${all.length} total</span></div>
 ${pjQuick()}
 <div class="itabs">${[['active','Active'],['doing','Doing'],['idea','Ideas'],['parked','Parked'],['done','Done'],['all','All']].map(([k,l])=>`<button class="itab${PJ.f===k?' on':''}" data-pj-f="${k}">${l}</button>`).join('')}</div>
 <div class="chips" style="margin:2px 0 8px">${['All',...cats.filter(c=>all.some(p=>p.cat===c))].map(c=>`<button class="chip${PJ.cat===c?' on':''}" data-pj-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
 <div class="g">${filt.map(p=>{const st=PJ_ST.find(s=>s[0]===p.status)||PJ_ST[0];return`<div class="li pjli" data-pj-id="${esc(p.id)}"><button class="pjst s-${esc(p.status)}" data-pj-cycle="${esc(p.id)}" aria-label="Status ${esc(st[1])}. Tap to change">${st[2]}</button><span class="t" data-pj-open="${esc(p.id)}" style="cursor:pointer"><b style="${p.status==='done'?'text-decoration:line-through;opacity:.7':''}">${esc(p.title)}</b><small>${esc(p.cat||'No category')} · ${esc(st[1])}${p.next&&p.status!=='done'?' · Next: '+esc(p.next):''}</small></span>${p.status!=='done'?`<button class="btn sm" data-pj-done="${esc(p.id)}">Done</button>`:''}</div>`}).join('')||'<p class="note" style="padding:0 12px">Nothing here.</p>'}</div>
 ${hood('Said vs. done',`<table><tr><th>Window</th><th>Said</th><th>Done</th></tr>${[7,30,90].map(n=>{const x=pjSaid(all,n);return`<tr><td>Last ${n} days</td><td>${x.said}</td><td>${x.done}</td></tr>`}).join('')}</table>
 <p><b>Said</b> counts projects you added in that window; <b>done</b> counts projects you finished in it. Tap the round button to move a project along: idea → doing → parked → done. Swipe a row right to mark it done.</p>
 <table><tr><th>Category</th><th>Open</th><th>Done</th></tr>${cats.filter(c=>all.some(p=>p.cat===c)).map(c=>`<tr><td>${esc(c)}</td><td>${all.filter(p=>p.cat===c&&p.status!=='done').length}</td><td>${all.filter(p=>p.cat===c&&p.status==='done').length}</td></tr>`).join('')}</table>`)}`}
function pjQuick(){return`<form class="pjq" data-pj-quick><input class="fi" id="pjQ" placeholder="Quick add: what do you want to do?" autocomplete="off"><button class="btn a" type="submit">Add</button></form>`}
function pjForm(p){const i=p||{status:'idea',cat:PJ.cat!=='All'?PJ.cat:''};const cats=pjCats(pjList());
 openSheet(`<h2>${p?'Edit project':'Add a project'}</h2><label class="lb" for="pjT">Project</label><input class="fi" id="pjT" value="${esc(i.title||'')}">
 <div class="form2"><div><label class="lb" for="pjC">Category</label><input class="fi" id="pjC" list="pjCL" value="${esc(i.cat||'')}"><datalist id="pjCL">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div><div><label class="lb" for="pjS">Status</label><select class="fi" id="pjS">${PJ_ST.map(([k,l])=>`<option value="${k}" ${i.status===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
 <label class="lb" for="pjN">Next step</label><input class="fi" id="pjN" value="${esc(i.next||'')}" placeholder="The very next thing to do"><label class="lb" for="pjNo">Notes</label><textarea class="fi" id="pjNo">${esc(i.note||'')}</textarea>
 <div class="btns"><button class="btn a" data-pj-save>Save</button>${p?'<button class="btn danger" data-pj-del>Delete</button>':''}</div>`,b=>{const v=x=>b.querySelector('#'+x).value.trim();
 b.querySelector('[data-pj-save]').onclick=async()=>{const t=v('pjT');if(!t){toast('Name it first');return}const st=v('pjS');const it={...i,id:i.id||newId(),title:t,cat:v('pjC'),status:st,next:v('pjN'),note:v('pjNo'),said:i.said||Date.now()};if(st==='done'&&!i.done)it.done=Date.now();if(st!=='done')delete it.done;const list=pjList().filter(x=>x.id!==it.id);list.push(it);closeSheet();await pjSave(list);toast('Saved')};
 const d=b.querySelector('[data-pj-del]');if(d)d.onclick=async()=>{closeSheet();await pjSave(pjList().filter(x=>x.id!==i.id));toast('Deleted')}})}
dendrite({id:'proj',name:'Projects',color:'#b08cff',tagline:'Every idea and project in one place, with what you said against what got done.',
 keys:['projects'],sample:{projects:pjSample()},
 sources:[{id:'manual',label:'Type them in',note:'Quick-add ideas as they come.'}],
 render(){return pjHTML()},
 bind(R){const guard=f=>(...a)=>isSample('proj')?toast('Hide the sample to add your own'):f(...a);
  const q=R.querySelector('[data-pj-quick]');if(q)q.onsubmit=guard(async e=>{e.preventDefault();const inp=R.querySelector('#pjQ');const t=inp.value.trim();if(!t)return;inp.value='';inp.blur();await pjSave([...pjList(),{id:newId(),title:t,cat:PJ.cat!=='All'?PJ.cat:'',status:'idea',said:Date.now()}]);toast('Added')});
  if(q&&isSample('proj'))q.onsubmit=e=>{e.preventDefault();toast('Hide the sample to add your own')};
  R.querySelectorAll('[data-pj-new]').forEach(b=>b.onclick=guard(()=>pjForm()));R.querySelectorAll('[data-pj-f]').forEach(b=>b.onclick=()=>{PJ.f=b.dataset.pjF;render()});R.querySelectorAll('[data-pj-cat]').forEach(b=>b.onclick=()=>{PJ.cat=b.dataset.pjCat;render()});
  R.querySelectorAll('[data-pj-cycle]').forEach(b=>b.onclick=guard(()=>{const p=pjList().find(x=>x.id===b.dataset.pjCycle);if(!p)return;const order=['idea','doing','parked','done'];pjSet(p.id,{status:order[(order.indexOf(p.status)+1)%4]})}));
  R.querySelectorAll('[data-pj-done]').forEach(b=>b.onclick=guard(()=>{pjSet(b.dataset.pjDone,{status:'done'});toast('Nice. Marked done.')}));
  R.querySelectorAll('[data-pj-open]').forEach(b=>b.onclick=guard(()=>pjForm(pjList().find(x=>x.id===b.dataset.pjOpen))));
  R.querySelectorAll('[data-pj-id]').forEach(row=>{let x0=null;row.setAttribute('data-noswipe','');row.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});row.addEventListener('touchmove',e=>{if(x0==null)return;const dx=e.touches[0].clientX-x0;if(dx>0)row.style.transform=`translateX(${Math.min(dx,90)}px)`},{passive:true});row.addEventListener('touchend',e=>{const dx=(e.changedTouches[0].clientX)-(x0??0);row.style.transform='';x0=null;if(dx>80)guard(()=>{pjSet(row.dataset.pjId,{status:'done'});toast('Marked done')})()})})},
 stat(){const a=pjList();if(!a.length)return{v:'Empty',s:'Add an idea'};const m=pjSaid(a,30);return{v:a.filter(p=>p.status==='doing').length+' doing',s:`${m.said} said · ${m.done} done this month`}},
 items(){return pjList().filter(p=>p.status!=='done').map(p=>({label:p.title,w:p.status==='doing'?3:1,lit:p.status==='doing'}))},
 openItem(label){const p=pjList().find(x=>x.title===label);if(p){PJ.f='all';PJ.cat='All';render();setTimeout(()=>pjForm(p),60)}}});
