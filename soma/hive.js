/* ---------- hive: Apple Watch-style honeycomb view of every dot ---------- */
const HV={el:null,items:[],nodes:[],pan:{x:0,y:0},vel:{x:0,y:0},max:0,raf:0,mode:'home',sel:null,H:null};
const hvShort=s=>{s=String(s||'').trim();return s.length>11?s.slice(0,10)+'…':s};
const hvInit=s=>{if(/^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d+$/.test(s))return s.split(' ').pop();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return String(+s.slice(8));if(/^[A-Z][a-z]{2,8} \d{4}$/.test(s))return s.slice(0,3).toUpperCase();const w=String(s||'?').replace(/[^\p{L}\p{N} ]/gu,' ').trim().split(/\s+/).filter(Boolean);return(w.length>1?w[0][0]+w[1][0]:(w[0]||'?').slice(0,2)).toUpperCase()};
function hvData(mode){const H=HV.H,it=H.clusterItems(),groups=[];for(const k of Object.keys(H.AREAS)){if(mode!=='home'&&k!==mode)continue;const arr=(it[k]||[]).filter(d=>d&&d.label);if(!arr.length)continue;const mx=Math.max(1,...arr.map(d=>d.w||0));
  const items=arr.map((d,i)=>({k,label:/^\d{4}-\d{2}-\d{2}$/.test(String(d.label))?new Date(d.label+'T12:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}):String(d.label),w:(d.w||0)/mx,lit:!!d.lit,n:arr.length})).sort((a,b)=>(b.lit-a.lit)||(b.w-a.w)).slice(0,mode==='home'?40:150);
  items.forEach((d,i)=>{d.rank=i+1;d.tier=i<3&&d.lit?2:d.lit?1:0});groups.push({k,items,total:arr.length})}
 groups.sort((a,b)=>b.items.length-a.items.length);return groups}
function hvCells(n){const D=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]],c=[[0,0]];for(let r=1;c.length<n;r++){let x=-r,y=r;for(let i=0;i<6;i++)for(let j=0;j<r;j++){if(c.length<n)c.push([x,y]);x+=D[i][0];y+=D[i][1]}}return c}
function hvOpen(mode){const H=HV.H;if(HV.el)hvClose(true);HV.mode=mode||'home';HV.sel=null;
 const el=document.createElement('div');el.className='hive';el.innerHTML=`<div class="hvbg"></div><div class="hvtop"><div class="hvrow"><div class="hvchips"></div><button class="hvx" aria-label="Close">✕</button></div><div class="hvlegend"></div></div><div class="hvfield"></div><div class="hvfocus"></div><div class="hvcard"></div>`;
 document.body.appendChild(el);HV.el=el;el.querySelector('.hvx').onclick=()=>hvClose();
 const chips=el.querySelector('.hvchips');const keys=['home',...Object.keys(H.AREAS)];
 const ci=H.clusterItems();chips.innerHTML=keys.map(k=>`<button data-hm="${k}" style="--c:${H.PC[k]||'#fff'}" class="${k===HV.mode?'on':''}">${k==='home'?'All':`<i></i>${esc(H.PN[k]||k)}<small>${(ci[k]||[]).filter(d=>d&&d.label).length}</small>`}</button>`).join('');
 chips.onclick=e=>{const b=e.target.closest('[data-hm]');if(!b)return;chips.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));hvBuild(b.dataset.hm)};
 hvBind();requestAnimationFrame(()=>{el.classList.add('on');hvBuild(HV.mode)});
 document.addEventListener('keydown',hvKey)}
function hvKey(e){if(e.key==='Escape')hvClose()}
function hvClose(now){const el=HV.el;if(!el)return;HV.el=null;cancelAnimationFrame(HV.raf);document.removeEventListener('keydown',hvKey);if(now){el.remove();return}el.classList.remove('on');setTimeout(()=>el.remove(),450)}
function hvBuild(mode){const H=HV.H,el=HV.el;HV.mode=mode;HV.sel=null;el.querySelector('.hvcard').classList.remove('on');
 el.style.setProperty('--hc',H.PC[mode]||'#ffd57a');const f=el.querySelector('.hvfield');const home=mode==='home';const G=hvData(mode);
 const S_=Math.min(innerWidth,innerHeight)<500?42:48,cw=S_*Math.sqrt(3);HV.items=[];HV.max=0;const portrait=el.clientHeight>el.clientWidth*1.2;
 G.forEach((g,gi)=>{let items=g.items;if(home){items=[{k:g.k,hub:true,label:H.PN[g.k]||g.k,w:1,lit:true,tier:3,rank:0,n:g.total},...items.slice(0,6)]}
  let ox=0,oy=0;if(home){if(portrait){ox=(gi%2?1:-1)*cw*1.3;oy=gi*cw*3.05}else{const ang=-Math.PI/2+gi*2*Math.PI/G.length;const dd=gi?cw*3.8:0;if(gi){ox=Math.cos(ang-2*Math.PI/G.length)*dd;oy=Math.sin(ang-2*Math.PI/G.length)*dd}}}
  const sp=home?1.14:1,cells=hvCells(items.length);items.forEach((d,i)=>{const[q,r]=cells[i];d.cx=ox+cw*sp*(q+r/2);d.cy=oy+S_*1.5*sp*r;d.ring=(home?gi*3:0)+Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r));HV.items.push(d)})});
 if(home&&portrait){const mid=(G.length-1)*cw*3.05/2;HV.items.forEach(d=>d.cy-=mid)}
 HV.items.forEach(d=>HV.max=Math.max(HV.max,Math.hypot(d.cx,d.cy)));
 f.innerHTML=HV.items.map((d,i)=>d.hub?`<button class="hb hub" data-i="${i}" style="--c:${H.AREAS[d.k].hex};--d:${S_*1.55}px"><span class="hbh">${esc(d.label)}</span><span class="hbn">${d.n}</span></button>`:
  `<button class="hb t${d.tier}${d.lit?' lit':''}" data-i="${i}" style="--c:${H.AREAS[d.k].hex};--d:${S_*1.55}px"><span class="hbi">${esc(hvInit(d.label))}</span><span class="hbl">${esc(hvShort(d.label))}</span></button>`).join('');
 HV.nodes=[...f.querySelectorAll('.hb')];HV.gnodes=[];HV.pan={x:0,y:home&&portrait?(G.length-1)*cw*3.05/2-el.clientHeight*.2:0};HV.vel={x:0,y:0};
 const lg=el.querySelector('.hvlegend');if(lg)lg.innerHTML=home?'<span>Big bubble = category · tap it to go inside</span><span><b>★</b> top 3</span><span class="dim">● dim = inactive</span>':`<span><i style="background:${H.AREAS[mode].hex}"></i>${esc(H.PN[mode]||mode)}</span><span><b>★</b> top 3 · biggest</span><span>● bright = active</span><span class="dim">● dim = inactive</span>`;
 HV.nodes.forEach((n,i)=>{n.style.transitionDelay=Math.min(700,HV.items[i].ring*40)+'ms';n.classList.remove('in')});hvLayout();
 requestAnimationFrame(()=>requestAnimationFrame(()=>HV.nodes.forEach(n=>n.classList.add('in'))));setTimeout(()=>HV.nodes.forEach(n=>n.style.transitionDelay='0ms'),1000)}
function hvLayout(){const el=HV.el;if(!el)return;const W=el.clientWidth,Hh=el.clientHeight,cx=W/2,cy=Hh*.48,Rx=W*.52,Ry=Math.min(Hh*.4,W*.95);let best=null,bd=1e9;
 HV.items.forEach((d,i)=>{const x=d.cx+HV.pan.x,y=d.cy+HV.pan.y,dist=Math.hypot(x,y),t=Math.hypot(x/Rx,y/Ry);
  const L0=HV.mode==='home'?.78:.5;let s=t<L0?1:Math.max(0,1-(t-L0)*1.15);s=s*s*(3-2*s);const pull=t>L0?1-Math.min(.32,(t-L0)*.4):1;
  const n=HV.nodes[i];const ts=d.tier===3?1.24:d.tier===2?1.12:d.tier===1?1:.8;n.style.transform=`translate3d(${cx+x*pull}px,${cy+y*pull}px,0) translate(-50%,-50%) scale(${Math.max(.05,s*ts*(HV.sel===i?1.2:1))})`;n.style.opacity=s<.08?0:Math.min(1,s*1.4);n.classList.toggle('big',s*ts>.62);
  if(dist<bd){bd=dist;best=i}});
 (HV.gnodes||[]).forEach((n,i)=>{const g=HV.groups[i],x=g.x+HV.pan.x,y=g.y+HV.pan.y,t=Math.hypot(x/Rx,y/Ry);let s=t<.55?1:Math.max(0,1-(t-.55)*1.3);const pull=t>.5?1-Math.min(.32,(t-.5)*.4):1;n.style.transform=`translate3d(${cx+x*pull}px,${cy+y*pull}px,0) translate(-50%,-50%) scale(${Math.max(.3,s)})`;n.style.opacity=s<.15?0:s});
 const fc=el.querySelector('.hvfocus');if(best!=null&&HV.sel==null){const d=HV.items[best];fc.innerHTML=`<i style="background:${HV.H.AREAS[d.k].hex}"></i>${esc(d.label)}`;fc.classList.add('on')}else fc.classList.remove('on')}
function hvClamp(){const lim=HV.max+20;const m=Math.hypot(HV.pan.x,HV.pan.y);if(m>lim){HV.pan.x*=lim/m;HV.pan.y*=lim/m;HV.vel.x*=.5;HV.vel.y*=.5}}
function hvSpin(){cancelAnimationFrame(HV.raf);const step=()=>{HV.pan.x+=HV.vel.x;HV.pan.y+=HV.vel.y;HV.vel.x*=.93;HV.vel.y*=.93;hvClamp();hvLayout();if(Math.hypot(HV.vel.x,HV.vel.y)>.15)HV.raf=requestAnimationFrame(step)};HV.raf=requestAnimationFrame(step)}
function hvGlide(tx,ty,ms){cancelAnimationFrame(HV.raf);const sx=HV.pan.x,sy=HV.pan.y,t0=performance.now();const step=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(2,-10*p);HV.pan.x=sx+(tx-sx)*e;HV.pan.y=sy+(ty-sy)*e;hvLayout();if(p<1)HV.raf=requestAnimationFrame(step)};HV.raf=requestAnimationFrame(step)}
function hvBind(){const f=HV.el.querySelector('.hvfield');let down=null,last=null,moved=0;
 f.onpointerdown=e=>{f.setPointerCapture(e.pointerId);cancelAnimationFrame(HV.raf);down={x:e.clientX,y:e.clientY,t:e.timeStamp,el:e.target.closest('.hb')};last={x:e.clientX,y:e.clientY,t:e.timeStamp};moved=0;HV.vel={x:0,y:0}};
 f.onpointermove=e=>{if(!down)return;const dx=e.clientX-last.x,dy=e.clientY-last.y,dt=Math.max(1,e.timeStamp-last.t);moved+=Math.abs(dx)+Math.abs(dy);HV.pan.x+=dx;HV.pan.y+=dy;HV.vel={x:dx/dt*16,y:dy/dt*16};last={x:e.clientX,y:e.clientY,t:e.timeStamp};hvClamp();hvLayout();if(moved>8&&HV.sel!=null)hvDeselect()};
 f.onpointerup=f.onpointercancel=e=>{if(!down)return;const tap=moved<8;const b=down.el;down=null;if(tap){if(b)hvSelect(+b.dataset.i);else hvDeselect();return}if(e.timeStamp-last.t>80)HV.vel={x:0,y:0};hvSpin()};
 f.onwheel=e=>{e.preventDefault();HV.pan.x-=e.deltaX;HV.pan.y-=e.deltaY;hvClamp();hvLayout()}}
function hvSelect(i){const H=HV.H,d=HV.items[i];if(d.hub){const ch=HV.el.querySelector(`[data-hm="${d.k}"]`);HV.el.querySelectorAll('.hvchips button').forEach(x=>x.classList.toggle('on',x===ch));hvBuild(d.k);return}HV.sel=i;hvGlide(-d.cx,-d.cy,520);const c=HV.el.querySelector('.hvcard'),col=H.AREAS[d.k].hex;
 const page=d.k==='research'?'research':d.k;c.style.setProperty('--c',col);
 c.innerHTML=`<div class="hvch"><span class="hvdot" style="background:${col}"></span><span class="mute">${esc(H.PN[d.k]||d.k)} · #${d.rank} of ${d.n}${d.lit?' · active':''}</span></div><b>${esc(d.label)}</b><div class="hvbar"><i style="width:${Math.round(d.w*100)}%;background:${col}"></i></div><div class="hvacts"><button class="btn a" data-hgo="${page}">Open ${esc(H.PN[page]||page)} →</button><button class="btn" data-hx>Back</button></div>`;
 c.querySelector('[data-hgo]').onclick=()=>{const lab=d.label;hvClose();H.goTo(page);if(d.k==='research'){setTimeout(()=>{const t=(S.rtopics||[]).find(x=>x.title===lab);const r=RCH.find(x=>x[1]===lab);if(t)rOpen('t:'+t.id);else if(r)rOpen('r:'+r[1])},500)}};
 c.querySelector('[data-hx]').onclick=hvDeselect;c.classList.add('on');hvLayout()}
function hvDeselect(){if(!HV.el)return;HV.sel=null;HV.el.querySelector('.hvcard').classList.remove('on');hvLayout()}
function hiveSetup(H){HV.H=H;const add=()=>{const hud=document.getElementById('hud');if(!hud||hud.querySelector('.hivebtn'))return;const b=document.createElement('button');b.className='hivebtn';b.setAttribute('aria-label','Open the hive');b.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="4.5" r="2"/><circle cx="12" cy="19.5" r="2"/><circle cx="5.5" cy="8.2" r="2"/><circle cx="18.5" cy="8.2" r="2"/><circle cx="5.5" cy="15.8" r="2"/><circle cx="18.5" cy="15.8" r="2"/></svg>';
  b.onclick=e=>{e.stopPropagation();hvOpen(H.cur())};hud.appendChild(b);hud.addEventListener('dblclick',()=>hvOpen(H.cur()))};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add);else add();setTimeout(add,800)}
