/* ---------- Fantasy Dendrite: Sleeper leagues, matchups, projections, Who to Play ---------- */
function fxSample(){
 /* made-up league, players and numbers, only to show the layout */
 const P=(id,n,pos,tm)=>({id:'s'+id,n,pos,tm});
 const mine=[P(1,'A. Mercer','QB','KC'),P(2,'D. Holloway','RB','DET'),P(3,'T. Okafor','RB','ATL'),P(4,'J. Castellan','WR','MIA'),P(5,'R. Vance','WR','CIN'),P(6,'K. Brandt','TE','BAL'),P(7,'L. Pryor','WR','LAR'),P(8,'M. Sol','K','SF'),P(9,'Bay City','DEF','GB')];
 const bench=[P(10,'C. Whitlock','RB','HOU'),P(11,'E. Navarro','WR','SEA'),P(12,'G. Abara','QB','BUF'),P(13,'P. Lindqvist','TE','PHI')];
 const opp=[P(21,'S. Ridley','QB','PHI'),P(22,'N. Achebe','RB','SF'),P(23,'O. Baird','RB','NYJ'),P(24,'V. Kim','WR','DAL'),P(25,'H. Duarte','WR','MIN'),P(26,'I. Moreau','TE','KC'),P(27,'B. Fox','RB','TB'),P(28,'Y. Tanaka','K','BAL'),P(29,'Harbor','DEF','PIT')];
 const teams=['Sample Squad','Gridiron Ghosts','Fourth & Long','The Audibles','Red Zone Regulars','Blitz Brigade','Two-Minute Drill','Hail Marys','Pocket Passers','End Zone Elite'];
 const rec=[[9,4,1612],[8,5,1588],[10,3,1650],[7,6,1490],[6,7,1455],[6,7,1430],[5,8,1402],[5,8,1388],[4,9,1350],[5,8,1371]];
 const standings=teams.map((t,i)=>[i+1,t,'manager'+(i+1),rec[i][0],rec[i][1],rec[i][2]]);
 const slots=['QB','RB','RB','WR','WR','TE','FLEX','K','DEF'];
 const lu=arr=>arr.map(p=>p.n+'|'+p.pos+'|'+p.tm);
 const filler=i=>slots.map((s,j)=>`Player ${String.fromCharCode(65+i)}${j+1}|${s==='FLEX'?'WR':s}|—`);
 const lineups={};teams.forEach((t,i)=>lineups[i+1]=i===0?lu(mine):i===1?lu(opp):filler(i));
 const proj={};const pv=[21.4,15.2,9.8,14.6,12.1,8.7,10.3,8.1,7.2,11.9,13.4,17.8,6.5,19.6,16.1,11.2,13.0,12.4,9.1,8.6,7.9,6.8];
 [...mine,...bench,...opp].forEach((p,i)=>proj[p.id]=[pv[i%pv.length],['LV','CHI','NO','NE','CAR','TEN','NYG','WAS','CLE','ARI','DEN','JAX','IND'][i%13]]);
 const use={};[...mine,...bench].forEach((p,i)=>{if(p.pos==='K'||p.pos==='DEF')return;use[p.id]=[13,600-i*25,880,p.pos==='QB'?440:10,p.pos==='RB'?190-i*6:p.pos==='QB'?40:2,p.pos==='RB'?40:95-i*4,p.pos==='RB'?28:4,p.pos==='RB'?3:11,'Wk 14']});
 const vegas={KC:[26.5,-6],DET:[27,-4.5],ATL:[21.5,2.5],MIA:[23,1],CIN:[24.5,-3],BAL:[25,-6.5],LAR:[22.5,-1],SF:[24,-3.5],GB:[22,-2],HOU:[20,3],SEA:[21,1.5],BUF:[25.5,-5],PHI:[23.5,-2.5]};
 const now=Date.now();
 return{week:15,season:'2026',playoffStart:15,pulledAt:now-36e5,user:'sample',myScore:{L1:0},oppScore:{L1:0},
  leagues:[{id:'L1',name:'Sample League',short:'Sample',teams:10,me:1,type:'Redraft · PPR',note:'Sample data. Your own leagues appear here after your first refresh.',slots,starters:mine,bench,benchMore:0,ir:[P(30,'F. Osei','WR','NYG')],standings,opp:{rid:2,team:teams[1],user:'manager2'},oppStarters:opp,
   matchups:[{a:1,b:2,pa:0,pb:0},{a:3,b:4,pa:0,pb:0},{a:5,b:6,pa:0,pb:0},{a:7,b:8,pa:0,pb:0},{a:9,b:10,pa:0,pb:0}],lineups}],
  proj,projWeek:15,projSrc:'sample projections',projAt:now-36e5,
  factors:{week:15,src:'sample usage, injuries and lines',at:now-36e5,inj:{s5:['Q','Questionable · hamstring']},use,vegas}}}
const FX_SAMPLE=fxSample();
function fxProf(){return get('fxprof','fantasy')||{}}
function fxRefreshText(){const u=fxProf().sleeper||'MY_SLEEPER_USERNAME';const where=CFG.selfUrl?` My Neuron is ${CFG.selfUrl}.`:` My Neuron is my own copy of “${CFG.title}” (an artifact in my Claude account).`;
 return`Refresh my Neuron Fantasy tab from Sleeper. My Sleeper username is ${u}.${where} Follow the “Fantasy refresh” steps in its setup guide (the script tag with id setup-guide): pull this week’s leagues, rosters, matchups, every team’s starting lineup and projections, then write the result to the artifact’s database document sync/fantasy as {"k":"fantasy","v":"<the JSON as one string>","at":<now in ms>}.`}
function fxCopyReq(){if(isSample('fantasy')){toast('This is sample data. Hide the sample to set up your own.');return}copyText(fxRefreshText(),'Copied. Paste it into a Claude chat.')}
function fxValid(d){return!!(d&&Array.isArray(d.leagues)&&d.leagues.length&&d.leagues.every(l=>l&&Array.isArray(l.starters)&&Array.isArray(l.standings)&&l.opp))}
function fxPaste(){openSheet(`<h2>Paste Sleeper data</h2><p class="mute">If Claude gave you a <b>sleeper.json</b> file or a block of JSON, paste it here.</p><textarea class="fi" id="fxJson" placeholder='{"week": 15, "leagues": [ … ] }'></textarea><div class="btns"><button class="btn a" data-fx-load>Load it</button></div>`,b=>{b.querySelector('[data-fx-load]').onclick=async()=>{let d;try{d=JSON.parse(b.querySelector('#fxJson').value)}catch{toast('That isn’t valid JSON');return}if(d&&typeof d.v==='string'){try{d=JSON.parse(d.v)}catch{}}if(!fxValid(d)){toast('That doesn’t look like Neuron’s Sleeper data');return}d.pulledAt=d.pulledAt||Date.now();closeSheet();await put('fantasy',d);toast('Loaded '+d.leagues.length+' league'+(d.leagues.length>1?'s':''))}})}
const FX_DISC='Projections and Start Scores are estimates. Check injury news before lineups lock.';
function fxSetupHTML(){const u=fxProf().sleeper||'';
 return`${sec('Fantasy · Sleeper')}${emptyCard(u?'Ready for your first pull':'Connect your Sleeper leagues',u?`Your username <b>${esc(u)}</b> is saved. Now ask Claude to pull your leagues.`:'Enter your Sleeper username. Claude uses it to find every league you’re in. Sleeper usernames are public, so no password is needed.','')}
 <div class="g pad" style="margin-top:8px"><label class="lb" for="fxUser" style="margin-top:0">Sleeper username</label><form id="fxForm" style="display:flex;gap:8px"><input class="fi" id="fxUser" value="${esc(u)}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="your Sleeper username"><button class="btn a">${u?'Update':'Save'}</button></form>
 ${u?`<ol class="steps"><li>Tap <b>Sync with Sleeper</b>. A Claude chat opens with the request filled in.</li><li>Send it. Claude pulls your leagues from Sleeper.</li><li>Come back here. Your leagues appear on their own.</li></ol><div class="btns"><a class="btn a" data-fx-ask href="${esc(claudeLink(fxRefreshText()))}" target="_blank" rel="noopener">Sync with Sleeper</a><button class="btn" data-fx-copy>Copy request</button><button class="btn" data-fx-paste>Paste data instead</button></div>`:''}</div>
 <div class="btns">${sampleOffer('fantasy')}</div>
 ${hood('How Fantasy gets its data',`<p>Artifacts can’t call outside websites, so Neuron can’t reach Sleeper on its own. Claude pulls a snapshot for you from Sleeper’s public API (no login) and saves it to your Neuron. It updates only when you ask.</p><p>The Start Score in <b>Who to Play</b> weighs opportunity 35%, projection 30%, Vegas team total 20%, game script 10% and weather 5%. Questionable players lose 15%; Out scores 0.</p>`)}
 ${disc(FX_DISC)}`}
dendrite({id:'fantasy',name:'Fantasy',color:'#ff8a3d',tagline:'Every Sleeper league: matchups, lineups, projections and Who to Play.',
 keys:['fantasy','fxprof'],sample:{fantasy:FX_SAMPLE,fxprof:{sleeper:'sample'}},
 sources:[{id:'claude',label:'Claude pulls from Sleeper',note:'Tap Sync with Sleeper and send the chat it opens. No login needed.'},{id:'paste',label:'Paste a sleeper.json',note:'Run the small pull script on a computer and paste what it makes.'}],
 render(){const d=get('fantasy','fantasy');S.fx=fxValid(d)?d:null;if(!S.fx)return fxSetupHTML();
  return pgFantasy()+`${sec('Settings')}<div class="g" style="padding:4px 14px"><div class="row"><span>Sleeper username</span><span class="r mute">${esc(fxProf().sleeper||'—')}</span></div><div class="row" style="border-bottom:0;padding-bottom:0"><span>Refresh</span></div><div class="btns" style="margin:6px 0 12px"><a class="btn sm a" data-fx-ask href="${esc(claudeLink(fxRefreshText()))}" target="_blank" rel="noopener">Sync with Sleeper</a><button class="btn sm" data-fx-copy>Copy request</button><button class="btn sm" data-fx-paste>Paste data</button></div></div>${disc(FX_DISC)}`},
 bind(R){const f=R.querySelector('#fxForm');if(f)f.onsubmit=async e=>{e.preventDefault();const v=R.querySelector('#fxUser').value.trim();if(!v){toast('Add your Sleeper username');return}if(document.activeElement)document.activeElement.blur();await put('fxprof',{...fxProf(),sleeper:v},'fantasy');toast('Saved')};
  R.querySelectorAll('[data-fx-copy]').forEach(b=>b.onclick=fxCopyReq);R.querySelectorAll('[data-fx-ask]').forEach(a=>a.onclick=e=>{if(isSample('fantasy')){e.preventDefault();toast('This is sample data. Hide the sample to set up your own.');return}toast('Send the chat. Your leagues show up here when Claude saves them.')});R.querySelectorAll('[data-fx-paste]').forEach(b=>b.onclick=()=>isSample('fantasy')?toast('Hide the sample first'):fxPaste());if(S.fx)bindFantasy(R)},
 stat(){const d=get('fantasy','fantasy');if(!fxValid(d))return{v:'Not set up',s:'Add your Sleeper username'};const l=d.leagues[0];const r=fxStand(l).findIndex(x=>x[0]===l.me)+1;return{v:`Week ${d.week}`,s:`${d.leagues.length} league${d.leagues.length>1?'s':''} · #${r} in ${l.short}`}},
 items(){const d=get('fantasy','fantasy');if(!fxValid(d))return[];const seen=new Map();d.leagues.forEach(l=>{l.starters.forEach((p,j)=>{if(!seen.has(p.n))seen.set(p.n,{w:10-j*.4,lit:true,label:p.n+' · '+(l.slots[j]||p.pos)})});[...(l.bench||[]),...(l.ir||[])].forEach(p=>{if(!seen.has(p.n))seen.set(p.n,{w:2,lit:false,label:p.n+' · '+p.pos})})});return[...seen.values()]}});
