/* ---------- fantasy (Sleeper snapshot) ---------- */
S.fx=null;S.fxL=0;try{const v=localStorage.getItem('neuron-fxl');if(v!=null)S.fxL=+v||0}catch{}
const FXPOS={QB:'#ff6f91',RB:'#3fe0a5',WR:'#5aa9ff',TE:'#ffb35c',K:'#b08cff',DEF:'#8d96ac'};
function fxStand(l){return l.standings.slice().sort((a,b)=>(b[3]-a[3])||(b[5]-a[5]))}
function fxAgo(t){const m=Math.round((Date.now()-t)/6e4);return m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function fxChat(l,d){const p=`Help me set my Week ${d.week} lineup in my Sleeper league "${l.name}" (${l.type}). Starters: ${l.starters.map(x=>x.n+' ('+x.pos+', '+x.tm+')').join(', ')}. Bench: ${l.bench.map(x=>x.n+' ('+x.pos+', '+x.tm+')').join(', ')||'—'}. Opponent: ${l.opp.team}. Check current injuries and news, use usage data (snap share, target share, red-zone work) rather than Sleeper projections, and give me your top call plus 2-3 ranked backups.`;return'https://claude.ai/new?q='+encodeURIComponent(p)}
function fxPj(d,p){const v=p&&(d.proj||{})[p.id];return v&&v[0]!=null?v:null}
function fxPjTot(d,arr){let t=0,n=0;(arr||[]).forEach(p=>{const v=fxPj(d,p);if(v){t+=v[0];n++}});return n?t:null}
const FXFLEX={FLEX:['RB','WR','TE'],SF:['QB','RB','WR','TE']};
function fxBeats(l,d,b){const bv=fxPj(d,b);if(!bv)return null;let worst=null;l.starters.forEach((s,j)=>{const slot=l.slots[j]||s.pos,ok=slot===b.pos||(FXFLEX[slot]||[]).includes(b.pos);if(!ok)return;const sv=fxPj(d,s);const v=sv?sv[0]:0;if(v<bv[0]&&(!worst||v<worst.v))worst={s,v}});return worst?{over:worst.s,by:bv[0]-worst.v}:null}
const FXW={opp:.35,proj:.30,veg:.20,scr:.10,wx:.05};
const fxC=(v,a,b)=>Math.max(0,Math.min(100,(v-a)/(b-a)*100));
const FXPB={QB:[12,24],RB:[6,20],WR:[6,20],TE:[6,20],K:[6,10],DEF:[4,11]};
function fxScore(d,p){const F=d.factors||{},inj=(F.inj||{})[p.id],u=(F.use||{})[p.id],V=F.vegas||{},pj=fxPj(d,p),why=[];const pos=p.pos;
 if(inj&&inj[0]==='OUT')return{s:0,out:true,why:[{t:'⛔ '+inj[1],k:'bad'}],parts:{}};
 if(!pj&&!u)return{s:null,why:[{t:'No data this week',k:'mute'}],parts:{}};
 const parts={};const pb=FXPB[pos]||[6,20];if(pj){parts.proj=fxC(pj[0],pb[0],pb[1])}
 const tv=V[p.tm],ov=pj&&V[pj[1]];
 if(pos==='DEF'){if(ov)parts.veg=fxC(ov[0],30,16);if(ov)why.push({t:`opp. implied ${ov[0]}`,k:ov[0]<=19?'good':ov[0]>=24?'bad':''})}
 else if(tv){parts.veg=fxC(tv[0],16,30);why.push({t:`team total ${tv[0]}`,k:tv[0]>=25?'good':tv[0]<=19?'bad':''})}
 if(tv&&pos!=='K'&&pos!=='DEF'){const sp=tv[1];parts.scr=pos==='RB'?fxC(-sp,-8,10):fxC(sp,-12,8)*.5+25;if(pos==='RB'&&sp<=-5)why.push({t:`favored by ${-sp}`,k:'good'});if(pos==='RB'&&sp>=5)why.push({t:`${sp}-pt underdog`,k:'bad'})}
 if(u&&u[0]>0&&pos!=='K'&&pos!=='DEF'){const[gp,sn,ts,pa,ra,tg,rr,rt]=u,snap=ts?sn/ts:0,rz=(rr+rt)/gp;let vol,vt;
  if(pos==='QB'){vol=fxC((pa+ra)/gp,28,42);vt=`${((pa+ra)/gp).toFixed(0)} plays/g`}else if(pos==='RB'){vol=fxC((ra+tg)/gp,8,22);vt=`${((ra+tg)/gp).toFixed(1)} touches/g`}else{vol=fxC(tg/gp,3,10);vt=`${(tg/gp).toFixed(1)} tgts/g`}
  const rzS=pos==='RB'?fxC(rz,0,4):pos==='QB'?fxC(rz,0,1.5):fxC(rz,0,1.5);parts.opp=vol*.55+(pos==='RB'?fxC(snap,.3,.75):fxC(snap,.5,.92))*.25+rzS*.2;
  why.unshift({t:vt,k:vol>=65?'good':vol<=30?'bad':''});why.splice(1,0,{t:`${Math.round(snap*100)}% snaps`,k:snap>=.75?'good':snap<=.5?'bad':''});if(rz>=(pos==='RB'?2.5:1))why.push({t:`${rz.toFixed(1)} red-zone looks/g`,k:'good'});
  if(u[8]&&/Sep|Oct/.test(u[8]))why.push({t:`usage as of ${u[8]}`,k:'mute'})}
 if(pj)why.push({t:`proj ${pj[0].toFixed(1)}${pj[1]?' vs '+pj[1]:''}`,k:''});
 let W=0,S=0;for(const k in parts){const w=(pos==='K'||pos==='DEF')?(k==='proj'?.6:k==='veg'?.4:0):FXW[k];W+=w;S+=w*parts[k]}let s=W?S/W:null;
 if(inj&&s!=null){s*=.85;why.unshift({t:'⚠ '+inj[1],k:'bad'})}
 return{s:s==null?null:Math.round(s),why,parts,q:!!inj}}
function fxElig(slot,pos){return slot===pos||(FXFLEX[slot]||[]).includes(pos)}
function fxOptimize(l,d){const pool=[...l.starters,...l.bench].filter(p=>p&&p.id).map(p=>({p,...fxScore(d,p)}));const used=new Set(),pick=[];
 const order=l.slots.map((s,j)=>[s,j]).sort((a,b)=>(FXFLEX[a[0]]?1:0)-(FXFLEX[b[0]]?1:0)||(a[0]==='SF')-(b[0]==='SF'));
 order.forEach(([slot,j])=>{let best=null;pool.forEach(x=>{if(used.has(x.p.id)||!fxElig(slot,x.p.pos))return;const v=x.s==null?-1:x.s;if(!best||v>(best.s==null?-1:best.s))best=x});if(best){used.add(best.p.id);pick[j]=best}});
 const cur=new Set(l.starters.map(p=>p.id));const ins=pick.filter(x=>x&&!cur.has(x.p.id)),outs=l.starters.filter(p=>!pick.some(x=>x&&x.p.id===p.id)).map(p=>pool.find(x=>x.p.id===p.id));
 const swaps=ins.map((x,i)=>({in:x,out:outs[i]})).filter(z=>z.out).sort((a,b)=>(b.in.s-(b.out.s||0))-(a.in.s-(a.out.s||0)));
 return{pool,pick,swaps}}
function fxChip(w){return`<span class="fxw ${w.k||''}">${esc(w.t)}</span>`}
function fxPlayHTML(l,d){if(!d.factors||d.factors.week!==d.week)return'';const O=fxOptimize(l,d);const byS=O.pool.slice().sort((a,b)=>(b.s??-1)-(a.s??-1));const st=new Set(l.starters.map(p=>p.id));
 let top='',backs=[];
 if(O.swaps.length){const z=O.swaps[0];top=`<div class="fxcall"><span class="fxck">TOP CALL</span><b>Start ${esc(z.in.p.n)} over ${esc(z.out.p.n)}</b><span class="mute">Start Score ${z.in.s} vs ${z.out.s??0} · ${esc(z.in.p.pos)}</span><div class="fxws">${z.in.why.slice(0,4).map(fxChip).join('')}</div><div class="fxws dim">${(z.out.why||[]).slice(0,3).map(fxChip).join('')}</div></div>`;
  backs=O.swaps.slice(1,4).map(z=>`Start <b>${esc(z.in.p.n)}</b> over <b>${esc(z.out.p.n)}</b> <span class="mute">(${z.in.s} vs ${z.out.s??0})</span>`)}
 else{top=`<div class="fxcall ok"><span class="fxck">TOP CALL</span><b>Keep your lineup. It’s already the best one.</b><span class="mute">No bench player scores higher than a starter they could replace.</span></div>`}
 const close=[];l.starters.forEach((s,j)=>{const ss=O.pool.find(x=>x.p.id===s.id);if(!ss)return;O.pool.filter(x=>!st.has(x.p.id)&&fxElig(l.slots[j]||s.pos,x.p.pos)&&x.s!=null).forEach(b=>{if(ss.s!=null&&b.s<=ss.s)close.push({b,ss,gap:ss.s-b.s})})});
 close.sort((a,b)=>a.gap-b.gap);const seen=new Set();close.forEach(c=>{if(backs.length>=3||seen.has(c.b.p.id+c.ss.p.id))return;seen.add(c.b.p.id+c.ss.p.id);backs.push(`Closest call: <b>${esc(c.ss.p.n)}</b> over <b>${esc(c.b.p.n)}</b> <span class="mute">(${c.ss.s} vs ${c.b.s})</span>`)});
 const risks=O.pool.filter(x=>st.has(x.p.id)&&(x.q||x.out));
 return`<div class="sec"><span>WHO TO PLAY</span><span class="mute">research-backed</span></div>
 <div class="g fxplay">${top}
 ${backs.length?`<div class="fxbk"><span class="fxck">BACKUPS</span>${backs.map((b,i)=>`<div><i>${i+2}</i>${b}</div>`).join('')}</div>`:''}
 ${risks.length?`<div class="fxbk"><span class="fxck" style="color:#ff6f91">WATCH</span>${risks.map(x=>`<div>⚠ <b>${esc(x.p.n)}</b> <span class="mute">${esc((d.factors.inj[x.p.id]||[])[1]||'')}</span></div>`).join('')}</div>`:''}</div>
 <div class="g fxsl">${byS.map(x=>`<div class="fxsr${st.has(x.p.id)?' st':''}"><span class="fxs" style="--c:${FXPOS[x.p.pos]||'#8d96ac'}">${st.has(x.p.id)?esc(l.slots[l.starters.findIndex(s=>s.id===x.p.id)]||x.p.pos):'BN'}</span><span class="fxsn"><span class="fxsh"><b>${esc(x.p.n)}</b><em>${x.s==null?'—':x.s}</em></span><span class="fxsb"><i style="width:${x.s||0}%"></i></span><span class="fxws">${x.why.slice(0,4).map(fxChip).join('')}</span></span></div>`).join('')}</div>
 <details class="rhood"><summary>Under the hood · how the Start Score works</summary><p class="note">0–100 per player. <b>Opportunity 35%</b> (touches or targets per game, snap share, red-zone looks) · <b>Sleeper projection 30%</b> · <b>Vegas team total 20%</b> · <b>Game script 10%</b> (favored RBs get a bump) · <b>Weather 5%</b> when known. Questionable players lose 15%; Out, IR and byes score 0. Defense-vs-position isn’t used on its own: research shows it’s mostly noise, and the projection already reflects the matchup.</p><p class="note">Data: ${esc(d.factors.src||'')}. Pulled ${fxAgo(d.factors.at)}. Say “refresh projections” before lineups lock; injury news moves fast.</p></details>`}

function fxPlayer(p,slot){return`<div class="fxp"><span class="fxs" style="--c:${FXPOS[p.pos]||'#8d96ac'}">${esc(slot||p.pos)}</span><span class="fxn"><b>${esc(p.n)}</b><span class="mute">${esc(p.pos)} · ${esc(p.tm)}</span></span><span class="fxpts">${p.pts!=null?esc((+p.pts).toFixed(1)):(()=>{const v=fxPj(S.fx||{},p);return v?`<span class="fxpj">${v[0].toFixed(1)}</span>`:'—'})()}</span></div>`}
function pgFantasy(){const d=S.fx;if(!d||!d.leagues)return`<div class="kick">FANTASY · SLEEPER</div><div class="g" style="padding:18px"><b>No Sleeper data yet.</b><p class="note">Ask Claude to “refresh Sleeper” and it’ll pull your leagues in.</p></div>`;
 const i=Math.min(S.fxL,d.leagues.length-1),l=d.leagues[i],st=fxStand(l),rank=st.findIndex(r=>r[0]===l.me)+1,me=st.find(r=>r[0]===l.me)||[],op=st.find(r=>r[0]===l.opp.rid)||[];
 const ms=(d.myScore||{})[l.id],os=(d.oppScore||{})[l.id],live=ms!=null&&(ms>0||os>0);const pj=d.proj&&d.projWeek===d.week,pm=pj?fxPjTot(d,l.starters):null,po=pj?fxPjTot(d,l.oppStarters):null;
 return`<div class="kick" style="margin-top:12px">SLEEPER · WEEK ${esc(d.week)}</div>
 <div class="itabs fxl">${d.leagues.map((x,j)=>{const r=fxStand(x).findIndex(y=>y[0]===x.me)+1;return`<button class="itab${j===i?' on':''}" data-fxl="${j}">${esc(x.short)}<i>#${r}</i></button>`}).join('')}</div>
 <div class="hero"><div><div class="n">#${rank}<span style="font-size:.45em;opacity:.6"> of ${l.teams}</span></div><span class="mute">${esc(me[3])}–${esc(me[4])} · ${esc(Math.round(me[5]))} pts for · ${esc(l.type)}</span></div><span class="tagp">Playoffs Wk ${esc(d.playoffStart)}</span></div>
 <div class="g fxm"><div class="fxt"><span class="mute">You</span><b>${esc(me[1])}</b><span class="mute">${esc(me[3])}–${esc(me[4])}</span><div class="fxsc">${live?esc((+ms).toFixed(1)):pm!=null?esc(pm.toFixed(1)):'0.0'}</div>${!live&&pm!=null?'<span class="fxpl">projected</span>':''}</div><div class="fxvs">VS</div><div class="fxt r"><span class="mute">${esc(l.opp.user)}</span><b>${esc(l.opp.team)}</b><span class="mute">${esc(op[3]??'')}–${esc(op[4]??'')}</span><div class="fxsc">${live?esc((+os).toFixed(1)):po!=null?esc(po.toFixed(1)):'0.0'}</div>${!live&&po!=null?'<span class="fxpl">projected</span>':''}</div></div>
 ${!live&&pm!=null&&po!=null?(()=>{const m=pm-po,pc=Math.max(8,Math.min(92,50+m*2.2));return`<div class="fxedge"><div class="fxbar"><i style="width:${pc}%"></i></div><span class="${m>=0?'up':'dn'}">${m>=0?'Projected to win by ':'Projected to lose by '}${Math.abs(m).toFixed(1)}</span></div>`})():''}
 <p class="note" style="margin-top:6px">${live?'Scores as of the last refresh.':'Week '+esc(d.week)+' hasn’t kicked off yet.'} Pulled ${fxAgo(d.pulledAt)}.${d.proj?` Projections: ${esc(d.projSrc||'Sleeper')}, pulled ${fxAgo(d.projAt||d.pulledAt)}.`:''}</p>
 ${acts([['fxChat','Lineup help','opens a Claude chat','✦'],['fxOpen','Open in Sleeper','this league','↗'],['fxRef','Refresh','copy the request for Claude','⟳'],['fxHive','Roster hive','tap through players','⬡']])}
 ${fxPlayHTML(l,d)}
 <div class="sec"><span>HEAD TO HEAD</span><span class="mute">you · them</span></div>
 <div class="g fxh">${l.starters.map((p,j)=>{const o=(l.oppStarters||[])[j],a=fxPj(d,p),b=o&&fxPj(d,o),wa=a&&(!b||a[0]>b[0]),wb=b&&(!a||b[0]>a[0]);const pv=(v,w)=>v?`<span class="fxpv${w?' w':''}">${v[0].toFixed(1)}</span>`:'';
  return`<div class="fxhr"><span class="fxhn"><b>${esc(p.n)}</b><span class="mute">${esc(p.tm)}${a&&a[1]?' vs '+esc(a[1]):''}${p.pts!=null?' · '+esc((+p.pts).toFixed(1)):''}</span>${pv(a,wa)}</span><span class="fxs" style="--c:${FXPOS[p.pos]||'#8d96ac'}">${esc(l.slots[j]||p.pos)}</span><span class="fxhn r">${o?`<b>${esc(o.n)}</b><span class="mute">${esc(o.pos!==p.pos?o.pos+' · ':'')}${esc(o.tm)}${b&&b[1]?' vs '+esc(b[1]):''}${o.pts!=null?' · '+esc((+o.pts).toFixed(1)):''}</span>${pv(b,wb)}`:'<span class="mute">—</span>'}</span></div>`}).join('')}
  ${d.proj?`<div class="fxhr fxtot"><span class="fxhn"><b>${pm!=null?pm.toFixed(1):'—'}</b></span><span class="fxs" style="--c:var(--fantasy)">PROJ</span><span class="fxhn r"><b>${po!=null?po.toFixed(1):'—'}</b></span></div>`:''}</div>
 <div class="sec"><span>WEEK ${esc(d.week)} MATCHUPS</span><span class="mute">tap a game for lineups</span></div>
 <div class="fxgrid">${(l.matchups||[]).map(m=>{const A=st.find(r=>r[0]===m.a)||[],B=st.find(r=>r[0]===m.b)||[],mine=m.a===l.me||m.b===l.me,ra=st.indexOf(A)+1,rb=st.indexOf(B)+1;const side=(T,rk,p)=>`<div class="fxgs${T[0]===l.me?' me':''}"><span class="fxk">${rk}</span><span class="fxgn"><b>${esc(T[1]||'?')}</b><span class="fxgr">${esc(T[3]??'')}–${esc(T[4]??'')} <span>· ${esc(Math.round(T[5]||0))} PF</span></span></span><span class="fxgp">${p?esc((+p).toFixed(1)):'0.0'}</span></div>`;return`<button type="button" class="g fxg${mine?' mine':''}" data-fxm="${m.a}-${m.b}">${side(A,ra,m.pa)}${side(B,rb,m.pb)}<span class="fxtap">View lineups →</span></button>`}).join('')}</div>
 ${l.bench.length||l.benchMore?`<div class="sec"><span>YOUR BENCH</span>${l.benchMore?`<span class="mute">+${l.benchMore} more in Sleeper</span>`:''}</div>${l.bench.map(p=>fxBeats(l,d,p)).some(Boolean)?`<div class="fxalert">${l.bench.map(p=>{const x=fxBeats(l,d,p);return x?`<div>⇅ <b>${esc(p.n)}</b> projects <b>+${x.by.toFixed(1)}</b> over your starter <b>${esc(x.over.n)}</b></div>`:''}).join('')}<span class="mute">Projections only. Check injuries and news before swapping.</span></div>`:''}<div class="g" style="padding:4px 14px">${l.bench.map(p=>fxPlayer(p,'BN')).join('')||'<p class="note">Bench names weren’t pulled for this league.</p>'}</div>`:''}
 ${l.ir.length?`<div class="sec"><span>INJURED RESERVE</span></div><div class="g" style="padding:4px 14px">${l.ir.map(p=>fxPlayer(p,'IR')).join('')}</div>`:''}
 <div class="sec"><span>STANDINGS</span><span class="mute">W–L · points for</span></div>
 <div class="g" style="padding:2px 14px">${st.map((r,j)=>`<div class="row fxr${r[0]===l.me?' me':''}${r[0]===l.opp.rid?' op':''}"><span><b class="fxk">${j+1}</b> ${esc(r[1])}${r[0]===l.opp.rid?' <span class="tone y">this week</span>':''}</span><span class="r">${esc(r[3])}–${esc(r[4])} <span class="mute">· ${esc(Math.round(r[5]))}</span></span></div>`).join('')}</div>
 ${l.note?`<p class="note">${esc(l.note)}</p>`:''}
 <p class="note">Neuron can’t reach Sleeper by itself, so this is a snapshot Claude pulls for you. Tap Refresh above to copy the request, then paste it into a Claude chat.</p>`}
function fxSheet(l,d,a,b){const st=fxStand(l),A=st.find(r=>r[0]===a)||[],B=st.find(r=>r[0]===b)||[],U=x=>typeof x==='string'?(([n,pos,tm])=>({n,pos,tm}))(x.split('|')):x,LA=((l.lineups||{})[a]||[]).map(U),LB=((l.lineups||{})[b]||[]).map(U),n=Math.max(LA.length,LB.length);
 const hd=(T,r)=>`<div class="fxsh${T[0]===l.me?' me':''}"><span class="mute">${esc(T[2]||'')}</span><b>${esc(T[1]||'?')}</b><div class="fxst"><span><i>RANK</i><em>#${st.indexOf(T)+1}</em></span><span><i>RECORD</i><em>${esc(T[3]??'')}–${esc(T[4]??'')}</em></span><span><i>PF</i><em>${esc(Math.round(T[5]||0))}</em></span></div></div>`;
 const cell=(p,r)=>p?`<span class="fxhn${r?' r':''}"><b>${esc(p.n)}</b><span class="mute">${esc(p.pos)}${p.tm?' · '+esc(p.tm):''}</span></span>`:'<span class="fxhn"><span class="mute">—</span></span>';
 openSheet(`<div class="kick" style="color:var(--fantasy)">${esc(l.short.toUpperCase())} · WEEK ${esc(d.week)}</div><div class="fxshh">${hd(A)}<span class="fxvs">VS</span>${hd(B)}</div>
  <div class="g fxh" style="margin-top:12px">${Array.from({length:n},(_,j)=>{const p=LA[j],o=LB[j];return`<div class="fxhr">${cell(p)}<span class="fxs" style="--c:${FXPOS[(p||o||{}).pos]||'#8d96ac'}">${esc(l.slots[j]||(p||o||{}).pos||'')}</span>${cell(o,1)}</div>`}).join('')}</div>
  <p class="note">Starting lineups as of ${esc(new Date(d.pulledAt).toLocaleString('en-US',{weekday:'short',hour:'numeric',minute:'2-digit'}))}. Scores fill in when you ask Claude to refresh Sleeper during the games.</p>`,()=>{})}
function bindFantasy(R){R.querySelectorAll('[data-fxl]').forEach(b=>b.onclick=()=>{S.fxL=+b.dataset.fxl;try{localStorage.setItem('neuron-fxl',S.fxL)}catch{}render()});
 const d=S.fx;if(!d)return;const l=d.leagues[Math.min(S.fxL,d.leagues.length-1)];
 const q=a=>R.querySelector(`[data-act="${a}"]`);const wire=(a,f)=>{const b=q(a);if(b)b.onclick=e=>{e.stopImmediatePropagation();f()}};
 const link=(a,u)=>{const b=q(a);if(!b)return;const x=document.createElement('a');x.className=b.className;x.innerHTML=b.innerHTML;x.href=u;x.target='_blank';x.rel='noopener';x.style.cssText=b.style.cssText+';color:inherit;text-decoration:none';b.replaceWith(x)};
 link('fxChat',fxChat(l,d));link('fxOpen','https://sleeper.com/leagues/'+l.id);
 R.querySelectorAll('[data-fxm]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.fxm.split('-').map(Number);fxSheet(l,d,a,c)});
 wire('fxRef',fxCopyReq);wire('fxHive',()=>{hvOpen('fantasy')})}
