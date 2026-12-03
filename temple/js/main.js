// Temple of Trials — game flow
(function(){
const W=G.W,H=G.H, CH=G.CHAR, $=id=>document.getElementById(id);
const COLORS=['#e63946','#1fa2ff','#3bd16f','#ffcf33'];
const SKILL={easy:0.35,normal:0.62,hard:0.9};
const canvas=$('c'); G.initCanvas(canvas); G.bindPointer(canvas);
if(G.touch) document.body.classList.add('touch');

// ---------- config ----------
function defaultCfg(){ const pr=CH.presets.slice(); const me=CH.random(); me.name='Player 1';
  return {slots:[{type:'human',...me},{type:'normal',...pr[1]},{type:'normal',...pr[2]},{type:'normal',...pr[3]}],len:'std',watch:'skip'}; }
let cfg; try{ cfg=JSON.parse(localStorage.getItem('tot_cfg')); }catch(e){} if(!cfg||!cfg.slots||cfg.slots.length!==4) cfg=defaultCfg();
const saveCfg=()=>{ try{ localStorage.setItem('tot_cfg',JSON.stringify(cfg)); }catch(e){} };

// ---------- async flow helpers ----------
let waits=[], flowId=0, time=0;
const sleep=s=>new Promise(res=>waits.push({t:s,res,id:flowId}));
const untilPress=(max=1e9,minT=0.25)=>new Promise(res=>waits.push({t:max,press:true,min:minT,res,id:flowId}));
const tween=(dur,fn)=>new Promise(res=>waits.push({t:dur,dur,fn,res,id:flowId}));
function tickWaits(dt,inp){ const cur=waits; waits=[]; for(const w of cur){ if(w.id!==flowId) continue; w.t-=dt; if(w.min!==undefined) w.min-=dt;
    if(w.fn) w.fn(G.clamp(1-w.t/w.dur,0,1));
    if(w.t<=0||(w.press&&inp.press&&w.min<=0)){ w.res(); } else waits.push(w); } }
const abortFlow=()=>{ flowId++; waits=[]; };

// ---------- screens ----------
function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('on',s.id===id)); }
function setTouch(mode){ const b=document.body.classList; ['t-a','t-dpad','t-lr'].forEach(c=>b.remove(c)); if(mode==='tap') b.add('t-a'); if(mode==='dpad') b.add('t-dpad'); if(mode==='lr') b.add('t-lr'); }
document.querySelectorAll('#touch [data-k]').forEach(el=>{ const k=el.dataset.k;
  const dn=e=>{ e.preventDefault(); el.classList.add('on'); G.press(k); }; const up=e=>{ e.preventDefault(); el.classList.remove('on'); G.release(k); };
  el.addEventListener('pointerdown',dn); el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); el.addEventListener('pointerleave',up); });
$('bSound').onclick=()=>{ G.audioUnlock(); G.setMute(!G.muted); hudIcons(); };
$('bMusic').onclick=()=>{ G.audioUnlock(); G.setMusic(!G.musicOn); hudIcons(); };
$('bFull').onclick=()=>{ const d=document; if(!d.fullscreenElement){ (d.documentElement.requestFullscreen||d.documentElement.webkitRequestFullscreen||(()=>{})).call(d.documentElement); try{ screen.orientation.lock('landscape').catch(()=>{}); }catch(e){} } else (d.exitFullscreen||d.webkitExitFullscreen).call(d); };
$('bMenu').onclick=()=>{ if(G.scene===titleScene) return; if(confirm('Quit to the main menu? Current game progress will be lost.')) toTitle(); };
function hudIcons(){ $('bSound').textContent=G.muted?'🔇':'🔊'; $('bMusic').style.opacity=G.musicOn?1:0.4; } hudIcons();
document.addEventListener('fullscreenchange',()=>setTimeout(G.refit,100));

// ---------- title scene ----------
const titleBoard=new G.Board('std');
const parade=CH.presets.map((p,i)=>({look:p,x:-100-i*130}));
const titleScene={ touch:null,
  update(dt){ parade.forEach(p=>{ p.x+=70*dt; if(p.x>W+80) p.x-=W+300; }); },
  draw(c,t){ titleBoard.draw(c,{tx:0,ty:9,tz:0,yaw:t*0.07,pitch:0.42,dist:100},t,[],-1); c.fillStyle='rgba(20,10,5,.35)'; c.fillRect(0,0,W,H);
    const y=G.cssScale&&document.body.classList.contains('portrait')?120:100;
    c.save(); c.translate(480,y); c.rotate(Math.sin(t*1.5)*0.015);
    G.txt(c,'TEMPLE',0,-34,84,'#ffcf33',undefined,{ow:14,oc:'#3a1a00'}); G.txt(c,'OF TRIALS',0,40,58,'#fff6d5',undefined,{ow:12,oc:'#3a1a00'}); c.restore();
    G.txt(c,'3D party board game · 38 minigames · play online with friends',480,y+96,20,'#ffe7b0',undefined,{font:G.BODY,weight:'900'});
    parade.forEach((p,i)=>CH.draw(c,p.x,505,74,p.look,t+i,{pose:'run'}));
  } };
function toTitle(){ abortFlow(); leaveOnline(); G.scene=titleScene; setTouch(null); show('title'); G.music('board'); }

// ---------- setup screen ----------
const SLOTTYPES=[['human','🙂 Human'],['easy','🤖 CPU Easy'],['normal','🤖 CPU Normal'],['hard','🤖 CPU Hard'],['off','— Empty —']];
function renderSlots(){ const el=$('slots'); el.innerHTML='';
  cfg.slots.forEach((s,i)=>{ const d=document.createElement('div'); d.className='slot'+(s.type==='off'?' off':''); d.style.borderColor=COLORS[i];
    d.innerHTML=`<canvas width="220" height="240"></canvas><div class="nm">${esc(s.name)}</div><select>${SLOTTYPES.filter(o=>!(i<1&&o[0]==='off')).map(o=>`<option value="${o[0]}" ${o[0]===s.type?'selected':''}>${o[1]}</option>`).join('')}</select><button class="btn small alt">✏ Customize</button>`;
    const cv=d.querySelector('canvas'); s._cv=cv;
    d.querySelector('select').onchange=e=>{ s.type=e.target.value; if(cfg.slots.filter(x=>x.type!=='off').length<2){ s.type='normal'; e.target.value='normal'; } d.className='slot'+(s.type==='off'?' off':''); saveCfg(); };
    d.querySelector('button').onclick=()=>openCreator(i);
    el.appendChild(d); }); }
function esc(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function drawSlotPreviews(t){ if(!$('setup').classList.contains('on')) return; cfg.slots.forEach((s,i)=>{ const cv=s._cv; if(!cv) return; const c=cv.getContext('2d'); c.clearRect(0,0,220,240); CH.draw(c,110,220,180,s,t+i,{pose:'idle'}); }); }
$('tPlay').onclick=()=>{ G.audioUnlock(); renderSlots(); $('optLen').value=cfg.len; $('optWatch').value=cfg.watch; show('setup'); };
$('sBack').onclick=()=>show('title');
$('optLen').onchange=e=>{ cfg.len=e.target.value; saveCfg(); }; $('optWatch').onchange=e=>{ cfg.watch=e.target.value; saveCfg(); };
$('sGo').onclick=()=>{ G.audioUnlock(); saveCfg(); show(null); startGame(); };
$('tHelp').onclick=()=>{ const L=$('legend'); L.innerHTML=Object.entries(G.SPACE).map(([k,v])=>`<div><span class="dot" style="background:${v.col}"></span><b>${v.name}</b> — ${v.info||(k==='start'?'Where it all begins':'')}</div>`).join(''); show('help'); };
$('hBack').onclick=()=>show('title');

// ---------- creator ----------
let edIdx=0, edPose=0; const POSES=['idle','run','win','jump','climb'];
function swatches(el,arr,prop){ el.innerHTML=''; arr.forEach(col=>{ const s=document.createElement('span'); s.style.background=col; s.onclick=()=>{ cfg.slots[edIdx][prop]=col; refreshCreator(); }; el.appendChild(s); }); }
function refreshCreator(){ const s=cfg.slots[edIdx];
  [['swSkin','skin'],['swOutfit','outfit'],['swHat','hatColor']].forEach(([id,p])=>[...$(id).children].forEach(sp=>sp.classList.toggle('on',sp.style.background&&rgbHex(sp.style.background)===String(s[p]).toLowerCase())));
  $('vHat').textContent=CH.hatNames[s.hat]; $('vEyes').textContent=CH.eyeNames[s.eyes]; $('vAcc').textContent=CH.accNames[s.acc]; }
function rgbHex(rgb){ const m=rgb.match(/\d+/g); return m?'#'+m.slice(0,3).map(v=>(+v).toString(16).padStart(2,'0')).join(''):rgb; }
function openCreator(i){ edIdx=i; const s=cfg.slots[i]; $('cName').value=s.name; swatches($('swSkin'),CH.skins,'skin'); swatches($('swOutfit'),CH.outfits,'outfit'); swatches($('swHat'),CH.outfits,'hatColor'); refreshCreator(); show('creator'); }
document.querySelectorAll('#creator .arrow').forEach(b=>b.onclick=()=>{ const p=b.dataset.p, arr=p==='hat'?CH.hats:p==='eyes'?CH.eyes:CH.accs, s=cfg.slots[edIdx]; const i=arr.indexOf(s[p]); s[p]=arr[(i+(+b.dataset.d)+arr.length)%arr.length]; G.sfx.blip(); refreshCreator(); });
$('cName').oninput=e=>{ cfg.slots[edIdx].name=e.target.value.trim()||('Player '+(edIdx+1)); };
$('cRand').onclick=()=>{ const n=cfg.slots[edIdx].name, ty=cfg.slots[edIdx].type; Object.assign(cfg.slots[edIdx],CH.random(),{name:n,type:ty}); G.sfx.magic(); refreshCreator(); };
$('cPose').onclick=()=>{ edPose=(edPose+1)%POSES.length; };
$('cDone').onclick=()=>{ saveCfg(); renderSlots(); show(creatorReturn||'setup'); creatorReturn=null; };
let creatorReturn=null;
function drawCreator(t){ if(!$('creator').classList.contains('on')) return; const c=$('cprev').getContext('2d'); c.clearRect(0,0,520,600); c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(260,540,150,30,0,0,7); c.fill(); CH.draw(c,260,540,440,cfg.slots[edIdx],t,{pose:POSES[edPose]}); }

// ---------- free play ----------
$('tFree').onclick=()=>{ G.audioUnlock(); const L=$('glist'); L.innerHTML='';
  G.ALLGAMES().forEach((g,i)=>{ const b=document.createElement('button'); b.className='gcard'+(g.ffa?' ffa':''); b.innerHTML=`<span class="num">${g.ffa?'4P':'#'+(i+1)}</span><b>${g.ffa?'★ ':''}${g.name}</b><small>${g.ffa?'Everyone at once · ':''}${g.controls}</small>`; b.onclick=()=>freePlay(g); L.appendChild(b); }); show('freeplay'); };
$('fBack').onclick=()=>show('title'); $('fSetup').onclick=()=>{ $('tPlay').onclick(); };
async function freePlay(g){ show(null); abortFlow(); const my=flowId; const ps=makePlayers(); G.music('mini'); await runGame(g,ps,ps.map((p,i)=>i),{free:true}); if(my!==flowId) return; G.scene=titleScene; setTouch(null); G.music('board'); $('tFree').onclick(); }

function makePlayers(){ return cfg.slots.map((s,i)=>({...s,slot:i})).filter(s=>s.type!=='off').map((s,k)=>({name:s.name,look:{skin:s.skin,outfit:s.outfit,hat:s.hat,eyes:s.eyes,acc:s.acc,hatColor:s.hatColor},cpu:s.type!=='human',skill:SKILL[s.type]||0.6,color:COLORS[s.slot],pos:0,coins:10,items:[],wins:0,stars:0})); }

// ---------- minigame runner ----------
const medal=['🥇','🥈','🥉','4th'];
function rankScores(game,list){ // list: [{pi,score}]
  const better=(a,b)=>game.lower?a<b:a>b; list.forEach(e=>{ e.rank=1+list.filter(o=>better(o.score,e.score)).length; }); return list.slice().sort((a,b)=>a.rank-b.rank); }
function simulate(game,s,skill,r){ G.silent=true; const dt=1/30; let guard=0; while(!s.done&&s.t<game.dur&&guard++<5000){ s.t+=dt; game.update(s,dt,Object.assign(G.emptyInput(),game.ai(s,skill,r)||{})); } G.silent=false; G.particles.length=0; G.floaters.length=0; return game.score(s); }
function runMinigame(game,players,pidx,opts={}){
  return new Promise(async resolve=>{ const my=flowId; const seed=(Math.random()*1e9)|0;
    const M={phase:'intro',game,players,pidx,cur:-1,s:null,scores:{},msg:'',btn:new G.Buttons(),opts,seed,doneSet:[]}; _mini=M; const ON=!!(ONLINE&&ONLINE.host);
    if(ON) NET.broadcast({type:'mini',gi:G.GAMES.indexOf(game),seed,pidx,opts:{duel:!!opts.duel}});
    G.scene={ touch:null, update(dt,inp){ M.btn.update(inp); if(M.phase==='play') playTick(dt,inp); }, draw(c,t){ drawMini(c,t,M); } };
    setTouch(null); G.music('mini');
    // intro card
    let go=false, practice=false; const humans=pidx.filter(i=>!players[i].cpu&&!players[i].remote);
    M.btn.set([{x:ON?395:300,y:440,w:170,h:56,label:'▶ START',cb:()=>{go=true;}},...(humans.length&&!ON?[{x:490,y:440,w:170,h:56,label:'Practice',color:'#3bd16f',cb:()=>{practice=true;}}]:[])]); M.btn.sel=0;
    let waited=0; while(!go){ await sleep(0.03); waited+=0.03; if(my!==flowId) return; if((!humans.length&&waited>1.5)||(ON&&waited>30)) go=true;
      if(practice){ practice=false; M.btn.set([]); const pi=humans[0]; await playOne(M,pi,G.makeRng(seed^0x5f5f),true); if(my!==flowId) return; M.phase='intro'; setTouch(null);
        M.btn.set([{x:300,y:440,w:170,h:56,label:'▶ START',cb:()=>{go=true;}},{x:490,y:440,w:170,h:56,label:'Practice',color:'#3bd16f',cb:()=>{practice=true;}}]); M.btn.sel=0; } }
    M.btn.set([]); if(ON) NET.broadcast({type:'mini_go',seed});
    // each player's turn
    for(const pi of pidx){ const p=players[pi]; if(p.remote) continue;
      if(p.cpu&&(cfg.watch!=='watch'||ON)){ const s=game.init(G.makeRng(seed)); s.t=0; M.scores[pi]=simulate(game,s,p.skill,G.makeRng((Math.random()*1e9)|0)); continue; }
      await playOne(M,pi,G.makeRng(seed),false); if(my!==flowId) return; }
    if(ON){ await waitRemote(M); if(my!==flowId) return; }
    // results
    const list=rankScores(game,pidx.map(pi=>({pi,score:M.scores[pi]})));
    M.phase='results'; M.rt=0; setTouch(null); G.sfx.fanfare(); const fin=await finishResults(M,list,opts,ON); if(my!==flowId) return;
    await sleep(0.8); if(my!==flowId) return; await untilPress(12,0); if(my!==flowId) return;
    resolve(list); });
}
// Results with roll-offs: tied players roll a die (re-rolling ties) to settle their places
async function finishResults(M,list,opts,ON){ const my=flowId; const n=M.pidx.length;
  const coinTable=n===2?[8,2]:n===3?[10,5,2]:[10,6,3,1];
  const pub=()=>list.map(e=>({pi:e.pi,score:e.score,rank:e.rank,coins:e.coins,tie:e.tie,roll:e.roll}));
  const setCoins=()=>list.forEach(e=>{ e.coins=opts.duel||opts.free?0:coinTable[e.rank-1]; });
  setCoins(); M.results=list; M.rollAnim=false; if(ON) NET.broadcast({type:'mini_res',seed:M.seed,list:pub()});
  const groups={}; list.forEach(e=>(groups[e.rank]=groups[e.rank]||[]).push(e)); const tied=Object.values(groups).filter(g=>g.length>1);
  if(!tied.length||opts.free) return list;
  await sleep(1.0); if(my!==flowId) return list;
  tied.forEach(g=>g.forEach(e=>{ e.tie=true; e.roll=null; e.coins=null; })); M.rollAnim=true; G.sfx.roll(); if(ON) NET.broadcast({type:'mini_res',seed:M.seed,list:pub(),rollAnim:true});
  await sleep(1.6); if(my!==flowId) return list;
  for(const g of tied){ const base=g[0].rank; const order=[]; const settle=grp=>{ grp.forEach(e=>e.roll=1+((Math.random()*6)|0)); const byRoll={}; grp.forEach(e=>(byRoll[e.roll]=byRoll[e.roll]||[]).push(e));
      Object.keys(byRoll).map(Number).sort((a,b)=>b-a).forEach(v=>{ const sub=byRoll[v]; if(sub.length>1){ const keep=sub.map(e=>e.roll); settle(sub); } else order.push(sub[0]); }); };
    settle(g); order.forEach((e,k)=>e.rank=base+k); }
  list.sort((a,b)=>a.rank-b.rank); setCoins(); M.rollAnim=false; M.results=list.slice(); G.sfx.thud(); G.sfx.good();
  if(ON) NET.broadcast({type:'mini_res',seed:M.seed,list:pub()});
  return list; }
function idleScore(game,seed){ const s=game.init(G.makeRng(seed)); s.t=0; G.silent=true; let g=0; while(!s.done&&s.t<game.dur&&g++<5000){ s.t+=1/30; game.update(s,1/30,G.emptyInput()); } G.silent=false; return game.score(s); }
async function waitRemote(M){ const my=flowId; let t=0; const lim=M.game.dur+45;
  for(;;){ M.pidx.forEach(pi=>{ const p=M.players[pi]; if(M.scores[pi]===undefined&&p.cpu){ const s=M.game.init(G.makeRng(M.seed)); s.t=0; M.scores[pi]=simulate(M.game,s,p.skill,G.makeRng((Math.random()*1e9)|0)); } });
    M.doneSet=M.pidx.filter(pi=>M.scores[pi]!==undefined); NET&&NET.broadcast({type:'mini_prog',seed:M.seed,done:M.doneSet});
    if(M.doneSet.length===M.pidx.length) return;
    if(t>lim){ M.pidx.forEach(pi=>{ if(M.scores[pi]===undefined) M.scores[pi]=idleScore(M.game,M.seed); }); return; }
    M.phase='waiting'; setTouch(null); await sleep(0.25); t+=0.25; if(my!==flowId) return; } }
async function playOne(M,pi,rng,practice){ const my=flowId; const p=M.players[pi], g=M.game;
  M.cur=pi; M.practice=practice; M.s=g.init(rng); M.s.t=0; M.airng=G.makeRng((Math.random()*1e9)|0);
  M.phase='ready'; M.cd=3; M.counting=false; setTouch(p.cpu?null:g.touch==='point'?null:g.touch);
  if(!p.cpu){ await untilPress(30,0.3); if(my!==flowId) return; } M.counting=true;
  for(let i=3;i>0;i--){ M.cd=i; G.sfx.count(); await sleep(p.cpu?0.35:0.7); if(my!==flowId) return; }
  M.cd=0; G.sfx.go(); M.phase='play'; M.lastTick=99;
  await new Promise(res=>{ M.onEnd=res; }); if(my!==flowId) return;
  const sc=g.score(M.s); if(!practice) M.scores[pi]=sc; M.lastScore=sc; M.phase='after'; setTouch(null); G.sfx.good();
  await sleep(0.6); await untilPress(practice?6:3,0); }
function playTick(dt,inp){ const M=curMini(); if(!M) return; const g=M.game, s=M.s, p=M.players[M.cur];
  if(p.cpu){ if(inp.press||inp.esc){ M.phase='sim'; s.t=Math.min(s.t,g.dur); simulate(g,s,p.skill,M.airng); M.onEnd(); return; } }
  else if(M.practice&&inp.esc){ s.done=true; }
  s.t+=dt; const ip=p.cpu?Object.assign(G.emptyInput(),g.ai(s,p.skill,M.airng)||{}):inp; g.update(s,dt,ip);
  const left=g.dur-s.t; if(left<3.5&&Math.ceil(left)!==M.lastTick&&left>0){ M.lastTick=Math.ceil(left); G.sfx.tick(); }
  if(s.done||s.t>=g.dur){ M.phase='end'; M.onEnd(); } }
let _mini=null; const curMini=()=>_mini;
function drawMini(c,t,M){ _mini=M; const g=M.game;
  if(M.ffa&&['ffacount','ffa','ffaend','ffadone'].includes(M.phase)) return drawFFA(c,t,M);
  if(M.phase==='intro'){ G.stoneBg(c,t); G.torch(c,70,220,t); G.torch(c,890,220,t);
    G.rr(c,120,40,720,470,26,'rgba(42,26,12,.92)','#c9a26b',5);
    G.txt(c,M.opts.duel?'⚔ DUEL! ⚔':g.ffa?'★ '+M.pidx.length+'-PLAYER BRAWL ★ everyone at once!':M.opts.free?'FREE PLAY':'MINIGAME #'+(G.GAMES.indexOf(g)+1),480,82,22,g.ffa?'#ff5fa2':'#ffb627');
    G.txt(c,g.name,480,130,52,'#ffcf33',undefined,{ow:10});
    G.wrapText(c,g.desc,480,190,600,30,22,'#fff6e0');
    G.rr(c,270,300,420,44,12,'rgba(255,255,255,.08)'); G.txt(c,'🎮 '+g.controls,480,322,22,'#9ff0ff');
    G.txt(c,(g.lower?'Lowest':'Highest')+' score wins',480,366,18,'#ffe7b0',undefined,{font:G.BODY,weight:'900'});
    M.pidx.forEach((pi,k)=>{ const p=M.players[pi], x=480+(k-(M.pidx.length-1)/2)*110; CH.draw(c,x,430,44,p.look,t+k,{pose:'idle'}); G.txt(c,p.name,x,444,13,p.color,undefined,{font:G.BODY,weight:'900'}); });
    c.save(); c.translate(0,0); M.btn.list.forEach(b=>b.y=470); M.btn.draw(c,t); c.restore();
    if(M.client) G.txt(c,'Waiting for the host to start…',480,492,22,'rgba(255,255,255,'+(0.6+0.4*Math.sin(t*4))+')'); return; }
  if(M.phase==='waiting'){ G.stoneBg(c,t,['#2a3a4a','#0a1018']); G.txt(c,g.name,480,70,40,'#ffcf33'); G.txt(c,'Waiting for everyone to finish…',480,125,26,'#fff');
    M.pidx.forEach((pi,k)=>{ const p=M.players[pi], x=480+(k-(M.pidx.length-1)/2)*190, ok=(M.doneSet||[]).includes(pi); CH.draw(c,x,360,110,p.look,t+k,{pose:ok?'win':'run'}); G.txt(c,p.name,x,390,22,p.color); G.txt(c,ok?'✔ Done':'⏳ Playing…',x,425,20,ok?'#3bd16f':'#ffe7b0'); });
    return; }
  if(M.phase==='results'){ G.stoneBg(c,t,['#4a2a5a','#1a0a20']); G.txt(c,M.opts.duel?'DUEL RESULTS':'RESULTS',480,60,46,'#ffcf33'); G.txt(c,g.name,480,102,22,'#ffe7b0');
    M.results.forEach((e,k)=>{ const p=M.players[e.pi], y=160+k*82, a=G.clamp((time-(M.rt0||(M.rt0=time))-k*0.15)*4,0,1); c.globalAlpha=a; const x=120+(1-a)*-200;
      G.rr(c,x,y-34,720,68,16,e.rank===1?'rgba(255,207,51,.35)':'rgba(0,0,0,.35)',p.color,3); G.txt(c,medal[e.rank-1],x+44,y,e.rank<4?34:22,'#fff');
      CH.draw(c,x+110,y+30,58,p.look,t+k,{pose:e.rank===1?'win':e.rank===M.results.length?'sad':'idle'}); G.txt(c,p.name,x+160,y,28,'#fff','left');
      G.txt(c,g.fmt(e.score),x+(e.tie?460:520),y,24,'#9ff0ff','right'); if(e.tie){ const v=M.rollAnim||!e.roll?1+(Math.floor(t*14+k*3)%6):e.roll; c.save(); c.translate(x+500,y); c.rotate(M.rollAnim?Math.sin(t*20+k)*0.3:0); G.rr(c,-17,-17,34,34,7,'#fff6e0','#2a1a0c',3); const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[v]; P.forEach(([a,b])=>G.circle(c,a*9,b*9,3.2,'#2a1a0c')); c.restore(); }
      if(e.coins){ G.coinIcon(c,x+600,y,13); G.txt(c,'+'+e.coins,x+620,y,26,'#ffcf33','left'); } }); c.globalAlpha=1;
    if(M.results.some(e=>e.tie)) G.txt(c,M.rollAnim?'🎲 TIE! ROLL-OFF! 🎲':'Tie settled by roll-off',480,132,M.rollAnim?26:18,M.rollAnim?'#ff8c1a':'#ffe7b0');
    G.txt(c,M.client?'Waiting for the host…':G.touch?'Tap to continue':'Press Ⓐ / Space to continue',480,505,20,'rgba(255,255,255,'+(0.5+0.5*Math.sin(t*4))+')'); return; }
  const p=M.players[M.cur]; const s=M.s;
  g.draw(c,s,p.look,t); G.drawParticles(c,1/60); G.drawFloaters(c,1/60);
  // HUD
  G.rr(c,8,8,260,40,12,'rgba(20,10,5,.75)'); CH.draw(c,32,46,30,p.look,t,{pose:'idle'}); G.txt(c,p.name+(p.cpu?' (CPU)':'')+(M.practice?' · PRACTICE':''),56,28,18,p.color,'left');
  if(g.live) { G.rr(c,376,8,300,40,12,'rgba(20,10,5,.75)'); G.txt(c,g.live(s),526,28,20,'#fff'); }
  const left=Math.max(0,g.dur-s.t); G.rr(c,276,8,90,40,12,left<4?'rgba(160,20,20,.85)':'rgba(20,10,5,.75)'); G.txt(c,'⏱ '+Math.ceil(left),321,28,22,'#fff');
  if(M.phase==='ready'){ c.fillStyle='rgba(0,0,0,.55)'; c.fillRect(0,0,W,H);
    if(M.cd===3&&!p.cpu&&!M.counting){ G.txt(c,p.name+"'s turn!",480,200,54,p.color,undefined,{ow:10}); G.txt(c,'🎮 '+g.controls,480,270,24,'#9ff0ff'); G.txt(c,G.touch?'Tap when ready':'Press Ⓐ / Space when ready',480,330,24,'rgba(255,255,255,'+(0.6+0.4*Math.sin(t*5))+')'); }
    else G.txt(c,String(M.cd),480,270,140,'#ffcf33',undefined,{ow:16}); }
  if(M.phase==='play'&&p.cpu) G.txt(c,'CPU playing — '+(G.touch?'tap':'press Ⓐ')+' to skip',480,H-18,16,'rgba(255,255,255,.7)');
  if(M.phase==='play'&&M.practice) G.txt(c,'Practice — press Esc/P to stop',480,H-18,16,'rgba(255,255,255,.7)');
  if(M.phase==='play'&&s.t<0.6) G.txt(c,'GO!',480,260,110,'#3bd16f',undefined,{ow:14});
  if(M.phase==='after'||M.phase==='end'||M.phase==='sim'){ c.fillStyle='rgba(0,0,0,.5)'; c.fillRect(0,0,W,H); G.txt(c,s.done&&!(g.dur-s.t<0.05)?'FINISHED!':"TIME'S UP!",480,210,60,'#ffcf33',undefined,{ow:12}); if(M.lastScore!==undefined&&M.phase==='after') G.txt(c,p.name+': '+g.fmt(M.lastScore),480,290,38,'#fff'); }
}
// ready-screen countdown flag
const _po=playOne;


// ---------- 4-player simultaneous minigames ----------
G.ALLGAMES=()=>G.GAMES.concat(G.FFA);
function runGame(g,players,pidx,opts){ return g.ffa?runFFA(g,players,pidx,opts):runMinigame(g,players,pidx,opts); }
function runFFA(game,players,pidx,opts={}){
  return new Promise(async resolve=>{ const my=flowId; const seed=(Math.random()*1e9)|0; const ON=!!(ONLINE&&ONLINE.host); const n=pidx.length;
    const M={phase:'intro',game,players,pidx,ffa:true,cur:-1,scores:{},btn:new G.Buttons(),opts,seed,doneSet:[],remoteIn:{}}; _mini=M;
    const locals=pidx.map((pi,k)=>k).filter(k=>!players[pidx[k]].cpu&&!players[pidx[k]].remote);
    M.ctl=pidx.map(()=>null); if(locals.length===1) M.ctl[locals[0]]='all'; else if(locals.length>=2){ M.ctl[locals[0]]='wasd'; M.ctl[locals[1]]='arrows'; locals.slice(2).forEach(k=>M.ctl[k]='cpu'); }
    M.me=locals.length===1?locals[0]:-1;
    if(ON) NET.broadcast({type:'ffa',gi:G.FFA.indexOf(game),seed,pidx,opts:{duel:!!opts.duel}});
    G.scene={ touch:null, update(dt,inp){ M.btn.update(inp); if(M.phase==='ffa') ffaTick(M,dt,inp); }, draw(c,t){ drawMini(c,t,M); } };
    setTouch(null); G.music('mini');
    let go=false; M.btn.set([{x:395,y:440,w:170,h:56,label:'▶ START',cb:()=>{go=true;}}]); M.btn.sel=0;
    let waited=0; while(!go){ await sleep(0.03); waited+=0.03; if(my!==flowId) return; if((!locals.length&&waited>1.5)||(ON&&waited>30)) go=true; }
    M.btn.set([]); M.r=G.makeRng(seed); M.ar=G.makeRng(seed^0x2545); M.s=game.init(M.r,n); M.s.t=0;
    if(ON) NET.broadcast({type:'ffa_go',seed,s:M.s});
    if(!pidx.some(pi=>!players[pi].cpu)&&cfg.watch!=='watch'&&!ON){ G.silent=true; const dt=1/30; let g2=0; const E=G.emptyInput();
      while(!M.s.done&&M.s.t<game.dur&&g2++<20000){ M.s.t+=dt; game.update(M.s,dt,pidx.map((pi,k)=>Object.assign(G.emptyInput(),game.ai(M.s,k,players[pi].skill,M.ar)||{})),M.r); } G.silent=false; G.particles.length=0; G.floaters.length=0; }
    else { M.phase='ffacount'; setTouch(locals.length===1?(game.touch||'dpad'):null);
    for(let i=3;i>0;i--){ M.cd=i; G.sfx.count(); await sleep(0.7); if(my!==flowId) return; }
    M.cd=0; G.sfx.go(); M.phase='ffa'; M.lastTick=99;
    await new Promise(res=>{ M.onEnd=res; }); if(my!==flowId) return; }
    const sc=game.scores(M.s); pidx.forEach((pi,k)=>M.scores[pi]=sc[k]);
    if(ON) NET.broadcast({type:'ffa_st',seed,s:M.s,end:true});
    M.phase='ffaend'; setTouch(null); G.sfx.fanfare(); await sleep(1.8); if(my!==flowId) return;
    const list=rankScores(game,pidx.map(pi=>({pi,score:M.scores[pi]})));
    M.phase='results'; M.rt0=0; const fin=await finishResults(M,list,opts,ON); if(my!==flowId) return;
    await sleep(0.8); if(my!==flowId) return; await untilPress(12,0); if(my!==flowId) return;
    resolve(list); }); }
function ffaTick(M,dt,inp){ const g=M.game, s=M.s; s.t+=dt;
  const inps=M.pidx.map((pi,k)=>{ const p=M.players[pi], c=M.ctl[k];
    if(c==='all') return inp; if(c==='wasd'||c==='arrows') return G.fromSet(inp.raw,G.SETS[c]);
    if(p.remote&&!p.cpu){ const ri=M.remoteIn[k]||{}; const o=Object.assign(G.emptyInput(),ri.held||{}); for(const e in (ri.edges||{})) if(ri.edges[e]) o[e]=true; ri.edges={}; return o; }
    return Object.assign(G.emptyInput(),g.ai(s,k,p.cpu?p.skill:0.62,M.ar)||{}); });
  g.update(s,dt,inps,M.r);
  if(ONLINE&&ONLINE.host&&NET&&time-(M.lastSend||0)>0.05){ M.lastSend=time; NET.broadcast({type:'ffa_st',seed:M.seed,s}); }
  const left=g.dur-s.t; if(left<3.5&&Math.ceil(left)!==M.lastTick&&left>0){ M.lastTick=Math.ceil(left); G.sfx.tick(); }
  if(s.done||s.t>=g.dur){ M.phase='ffadone'; M.onEnd(); } }
function ffaView(M){ const s=M.s; if(!M.client||!M.prevS||!s.p) return s; const u=G.clamp((time-M.sAt)/0.055,0,1);
  return {...s,p:s.p.map((p,i)=>{ const q=M.prevS.p[i]; return q?{...p,x:G.lerp(q.x,p.x,u),y:G.lerp(q.y,p.y,u)}:p; })}; }
function drawFFA(c,t,M){ const g=M.game, s=M.s; const looks=M.pidx.map(pi=>M.players[pi].look);
  if(s) g.draw(c,ffaView(M),looks,t,M.me); else G.stoneBg(c,t); G.drawParticles(c,1/60); G.drawFloaters(c,1/60);
  const sc=s?g.scores(s):M.pidx.map(()=>0); const n=M.pidx.length, cw=Math.min(180,(W-200)/n-8);
  M.pidx.forEach((pi,k)=>{ const p=M.players[pi], x=10+k*(cw+8); G.rr(c,x,6,cw,40,12,'rgba(20,10,5,.8)',G.ffaUtil.PCOL[k],k===M.me?4:2); CH.draw(c,x+20,44,30,p.look,t+k,{pose:'idle'}); G.txt(c,p.name.slice(0,9),x+40,18,14,'#fff','left'); G.txt(c,g.fmt(sc[k]).replace(' survived',''),x+40,35,15,'#ffcf33','left'); });
  const left=s?Math.max(0,g.dur-s.t):g.dur; G.rr(c,440,50,80,32,10,left<4?'rgba(160,20,20,.85)':'rgba(20,10,5,.8)'); G.txt(c,'⏱ '+Math.ceil(left),480,66,19,'#fff');
  if(M.phase==='ffacount'){ c.fillStyle='rgba(0,0,0,.45)'; c.fillRect(0,0,W,H); G.txt(c,String(M.cd||''),480,250,140,'#ffcf33',undefined,{ow:16});
    const ks=M.ctl.map((c2,k)=>c2==='wasd'?M.players[M.pidx[k]].name+': WASD + Space':c2==='arrows'?M.players[M.pidx[k]].name+': Arrows + Enter':c2==='cpu'?M.players[M.pidx[k]].name+': CPU (not enough controls)':null).filter(Boolean);
    ks.forEach((k2,j)=>G.txt(c,k2,480,370+j*28,20,'#9ff0ff')); if(M.me>=0) G.txt(c,'You are '+['RED','BLUE','GREEN','YELLOW'][M.me]+'!',480,370,26,G.ffaUtil.PCOL[M.me]); }
  if(M.phase==='ffa'&&s&&s.t<0.6) G.txt(c,'GO!',480,260,110,'#3bd16f',undefined,{ow:14});
  if(M.phase==='ffaend'||M.phase==='ffadone'){ c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(0,0,W,H); G.txt(c,'FINISH!',480,250,80,'#ffcf33',undefined,{ow:14}); } }

// ---------- the board game ----------
let B=null;
function bannerMsg(text,sub,col='#ffcf33'){ B.banner={text,sub,col,t0:time}; }
async function say(text,sub,col,dur=1.6){ bannerMsg(text,sub,col); await untilPress(dur,0.35); B.banner=null; }
async function startGame(preset){ abortFlow(); const my=flowId;
  const players=preset||makePlayers(); const board=new G.Board(ONLINE&&ONLINE.host?ONLINE.len:cfg.len);
  B={board,players,round:0,cam:board.camFor(null,true),camTarget:board.camFor(null,true),focus:-1,banner:null,dice:null,btn:new G.Buttons(),card:null,played:[],log:[]};
  G.scene=boardScene; setTouch(null); G.music('board');
  // flyover
  B.camTarget={...board.camFor(null,true),yaw:2.2}; await say('TEMPLE OF TRIALS','Race to the Sun Idol at the top!','#ffcf33',2.6); if(my!==flowId) return;
  B.camTarget=board.camFor(board.pos(0)); await sleep(1.4); if(my!==flowId) return;
  await say(players.length+' explorers enter the temple!','First to the top wins','#fff',1.8); if(my!==flowId) return;
  let winner=null;
  while(!winner){ B.round++;
    await say('ROUND '+B.round,'Minigame time!','#ffcf33',1.3); if(my!==flowId) return;
    // pick game via roulette
    const ALL=G.ALLGAMES(); if(B.played.length>=ALL.length-4) B.played=[];
    const wantFFA=Math.random()<0.4; let pool=ALL.filter(g=>!B.played.includes(g.id)&&!!g.ffa===wantFFA); if(!pool.length) pool=ALL.filter(g=>!B.played.includes(g.id));
    const pick=(G.forceGame&&ALL.find(g=>g.id===G.forceGame))||pool[(Math.random()*pool.length)|0]; B.played.push(pick.id);
    await roulette(pick); if(my!==flowId) return;
    const res=await runGame(pick,players,players.map((p,i)=>i)); if(my!==flowId) return;
    G.scene=boardScene; setTouch(null); G.music('board');
    res.forEach(e=>{ players[e.pi].coins+=e.coins; if(e.rank===1) players[e.pi].wins++; });
    // turns in finishing order
    for(const e of res){ const pi=e.pi; await takeTurn(pi,e.rank); if(my!==flowId) return; const wi=players.findIndex(q=>q.pos>=board.N-1); if(wi>=0){ winner=wi; break; } }
  }
  await victory(winner);
}
async function roulette(pick){ const my=flowId; const ALL=G.ALLGAMES(); const names=ALL.map(g=>(g.ffa?'★ ':'')+g.name); let idx=(Math.random()*names.length)|0; const target=ALL.indexOf(pick);
  B.roul={idx,off:0,names}; const total=names.length*2+((target-idx+names.length)%names.length); let pos=0; const dur=2.6; G.sfx.whoosh();
  let last=-1; await tween(dur,u=>{ pos=total*(1-Math.pow(1-u,3)); B.roul.idx=(idx+Math.floor(pos))%names.length; B.roul.off=pos%1; if(Math.floor(pos)!==last){ last=Math.floor(pos); G.sfx.tick(); } });
  if(my!==flowId) return; B.roul.idx=target; B.roul.off=0; B.roul.done=true; G.sfx.perfect(); await sleep(1); B.roul=null; }
function rollDiceSpec(rank,n){ if(n===1) return [6]; if(rank===1) return [6,6]; if(rank===2) return n===2?[6]:[6,3]; return [6]; }
async function takeTurn(pi,rank){ const my=flowId; const P=B.players, p=P[pi], bd=B.board;
  B.focus=pi; await panTo(bd.pos(p.pos)); if(my!==flowId) return;
  let dice=rollDiceSpec(rank,P.length), bonus=0;
  bannerMsg(p.name+"'s turn",['1st place','2nd place','3rd place','4th place'][rank-1]+' · '+dice.map(d=>'d'+d).join(' + '),p.color);
  // items
  const usable=p.items.filter(it=>!['charm','key'].includes(it)); let use=null;
  if(usable.length){ if(p.cpu){ const lead=Math.max(...P.map(q=>q.pos)), rich=Math.max(...P.filter(q=>q!==p).map(q=>q.coins)), has=it=>p.items.includes(it), r=Math.random();
      if(p.pos>=bd.N-8&&(has('triple')||has('sandals')||has('die'))) use=has('triple')?'triple':has('sandals')?'sandals':'die'; else if(has('mirror')&&lead-p.pos>=8) use='mirror'; else if(has('triple')&&r<0.85) use='triple'; else if(has('sandals')&&r<0.8) use='sandals'; else if(has('warp')&&r<0.7) use='warp'; else if(has('die')&&r<0.8) use='die'; else if(has('glove')&&rich>=8&&r<0.8) use='glove'; await sleep(0.9); }
    else { use=await choose([{label:'🎲 ROLL!',v:null},...[...new Set(usable)].map(it=>({label:G.ITEMS[it].ic+' '+G.ITEMS[it].name,v:it}))],[ 'Roll the dice',...[...new Set(usable)].map(it=>G.ITEMS[it].desc)],p); }
    if(my!==flowId) return; }
  B.banner=null;
  if(use){ p.items.splice(p.items.indexOf(use),1); G.sfx.magic();
    if(use==='die'){ bonus=3; await say(p.name+' uses the Golden Die!','+3 to the roll','#ffcf33',1.3); }
    if(use==='sandals'){ dice=dice.concat([6]); await say('Double Dice!','Rolling an extra die','#3bd16f',1.3); }
    if(use==='triple'){ dice=dice.concat([6,6]); await say('TRIPLE DICE!','Rolling two extra dice!','#ff8c1a',1.3); }
    if(use==='mirror'){ let li=-1; P.forEach((q,i)=>{ if(i!==pi&&(li<0||q.pos>P[li].pos)) li=i; }); if(li>=0&&P[li].pos>p.pos){ const a=p.pos; p.pos=P[li].pos; P[li].pos=a; await say('SWAP MIRROR!',p.name+' swaps places with '+P[li].name+'!','#9ff0ff',1.8); await panTo(bd.pos(p.pos)); } else await say('The mirror shows only yourself…','Nobody is ahead!','#ccc',1.4); }
    if(use==='glove'){ const others=P.map((q,i)=>i).filter(i=>i!==pi); let ti;
      if(p.cpu) ti=others.reduce((a,b)=>P[b].coins>P[a].coins?b:a,others[0]);
      else ti=await choose(others.map(i=>({label:P[i].name.slice(0,10)+' '+P[i].coins+'¢',v:i})),others.map(i=>'Steal up to 10 coins from '+P[i].name),p);
      if(my!==flowId) return; const amt=Math.min(10,P[ti].coins); P[ti].coins-=amt; p.coins+=amt; G.sfx.coin(); await say('🧤 Yoink!',p.name+' steals '+amt+' coins from '+P[ti].name,'#ffcf33',1.8); }
    if(use==='warp'){ const n=4+((Math.random()*5)|0), np=Math.min(bd.N-2,p.pos+n); G.sfx.magic(); await say('🗿 WARP IDOL!','Teleporting '+n+' spaces ahead!','#9b5de5',1.3); if(my!==flowId) return;
      p.pose='jump'; const a=bd.pos(p.pos); await tween(0.35,u=>{ p.drawAt={x:a.x,y:a.y+u*12,z:a.z}; }); p.pos=np; const b=bd.pos(np); await panTo(b); await tween(0.35,u=>{ p.drawAt={x:b.x,y:b.y+(1-u)*12,z:b.z}; }); p.drawAt=null; p.pose='idle'; G.sfx.thud();
      if(my!==flowId) return; if(p.pos>=bd.N-1) return; await resolveSpace(pi); return; }
    if(my!==flowId) return; }
  // roll
  B.dice={sides:dice,vals:dice.map(s=>1+((Math.random()*s)|0)),rolling:true,bonus}; G.sfx.roll();
  const t0=time; let stop=false; const rollTick=setInterval(()=>{ if(B&&B.dice&&B.dice.rolling) B.dice.vals=B.dice.sides.map(s=>1+((Math.random()*s)|0)); },60);
  B.dice.who=p.name; B.dice.owner=p.remote||'host';
  if(p.cpu) await sleep(1.0); else if(p.remote){ B.dice.prompt=true; await remotePress(p.remote,10); } else { B.dice.prompt=true; await untilPress(8,0.3); }
  clearInterval(rollTick); if(my!==flowId) return;
  B.dice.rolling=false; B.dice.prompt=false; B.dice.vals=B.dice.sides.map(s=>1+((Math.random()*s)|0)); G.sfx.thud();
  const total=B.dice.vals.reduce((a,b)=>a+b,0)+bonus; B.dice.total=total; await sleep(0.9); if(my!==flowId) return;
  await moveBy(pi,total,total); B.dice=null; if(my!==flowId) return;
  if(p.pos>=bd.N-1) return;
  await resolveSpace(pi);
}
function panTo(pt){ B.camTarget=B.board.camFor(pt); return sleep(0.7); }
function screenDir(a,b){ const p=G.proj3(B.cam,a.x,a.y,a.z), q=G.proj3(B.cam,b.x,b.y,b.z); return p&&q&&q.x<p.x?-1:1; }
async function moveBy(pi,n,roll){ const my=flowId; const p=B.players[pi], bd=B.board; const dir=n>=0?1:-1;
  for(let k=0;k<Math.abs(n);k++){ const np=p.pos+dir; if(np<0||np>bd.N-1) break;
    if(dir>0&&np===bd.N-1){ const need=p.need||8;
      if(roll===undefined){ await say('☀ The Sun Idol awaits','Only a roll of '+need+'+ can claim it','#ffcf33',1.4); break; }
      if(roll<need){ p.need=Math.max(2,need-1); G.sfx.thud(); p.pose='sad'; await say('SO CLOSE!',p.name+' rolled '+roll+' — needed '+need+'+. Next try: '+p.need+'+','#ff8c1a',2.2); p.pose='idle'; if(B.dice) B.dice.left=0; break; }
      G.sfx.fanfare(); await say('☀ '+roll+'! THE IDOL IS YOURS!','Needed '+need+'+','#ffcf33',1.6); if(my!==flowId) return; }
    const gate=dir>0?bd.sp[p.pos].gate:0;
    if(gate){ const ki=p.items.indexOf('key');
      if(ki>=0){ p.items.splice(ki,1); G.sfx.magic(); await say('🗝️ Gate Key!',p.name+' unlocks the '+gate+'+ gate','#ffcf33',1.4); }
      else if(roll!==undefined&&roll<gate){ G.sfx.thud(); p.pose='sad'; await say('BLOCKED!','The gate needs '+gate+'+ · '+p.name+' rolled '+roll+'. Stuck here!','#e63946',2); p.pose='idle'; if(B.dice) B.dice.left=0; break; }
      else { G.sfx.fanfare(); await say('THE GATE OPENS!',roll!==undefined?'Rolled '+roll+' — needed '+gate+'+':'A mystic force lifts the gate','#3bd16f',1.4); }
      if(my!==flowId) return; B.gateFlash=p.pos; }
    const a=bd.pos(p.pos), b=bd.pos(np); p.dir=screenDir(a,b); p.pose='jump';
    await tween(dir>0?0.26:0.18,u=>{ p.drawAt={x:G.lerp(a.x,b.x,u),y:G.lerp(a.y,b.y,u)+Math.sin(u*Math.PI)*1.6,z:G.lerp(a.z,b.z,u)}; p.drawTier=Math.max(bd.sp[p.pos].tier,bd.sp[np].tier)-(b.y>a.y&&u<0.5?1:0); B.camTarget=bd.camFor(p.drawAt); }); if(my!==flowId) return;
    p.pos=np; p.drawAt=null; p.drawTier=undefined; p.pose='idle'; G.sfx.step(); B.gateFlash=null; const left=Math.abs(n)-k-1; if(B.dice&&dir>0) B.dice.left=left;
    if(np===bd.N-1) break;
    if(dir>0&&left>0&&bd.sp[np].type==='shop'&&p.items.length<G.MAXITEMS&&p.coins>=5){ let visit;
      if(p.cpu){ visit=p.coins>=8&&Math.random()<0.75; await sleep(0.3); } else visit=await choose([{label:'🛒 Visit Shop',v:true},{label:'Keep Moving ▶',v:false}],null,p);
      if(my!==flowId) return; if(visit){ const d=B.dice; B.dice=null; await shop(pi); B.dice=d; if(my!==flowId) return; } } }
  p.pose='idle'; }
async function springTo(pi,target){ const my=flowId; const p=B.players[pi], bd=B.board, a=bd.pos(p.pos), b=bd.pos(target); G.sfx.jump(); G.sfx.magic();
  p.pose='jump'; p.dir=screenDir(a,b); await tween(1.15,u=>{ p.drawAt={x:G.lerp(a.x,b.x,u),y:G.lerp(a.y,b.y,u)+Math.sin(u*Math.PI)*14,z:G.lerp(a.z,b.z,u)}; p.drawTier=99; B.camTarget={...bd.camFor(p.drawAt),dist:52}; });
  if(my!==flowId) return; p.pos=target; p.drawAt=null; p.drawTier=undefined; p.pose='idle'; G.sfx.thud(); }
async function giveItem(p,it){ if(p.items.length>=G.MAXITEMS){ p.coins+=5; await say('Bag full!',p.name+' gets 5 coins instead','#ffcf33',1.4); return; } p.items.push(it); G.sfx.magic(); await say(p.name+' got '+G.ITEMS[it].ic+' '+G.ITEMS[it].name+'!',G.ITEMS[it].desc,'#9ff0ff',1.8); }
function protect(p){ const i=p.items.indexOf('charm'); if(i>=0){ p.items.splice(i,1); return true; } return false; }
const EVENTS=['wind','crumble','bless','curse','switch','rally','quake','item','thief','echo','duel','wind','bless','item'];
async function resolveSpace(pi){ const my=flowId; const P=B.players, p=P[pi], bd=B.board, sp=bd.sp[p.pos]; const ty=sp.type;
  const coins=(n)=>{ p.coins=Math.max(0,p.coins+n); if(n>0) G.sfx.coin(); else G.sfx.lose(); };
  if(ty==='gold'){ coins(3); await say('+3 coins!','Gold space','#ffcf33',1.2); }
  else if(ty==='trap'){ if(protect(p)){ await say('🍀 Lucky Charm!','The trap fizzles out','#3bd16f',1.5); return; } const r=Math.random(); G.sfx.hit(); p.pose='sad';
    if(r<0.5){ const l=Math.min(p.coins,4); coins(-l); await say('SPIKE TRAP!',p.name+' drops '+l+' coins','#e63946',1.6); }
    else { await say('DART TRAP!','Knocked back 3 spaces','#e63946',1.4); await moveBy(pi,-3); } p.pose='idle'; }
  else if(ty==='springF'){ const n=bd.links[p.pos]-p.pos; await say('BOING!','A spring launches '+p.name+' forward '+n+' spaces!','#3bd16f',1.2); if(my!==flowId) return; await springTo(pi,bd.links[p.pos]); }
  else if(ty==='springB'){ if(protect(p)){ await say('🍀 Lucky Charm!','The spring jams — '+p.name+' stays put','#3bd16f',1.5); return; } const n=p.pos-bd.links[p.pos]; await say('BOING!','A back spring flings '+p.name+' back '+n+' spaces!','#ff6b3d',1.2); if(my!==flowId) return; await springTo(pi,bd.links[p.pos]); }
  else if(ty==='shrine'){ await say('Ancient Shrine','The spirits grant you a gift','#3bd1ff',1.2); if(my!==flowId) return; await giveItem(p,randItem()); }
  else if(ty==='shop') await shop(pi);
  else if(ty==='duel') await duel(pi);
  else if(ty==='glyph'){ const ev=EVENTS[(Math.random()*EVENTS.length)|0]; await glyphEvent(pi,ev); }
}
function randItem(){ const k=Object.keys(G.ITEMS); return k[(Math.random()*k.length)|0]; }
async function shop(pi){ const my=flowId; const p=B.players[pi]; const its=Object.keys(G.ITEMS);
  await say('🛒 The Temple Shop','"Welcome, explorer! Take a look!"','#ff8c1a',1.1); if(my!==flowId) return;
  if(p.items.length>=G.MAXITEMS){ await say('Your bag is full!','You can carry '+G.MAXITEMS+' items','#ccc',1.2); return; }
  let buy=null; B.shopUI={who:p.name,pi};
  if(p.cpu){ const lead=Math.max(...B.players.map(q=>q.pos)); const pref=lead-p.pos>=10?['mirror','triple','warp','sandals','die','key']:['triple','sandals','key','die','glove','charm']; await sleep(1.2); buy=pref.find(it=>p.coins>=G.ITEMS[it].price+1&&!(it==='key'&&p.items.includes('key')))||null; }
  else buy=await choose([...its.map(it=>({label:G.ITEMS[it].ic+' '+G.ITEMS[it].name,price:G.ITEMS[it].price,v:it,disabled:p.coins<G.ITEMS[it].price})),{label:'Leave',v:null}],[...its.map(it=>G.ITEMS[it].desc),'Leave the shop'],p,'shop');
  B.shopUI=null; if(my!==flowId) return;
  if(buy){ p.coins-=G.ITEMS[buy].price; G.sfx.coin(); await giveItem(p,buy); } else await say('"Come again!"','','#ff8c1a',0.9); }
async function duel(pi){ const my=flowId; const P=B.players; const opts=P.map((q,i)=>i).filter(i=>i!==pi); if(!opts.length) return; const op=opts[(Math.random()*opts.length)|0];
  await say('⚔ DUEL! ⚔',P[pi].name+' challenges '+P[op].name+'! Winner takes 6 coins','#ff5fa2',2); if(my!==flowId) return;
  const g=G.GAMES[(Math.random()*G.GAMES.length)|0]; const res=await runMinigame(g,P,[pi,op],{duel:true}); if(my!==flowId) return; G.scene=boardScene; setTouch(null); G.music('board');
  if(res[0].rank===res[1].rank){ await say('A tie!','Nobody wins the duel','#fff',1.5); return; } const w=P[res[0].pi], l=P[res[1].pi]; const amt=Math.min(6,l.coins); l.coins-=amt; w.coins+=amt; G.sfx.coin(); await say(w.name+' wins the duel!','Takes '+amt+' coins from '+l.name,'#ffcf33',2); }
async function glyphEvent(pi,ev){ const my=flowId; const P=B.players, p=P[pi], bd=B.board;
  const card={wind:['Ancient Wind','A mystic gust carries you 3 spaces forward!'],crumble:['Crumbling Floor','The floor gives way! Back 3 spaces.'],bless:['Idol Blessing','The idol smiles on you. +8 coins!'],curse:['Cursed Mask','A cursed mask! Lose 5 coins.'],switch:['Switcheroo','Swap places with a random explorer!'],rally:['Treasure Rain','Coins rain down! Everyone gets +3.'],quake:['Temple Quake','The ground shakes! Everyone else falls back 2.'],item:['Lost Satchel','You found an item!'],thief:['Thief Monkey','A monkey steals 5 coins from the richest rival and gives them to you!'],echo:['Echo Chamber','Your footsteps echo… roll a bonus die!'],duel:['Challenge Glyph','A duel is declared!']}[ev];
  B.card={title:card[0],text:card[1],t0:time}; G.sfx.magic(); await untilPress(2.6,0.6); B.card=null; if(my!==flowId) return;
  if(ev==='wind'){ await moveBy(pi,Math.min(3,bd.N-2-p.pos)); }
  else if(ev==='crumble'){ if(protect(p)) await say('🍀 Lucky Charm!','You hop to safety','#3bd16f',1.4); else await moveBy(pi,-3); }
  else if(ev==='bless'){ p.coins+=8; G.sfx.coin(); }
  else if(ev==='curse'){ if(protect(p)) await say('🍀 Lucky Charm!','The curse is broken','#3bd16f',1.4); else { p.coins=Math.max(0,p.coins-5); G.sfx.lose(); } }
  else if(ev==='switch'){ const o=P.map((q,i)=>i).filter(i=>i!==pi); const k=o[(Math.random()*o.length)|0]; const a=p.pos; p.pos=P[k].pos; P[k].pos=a; G.sfx.whoosh(); await say('Swapped with '+P[k].name+'!','',P[k].color,1.5); await panTo(bd.pos(p.pos)); }
  else if(ev==='rally'){ P.forEach(q=>q.coins+=3); G.sfx.coin(); }
  else if(ev==='quake'){ G.sfx.thud(); for(let i=0;i<P.length;i++){ if(i===pi) continue; if(protect(P[i])) continue; P[i].pos=Math.max(0,P[i].pos-2); } await say('RUMBLE!','Everyone else slides back','#e63946',1.4); }
  else if(ev==='item') await giveItem(p,randItem());
  else if(ev==='thief'){ let ri=-1; P.forEach((q,i)=>{ if(i!==pi&&(ri<0||q.coins>P[ri].coins)) ri=i; }); if(ri>=0){ const amt=Math.min(5,P[ri].coins); P[ri].coins-=amt; p.coins+=amt; G.sfx.coin(); await say('🐒 Stole '+amt+' coins!','from '+P[ri].name,'#ffcf33',1.5); } }
  else if(ev==='echo'){ B.dice={sides:[6],vals:[1+((Math.random()*6)|0)],rolling:false,bonus:0}; B.dice.total=B.dice.vals[0]; G.sfx.roll(); await sleep(1); await moveBy(pi,Math.min(B.dice.total,bd.N-1-p.pos),B.dice.total); B.dice=null; }
  else if(ev==='duel') await duel(pi);
}
const remotePress=(peer,max)=>new Promise(res=>waits.push({t:max,remote:peer,res,id:flowId}));
function choose(opts,info,who,layout){ B.btnOwner=(who&&who.remote)||null; B.btnWho=who?who.name:''; const own=B.btnOwner;
  if(own) sleep(25).then(()=>{ if(B&&B.btnOwner===own&&B.btn.list.length) autoChoose(); });
  return new Promise(res=>{ const n=opts.length, w=Math.min(190,(W-60)/n-12); const x0=480-(n*(w+12)-12)/2;
  const place=(o,i)=>{ if(layout!=='shop') return {x:x0+i*(w+12),y:395,w,h:56}; if(i<n-1) return {x:480-(4*206-10)/2+(i%4)*206,y:178+Math.floor(i/4)*96,w:196,h:86}; return {x:400,y:378,w:160,h:46}; };
  B.btn.set(opts.map((o,i)=>({...place(o,i),label:o.label+(o.price?'\n'+o.price+'¢':''),size:layout==='shop'?18:(o.label.length>12?17:21),disabled:o.disabled,cb:()=>{ B.btn.set([]); B.info=null; B.btnOwner=null; res(o.v); }}))); B.btn.sel=Math.max(0,opts.findIndex(o=>!o.disabled)); B.info=info||null; }); }
function autoChoose(){ const b=B.btn.list.find(x=>x.label==='Leave')||B.btn.list[0]; if(b) b.cb(); }
async function victory(wi){ const my=flowId; const P=B.players, w=P[wi]; B.focus=wi; G.music('win'); G.sfx.fanfare();
  B.camTarget={...B.board.camFor(B.board.pos(B.board.N-1)),dist:28,pitch:0.45}; await sleep(1.3); if(my!==flowId) return;
  w.pose='win'; await say('🏆 '+w.name+' WINS! 🏆','The Sun Idol is theirs!',w.color,3); if(my!==flowId) return;
  const order=P.map((p,i)=>i).sort((a,b)=>a===wi?-1:b===wi?1:(P[b].pos-P[a].pos)||(P[b].coins-P[a].coins));
  if(ONLINE&&ONLINE.host){ NET.broadcast({type:'victory',wi,order,players:P.map(p=>({wins:p.wins,coins:p.coins,pos:p.pos}))});
    victoryScene(P,wi,order,[{label:'↻ Back to Lobby',cb:()=>backToLobby()},{label:'☰ Main Menu',color:'#3bd16f',cb:()=>toTitle()}]); }
  else victoryScene(P,wi,order,[{label:'↻ Play Again',cb:()=>{ startGame(); }},{label:'☰ Main Menu',color:'#3bd16f',cb:()=>toTitle()}]); }
function victoryScene(P,wi,order,btns,note){ const w=P[wi]; G.music('win');
  G.scene={ touch:null, btn:new G.Buttons(), update(dt,inp){ this.btn.update(inp); if(Math.random()<0.3) G.burst(Math.random()*W,-10,3,['#ffcf33','#e63946','#3bd1ff','#3bd16f'][(Math.random()*4)|0],120,2.5,6); },
    draw(c,t){ G.stoneBg(c,t,['#5a2a6a','#1a0a20']); G.circle(c,480,150,120,'rgba(255,220,100,.18)'); G.idol(c,480,170,2.2,t); G.txt(c,w.name+' conquered the temple!',480,48,40,'#ffcf33',undefined,{ow:9});
      order.forEach((pi,k)=>{ const p=P[pi]; const x=[480,280,690,95][k], y=k===0?360:400; CH.draw(c,x,y,k===0?150:96,p.look,t+k,{pose:k===0?'win':'idle'});
        G.txt(c,medal[k]+' '+p.name,x,y+24,k===0?28:20,p.color); G.txt(c,'🏅'+p.wins+' minigame wins · '+p.coins+'¢',x,y+48,15,'#ffe7b0',undefined,{font:G.BODY,weight:'900'}); });
      this.btn.draw(c,t); if(note) G.txt(c,note,480,450,18,'#ffe7b0'); G.drawParticles(c,1/60); } };
  const n=btns.length; G.scene.btn.set(btns.map((b,i)=>({x:480-(n*220-20)/2+i*220,y:470,w:200,h:56,label:b.label,color:b.color,cb:b.cb}))); }

const boardScene={ touch:null,
  update(dt,inp){ if(!B||!B.btn) return; if(B.camTarget) B.cam=G.camLerp(B.cam,B.camTarget,Math.min(1,dt*3.2)); if(ONLINE&&!ONLINE.host){ clientBoardInput(inp); return; } if(B.btnOwner) return; B.btn.update(inp); },
  draw(c,t){ if(!B) return; const bd=B.board; bd.draw(c,B.cam,t,B.players,B.focus,{gateFlash:B.gateFlash,summitNeed:(B.players[B.focus]&&B.players[B.focus].need)||8});
    // top bar
    G.rr(c,8,8,150,40,12,'rgba(20,10,5,.8)'); G.txt(c,'Round '+B.round,83,28,22,'#ffcf33');
    // player panels
    const n=B.players.length, pw=Math.min(230,(W-20)/n-8);
    B.players.forEach((p,i)=>{ const x=10+i*(pw+8)+((W-20)-(n*(pw+8)-8))/2, y=H-74; G.rr(c,x,y,pw,66,14,i===B.focus?'rgba(80,50,20,.95)':'rgba(20,10,5,.82)',p.color,i===B.focus?4:2);
      CH.draw(c,x+30,y+62,52,p.look,t+i,{pose:'idle'}); G.txt(c,p.name.slice(0,12)+(p.cpu?' 🤖':''),x+60,y+18,17,'#fff','left');
      G.coinIcon(c,x+70,y+44,9); G.txt(c,String(p.coins),x+84,y+44,18,'#ffcf33','left'); G.txt(c,p.pos>=bd.N-2?'☀ '+(p.need||8)+'+':'▲'+p.pos+'/'+(bd.N-1),x+pw-10,y+44,16,p.pos>=bd.N-2?'#ffcf33':'#9ff0ff','right');
      p.items.forEach((it,k)=>{ c.font='18px sans-serif'; c.textAlign='left'; c.fillText(G.ITEMS[it].ic,x+(pw<200?56:112)+k*21,y+(pw<200?62:46)); }); });
    if(B.roul){ const R=B.roul; c.fillStyle='rgba(0,0,0,.55)'; c.fillRect(0,0,W,H); G.txt(c,'NEXT TRIAL…',480,100,30,'#ffe7b0'); G.rr(c,230,160,500,200,20,'#2a1a0c','#c9a26b',5);
      c.save(); c.beginPath(); c.rect(234,164,492,192); c.clip(); for(let k=-2;k<=2;k++){ const nm=R.names[(R.idx+k+R.names.length*3)%R.names.length]; const y=260+(k-R.off)*-56*-1-R.off*0; const yy=260+(k)*56-R.off*56; const a=1-Math.abs(yy-260)/170; c.globalAlpha=Math.max(0.15,a); G.txt(c,nm,480,yy,k===0?38:28,k===0?'#ffcf33':'#fff'); } c.restore(); c.globalAlpha=1;
      c.strokeStyle='#ffcf33'; c.lineWidth=3; c.strokeRect(250,232,460,56); if(R.done) G.txt(c,'★',480,400,40,'#ffcf33'); }
    if(B.dice){ const D=B.dice; const n=D.vals.length; D.vals.forEach((v,k)=>{ const x=480+(k-(n-1)/2)*96, y=200+(D.rolling?Math.sin(time*30+k)*6:0); c.save(); c.translate(x,y); c.rotate(D.rolling?Math.sin(time*20+k)*0.3:0);
        G.rr(c,-38,-38,76,76,14,D.sides[k]===3?'#9ff0ff':'#fff6e0','#2a1a0c',4); drawPips(c,v); c.restore(); });
      if(D.bonus) G.txt(c,'+'+D.bonus,480+n*50+30,200,34,'#ffcf33');
      if(D.prompt) G.txt(c,mineOwner(D.owner)?(G.touch?'TAP to stop!':'Press Ⓐ / Space to stop!'):'⏳ '+(D.who||'')+' is rolling…',480,280,26,'#fff');
      if(!D.rolling&&D.total!==undefined) G.txt(c,(D.left!==undefined?D.left:D.total)+'',480,120,64,'#ffcf33',undefined,{ow:10}); }
    if(B.card){ const a=Math.min(1,(time-B.card.t0)*3); c.save(); c.translate(480,250); c.scale(Math.abs(Math.cos((1-a)*Math.PI/2))||0.01,1);
      G.rr(c,-190,-150,380,300,22,'#3a1a5a','#ffcf33',5); G.rr(c,-174,-134,348,268,16,'#4a2a6a'); G.glyphIcon(c,'urdl'[Math.floor(B.card.t0)%4],0,-80,60); G.txt(c,B.card.title,0,-10,32,'#ffcf33'); G.wrapText(c,B.card.text,0,40,310,26,19,'#fff'); c.restore(); }
    if(B.banner){ const b=B.banner, a=Math.min(1,(time-b.t0)*5); c.save(); c.globalAlpha=a; G.rr(c,140,90-(1-a)*30,680,b.sub?100:70,20,'rgba(20,10,5,.88)',b.col,4); G.txt(c,b.text,480,124-(1-a)*30,b.text.length>24?30:40,b.col,undefined,{ow:8}); if(b.sub) G.txt(c,b.sub,480,166-(1-a)*30,19,'#fff6e0',undefined,{font:G.BODY,weight:'900'}); c.restore(); }
    if(B.shopUI){ const sp=B.players[B.shopUI.pi]; c.fillStyle='rgba(0,0,0,.4)'; c.fillRect(0,0,W,H); G.rr(c,50,62,860,420,26,'rgba(52,30,14,.96)','#ffb627',5);
      G.txt(c,'🛒 TEMPLE SHOP',480,100,38,'#ffcf33',undefined,{ow:8}); CH.draw(c,108,170,80,{skin:'#c98a5a',outfit:'#ff8c1a',hat:'fez',eyes:'happy',acc:'necklace',hatColor:'#c1121f'},t,{pose:'idle'});
      if(sp){ G.coinIcon(c,770,100,13); G.txt(c,sp.name.slice(0,10)+': '+sp.coins+'¢',790,100,20,'#fff','left'); G.txt(c,'Bag '+sp.items.length+'/'+G.MAXITEMS,840,128,15,'#ffe7b0'); }
      if(!B.btn.list.length){ Object.keys(G.ITEMS).forEach((it,i)=>{ const x=480-(4*206-10)/2+(i%4)*206, y=178+Math.floor(i/4)*96; G.rr(c,x,y,196,86,12,'#7a5230','#2a1a0c',3); G.txt(c,G.ITEMS[it].ic+' '+G.ITEMS[it].name,x+98,y+32,18,'#fff'); G.txt(c,G.ITEMS[it].price+'¢',x+98,y+60,17,'#ffcf33'); }); G.txt(c,'⏳ '+B.shopUI.who+' is shopping…',480,420,22,'#ffe7b0'); } }
    if(B.btn.list.length){ if(!B.shopUI){ c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(0,330,W,140); } if(B.info){ const k=B.btn.sel; if(B.info[k]) G.txt(c,B.info[k],480,B.shopUI?450:370,19,'#9ff0ff',undefined,{font:G.BODY,weight:'900'}); } B.btn.draw(c,t); if(!mineOwner(B.btnOwner||'host')) G.txt(c,'⏳ '+(B.btnWho||'')+' is choosing…',480,B.shopUI?140:345,20,'#ffe7b0'); }
  } };
function drawPips(c,v){ const P={1:[[0,0]],2:[[-1,-1],[1,1]],3:[[-1,-1],[0,0],[1,1]],4:[[-1,-1],[1,-1],[-1,1],[1,1]],5:[[-1,-1],[1,-1],[0,0],[-1,1],[1,1]],6:[[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]]}[v]||[]; P.forEach(([x,y])=>G.circle(c,x*20,y*20,7,'#2a1a0c')); }

// ---------- main loop ----------
G.scene=titleScene; let last=performance.now();
function frame(now){ const dt=Math.min(0.05,(now-last)/1000); last=now; time+=dt; const inp=G.readInput();
  if(G.scene.update) G.scene.update(dt,inp); tickWaits(dt,inp);
  G.begin(); const c=G.ctx; c.clearRect(0,0,W,H); G.scene.draw(c,time);
  if(G.scene===boardScene||G.scene===titleScene){ G.drawParticles(c,dt); G.drawFloaters(c,dt); } else if(!_mini||G.scene.btn){ }
  drawSlotPreviews(time); drawCreator(time); onlineFrame(time);
  requestAnimationFrame(frame); }
requestAnimationFrame(frame);
G.music('board');
document.addEventListener('pointerdown',()=>{ G.audioUnlock(); },{once:true});
// ---------- online private rooms ----------
let NET=null, ONLINE=null, CM=null, lastSnap=0;
const mineOwner=o=>!ONLINE?true:ONLINE.host?(o==='host'||!o):o===NET.id;
const lookOf=s=>({skin:s.skin,outfit:s.outfit,hat:s.hat,eyes:s.eyes,acc:s.acc,hatColor:s.hatColor});
function sanitizeLook(l){ l=l||{}; const pick=(v,arr)=>arr.includes(v)?v:arr[0];
  return {skin:pick(l.skin,CH.skins),outfit:pick(l.outfit,CH.outfits),hat:pick(l.hat,CH.hats),eyes:pick(l.eyes,CH.eyes),acc:pick(l.acc,CH.accs),hatColor:pick(l.hatColor,CH.outfits)}; }
function leaveOnline(){ if(NET) NET.close(); NET=null; ONLINE=null; CM=null; }
function openOnline(code){ show('online'); $('onStart').style.display=''; $('onLobby').style.display='none'; $('onBackRow').style.display=''; $('onStatus').textContent=''; if(code) $('onCode').value=code; }
$('tOnline').onclick=()=>{ G.audioUnlock(); openOnline(); };
$('onBack').onclick=()=>{ leaveOnline(); show('title'); };
$('onEdit').onclick=()=>{ creatorReturn='online'; openCreator(0); };
$('onLeave').onclick=()=>{ leaveOnline(); openOnline(); };
$('onCopy').onclick=()=>{ const url=location.origin+location.pathname+'?room='+ONLINE.code; (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>{ $('onStatus').textContent='Invite link copied! Paste it to your friends.'; },()=>{ $('onStatus').textContent='Share this link: '+url; }); };
$('onFill').onchange=e=>{ if(ONLINE&&ONLINE.host){ ONLINE.fill=e.target.value; syncLobby(); } };
$('onLen').onchange=e=>{ if(ONLINE&&ONLINE.host){ ONLINE.len=e.target.value; syncLobby(); } };
$('onCode').addEventListener('keydown',e=>{ if(e.key==='Enter') $('onJoin').onclick(); });
$('onHost').onclick=async()=>{ G.audioUnlock(); leaveOnline(); NET=new G.Net(); $('onStatus').textContent='Opening a room…';
  try{ const code=await NET.host(); ONLINE={host:true,code,lobby:[{id:'host',name:cfg.slots[0].name,look:lookOf(cfg.slots[0])}],len:$('onLen').value,fill:$('onFill').value,inGame:false};
    hostHandlers(); showLobby(); $('onStatus').textContent=''; G.sfx.magic(); }
  catch(e){ $('onStatus').textContent=e.message; leaveOnline(); } };
$('onJoin').onclick=async()=>{ G.audioUnlock(); const code=$('onCode').value; leaveOnline(); NET=new G.Net(); $('onStatus').textContent='Connecting…';
  const net=NET; clientHandlers();
  try{ await net.join(code); if(NET!==net) return; ONLINE={host:false,code:net.code,lobby:[],myPi:-1,inGame:false}; net.toHost({type:'hello',name:cfg.slots[0].name,look:lookOf(cfg.slots[0])}); $('onStatus').textContent='Joined! Waiting for the host to start…'; showLobby(); G.sfx.magic(); }
  catch(e){ $('onStatus').textContent=e.message; if(NET===net) leaveOnline(); } };
$('onGo').onclick=()=>{ if(!ONLINE||!ONLINE.host) return; const ents=ONLINE.lobby.slice();
  const players=ents.map((e,i)=>({name:e.name,look:e.look,cpu:false,remote:e.id==='host'?null:e.id,skill:0.62,color:COLORS[i],pos:0,coins:10,items:[],wins:0}));
  if(ONLINE.fill!=='none') for(let i=players.length;i<4;i++){ const pr=CH.presets[(i+1)%CH.presets.length]; players.push({name:pr.name,look:lookOf(pr),cpu:true,skill:SKILL[ONLINE.fill],color:COLORS[i],pos:0,coins:10,items:[],wins:0}); }
  if(players.length<2){ $('onStatus').textContent='You need at least 2 players. Invite a friend or fill empty seats with CPUs.'; return; }
  ONLINE.inGame=true; const pub=players.map(p=>({name:p.name,look:p.look,color:p.color,cpu:p.cpu}));
  ents.forEach((e,i)=>{ if(e.id!=='host') NET.send(e.id,{type:'start',len:ONLINE.len,players:pub,myPi:i}); });
  show(null); startGame(players); };
function showLobby(){ $('onStart').style.display='none'; $('onLobby').style.display=''; $('onBackRow').style.display='none'; $('onCodeBig').textContent=ONLINE.code;
  $('onHostOpts').style.display=ONLINE.host?'':'none'; $('onGo').style.display=ONLINE.host?'':'none'; if(ONLINE.host){ $('onFill').value=ONLINE.fill; $('onLen').value=ONLINE.len; } renderLobby(); }
function renderLobby(){ if(!ONLINE) return; const el=$('onSlots'); el.innerHTML=''; ONLINE.cvs=[];
  for(let i=0;i<4;i++){ const e=ONLINE.lobby[i]; const d=document.createElement('div'); d.className='slot'+(e?'':' off'); d.style.borderColor=COLORS[i];
    if(e){ const me=ONLINE.host?e.id==='host':e.id===NET.id; d.innerHTML=`<canvas width="220" height="240"></canvas><div class="nm">${esc(e.name)}</div><small style="font-weight:900;opacity:.8">${e.id==='host'?'👑 Host':'🙂 Player'}${me?' (you)':''}</small>`+(ONLINE.host&&e.id!=='host'?`<button class="btn small alt">✖ Remove</button>`:'');
      const b=d.querySelector('button'); if(b) b.onclick=()=>{ NET.send(e.id,{type:'refuse',msg:'The host removed you from the room.'}); setTimeout(()=>NET.kick(e.id),200); ONLINE.lobby=ONLINE.lobby.filter(x=>x!==e); syncLobby(); };
      ONLINE.cvs.push({cv:d.querySelector('canvas'),look:e.look}); }
    else d.innerHTML=`<div style="height:120px;display:flex;align-items:center;justify-content:center;font-size:40px;opacity:.5">?</div><div class="nm">Open seat</div><small style="font-weight:800">${ONLINE.fill==='none'?'Waiting for a friend':'CPU joins if empty'}</small>`;
    el.appendChild(d); } }
function syncLobby(back){ renderLobby(); NET.broadcast({type:'lobby',lobby:ONLINE.lobby,len:ONLINE.len,fill:ONLINE.fill,back:!!back}); }
function backToLobby(){ abortFlow(); ONLINE.inGame=false; B=null; G.scene=titleScene; setTouch(null); G.music('board'); show('online'); showLobby(); syncLobby(true); }
function dropToCpu(peer){ if(!B) return; B.players.forEach(p=>{ if(p.remote===peer){ p.remote=null; p.cpu=true; p.skill=0.62; p.name=p.name+' 🤖'; } });
  waits.forEach(w=>{ if(w.remote===peer) w.t=0; }); if(B.btnOwner===peer) autoChoose(); }
function hostHandlers(){
  NET.on('hello',(m,from)=>{ const refuse=msg=>{ NET.send(from,{type:'refuse',msg}); setTimeout(()=>NET.kick(from),300); };
    if(ONLINE.inGame) return refuse('That game has already started.'); if(ONLINE.lobby.length>=4) return refuse('That room is full (4 players).');
    ONLINE.lobby.push({id:from,name:String(m.name||'Explorer').slice(0,14),look:sanitizeLook(m.look)}); G.sfx.coin(); syncLobby(); });
  NET.on('_leave',(m,from)=>{ if(!ONLINE) return; ONLINE.lobby=ONLINE.lobby.filter(e=>e.id!==from); if(!ONLINE.inGame) syncLobby(); else dropToCpu(from); });
  NET.on('press',(m,from)=>{ waits.forEach(w=>{ if(w.remote===from) w.t=0; }); });
  NET.on('choice',(m,from)=>{ if(B&&B.btnOwner===from){ const b=B.btn.list[m.i]; if(b&&!b.disabled) b.cb(); } });
  NET.on('ffa_in',(m,from)=>{ const M=_mini; if(!M||!M.ffa||M.seed!==m.seed) return; const k=M.pidx.findIndex(pi=>M.players[pi].remote===from); if(k<0) return; const ri=M.remoteIn[k]=M.remoteIn[k]||{edges:{}}; ri.held=m.held||{}; ri.edges=Object.assign(ri.edges||{},m.edges||{}); });
  NET.on('score',(m,from)=>{ const M=_mini; if(M&&M.seed===m.seed&&M.players[m.pi]&&M.players[m.pi].remote===from&&typeof m.score==='number'&&isFinite(m.score)) M.scores[m.pi]=m.score; });
}
function snapshot(){ const b=B; return {round:b.round,cam:b.camTarget||b.cam,gateFlash:b.gateFlash,shopUI:b.shopUI||null,focus:b.focus,info:b.info,
  banner:b.banner&&{text:b.banner.text,sub:b.banner.sub,col:b.banner.col,age:time-b.banner.t0},
  dice:b.dice&&{sides:b.dice.sides,vals:b.dice.vals,rolling:b.dice.rolling,bonus:b.dice.bonus,prompt:b.dice.prompt,total:b.dice.total,left:b.dice.left,owner:b.dice.owner,who:b.dice.who},
  card:b.card&&{title:b.card.title,text:b.card.text,age:time-b.card.t0}, roul:b.roul&&{idx:b.roul.idx,off:b.roul.off,done:b.roul.done},
  players:b.players.map(p=>({pos:p.pos,coins:p.coins,items:p.items,pose:p.pose||'idle',drawAt:p.drawAt||null,drawTier:p.drawTier,need:p.need||8,dir:p.dir||1,wins:p.wins,name:p.name,cpu:p.cpu})),
  btn:{list:b.btn.list.map(x=>({x:x.x,y:x.y,w:x.w,h:x.h,label:x.label,size:x.size,disabled:!!x.disabled})),sel:b.btn.sel,owner:b.btnOwner||'host',who:b.btnWho||''}}; }
function applyState(S){ const prev=B.players.map(p=>[p.pos,p.coins]), pd=B.dice;
  B.round=S.round; B.camTarget=S.cam; B.focus=S.focus; B.info=S.info; B.gateFlash=S.gateFlash; B.shopUI=S.shopUI;
  B.banner=S.banner&&{...S.banner,t0:time-S.banner.age}; B.card=S.card&&{...S.card,t0:time-S.card.age}; B.dice=S.dice;
  B.roul=S.roul&&{...S.roul,names:G.ALLGAMES().map(g=>(g.ffa?'★ ':'')+g.name)};
  S.players.forEach((q,i)=>{ const p=B.players[i]; if(!p) return; Object.assign(p,q); if(q.pos!==prev[i][0]) G.sfx.step(); if(q.coins>prev[i][1]) G.sfx.coin(); else if(q.coins<prev[i][1]) G.sfx.lose(); });
  if(S.dice&&S.dice.rolling&&!(pd&&pd.rolling)) G.sfx.roll(); if(pd&&pd.rolling&&S.dice&&!S.dice.rolling) G.sfx.thud();
  const mine=S.btn.owner===NET.id; B.btnOwner=S.btn.list.length?S.btn.owner:null; B.btnWho=S.btn.who;
  if(mine&&B._lock&&time-B._lock<0.6) B.btn.list=[];
  else { const keep=B.btn.sel; B.btn.list=S.btn.list.map((x,i)=>({...x,cb:()=>{ NET.toHost({type:'choice',i}); B.btn.list=[]; B._lock=time; }})); B.btn.sel=mine&&keep<B.btn.list.length?keep:S.btn.sel; } }
function clientBoardInput(inp){ if(B.btnOwner===NET.id&&B.btn.list.length) B.btn.update(inp);
  else if(B.dice&&B.dice.prompt&&B.dice.owner===NET.id&&inp.press) NET.toHost({type:'press'}); }
async function clientFFA(m){ abortFlow(); const my=flowId; const game=G.FFA[m.gi]; if(!game||!B) return;
  const M={phase:'intro',game,players:B.players,pidx:m.pidx,ffa:true,client:true,cur:-1,scores:{},btn:new G.Buttons(),opts:m.opts||{},seed:m.seed,doneSet:[],s:null,edges:{}}; _mini=M; CM=M;
  M.me=m.pidx.indexOf(ONLINE.myPi); M.ctl=m.pidx.map(()=>null);
  G.scene={ touch:null, update(dt,inp){ if(M.phase!=='ffa'&&M.phase!=='ffacount') return; for(const e of ['press','pl','pr','pu','pd']) if(inp[e]) M.edges[e]=true;
      if(M.me>=0&&time-(M.lastIn||0)>1/30){ M.lastIn=time; NET.toHost({type:'ffa_in',seed:M.seed,held:{left:inp.left,right:inp.right,up:inp.up,down:inp.down,held:inp.held},edges:M.edges}); M.edges={}; } },
    draw(c,t){ drawMini(c,t,M); } }; setTouch(null); G.music('mini');
  await new Promise(res=>{ M.goRes=res; }); if(my!==flowId||CM!==M) return;
  M.phase='ffacount'; setTouch(M.me>=0?(game.touch||'dpad'):null);
  for(let i=3;i>0;i--){ M.cd=i; G.sfx.count(); await sleep(0.7); if(my!==flowId||CM!==M) return; }
  M.cd=0; G.sfx.go(); if(M.phase==='ffacount') M.phase='ffa'; }
async function clientMini(m){ abortFlow(); const my=flowId; const game=G.GAMES[m.gi]; if(!game||!B) return;
  const M={phase:'intro',game,players:B.players,pidx:m.pidx,cur:-1,s:null,scores:{},btn:new G.Buttons(),opts:m.opts||{},client:true,seed:m.seed,doneSet:[]}; _mini=M; CM=M;
  G.scene={ touch:null, update(dt,inp){ if(M.phase==='play') playTick(dt,inp); }, draw(c,t){ drawMini(c,t,M); } }; setTouch(null); G.music('mini');
  await new Promise(res=>{ M.goRes=res; }); if(my!==flowId||CM!==M) return;
  if(m.pidx.includes(ONLINE.myPi)){ await playOne(M,ONLINE.myPi,G.makeRng(m.seed),false); if(my!==flowId||CM!==M) return; NET.toHost({type:'score',seed:m.seed,pi:ONLINE.myPi,score:M.scores[ONLINE.myPi]}); M.doneSet=[...new Set([...(M.doneSet||[]),ONLINE.myPi])]; }
  if(M.phase!=='results') { M.phase='waiting'; setTouch(null); } }
function clientHandlers(){
  NET.on('lobby',m=>{ if(!ONLINE) return; ONLINE.lobby=m.lobby; ONLINE.len=m.len; ONLINE.fill=m.fill;
    if(m.back){ abortFlow(); ONLINE.inGame=false; B=null; CM=null; G.scene=titleScene; setTouch(null); G.music('board'); show('online'); showLobby(); $('onStatus').textContent='Back in the lobby — waiting for the host…'; }
    else if($('online').classList.contains('on')) renderLobby(); });
  NET.on('refuse',m=>{ const msg=m.msg; toTitle(); openOnline(); $('onStatus').textContent=msg; });
  NET.on('start',m=>{ if(!ONLINE) return; abortFlow(); ONLINE.inGame=true; ONLINE.myPi=m.myPi; const board=new G.Board(m.len);
    B={board,players:m.players.map(q=>({...q,look:sanitizeLook(q.look),pos:0,coins:10,items:[],pose:'idle',wins:0})),round:0,cam:board.camFor(null,true),camTarget:board.camFor(null,true),focus:-1,banner:null,dice:null,btn:new G.Buttons(),card:null,mirror:true};
    show(null); G.scene=boardScene; setTouch(null); G.music('board'); });
  NET.on('state',m=>{ if(!B||!B.mirror) return; if(G.scene!==boardScene){ abortFlow(); CM=null; G.scene=boardScene; setTouch(null); G.music('board'); } applyState(m.s||m); });
  NET.on('mini',m=>{ if(B&&B.mirror) clientMini(m); });
  NET.on('ffa',m=>{ if(B&&B.mirror) clientFFA(m); });
  NET.on('ffa_go',m=>{ if(CM&&CM.seed===m.seed&&m.s){ CM.s=m.s; CM.prevS=m.s; CM.sAt=time; } if(CM&&CM.seed===m.seed&&CM.goRes){ const r=CM.goRes; CM.goRes=null; r(); } });
  NET.on('ffa_st',m=>{ if(!CM||CM.seed!==m.seed) return; CM.prevS=CM.s&&CM.s.p?CM.s:m.s; CM.s=m.s; CM.sAt=time; if(CM.phase==='ffacount'&&m.s.t>0.3) CM.phase='ffa'; if(m.end){ CM.phase='ffaend'; setTouch(null); G.sfx.fanfare(); } });
  NET.on('mini_go',m=>{ if(CM&&CM.seed===m.seed&&CM.goRes){ const r=CM.goRes; CM.goRes=null; r(); } });
  NET.on('mini_prog',m=>{ if(CM&&CM.seed===m.seed) CM.doneSet=m.done; });
  NET.on('mini_res',m=>{ if(CM&&CM.seed===m.seed){ const first=CM.phase!=='results'; CM.results=m.list; CM.rollAnim=!!m.rollAnim; CM.phase='results'; if(first){ CM.rt0=0; setTouch(null); G.sfx.fanfare(); } else if(m.rollAnim) G.sfx.roll(); else G.sfx.thud(); } });
  NET.on('victory',m=>{ if(!B) return; abortFlow(); (m.players||[]).forEach((q,i)=>B.players[i]&&Object.assign(B.players[i],q)); G.sfx.fanfare();
    victoryScene(B.players,m.wi,m.order,[{label:'✖ Leave Room',cb:()=>toTitle()}],'Waiting for the host to start a new game…'); });
  NET.on('_hostLeft',()=>{ if(!ONLINE) return; toTitle(); openOnline(); $('onStatus').textContent='The host closed the room.'; });
}
function onlineFrame(t){
  if(ONLINE&&ONLINE.host&&ONLINE.inGame&&B&&G.scene===boardScene&&t-lastSnap>0.08){ lastSnap=t; NET.broadcast({type:'state',s:snapshot()}); }
  if($('online').classList.contains('on')){ const c=$('onPrev').getContext('2d'); c.clearRect(0,0,200,220); CH.draw(c,100,205,170,cfg.slots[0],t,{pose:'idle'}); $('onName').textContent=cfg.slots[0].name;
    if(ONLINE&&ONLINE.cvs) ONLINE.cvs.forEach((o,i)=>{ const x=o.cv.getContext('2d'); x.clearRect(0,0,220,240); CH.draw(x,110,220,180,o.look,t+i,{pose:'idle'}); }); } }
{ const rc=new URLSearchParams(location.search).get('room'); if(rc) openOnline(rc.toUpperCase().slice(0,5)); }
// debug/test hooks
G.debug={ finishResults, online:()=>ONLINE, net:()=>NET, cfg:()=>cfg, B:()=>B, startGame, runMinigame, makePlayers, setCfg:c=>{ cfg=c; saveCfg(); }, mini:()=>_mini, show, toTitle };
})();
