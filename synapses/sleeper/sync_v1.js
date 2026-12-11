/* ---------- Sleeper sync (v1.0 public builds) ----------
   Claude pages can't reach outside sites, so the page never calls Sleeper itself.
   "Sync with Sleeper" opens a Claude chat with the request filled in. Claude pulls the
   leagues and saves them to this artifact's database (fantasy/sleeper); the page picks
   them up live. A paste box is the backup. tools/sanitize_neuron.py puts this block in
   every public build, so keep it free of personal data. */
const SELF_URL='';
function fbUser(){let ls='';try{ls=localStorage.getItem('neuron-sleeper')||''}catch{}return(S.fbProf&&S.fbProf.sleeper)||FB_USER||ls}
function fbReqText(){const u=fbUser()||'MY_SLEEPER_USERNAME';const where=SELF_URL?`My Neuron is ${SELF_URL}.`:`My Neuron is my own copy of the artifact “${document.title}” in my Claude account.`;
  return`Sync my Neuron Fantasy tab with Sleeper. My Sleeper username is ${u}. ${where} Open it and follow the “Fantasy refresh” steps in its script tag with id fantasy-guide: pull my Sleeper leagues for this week (rosters, matchups, both starting lineups, standings) from Sleeper’s public API, then save the JSON to that artifact’s database document fantasy/sleeper with db_write. No password is needed.`}
function fbAskHref(){return'https://claude.ai/new?q='+encodeURIComponent(fbReqText())}
function fbValid(d){return!!(d&&Array.isArray(d.leagues)&&d.leagues.length&&d.leagues.every(l=>l&&Array.isArray(l.starters)&&Array.isArray(l.standings)&&l.opp))}
async function fbSaveUser(v){v=String(v||'').trim().slice(0,40);S.fbProf={...(S.fbProf||{}),sleeper:v};try{localStorage.setItem('neuron-sleeper',v)}catch{}
  if(S.db)try{await S.db.doc('settings/profile').set(S.fbProf)}catch{}renderPage('fantasy')}
const FB_WAIT='Waiting for Claude… your leagues show up here as soon as it saves them. You can close the chat once it says it’s done.';
const FB_WEB=()=>!!(window.NEURON_WEB&&typeof sleeperPull==='function');
/* Web copy (GitHub Pages): the page may call Sleeper itself, so Sync pulls right here. */
async function fbPullNow(){const u=fbUser();if(!u){fbUserSheet();return}if(S.fbBusy)return;S.fbBusy=1;
  const msg=t=>document.querySelectorAll('#fbStatus').forEach(e=>e.textContent=t);
  document.querySelectorAll('#fbPull,#fbPull2').forEach(b=>{b.disabled=true;b.textContent='Syncing…'});msg('Pulling your leagues from Sleeper…');
  try{const d=await sleeperPull(u);if(!d.leagues.length)throw new Error(`No ${d.season} NFL leagues found for ${u}`);
    if(!fbValid(d))throw new Error('Sleeper sent something Neuron can’t read');
    S.fbBusy=0;await save('fantasy/sleeper',d);toast('Synced '+d.leagues.length+' league'+(d.leagues.length>1?'s':''))}
  catch(e){S.fbBusy=0;const t=/fetch|network|load failed/i.test(String(e&&e.message))?'Couldn’t reach Sleeper. Check your connection and try again.':String(e&&e.message||e);
    msg(t);toast(t);document.querySelectorAll('#fbPull,#fbPull2').forEach(b=>{b.disabled=false;b.textContent='Sync with Sleeper'})}}
function fbAskCard(){const u=fbUser(),wait=S.fbWait&&!S.fx;
  if(FB_WEB())return`<button class="btn a fbask" id="fbPull" type="button" style="display:block;width:100%;margin-top:10px">Sync with Sleeper</button>
   <p class="note" id="fbStatus" style="margin-top:8px">Pulls your leagues straight from Sleeper and keeps them on this device.</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="tagp" id="fbPaste" type="button">Paste data instead</button></div>`;
  return`<a class="btn a fbask" id="fbAsk" href="${esc(fbAskHref())}" target="_blank" rel="noopener" style="display:block;text-align:center;width:100%;margin-top:10px">Sync with Sleeper</a>
   <p class="note" id="fbStatus" style="margin-top:8px">${wait?FB_WAIT:'Opens a Claude chat with the request filled in. Send it, and Claude pulls your leagues into this page.'}</p>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="tagp" id="fbCopy" type="button">Copy request</button><button class="tagp" id="fbPaste" type="button">Paste data instead</button></div>`}
function fbHTML(){const u=fbUser();
  return`<div class="g" style="margin-top:14px" data-fb-setup><b>${u?'Ready to sync':'Connect your Sleeper leagues'}</b>
   <p class="note" style="margin-top:6px">${u?`Username <b>${esc(u)}</b> is saved on this page.`:'Enter your Sleeper username. Usernames are public, so no password is needed.'}</p>
   <form class="fld" id="fbForm"><input id="fbUser" value="${esc(u)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="your Sleeper username" aria-label="Sleeper username"><button class="btn${u?'':' a'}">${u?'Update':'Save'}</button></form>
   ${u?fbAskCard():''}</div>`}
function fbSettingsHTML(){const u=fbUser();
  return`<div class="sec"><span>SLEEPER</span><span class="mute">${u?esc(u):'no username'}</span></div>
   <div class="g" style="padding:10px 16px" data-fb-settings>${u?(FB_WEB()?`<button class="btn a" type="button" id="fbPull2" style="display:block;width:100%">Sync with Sleeper</button><p class="note" id="fbStatus" style="margin-top:6px">${S.fx&&S.fx.pulledAt?'Last synced '+new Date(S.fx.pulledAt).toLocaleString():''}</p>`:`<a class="btn a" href="${esc(fbAskHref())}" target="_blank" rel="noopener" style="display:block;text-align:center" id="fbAsk2">Sync with Sleeper</a>`):`<button class="btn a" type="button" id="fbNeedUser" style="display:block;width:100%">Add your Sleeper username to sync</button>`}
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${FB_WEB()?'':'<button class="tagp" id="fbCopy" type="button">Copy request</button>'}<button class="tagp" id="fbPaste" type="button">Paste data</button><button class="tagp" id="fbUserEdit" type="button">${u?'Change':'Add'} username</button><button class="tagp" id="fbClear" type="button">Clear Sleeper data</button></div></div>`}
function fbUserSheet(){openSheet(`<h2 style="margin:0 0 4px;font:700 22px Sora">Sleeper username</h2><p class="note">Usernames are public, so no password is needed.</p><form class="fld" id="fbForm2"><input id="fbUser2" value="${esc(fbUser())}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="your Sleeper username" aria-label="Sleeper username"><button class="btn a">Save</button></form>`,B=>{B.querySelector('#fbForm2').onsubmit=e=>{e.preventDefault();const v=B.querySelector('#fbUser2').value.trim();if(!v){toast('Add your Sleeper username');return}closeSheet();fbSaveUser(v);toast('Saved')}})}
function fbSheet(){if(!fbUser()){fbUserSheet();return}if(FB_WEB()){fbPullNow();return}openSheet(`<h2 style="margin:0 0 4px;font:700 22px Sora">Sync with Sleeper</h2><p class="note">Claude pulls your leagues and saves them here. Send the chat, then come back.</p>
   <a class="btn a" href="${esc(fbAskHref())}" target="_blank" rel="noopener" id="fbSheetGo" style="display:block;text-align:center;margin-top:12px">Open Claude</a>`,B=>{B.querySelector('#fbSheetGo').onclick=()=>{S.fbWait=Date.now();closeSheet()}})}
async function fbCopy(){if(!fbUser()){fbUserSheet();return}try{await navigator.clipboard.writeText(fbReqText());toast('Copied. Paste it into a Claude chat.')}catch{openSheet(`<h2 style="margin:0 0 4px;font:700 22px Sora">Copy this into Claude</h2><textarea class="paste" readonly>${esc(fbReqText())}</textarea>`)}}
function fbPasteSheet(){openSheet(`<h2 style="margin:0 0 4px;font:700 22px Sora">Paste Sleeper data</h2><p class="note">If Claude gave you a sleeper.json file or a block of JSON, paste it here.</p><textarea class="paste" id="fbJson" placeholder='{"week": 15, "leagues": [ … ] }'></textarea><button class="btn a" id="fbLoad" style="width:100%;margin-top:10px">Load it</button>`,
  B=>{B.querySelector('#fbLoad').onclick=async()=>{let d;try{d=JSON.parse(B.querySelector('#fbJson').value)}catch{toast('That isn’t valid JSON');return}if(d&&typeof d.v==='string'){try{d=JSON.parse(d.v)}catch{}}
    if(!fbValid(d)){toast('That doesn’t look like Neuron’s Sleeper data');return}d.pulledAt=d.pulledAt||Date.now();closeSheet();await save('fantasy/sleeper',d);toast('Loaded '+d.leagues.length+' league'+(d.leagues.length>1?'s':''))}})}
function bindFB(R){const f=R.querySelector('#fbForm');if(f)f.onsubmit=e=>{e.preventDefault();const v=R.querySelector('#fbUser').value.trim();if(!v){toast('Add your Sleeper username');return}if(document.activeElement)document.activeElement.blur();fbSaveUser(v);toast('Saved')};
  R.querySelectorAll('#fbAsk,#fbAsk2').forEach(a=>a.onclick=()=>{S.fbWait=Date.now();const st=R.querySelector('#fbStatus');if(st)st.textContent=FB_WAIT});
  R.querySelectorAll('#fbPull,#fbPull2').forEach(b=>b.onclick=fbPullNow);
  const c=R.querySelector('#fbCopy');if(c)c.onclick=fbCopy;const p=R.querySelector('#fbPaste');if(p)p.onclick=fbPasteSheet;
  R.querySelectorAll('#fbUserEdit,#fbNeedUser').forEach(b=>b.onclick=fbUserSheet);
  const cl=R.querySelector('#fbClear');if(cl)cl.onclick=()=>openSheet(`<h2 style="margin:0 0 4px;font:700 22px Sora">Clear Sleeper data?</h2><p class="note">Removes the leagues saved on this page. Your username stays, and you can sync again any time.</p><button class="btn a" id="fbClearGo" style="width:100%;margin-top:10px">Clear it</button>`,B=>{B.querySelector('#fbClearGo').onclick=()=>{closeSheet();S.fbWait=0;del('fantasy/sleeper');toast('Cleared')}})}
