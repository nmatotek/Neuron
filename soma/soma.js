/* ---------- soma: shared helpers, storage, shell ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{if(typeof v==='number')return isFinite(v)?v:0;const n=parseFloat(String(v??'').replace(/[$,%\s£€]/g,''));return isFinite(n)?n:0};
const money=(n,d=0)=>(n<0?'−':'')+'$'+Math.abs(+n||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const short$=n=>{const a=Math.abs(+n||0);return(n<0?'−':'')+'$'+(a>=1e6?(a/1e6).toFixed(1)+'M':a>=1e4?(a/1e3).toFixed(0)+'k':a>=1e3?(a/1e3).toFixed(1)+'k':a.toFixed(0))};
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const pad2=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
const safeUrl=u=>/^https:\/\//i.test(String(u||''))?String(u):'';
function ago(t){if(!t)return'never';const m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function unwrap(p){if(p==null)return p;if(typeof p==='string'){try{return JSON.parse(p)}catch{return p}}
 if(p.content&&!Array.isArray(p.content)&&typeof p.content==='object')return p.content;
 if(Array.isArray(p.content)){const t=p.content.find(c=>c&&c.type==='text');if(t){try{return JSON.parse(t.text)}catch{}}}return p}
/* CSV: quoted fields, commas or tabs */
function parseCSV(text){const s=String(text||'').replace(/\r/g,'');const sep=(s.split('\n')[0].match(/\t/g)||[]).length>(s.split('\n')[0].match(/,/g)||[]).length?'\t':',';const rows=[];let row=[],f='',q=false;
 for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===sep){row.push(f);f=''}else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}else f+=c}
 if(f||row.length){row.push(f);rows.push(row)}return rows.filter(r=>r.some(x=>String(x).trim()))}
function headerIndex(h,names){const H=h.map(x=>String(x||'').toLowerCase().trim());for(const n of names){const i=H.findIndex(x=>x===n);if(i>=0)return i}for(const n of names){const i=H.findIndex(x=>x.includes(n));if(i>=0)return i}return -1}

/* ---------- small UI pieces every Dendrite uses ---------- */
let tt;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
function openSheet(html,bind){$('sheetBody').innerHTML=html;$('sheet').classList.add('on');$('sheet').setAttribute('aria-hidden','false');if(bind)bind($('sheetBody'));const f=$('sheetBody').querySelector('input,textarea,select');if(f&&!('ontouchstart' in window))setTimeout(()=>f.focus(),300)}
function closeSheet(){$('sheet').classList.remove('on');$('sheet').setAttribute('aria-hidden','true');if(S.pending){S.pending=false;setTimeout(render,50)}}
function sec(t,right){return`<div class="sec"><span>${esc(t)}</span>${right?`<span class="mute">${right}</span>`:''}</div>`}
function hood(title,html,open){return`<details class="hood" data-hood${open?' open':''}><summary><span>UNDER THE HOOD</span><b>${esc(title)}</b></summary><div class="hood-in">${html}</div></details>`}
function disc(t){return`<p class="disc" data-disclaimer>${esc(t)}</p>`}
function emptyCard(title,body,buttons){return`<div class="g empty" data-empty><h3>${esc(title)}</h3><p>${body}</p>${buttons?`<div class="btns">${buttons}</div>`:''}</div>`}
function acts(list){return`${sec('Actions')}<div class="grid2">${list.map(a=>`<button class="g qa" data-act="${esc(a[0])}"><span class="q">${a[3]||'→'}</span><span>${esc(a[1])}<small>${esc(a[2])}</small></span></button>`).join('')}</div>`}
function spark(vals,col,h=42){const v=vals.filter(x=>x!=null&&isFinite(x));if(v.length<2)return'<svg class="sp"></svg>';const mn=Math.min(...v),mx=Math.max(...v),W=200,pts=vals.map((x,i)=>x==null?null:[i/(vals.length-1)*W,h-4-((x-mn)/((mx-mn)||1))*(h-8)]).filter(Boolean);
 return`<svg class="sp" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" points="${pts.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')}"/><circle cx="${pts[pts.length-1][0]}" cy="${pts[pts.length-1][1]}" r="3" fill="${col}"/></svg>`}
function copyText(text,label){const done=()=>toast(label||'Copied');try{navigator.clipboard.writeText(text).then(done,()=>showCopy(text))}catch{showCopy(text)}}
function showCopy(text){openSheet(`<div class="kick">Copy this</div><textarea class="fi" readonly style="min-height:180px">${esc(text)}</textarea><p class="note">Select all and copy.</p>`,b=>{const t=b.querySelector('textarea');t.focus();t.select()})}
function claudeLink(prompt){return'https://claude.ai/new?q='+encodeURIComponent(prompt)}

/* ---------- registry ---------- */
const DEN={};const ORDER=[];
function dendrite(d){if(!CFG.dendrites.includes(d.id))return;DEN[d.id]=d;ORDER.push(d.id)}
const S={page:'home',mode:'loading',db:null,uid:null,owner:false,data:{},sync:{},sampleOn:{},src:{},lastRefresh:0,refreshing:false,pending:false,loadErr:'',mcp:undefined,wiz:null,demo:false};
const isSample=id=>!!S.sampleOn[id];
function setup(){const r=S.data.setup;return r&&r.v||null}
function tabsOn(){const s=setup();const list=s&&Array.isArray(s.tabs)?s.tabs:ORDER;return ORDER.filter(id=>list.includes(id))}
function userName(){const s=setup();return(s&&s.name||'').trim()}
function srcOf(id){const s=setup();const d=DEN[id];return(s&&s.src&&s.src[id])||(d&&d.sources&&d.sources[0]&&d.sources[0].id)||''}

/* data: the tab's sample when sample is on, else the newer of the person's own copy and what Claude synced in */
function get(key,id){if(id&&isSample(id)){const d=DEN[id];return d&&d.sample&&d.sample[key]!==undefined?clone(d.sample[key]):null}
 const p=S.data[key],s=S.sync[key];if(s&&(!p||(s.at||0)>=(p.at||0)))return clone(s.v);return p?clone(p.v):null}
function getAt(key){const p=S.data[key],s=S.sync[key];return Math.max(p&&p.at||0,s&&s.at||0)}
const WQ={};
async function put(key,v,id){if(id&&isSample(id)){toast('That’s sample data. Hide the sample to add your own.');return false}
 const rec={k:key,v:clone(v),at:Date.now()};S.data[key]=rec;render();
 const prev=WQ[key]||Promise.resolve();const job=prev.then(()=>store(key,rec)).catch(()=>{});WQ[key]=job;return job}
async function store(key,rec){
 if(S.mode==='cloud'&&S.db&&S.uid){try{await S.db.collection('data/users/'+S.uid).doc(key).set({k:key,v:JSON.stringify(rec.v),at:rec.at});return true}catch(e){toast('Couldn’t save. Check your connection.');return false}}
 if(S.mode==='device'){try{localStorage.setItem(LS+key,JSON.stringify(rec));return true}catch{toast('Couldn’t save on this device');return false}}
 return true}
async function erase(keys){for(const k of keys){delete S.data[k];if(S.mode==='cloud'&&S.db&&S.uid){try{await S.db.collection('data/users/'+S.uid).doc(k).delete()}catch{}}else if(S.mode==='device'){try{localStorage.removeItem(LS+k)}catch{}}}render()}
const LS='neuron:'+CFG.edition+':';
function parseV(v){if(typeof v==='string'){try{return JSON.parse(v)}catch{return v}}return v}

/* ---------- connectors (the person's own claude.ai connectors) ---------- */
const MCP_ERR={needs_reauth:'Reconnect it in Claude: Settings → Connectors',server_not_connected:'Connect it in Claude: Settings → Connectors',not_in_manifest:'This page isn’t allowed to use it',blocked_by_policy:'Not available for this page',approval_required:'Needs your OK: press Refresh',response_too_large:'Too much data came back',tool_error:'The connector returned an error'};
async function getMcp(){if(S.mcp!==undefined)return S.mcp;try{S.mcp=await Promise.race([claude.use('mcp'),new Promise(r=>setTimeout(()=>r(null),15000))])}catch{S.mcp=null}return S.mcp}
function srcState(key,st,msg){S.src[key]={st,msg:msg||'',at:st==='live'?Date.now():(S.src[key]&&S.src[key].at)||0};render()}
async function mcpWatch(key,server,tool,input,apply){const m=await getMcp();if(!m){srcState(key,'off','Works on your own copy inside Claude');return}
 try{m.watchTool(server,tool,input,ev=>{if(ev.type==='data'){try{apply(unwrap(ev.result&&ev.result.payload));srcState(key,'live')}catch{srcState(key,'err','That data didn’t look right')}}else if(ev.type==='error'){const c=ev.error&&ev.error.code;srcState(key,'err',MCP_ERR[c]||'Couldn’t refresh. Showing the last data.')}},{cache:{staleTime:6*3600e3,gcTime:14*24*3600e3}})}catch{srcState(key,'err','Couldn’t start the connector')}}
async function mcpCall(key,server,tool,input,apply){const m=await getMcp();if(!m){srcState(key,'off','Works on your own copy inside Claude');return false}
 try{const r=await m.callTool(server,tool,input);apply(unwrap(r&&r.payload!==undefined?r.payload:r));srcState(key,'live');return true}catch(e){const c=e&&e.code;srcState(key,'err',MCP_ERR[c]||'Couldn’t refresh. Showing the last data.');return false}}
function srcLine(key){const s=S.src[key];if(!s)return'';return`<p class="note" data-src="${esc(key)}">${s.st==='live'?'● Live from your connector · '+esc(ago(s.at)):s.st==='err'?'⚠ '+esc(s.msg):esc(s.msg)}</p>`}
async function getSample(){try{return await claude.use('sample')}catch{return null}}

/* ---------- money-style PIN lock (any Dendrite can use it) ---------- */
const LOCK={open:false,timer:0,entry:'',mode:'',first:''};
function toHex(buf){return[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function pinHash(pin,salt){const t=new TextEncoder().encode('neuron:'+salt+':'+pin);if(window.crypto&&crypto.subtle)return toHex(await crypto.subtle.digest('SHA-256',t));let h=2166136261;for(const b of t){h^=b;h=Math.imul(h,16777619)>>>0}return'f'+h.toString(16)}
function relock(){clearTimeout(LOCK.timer);LOCK.timer=setTimeout(()=>{LOCK.open=false;render()},5*60*1000)}
function lockGate(){if(S.mode==='demo')return'';const cfg=get('lock');if(!cfg||!cfg.hash){LOCK.mode=LOCK.mode==='confirm'?'confirm':'set';return pinPad(LOCK.mode==='confirm'?'Type it again':'Set a PIN for Money',LOCK.mode==='confirm'?'So you don’t get locked out.':'4 to 6 digits. It hides your money numbers on this screen.',true)}
 if(LOCK.open)return'';LOCK.mode='open';const wait=Math.max(0,(cfg.until||0)-Date.now());
 return pinPad('Money is locked',wait?`Too many tries. Try again in ${Math.ceil(wait/1000)} s.`:'Enter your PIN.',false,wait>0)}
function pinPad(title,sub,setting,blocked){const n=Math.max(4,LOCK.entry.length);
 return`<div class="g pin" data-pin-pad><div class="kick" style="margin-top:0">PIN</div><h3>${esc(title)}</h3><p class="mute" style="margin:0">${esc(sub)}</p>
 <div class="dots">${Array.from({length:Math.min(6,n)},(_,i)=>`<i class="${i<LOCK.entry.length?'f':''}"></i>`).join('')}</div>
 <div class="keys">${[1,2,3,4,5,6,7,8,9,'⌫',0,'✓'].map(k=>`<button type="button" data-pin-key="${k}" ${blocked?'disabled':''} aria-label="${k==='⌫'?'Delete':k==='✓'?'Done':k}">${k}</button>`).join('')}</div>
 ${setting?'':'<button class="btn ghost sm" data-pin-forgot>Forgot PIN?</button>'}</div>`}
function bindPin(R){R.querySelectorAll('[data-pin-key]').forEach(b=>b.onclick=()=>pinKey(b.dataset.pinKey));const f=R.querySelector('[data-pin-forgot]');if(f)f.onclick=forgotPin}
document.addEventListener('keydown',e=>{if(!document.querySelector('[data-pin-pad]')||$('sheet').classList.contains('on'))return;if(/^\d$/.test(e.key))pinKey(e.key);else if(e.key==='Backspace')pinKey('⌫');else if(e.key==='Enter')pinKey('✓')});
async function pinKey(k){if(k==='⌫')LOCK.entry=LOCK.entry.slice(0,-1);else if(k==='✓')return pinDone();else if(LOCK.entry.length<6)LOCK.entry+=k;
 if(LOCK.mode==='open'&&LOCK.entry.length>=4){const cfg=get('lock');if(cfg&&cfg.len===LOCK.entry.length)return pinDone()}render()}
async function pinDone(){const e=LOCK.entry;if(e.length<4){toast('Use 4 to 6 digits');return}
 if(LOCK.mode==='set'){LOCK.first=e;LOCK.entry='';LOCK.mode='confirm';render();return}
 if(LOCK.mode==='confirm'){if(e!==LOCK.first){LOCK.entry='';LOCK.mode='set';LOCK.first='';toast('Those didn’t match. Try again.');render();return}
  const salt=newId();await put('lock',{salt,hash:await pinHash(e,salt),len:e.length,tries:0,until:0});LOCK.entry='';LOCK.first='';LOCK.open=true;relock();toast('PIN set');render();return}
 const cfg=get('lock');if(!cfg)return;if((cfg.until||0)>Date.now())return;
 if(await pinHash(e,cfg.salt)===cfg.hash){LOCK.open=true;LOCK.entry='';relock();if(cfg.tries)put('lock',{...cfg,tries:0,until:0});else render()}
 else{const tries=(cfg.tries||0)+1;LOCK.entry='';const until=tries>=5?Date.now()+Math.min(15*60e3,30e3*2**(tries-5)):0;await put('lock',{...cfg,tries,until});toast(tries>=5?'Too many tries. Locked for a bit.':`Wrong PIN. ${5-tries} tries left.`);if(until)setTimeout(render,until-Date.now()+50)}}
function forgotPin(){openSheet(`<h2>Forgot your PIN?</h2><p class="mute">To keep your numbers safe, the only way back in is to erase your Money data and set a new PIN. Your other tabs stay as they are.</p><div class="btns"><button class="btn danger" data-erase-money>Erase Money and reset PIN</button><button class="btn" onclick="this.closest('.sheet').classList.remove('on')">Cancel</button></div>`,b=>{b.querySelector('[data-erase-money]').onclick=async()=>{const keys=['lock',...((DEN.money&&DEN.money.keys)||[])];await erase(keys);LOCK.open=false;LOCK.mode='set';closeSheet();toast('Money erased. Set a new PIN.')}})}

/* ---------- shell ---------- */
function accent(id){const d=DEN[id];return d?d.color:'#ffd57a'}
function setAccent(c){document.documentElement.style.setProperty('--acc',c)}
function go(page){if(page!=='home'&&!tabsOn().includes(page))page='home';S.page=page;render();const n=$('nav');if(n){const b=n.querySelector(`[data-go="${page}"]`);if(b&&b.scrollIntoView)b.scrollIntoView({inline:'center',block:'nearest'})}if(window.scrollY>$('nav').offsetTop)window.scrollTo({top:$('nav').offsetTop-4})}
function navHTML(){const t=tabsOn();return[`<button data-go="home" class="${S.page==='home'?'on':''}" style="--c:var(--home)"><i></i>Home</button>`,...t.map(id=>`<button data-go="${id}" class="${S.page===id?'on':''}" style="--c:${DEN[id].color}"><i></i>${esc(DEN[id].name)}</button>`)].join('')}
function storeBadge(){if(S.mode==='cloud')return'<div class="store" data-store="cloud"><i></i>Saved privately to your Claude account</div>';if(S.mode==='device')return'<div class="store dev" data-store="device"><i></i>Saved on this device only</div>';if(S.mode==='demo')return'<div class="store demo" data-store="demo"><i></i>Preview: nothing you add here is saved</div>';return''}
function sampleRibbon(id){return`<div class="ribbon" data-sample-ribbon><span><b>SAMPLE DATA</b><br><span class="mute" style="font-weight:500">Made-up numbers to show how ${esc(DEN[id].name)} works. Not saved.</span></span><button class="btn sm" data-sample-off="${id}">Hide sample</button></div>`}
function sampleOffer(id){const d=DEN[id];return d&&d.sample?`<button class="btn" data-sample-on="${id}">Show sample data</button>`:''}

function render(){
 const app=$('app');if(!app)return;
 const ae=document.activeElement;if(ae&&app.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&ae.type!=='checkbox'&&ae.type!=='radio'&&ae.type!=='file'){S.pending=true;return}
 if($('sheet').classList.contains('on')&&$('sheetBody').querySelector('input:not([type=file]),textarea')){S.pending=true}
 S.pending=false;
 const t=tabsOn();if(S.page!=='home'&&!t.includes(S.page))S.page='home';
 const id=S.page;setAccent(id==='home'?'#ffd57a':accent(id));
 $('brandSub').textContent=CFG.brandSub?'· '+CFG.brandSub:'';
 const showShell=!['template','loading','setup','error'].includes(view());
 $('nav').style.display=showShell?'':'none';$('refreshBtn').style.display=showShell?'':'none';$('setBtn').style.display=showShell?'':'none';
 if(showShell){$('nav').innerHTML=navHTML();bindCommon($('nav'))}
 const nm=userName();$('who').textContent=(view()==='template'?CFG.brand:nm||CFG.brand).toUpperCase();
 const v=view();let html='';
 if(v==='template')html=templateHTML();
 else if(v==='loading')html=`<div class="g load" data-loading>Opening your Neuron…</div>`;
 else if(v==='error')html=errorHTML();
 else if(v==='setup')html=wizardHTML();
 else if(id==='home')html=homeHTML();
 else{const d=DEN[id];let body='';try{S.renderingSample=isSample(id);body=d.render({sample:isSample(id)})}catch(e){console.error(e);body=emptyCard('Something went wrong in '+d.name,'Try Refresh. If it keeps happening, open Settings and hide the sample or check this tab’s source.')}
  html=`<section data-page="${id}" style="--acc:${d.color}">${isSample(id)?sampleRibbon(id):''}${body}</section>`}
 app.innerHTML=html+(showShell?storeBadge():'');
 bindCommon(app);
 if(v==='template')bindTemplate(app);else if(v==='setup')bindWizard(app);else if(v==='error')bindError(app);
 else if(showShell&&id!=='home'&&DEN[id].bind){try{DEN[id].bind(app,{sample:isSample(id)})}catch(e){console.error(e)}}
 else if(id==='home')bindHome(app);
 buildCore()}
function view(){if(S.mode==='template')return'template';if(S.mode==='loading'&&!S.data.setup)return'loading';if(S.mode==='error')return'error';if(!S.data.setup)return S.mode==='loading'?'loading':'setup';return'app'}
function bindCommon(R){R.querySelectorAll('[data-sample-on]').forEach(b=>b.onclick=()=>{S.sampleOn[b.dataset.sampleOn]=true;render()});R.querySelectorAll('[data-sample-off]').forEach(b=>b.onclick=()=>{S.sampleOn[b.dataset.sampleOff]=false;render()});R.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));bindPin(R)}
function errorHTML(){return emptyCard('Couldn’t reach your saved data',`${esc(S.loadErr||'Claude didn’t answer in time.')} Nothing was changed. You can try again, or use Neuron on this device for now (your entries would stay on this phone or computer only).`,'<button class="btn a" data-retry>Try again</button><button class="btn" data-device>Use on this device</button>')}
function bindError(R){R.querySelector('[data-retry]').onclick=()=>location.reload();R.querySelector('[data-device]').onclick=()=>deviceMode('chosen')}

/* home */
function homeHTML(){const t=tabsOn();const nm=userName();const h=new Date().getHours();const hi=h<5?'Up late':h<12?'Good morning':h<17?'Good afternoon':'Good evening';
 return`<section data-page="home"><div class="hero"><div><div class="mute" style="font-size:13px">${esc(hi)}${nm?', '+esc(nm):''}</div><div class="n" style="font-size:30px">${t.length} ${t.length===1?'tab':'tabs'} on</div></div><span class="tagp">${S.lastRefresh?'Updated '+esc(ago(S.lastRefresh)):'Updates when you open or refresh'}</span></div>
 <div class="tiles" style="margin-top:12px">${t.map(id=>{const d=DEN[id];let st={v:'—',s:''};try{st=d.stat?d.stat({sample:isSample(id)})||st:st}catch{}return`<button class="g tile" data-go="${id}" style="--c:${d.color}"><span class="tn">${esc(d.name)}${isSample(id)?' · sample':''}</span><span><span class="tv">${esc(st.v)}</span><br><span class="ts">${esc(st.s)}</span></span></button>`}).join('')}</div>
 ${t.length?'':emptyCard('No tabs are on','Open Settings to turn some on.','<button class="btn a" data-open-settings>Open settings</button>')}
 ${hood('How Neuron works',`<p>Neuron is one page with a core (the Soma) and a branch for each part of your life (Dendrites). Each tab shows its main view first and the details below, like this box.</p>
  <table><tr><th>Tab</th><th>Source</th><th>Last change</th></tr>${t.map(id=>`<tr><td>${esc(DEN[id].name)}</td><td>${esc(((DEN[id].sources||[]).find(s=>s.id===srcOf(id))||{}).label||'—')}</td><td>${esc(getAt((DEN[id].keys||[])[0])?ago(Math.max(...(DEN[id].keys||[]).map(getAt))):'—')}</td></tr>`).join('')}</table>
  <p>Neuron only updates when you open it or press Refresh (⟳). It never runs in the background.</p>
  <p>${S.mode==='cloud'?'Your entries are saved to a private space tied to your Claude account. Nobody else who opens this page can read them, not even its owner.':S.mode==='device'?'Your entries are saved in this browser only. Clearing it erases them.':'This is a preview. Nothing is saved.'}</p>`)}</section>`}
function bindHome(R){const b=R.querySelector('[data-open-settings]');if(b)b.onclick=openSettings}

/* template landing: what people see when they open a shared edition */
function makeItMineHref(){const p=`Set up my own ${CFG.title} for me. Open the shared artifact ${CFG.templateUrl||'(this edition)'} (use read_shared_artifact if you have it) and follow the setup guide embedded in it, in the script tag with id "setup-guide": publish my own private copy, set up its storage, and send me the link.`;return claudeLink(p)}
function templateHTML(){return`<section data-page="template"><div class="g setup"><div class="kick" style="margin-top:0">${esc(CFG.kicker)}</div><h2>${esc(CFG.headline)}</h2><p class="mute">${esc(CFG.pitch)}</p>
 <div class="feat">${ORDER.map(id=>`<div style="--c:${DEN[id].color}"><i></i><span><b>${esc(DEN[id].name)}</b> <span class="mute">${esc(DEN[id].tagline)}</span></span></div>`).join('')}</div>
 <a class="btn a w" data-make-it-mine href="${esc(makeItMineHref())}" target="_blank" rel="noopener">Make it mine →</a>
 <button class="btn w" data-preview style="margin-top:8px">Look around with sample data</button>
 <ol class="steps"><li>Tap <b>Make it mine</b>. A Claude chat opens with the setup request filled in. Send it.</li><li>Claude makes your own private copy and sends you the link. Open it and answer three quick questions.</li><li>On your phone, open the link in the Claude app and keep it handy (see “Keep it on your phone” below).</li></ol></div>
 ${hood('Keep it on your phone',`<ol class="steps"><li>Open your copy’s link in the Claude app (iPhone or Android) or in your phone’s browser while signed in to Claude.</li><li>In the Claude app, find it any time under <b>Artifacts</b>. In a browser, use <b>Share → Add to Home Screen</b> (iPhone) or <b>⋮ → Add to Home screen</b> (Android).</li><li>Refresh with the ⟳ button. Neuron never runs in the background.</li></ol>`)}
 ${hood('What’s private',`<p>This page is a template and stores nothing. Your copy saves to a private space tied to your Claude account: nobody else can read it, including whoever shared this template with you.</p><p>Neuron has no ads, no trackers and no outside servers. Tabs that use your Google Calendar or Sheets ask your permission first, inside Claude.</p>`)}
 <p class="note">Card values and grades are estimates. Money tools aren’t financial advice. Check research against its sources. Neuron isn’t affiliated with any card game, league platform or health company.</p></section>`}
function bindTemplate(R){R.querySelector('[data-preview]').onclick=()=>{S.mode='demo';S.demo=true;S.data={};render();window.scrollTo({top:0})}}

/* first run */
function wizardHTML(){const w=S.wiz||(S.wiz={step:0,name:'',tabs:ORDER.slice(),src:{}});const steps=['Your name','Tabs','Sources'];
 const prog=`<div class="prog">${steps.map((s,i)=>`<i class="${i<=w.step?'on':''}"></i>`).join('')}</div>`;
 let body='';
 if(w.step===0)body=`<h2>Welcome to ${esc(CFG.title)}</h2><p class="mute">What should Neuron call you? It shows in the middle of your core.</p><label class="lb" for="wzName">Your name</label><input class="fi" id="wzName" maxlength="24" autocomplete="given-name" value="${esc(w.name)}" placeholder="First name or nickname"><div class="btns"><button class="btn a" data-wz-next>Next</button></div>`;
 else if(w.step===1)body=`<h2>Which tabs do you want?</h2><p class="mute">You can change this any time in Settings.</p>${ORDER.map(id=>`<label class="pick" style="--c:${DEN[id].color}"><input type="checkbox" data-wz-tab="${id}" ${w.tabs.includes(id)?'checked':''}><span class="t"><b>${esc(DEN[id].name)}</b><small>${esc(DEN[id].tagline)}</small></span></label>`).join('')}<div class="btns"><button class="btn" data-wz-back>Back</button><button class="btn a" data-wz-next>Next</button></div>`;
 else body=`<h2>Where does each tab get its data?</h2><p class="mute">Pick one for each. Everything starts empty.</p>${w.tabs.map(id=>{const d=DEN[id];const cur=w.src[id]||(d.sources[0]||{}).id;return`<div class="kick" style="color:${d.color}">${esc(d.name)}</div>${(d.sources||[]).map(s=>`<label class="pick" style="--c:${d.color}"><input type="radio" name="wz-${id}" data-wz-src="${id}" value="${esc(s.id)}" ${cur===s.id?'checked':''}><span class="t"><b>${esc(s.label)}</b><small>${esc(s.note)}</small></span></label>`).join('')}`}).join('')}<div class="btns"><button class="btn" data-wz-back>Back</button><button class="btn a" data-wz-done>Finish</button></div>`;
 return`<section data-page="setup"><div class="g setup" data-wizard>${prog}${body}</div>${S.mode==='demo'?'<p class="note">Preview: this is what a new person sees. Nothing is saved.</p>':''}</section>`}
function bindWizard(R){const w=S.wiz;const nm=R.querySelector('#wzName');if(nm){nm.oninput=()=>{w.name=nm.value};nm.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();nm.blur();next()}}}
 R.querySelectorAll('[data-wz-tab]').forEach(c=>c.onchange=()=>{const id=c.dataset.wzTab;w.tabs=ORDER.filter(x=>x===id?c.checked:w.tabs.includes(x))});
 R.querySelectorAll('[data-wz-src]').forEach(c=>c.onchange=()=>{w.src[c.dataset.wzSrc]=c.value});
 const next=()=>{if(w.step===0){w.name=(nm.value||'').trim();if(!w.name){toast('Add a name, even a nickname');return}}if(w.step===1&&!w.tabs.length){toast('Pick at least one tab');return}if(document.activeElement)document.activeElement.blur();w.step++;render()};
 R.querySelectorAll('[data-wz-next]').forEach(b=>b.onclick=next);R.querySelectorAll('[data-wz-back]').forEach(b=>b.onclick=()=>{w.step--;render()});
 const dn=R.querySelector('[data-wz-done]');if(dn)dn.onclick=async()=>{const src={};w.tabs.forEach(id=>src[id]=w.src[id]||(DEN[id].sources[0]||{}).id);
  if(S.mode==='demo')w.tabs.forEach(id=>{if(DEN[id].sample)S.sampleOn[id]=true});
  S.page='home';S.wiz=null;await put('setup',{name:w.name,tabs:w.tabs,src,at:Date.now(),v:1});toast(S.mode==='demo'?'Preview ready. Sample data is on.':'You’re set. Each tab starts empty.');startSources()}}

/* settings */
function openSettings(){const s=setup()||{name:'',tabs:ORDER,src:{}};const draft={name:s.name,tabs:(s.tabs||ORDER).slice(),src:{...(s.src||{})}};
 const html=()=>`<h2>Settings</h2>${storeBadge()}
 <label class="lb" for="stName">Your name</label><input class="fi" id="stName" maxlength="24" value="${esc(draft.name)}">
 <div class="kick">Tabs</div>${ORDER.map(id=>{const d=DEN[id];return`<label class="pick" style="--c:${d.color}"><input type="checkbox" data-st-tab="${id}" ${draft.tabs.includes(id)?'checked':''}><span class="t"><b>${esc(d.name)}</b><small>${esc(d.tagline)}</small></span></label>${draft.tabs.includes(id)&&(d.sources||[]).length>1?`<div style="margin:-2px 0 10px 34px"><select class="fi" data-st-src="${id}" aria-label="${esc(d.name)} source">${d.sources.map(o=>`<option value="${esc(o.id)}" ${(draft.src[id]||d.sources[0].id)===o.id?'selected':''}>${esc(o.label)}</option>`).join('')}</select></div>`:''}${d.sample?`<label class="pick" style="margin:-2px 0 12px 34px;padding:8px 10px"><input type="checkbox" data-st-sample="${id}" ${isSample(id)?'checked':''}><span class="t"><small>Show sample data in ${esc(d.name)}</small></span></label>`:''}`}).join('')}
 <div class="btns"><button class="btn a" data-st-save>Save</button></div>
 <div class="kick">Your data</div>
 <div class="btns"><button class="btn" data-st-export>Copy all my data</button>${DEN.money?'<button class="btn" data-st-pin>Reset Money PIN</button>':''}<button class="btn danger" data-st-erase>Erase everything</button></div>
 <p class="note">“Copy all my data” gives you a JSON backup you can paste anywhere. Erasing can’t be undone.</p>
 <div class="kick">Share Neuron</div><p class="note" style="margin-top:0">Friends get their own empty copy from the public edition. Your data never goes with it.</p>${CFG.templateUrl?`<a class="btn" href="${esc(CFG.templateUrl)}" target="_blank" rel="noopener">Open the public edition</a>`:''}
 <p class="note">${esc(CFG.title)} ${esc(CFG.version)}</p>`;
 openSheet(html(),function bind(b){const nm=b.querySelector('#stName');nm.oninput=()=>draft.name=nm.value;
  b.querySelectorAll('[data-st-tab]').forEach(c=>c.onchange=()=>{const id=c.dataset.stTab;draft.tabs=ORDER.filter(x=>x===id?c.checked:draft.tabs.includes(x));draft.name=nm.value;b.innerHTML=html();bind(b)});
  b.querySelectorAll('[data-st-src]').forEach(c=>c.onchange=()=>draft.src[c.dataset.stSrc]=c.value);
  b.querySelectorAll('[data-st-sample]').forEach(c=>c.onchange=()=>{S.sampleOn[c.dataset.stSample]=c.checked});
  b.querySelector('[data-st-save]').onclick=async()=>{if(!draft.tabs.length){toast('Keep at least one tab on');return}const n=(nm.value||'').trim()||draft.name;closeSheet();await put('setup',{...s,name:n,tabs:draft.tabs,src:draft.src,at:Date.now()});toast('Saved');startSources()};
  b.querySelector('[data-st-export]').onclick=()=>{const out={edition:CFG.edition,exported:new Date().toISOString(),data:{}};Object.values(S.data).forEach(r=>{if(r.k!=='lock')out.data[r.k]=r.v});showCopy(JSON.stringify(out,null,1))};
  const pinB=b.querySelector('[data-st-pin]');if(pinB)pinB.onclick=forgotPin;
  b.querySelector('[data-st-erase]').onclick=()=>{openSheet(`<h2>Erase everything?</h2><p class="mute">This deletes every tab’s data and your settings from ${S.mode==='cloud'?'your private storage':'this device'}. It can’t be undone.</p><div class="btns"><button class="btn danger" data-really>Erase everything</button><button class="btn" data-no>Cancel</button></div>`,x=>{x.querySelector('[data-no]').onclick=closeSheet;x.querySelector('[data-really]').onclick=async()=>{closeSheet();await erase(Object.keys(S.data));S.sampleOn={};LOCK.open=false;S.page='home';S.wiz=null;render();toast('Erased')}})}})}

/* refresh: only when the person asks (or opens the page) */
async function refreshAll(){if(S.refreshing)return;S.refreshing=true;$('refreshBtn').classList.add('spin');const jobs=[];
 for(const id of tabsOn()){const d=DEN[id];if(d.refresh&&!isSample(id))jobs.push(Promise.resolve().then(()=>d.refresh(true)).catch(()=>{}))}
 await Promise.all(jobs);S.lastRefresh=Date.now();S.refreshing=false;$('refreshBtn').classList.remove('spin');render();toast(jobs.length?'Refreshed':'Up to date. Nothing here pulls from outside.')}
let sourcesStarted={};
function startSources(){if(S.mode==='template'||S.mode==='demo')return;for(const id of tabsOn()){const d=DEN[id];const key=id+':'+srcOf(id);if(d.refresh&&!sourcesStarted[key]){sourcesStarted[key]=1;try{d.refresh(false)}catch{}}}S.lastRefresh=Date.now()}

/* ---------- the core: a spinning sphere of dots, one colour per category ---------- */
const cv=$('core');let cx=null;try{cx=cv.getContext('2d')}catch{}let P=[],rot={x:-.35,y:0},vel={x:0,y:.004},drag=null,moved=0,raf=0,coreSig='';
function coreItems(){const out=[];const ids=S.mode==='template'?ORDER:tabsOn();for(const id of ids){const d=DEN[id];let it=[];const tpl=S.mode==='template',was=S.sampleOn[id];if(tpl)S.sampleOn[id]=true;try{it=(d.items?d.items({sample:isSample(id)}):[])||[]}catch{}if(tpl)S.sampleOn[id]=was;it.slice(0,60).forEach(x=>out.push({c:d.color,lit:x.lit!==false,k:id}))}return out}
function buildCore(){const pts=coreItems();const sig=pts.length+':'+pts.map(p=>p.k[0]+(p.lit?1:0)).join('')+S.page;if(sig===coreSig&&P.length){if(!raf)loop();return}coreSig=sig;
 const N=Math.max(180,pts.length*5),step=pts.length?N/pts.length:1;P=[];const focus=S.page!=='home'?S.page:null;
 for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,rr=Math.sqrt(1-y*y),t=i*2.399963;const k=Math.floor(i/step),isP=pts.length&&Math.floor(k*step)===i&&k<pts.length;const src=isP?pts[k]:null;const shell=isP?1:.8+((i*37)%17)/100;
  const dim=focus&&src&&src.k!==focus;P.push({x:Math.cos(t)*rr*shell,y:y*shell,z:Math.sin(t)*rr*shell,c:isP?src.c:'#ffd57a',r:isP?(src.lit?3:2):1.05,lit:!!isP&&src.lit&&!dim,ghost:dim})}
 if(!raf)loop()}
function loop(){raf=0;if(!cx)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H){raf=requestAnimationFrame(loop);return}const dpr=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
 cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);const R=Math.min(W,H)*.4,ox=W/2,oy=H/2;
 if(!drag){rot.y+=vel.y;rot.x+=vel.x;vel.x*=.95;vel.y=vel.y*.97+.004*.03}
 const sy=Math.sin(rot.y),cy=Math.cos(rot.y),sx=Math.sin(rot.x),cxr=Math.cos(rot.x);const acc=getComputedStyle(document.documentElement).getPropertyValue('--acc').trim()||'#ffd57a';
 const g=cx.createRadialGradient(ox,oy,0,ox,oy,R*1.3);g.addColorStop(0,acc+'2e');g.addColorStop(1,acc+'00');cx.fillStyle=g;cx.beginPath();cx.arc(ox,oy,R*1.3,0,7);cx.fill();
 const pr=P.map(p=>{let x=p.x*cy+p.z*sy,z=-p.x*sy+p.z*cy,y=p.y*cxr-z*sx;z=p.y*sx+z*cxr;const s=1/(1.9-z*.5);return{X:ox+x*R*s*1.25,Y:oy+y*R*s*1.25,z,s,p}}).sort((a,b)=>a.z-b.z);
 for(const q of pr){const a=q.p.lit?.45+.55*(q.z+1)/2:q.p.ghost?.1+.15*(q.z+1)/2:.12+.35*(q.z+1)/2;cx.globalAlpha=a;cx.fillStyle=q.p.c;if(q.p.lit){cx.shadowColor=q.p.c;cx.shadowBlur=10}else cx.shadowBlur=0;cx.beginPath();cx.arc(q.X,q.Y,q.p.r*q.s*1.2,0,7);cx.fill()}
 cx.globalAlpha=1;cx.shadowBlur=0;if(!(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches&&!drag)&&!document.hidden)raf=requestAnimationFrame(loop)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!raf)loop()});
cv.onpointerdown=e=>{try{cv.setPointerCapture(e.pointerId)}catch{}drag={x:e.clientX,y:e.clientY};moved=0;cv.style.cursor='grabbing'};
cv.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved+=Math.abs(dx)+Math.abs(dy);rot.y+=dx*.008;rot.x+=dy*.008;vel={x:dy*.0012,y:dx*.0012};drag={x:e.clientX,y:e.clientY};if(!raf)loop()};
cv.onpointerup=cv.onpointercancel=()=>{const tap=moved<6;drag=null;cv.style.cursor='grab';if(tap&&view()==='app'&&coreItems().length)hvOpen(S.page==='home'?'home':S.page)};

/* swipe between tabs */
(()=>{let sx=0,sy=0,st=0,ok=false;const app=$('app');app.addEventListener('touchstart',e=>{const t=e.touches[0];ok=!e.target.closest('.hscroll,.itabs,input,textarea,select,[data-noswipe],svg');sx=t.clientX;sy=t.clientY;st=Date.now()},{passive:true});
 app.addEventListener('touchend',e=>{if(!ok||view()!=='app')return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>80&&Math.abs(dx)>Math.abs(dy)*2&&Date.now()-st<600){const pages=['home',...tabsOn()];const i=pages.indexOf(S.page);const j=i+(dx<0?1:-1);if(j>=0&&j<pages.length)go(pages[j])}},{passive:true})})();

/* hive wiring: categories are the tabs */
function hiveH(){const ids=tabsOn();return{clusterItems:()=>{const o={};ids.forEach(id=>{try{o[id]=DEN[id].items?DEN[id].items({sample:isSample(id)}):[]}catch{o[id]=[]}});return o},
 get AREAS(){const A={};ids.forEach(id=>A[id]={hex:DEN[id].color});return A},get PC(){const o={home:'#ffd57a'};ids.forEach(id=>o[id]=DEN[id].color);return o},get PN(){const o={};ids.forEach(id=>o[id]=DEN[id].name);return o},
 goTo:k=>go(k),acts,cur:()=>S.page==='home'?'home':S.page,openItem:(k,label)=>{const d=DEN[k];if(d&&d.openItem)d.openItem(label)}}}

/* ---------- boot ---------- */
function deviceMode(reason){S.mode='device';S.loadErr='';try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(LS)){const r=JSON.parse(localStorage.getItem(k));if(r&&r.k)S.data[r.k]=r}}}catch{}render();startSources()}
async function boot(){
 $('sheetX').onclick=closeSheet;$('sheet').onclick=e=>{if(e.target.id==='sheet')closeSheet()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
 $('setBtn').onclick=openSettings;$('refreshBtn').onclick=refreshAll;
 HV.H=hiveH();hiveSetup(HV.H);
 if(CFG.template){S.mode='template';render();return}
 S.mode='loading';render();
 let settled=false;const timer=setTimeout(()=>{if(!settled){settled=true;if(Object.keys(S.data).length){S.mode='cloud';render()}else{S.mode='error';S.loadErr='Your saved data didn’t load within 10 seconds.';render()}}},10000);
 let db=null,user=null;try{db=await claude.use('db')}catch{}
 if(!db){if(!settled){settled=true;clearTimeout(timer);deviceMode('nodb')}return}
 try{user=await claude.use('user')}catch{}
 let id=null;try{id=user?await user.id():null}catch{}
 try{S.owner=user?!!(await user.isOwner()):false}catch{}
 S.db=db;
 if(!id){if(!settled){settled=true;clearTimeout(timer);deviceMode('noid')}return}
 S.uid=id;
 try{db.collection('data/users/'+id).onSnapshot(qs=>{for(const d of qs.docs||[]){if(!d.exists)continue;const x=d.data();if(!x||!x.k)continue;S.data[x.k]={k:x.k,v:parseV(x.v),at:x.at||0}}
  const cached=qs.metadata&&qs.metadata.fromCache;if(!cached||Object.keys(S.data).length){if(!settled){settled=true;clearTimeout(timer)}if(S.mode!=='cloud'){S.mode='cloud';startSources()}}render()},err=>{if(!settled){settled=true;clearTimeout(timer);S.mode='error';S.loadErr='Your private storage refused the request.';render()}})}catch{if(!settled){settled=true;clearTimeout(timer);deviceMode('err')}}
 if(S.owner){try{db.collection('sync').onSnapshot(qs=>{for(const d of qs.docs||[]){if(!d.exists)continue;const x=d.data();const k=x&&x.k||d.id;if(!k)continue;S.sync[k]={k,v:parseV(x.v!==undefined?x.v:x),at:x.at||x.pulledAt||0}}render()},()=>{})}catch{}}
}
