// Temple of Trials — minigames 21-30
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
const tsec=v=>v.toFixed(2)+'s';
const DK={l:'pl',r:'pr',u:'pu',d:'pd'};

// 21 HIEROGLYPH MATCH -------------------------------------------
function hglyph(c,type,x,y,sz,flip,col){ c.save(); c.translate(x,y); if(flip) c.scale(-1,1);
  if(['r','d','l'].includes(type)) G.glyphIcon(c,type,0,0,sz);
  else { c.strokeStyle='#2a1a0c'; c.fillStyle='#2a1a0c'; c.lineWidth=sz*0.09; c.lineCap='round';
    if(type==='feather'){ c.beginPath(); c.moveTo(-sz*0.05,sz*0.45); c.quadraticCurveTo(sz*0.35,0,sz*0.05,-sz*0.45); c.quadraticCurveTo(-sz*0.25,-sz*0.1,-sz*0.05,sz*0.45); c.stroke(); c.beginPath(); c.moveTo(-sz*0.05,sz*0.45); c.lineTo(sz*0.08,-sz*0.3); c.stroke(); }
    if(type==='hand'){ c.beginPath(); c.moveTo(-sz*0.4,sz*0.1); c.lineTo(sz*0.25,sz*0.1); c.quadraticCurveTo(sz*0.45,sz*0.05,sz*0.4,-sz*0.1); c.lineTo(-sz*0.4,-sz*0.1); c.stroke(); c.beginPath(); c.moveTo(sz*0.1,-sz*0.1); c.lineTo(sz*0.2,-sz*0.3); c.stroke(); }
    if(type==='leg'){ c.beginPath(); c.moveTo(-sz*0.1,-sz*0.45); c.lineTo(-sz*0.05,sz*0.3); c.lineTo(sz*0.35,sz*0.35); c.stroke(); c.beginPath(); c.moveTo(sz*0.05,-sz*0.45); c.lineTo(sz*0.08,sz*0.2); c.stroke(); }
  } c.restore(); }
const HG=['r','d','l','feather','hand','leg'];
G.addGame({ id:'hiero', name:'Hieroglyph Match', desc:'One glyph on the wall is carved backwards — find the odd one out! Wrong guesses freeze you for a second.', controls:'Click/Tap · or arrows + Ⓐ', touch:'point', dur:20,
  init(r){ const rounds=[]; for(let k=0;k<20;k++){ const cols=k<2?4:k<5?5:6, rows=k<2?2:3; rounds.push({cols,rows,type:r.pick(HG),odd:r.int(0,cols*rows-1)}); } const s={rounds,k:0,pts:0,stun:0}; mkCells(s); return s; },
  update(s,dt,inp){ s.stun-=dt; if(s.stun>0) return; const R=s.rounds[s.k]; const p=G.gridPick(s,inp,s.cells,R.cols); if(p<0) return;
    if(p===R.odd){ s.pts++; s.k++; G.sfx.good(); G.burst(s.cells[p].x,s.cells[p].y,16,'#ffcf33'); mkCells(s); } else { s.stun=1; G.sfx.bad(); } },
  score:s=>s.pts, fmt:v=>v+' found', live:s=>'Found: '+s.pts,
  ai(s,k,r){ if(s.stun>0) return {}; s._ai=s._ai||{}; const A=s._ai; if(A.k!==s.k||A.retry){ A.k=s.k; A.retry=false; const R=s.rounds[s.k]; A.at=s.t+(2.6-1.8*k)*(0.5+r()*0.9)*(R.cols*R.rows/12); A.c= r()<0.9+0.08*k ? R.odd : r.int(0,R.cols*R.rows-1); }
    if(s.t>=A.at){ const cl=s.cells[A.c]; if(A.c!==s.rounds[s.k].odd) A.retry=true; return {click:true,x:cl.x,y:cl.y}; } return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#5a4a2a','#2a1e0a']); const R=s.rounds[s.k];
    s.cells.forEach((cl,i)=>{ G.rr(c,cl.x-cl.r,cl.y-cl.r,cl.r*2,cl.r*2,10,'#d8c08a','#6a4a2a',3); hglyph(c,R.type,cl.x,cl.y,cl.r*1.5,i===R.odd); });
    G.drawGridCursor(c,s,s.cells,t); if(s.stun>0) G.txt(c,'WRONG!',480,90,40,'#ff5a5a');
  }
});
function mkCells(s){ const R=s.rounds[s.k]; const cw=Math.min(140,800/R.cols), ch=Math.min(140,400/R.rows); s.cells=[]; for(let y=0;y<R.rows;y++)for(let x=0;x<R.cols;x++) s.cells.push({x:480+(x-(R.cols-1)/2)*cw,y:300+(y-(R.rows-1)/2)*ch,r:Math.min(cw,ch)/2-8}); s.gc=0; }

// 22 GOLDEN SCALE -----------------------------------------------
G.addGame({ id:'scale', name:'Golden Scale', desc:'Balance the sacred golden scale as the temple winds push it around! Keep the needle in the green zone as long as possible.', controls:'◀ ▶ to counter-balance', touch:'lr', dur:15,
  init(r){ return {a:0,av:0,good:0,stun:0,w:[r.range(0.5,1.2),r.range(1.3,2.4),r.range(0,6),r.range(0,6)],drops:0}; },
  update(s,dt,inp){ s.stun-=dt; if(s.stun>0){ s.a*=0.9; s.av=0; return; }
    const wind=(Math.sin(s.t*s.w[0]+s.w[2])+0.7*Math.sin(s.t*s.w[1]+s.w[3]))*(0.8+s.t*0.08);
    const u=(inp.right?1:0)-(inp.left?1:0);
    s.av+=(3.2*s.a+wind*1.1+u*4.2)*dt; s.av*=1-1.2*dt; s.a+=s.av*dt;
    if(Math.abs(s.a)<0.14) s.good+=dt;
    if(Math.abs(s.a)>0.75){ s.stun=0.9; s.a=0; s.av=0; s.drops++; G.sfx.thud(); } },
  score:s=>Math.round(s.good*10)/10, fmt:v=>v.toFixed(1)+'s balanced', live:s=>'Balanced: '+s.good.toFixed(1)+'s',
  ai(s,k,r){ s._ai=s._ai||{h:[]}; const A=s._ai; A.h.push([s.a,s.av]); const lag=Math.round(1+(1-k)*7); const [a,av]=A.h[Math.max(0,A.h.length-1-lag)]; if(A.h.length>40) A.h.shift();
    const u=-(a*3+av*(0.9+0.5*k)) + r.gauss()*(1-k)*0.25; return {left:u<-0.05,right:u>0.05}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a2a10','#140c02']); G.torch(c,100,260,t); G.torch(c,860,260,t);
    c.save(); c.translate(480,330); G.rr(c,-14,0,28,160,6,'#c99a2b','#6a4a00',3); G.rr(c,-70,150,140,24,8,'#a87a1b','#6a4a00',3);
    // zone arc
    c.lineWidth=16; c.strokeStyle='rgba(255,60,60,.35)'; c.beginPath(); c.arc(0,0,220,-Math.PI/2-0.75,-Math.PI/2+0.75); c.stroke(); c.strokeStyle='rgba(60,255,120,.6)'; c.beginPath(); c.arc(0,0,220,-Math.PI/2-0.14,-Math.PI/2+0.14); c.stroke();
    c.rotate(s.a); G.rr(c,-260,-10,520,20,8,'#ffcf33','#8a5a00',3); c.fillStyle='#fff'; c.fillRect(-3,-230,6,220);
    for(const sx of[-1,1]){ c.strokeStyle='#8a5a00'; c.lineWidth=3; c.beginPath(); c.moveTo(sx*240,0); c.lineTo(sx*200,80); c.moveTo(sx*240,0); c.lineTo(sx*280,80); c.stroke(); G.rr(c,sx*240-50,78,100,14,6,'#ffcf33','#8a5a00',3); G.gem(c,sx*240,62,16,sx<0?'#e63946':'#1fa2ff'); }
    c.restore(); G.circle(c,480,330,14,'#ffcf33','#8a5a00',3);
    CH.draw(c,480,330-36-0,70,look,t,{pose:s.stun>0?'sad':'idle'}); if(s.stun>0) G.txt(c,'TIPPED!',480,120,40,'#ff5a5a');
  }
});

// 23 VINE CLIMB -------------------------------------------------
G.addGame({ id:'vine', name:'Vine Climb', desc:'Race up the jungle vine to the temple roof! Alternate LEFT and RIGHT to climb. Pressing the same side twice makes you slip!', controls:'Alternate ◀ ▶', touch:'lr', dur:16, lower:true,
  init:r=>({h:0,last:null,stun:0,fin:false,ft:0,leaves:Array.from({length:40},()=>({y:r.range(0,50),s:r()<0.5?-1:1}))}),
  update(s,dt,inp){ if(s.fin){ s.done=true; return; } s.stun-=dt; if(s.stun>0) return; const k=inp.pl?'l':inp.pr?'r':null; if(!k) return;
    if(k===s.last){ s.h=Math.max(0,s.h-1); s.stun=0.4; G.sfx.bad(); } else { s.h+=1.1; G.sfx.step(); } s.last=k;
    if(s.h>=40){ s.fin=true; s.ft=s.t; G.sfx.fanfare(); } },
  score:s=>s.fin?s.ft:16+(40-s.h)/4, fmt:v=>v<16?tsec(v):'Still climbing', live:s=>Math.floor(Math.min(40,s.h))+' / 40 m',
  ai(s,k,r){ if(s.stun>0) return {}; s._ai=s._ai||{n:0}; const A=s._ai; if(s.t<A.n) return {}; A.n=s.t+1/((4.5+6*k)*(0.8+r()*0.4)); const wrong=r()<0.01+(1-k)*0.07; const nx=(s.last==='l')!==wrong?'r':'l'; return nx==='l'?{pl:true}:{pr:true}; },
  draw(c,s,look,t){ const cam=s.h*30; const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#5ad1ff'); g.addColorStop(1,'#2a8a5a'); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.fillStyle='#8a6a4a'; c.fillRect(620,0,340,H); c.fillStyle='rgba(0,0,0,.15)'; for(let y=(cam%60)-60;y<H;y+=60){ c.fillRect(620,y,340,4); }
    const roofY=400-40*30+cam; if(roofY>-60){ G.rr(c,560,roofY-30,400,40,6,'#c9a26b','#5a3a1a',3); G.idol(c,760,roofY-30,1,t); }
    c.fillStyle='#2a1a0c'; c.fillRect(0,420+cam,W,200);
    c.strokeStyle='#2d7a2d'; c.lineWidth=10; c.beginPath(); for(let y=-20;y<H+20;y+=20){ const x=480+Math.sin((y-cam)/40)*8; y===-20?c.moveTo(x,y):c.lineTo(x,y); } c.stroke();
    for(const l of s.leaves){ const y=400-l.y*30+cam; if(y<-20||y>H+20) continue; c.fillStyle='#3bb273'; c.beginPath(); c.ellipse(480+l.s*24,y,20,8,l.s*0.4,0,7); c.fill(); }
    CH.draw(c,480,420,86,look,t,{pose:s.fin?'win':s.stun>0?'sad':'climb'});
    G.rr(c,40,100,24,340,10,'#2a1a0c'); G.rr(c,44,104+332*(1-Math.min(1,s.h/40)),16,332*Math.min(1,s.h/40),8,'#3bd16f');
  }
});

// 24 FALLING PILLARS --------------------------------------------
G.addGame({ id:'pillars', name:'Falling Pillars', desc:'The temple is collapsing! Grab the coins while dodging falling pillars — watch for their shadows!', controls:'◀ ▶ to move', touch:'lr', dur:18,
  init(r){ const p=[]; let tt=0.6; while(tt<18){ p.push({t0:tt,x:r.range(60,900),w:r.range(70,130)}); tt+=r.range(0.45,0.9)-tt*0.015; } const coins=Array.from({length:40},()=>r.range(60,900)); return {px:480,p,coins,ci:0,pts:0,stun:0,ct:0}; },
  update(s,dt,inp){ s.stun-=dt; const v=s.stun>0?0:(inp.right?1:0)-(inp.left?1:0); s.px=G.clamp(s.px+v*380*dt,40,920); s.mv=v; s.ct+=dt;
    const cx=s.coins[s.ci%40]; if(Math.abs(cx-s.px)<34){ s.pts++; s.ci++; s.ct=0; G.sfx.coin(); } else if(s.ct>3.5){ s.ci++; s.ct=0; }
    for(const o of s.p){ if(o.done) continue; const a=s.t-o.t0; if(a>=0.9){ o.done=true; G.sfx.thud(); if(Math.abs(o.x-s.px)<o.w/2+16&&s.stun<=0){ s.stun=1; s.pts=Math.max(0,s.pts-2); G.sfx.hit(); G.floatText('-2',s.px,380,'#ff5a5a'); } } } },
  score:s=>s.pts, live:s=>'Coins: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{n:0,tx:480}; const A=s._ai; if(s.t>=A.n){ A.n=s.t+0.2-0.15*k+r()*0.05; const coin=s.coins[s.ci%40]; let tx=coin;
      const danger=x=>s.p.some(o=>{ if(o.done) return false; const left=0.9-(s.t-o.t0); return left>-0.05&&left<0.75&&Math.abs(o.x-x)<o.w/2+30; });
      const pathBad=(a,b)=>s.p.some(o=>{ if(o.done) return false; const left=0.9-(s.t-o.t0); if(left<-0.05||left>0.75) return false; const lo=Math.min(a,b)-o.w/2-30, hi=Math.max(a,b)+o.w/2+30; if(o.x<lo||o.x>hi) return false; const tReach=Math.abs(o.x-a)/380; return tReach>left-0.25&&tReach<left+0.3; });
      if(danger(s.px)||pathBad(s.px,tx)||danger(tx)){ let best=s.px,bd=1e9; for(let x=40;x<=920;x+=20){ if(danger(x)||pathBad(s.px,x)) continue; const d=Math.abs(x-s.px)*0.5+Math.abs(x-coin)*0.5; if(d<bd){bd=d;best=x;} } tx=best; }
      if(r()<(1-k)*0.3) tx=s.px; A.tx=tx+r.gauss()*(1-k)*20; }
    return {left:A.tx<s.px-8,right:A.tx>s.px+8}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a3028','#141008']); G.floor(c,460);
    const cx=s.coins[s.ci%40]; G.coinIcon(c,cx,440+Math.sin(t*5)*4,14);
    for(const o of s.p){ const a=s.t-o.t0; if(a<0||a>1.6) continue;
      if(a<0.9){ c.fillStyle='rgba(0,0,0,'+(0.2+a*0.4)+')'; c.beginPath(); c.ellipse(o.x,462,o.w/2*(0.5+a*0.6),10,0,0,7); c.fill(); const y=-200+(a/0.9)*(a/0.9)*560; G.rr(c,o.x-o.w/2,y,o.w,200,8,'#b8a888','#5a4a3a',3); }
      else { c.globalAlpha=Math.max(0,1-(a-0.9)/0.7); G.rr(c,o.x-o.w/2-10,430,o.w+20,32,6,'#9a8a6a','#5a4a3a',3); c.globalAlpha=1; } }
    CH.draw(c,s.px,462,80,look,t,{pose:s.stun>0?'sad':s.mv?'run':'idle',dir:s.mv<0?-1:1});
  }
});

// 25 IDOL SNATCH (reaction) -------------------------------------
G.addGame({ id:'snatch', name:'Idol Snatch', desc:'Wait for the idol to glow GOLD, then snatch it instantly! If it glows RED, it\'s a trap — don\'t touch it! Fastest total reaction wins.', controls:'Press Ⓐ on GOLD only', touch:'tap', dur:40, lower:true,
  init(r){ const ev=[]; let real=0; while(real<5){ const fake=r()<0.3&&ev.length>0; ev.push({wait:r.range(1.0,2.8),fake}); if(!fake) real++; } return {ev,i:0,pt:0,ph:'wait',total:0,times:[],msg:''}; },
  update(s,dt,inp){ if(s.i>=s.ev.length){ s.done=true; return; } s.pt+=dt; const e=s.ev[s.i];
    if(s.ph==='wait'){ if(inp.press){ s.total+=1; s.msg='TOO EARLY! +1s'; G.sfx.bad(); s.ph='msg'; s.pt=0; } else if(s.pt>=e.wait){ s.ph='glow'; s.pt=0; G.sfx[e.fake?'bad':'tick'](); } }
    else if(s.ph==='glow'){ if(e.fake){ if(inp.press){ s.total+=1; s.msg='IT WAS A TRAP! +1s'; G.sfx.hit(); s.ph='msg'; s.pt=0; } else if(s.pt>1.0){ s.msg='Good restraint!'; s.ph='msg'; s.pt=0; } }
      else { if(inp.press){ s.total+=s.pt; s.times.push(s.pt); s.msg=Math.round(s.pt*1000)+' ms!'; G.sfx.coin(); s.ph='msg'; s.pt=0; } else if(s.pt>1.2){ s.total+=1.2; s.times.push(1.2); s.msg='Too slow!'; s.ph='msg'; s.pt=0; } } }
    else if(s.ph==='msg'&&s.pt>0.9){ s.i++; s.ph='wait'; s.pt=0; } },
  score:s=>Math.round(s.total*1000)/1000, fmt:v=>tsec(v)+' total', live:s=>'Grab '+Math.min(s.ev.length,s.i+1)+'/'+s.ev.length,
  ai(s,k,r){ s._ai=s._ai||{}; const A=s._ai; const key=s.i+s.ph; if(A.key!==key){ A.key=key; A.rt=0.4-0.2*k+Math.abs(r.gauss())*0.06; A.trap=r()<(1-k)*0.25; }
    if(s.ph==='glow'){ const e=s.ev[s.i]; if(e.fake){ if(A.trap&&s.pt>0.2) return {press:true}; } else if(s.pt>=A.rt) return {press:true}; } return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#2a1a10','#0a0402']); const e=s.ev[Math.min(s.i,s.ev.length-1)];
    G.rr(c,400,330,160,150,8,'#6a5a4a','#2a1a0c',4); G.rr(c,380,316,200,24,6,'#8a7a6a','#2a1a0c',3);
    if(s.ph==='glow'){ const col=e.fake?'rgba(255,40,40,.6)':'rgba(255,220,60,.7)'; G.circle(c,480,270,120,col); }
    G.idol(c,480,318,2,t); if(s.ph==='glow'&&e.fake){ c.save(); c.globalCompositeOperation='source-atop'; c.restore(); G.txt(c,'TRAP!',480,150,44,'#ff4040'); }
    if(s.ph==='glow'&&!e.fake) G.txt(c,'GRAB IT!',480,150,48,'#ffcf33'); if(s.ph==='wait') G.txt(c,'Wait for it…',480,150,34,'#ccc'); if(s.ph==='msg') G.txt(c,s.msg,480,150,40,'#fff');
    CH.draw(c,240,480,120,look,t,{pose:s.ph==='glow'&&!e.fake?'jump':'idle'});
  }
});

// 26 MAZE ESCAPE ------------------------------------------------
const MC=15, MR=9, MS=48, MX=480-MC*MS/2, MY=300-MR*MS/2+10;
function genMaze(r){ const walls=[]; for(let i=0;i<MC*MR;i++) walls.push([1,1,1,1]); // N E S W
  const vis=new Array(MC*MR).fill(false), st=[0]; vis[0]=true;
  while(st.length){ const c=st[st.length-1], x=c%MC, y=(c/MC)|0; const nb=[]; if(y>0&&!vis[c-MC])nb.push([c-MC,0,2]); if(x<MC-1&&!vis[c+1])nb.push([c+1,1,3]); if(y<MR-1&&!vis[c+MC])nb.push([c+MC,2,0]); if(x>0&&!vis[c-1])nb.push([c-1,3,1]);
    if(!nb.length){ st.pop(); continue; } const [n,a,b]=r.pick(nb); walls[c][a]=0; walls[n][b]=0; vis[n]=true; st.push(n); }
  for(let i=0;i<10;i++){ const c=r.int(MC+1,MC*MR-MC-2); const d=r.int(1,2); const n=d===1?c+1:c+MC; if(d===1&&c%MC===MC-1) continue; walls[c][d]=0; walls[n][(d+2)%4]=0; }
  return walls; }
function mazeDist(w,from){ const D=new Array(MC*MR).fill(1e9); D[from]=0; const q=[from]; while(q.length){ const c=q.shift(); const nb=[[0,-MC],[1,1],[2,MC],[3,-1]]; for(const [d,o] of nb){ if(w[c][d]) continue; const n=c+o; if(D[n]>D[c]+1){D[n]=D[c]+1;q.push(n);} } } return D; }
G.addGame({ id:'maze', name:'Maze Escape', desc:'You\'re lost in the catacombs! Find your way from the entrance to the glowing exit as fast as you can.', controls:'Arrow keys / D-pad', touch:'dpad', dur:35, lower:true,
  init(r){ const w=genMaze(r); return {w,cell:0,from:0,mt:1,fin:false,ft:0,rep:0,toExit:mazeDist(w,MC*MR-1)}; },
  update(s,dt,inp){ if(s.fin){ s.done=true; return; } s.mt=Math.min(1,s.mt+dt/0.09); s.rep-=dt;
    let d=-1; if(inp.pu)d=0; else if(inp.pr)d=1; else if(inp.pd)d=2; else if(inp.pl)d=3;
    if(d<0&&s.rep<=0&&s.mt>=1){ if(inp.up)d=0; else if(inp.right)d=1; else if(inp.down)d=2; else if(inp.left)d=3; }
    if(d>=0&&s.mt>=1&&!s.w[s.cell][d]){ s.from=s.cell; s.cell+=[-MC,1,MC,-1][d]; s.mt=0; s.rep=0.1; s.face=d===3?-1:d===1?1:s.face; G.sfx.step(); if(s.cell===MC*MR-1){ s.fin=true; s.ft=s.t; G.sfx.fanfare(); } } },
  score:s=>s.fin?s.ft:35+s.toExit[s.cell]*0.5, fmt:v=>v<35?tsec(v):'Still lost', live:s=>s.fin?'ESCAPED!':'Find the exit!',
  ai(s,k,r){ s._ai=s._ai||{n:0}; const A=s._ai; if(s.t<A.n||s.mt<1) return {}; A.n=s.t+0.1+(1-k)*0.16+r()*0.04;
    const opts=[0,1,2,3].filter(d=>!s.w[s.cell][d]); let d=opts.reduce((b,d)=>s.toExit[s.cell+[-MC,1,MC,-1][d]]<s.toExit[s.cell+[-MC,1,MC,-1][b]]?d:b,opts[0]);
    if(r()<(1-k)*0.22) d=r.pick(opts); return {[DK['urdl'[d]]]:true}; },
  draw(c,s,look,t){ c.fillStyle='#120c06'; c.fillRect(0,0,W,H); G.rr(c,MX-10,MY-10,MC*MS+20,MR*MS+20,8,'#3a2a1a');
    c.fillStyle='#5a4430'; c.fillRect(MX,MY,MC*MS,MR*MS);
    const ex=MX+(MC-1)*MS+MS/2, ey=MY+(MR-1)*MS+MS/2; G.circle(c,ex,ey,22+Math.sin(t*5)*3,'rgba(255,220,80,.5)'); G.idol(c,ex,ey+14,0.5,t);
    c.strokeStyle='#d8b880'; c.lineWidth=5; c.lineCap='round'; c.beginPath();
    for(let i=0;i<MC*MR;i++){ const x=MX+(i%MC)*MS, y=MY+((i/MC)|0)*MS, w=s.w[i]; if(w[0]){c.moveTo(x,y);c.lineTo(x+MS,y);} if(w[3]){c.moveTo(x,y);c.lineTo(x,y+MS);} if(w[1]&&i%MC===MC-1){c.moveTo(x+MS,y);c.lineTo(x+MS,y+MS);} if(w[2]&&((i/MC)|0)===MR-1){c.moveTo(x,y+MS);c.lineTo(x+MS,y+MS);} }
    c.stroke(); c.lineCap='butt';
    const pos=i=>[MX+(i%MC)*MS+MS/2, MY+((i/MC)|0)*MS+MS/2]; const a=pos(s.from), b=pos(s.cell); const x=G.lerp(a[0],b[0],s.mt), y=G.lerp(a[1],b[1],s.mt);
    const gl=c.createRadialGradient(x,y,30,x,y,260); gl.addColorStop(0,'rgba(0,0,0,0)'); gl.addColorStop(1,'rgba(0,0,0,.72)'); c.fillStyle=gl; c.fillRect(0,0,W,H);
    CH.draw(c,x,y+18,40,look,t,{pose:s.mt<1?'run':'idle',dir:s.face||1});
  }
});

// 27 GREEDY URN -------------------------------------------------
G.addGame({ id:'urn', name:'Greedy Urn', desc:'HOLD to pour coins into the ancient urn, then let go to bank them. But every urn has a secret limit — overfill it and it SHATTERS! Watch for cracks…', controls:'HOLD Ⓐ to fill, release to bank', touch:'tap', dur:45,
  init:r=>({cap:[r.range(18,55),r.range(18,55),r.range(18,55)],k:0,coins:0,bank:0,ph:'ready',pt:0,res:[],held:false}),
  update(s,dt,inp){ if(s.k>=3){ s.done=true; return; } s.pt+=dt; const cap=s.cap[s.k];
    if(s.ph==='ready'){ if(s.pt>0.6&&inp.held){ s.ph='fill'; s.pt=0; } else if(s.pt>6){ s.ph='fill'; s.pt=0; } }
    else if(s.ph==='fill'){ if(inp.held||s.pt<0.05){ const rate=6+s.pt*5; s.coins+=rate*dt; if(Math.random()<rate*dt) G.sfx.tick(); if(s.coins>cap){ s.ph='broke'; s.pt=0; s.res.push(0); G.sfx.thud(); G.sfx.sad(); G.burst(480,330,30,'#c97a3a',300); } else if(s.pt>9){ release(); } }
      else release(); }
    else if((s.ph==='bank'||s.ph==='broke')&&s.pt>1.6){ s.k++; s.coins=0; s.ph='ready'; s.pt=0; }
    function release(){ const v=Math.floor(s.coins); s.bank+=v; s.res.push(v); s.ph='bank'; s.pt=0; G.sfx.coin(); } },
  score:s=>s.bank, fmt:v=>v+' coins', live:s=>'Urn '+Math.min(3,s.k+1)+'/3 · Banked '+s.bank,
  ai(s,k,r){ s._ai=s._ai||{}; const A=s._ai; if(s.ph==='ready') return {held:s.pt>0.7}; if(s.ph!=='fill') return {};
    if(A.k!==s.k){ A.k=s.k; A.f=G.clamp(0.66+0.26*k+r.gauss()*(0.04+0.12*(1-k)),0.4,1.2); }
    return {held: s.coins < s.cap[s.k]*A.f}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a2a1a','#120a04']); G.torch(c,180,260,t); G.torch(c,780,260,t); const cap=s.cap[Math.min(2,s.k)]; const f=s.coins/cap;
    c.save(); c.translate(480,330); const shake=f>0.85&&s.ph==='fill'?Math.sin(t*50)*3:0; c.translate(shake,0);
    if(s.ph!=='broke'){ c.fillStyle='#b8693a'; c.strokeStyle='#4a2410'; c.lineWidth=4; c.beginPath(); c.moveTo(-40,-120); c.quadraticCurveTo(-120,-40,-80,80); c.lineTo(80,80); c.quadraticCurveTo(120,-40,40,-120); c.closePath(); c.fill(); c.stroke(); G.rr(c,-50,-136,100,20,6,'#c97a4a','#4a2410',3);
      c.strokeStyle='#e8c070'; c.lineWidth=4; c.beginPath(); c.moveTo(-85,-10); c.lineTo(85,-10); c.stroke(); for(let i=-2;i<=2;i++) G.glyphIcon(c,'urdl'[(i+2)%4],i*30,20,26);
      c.strokeStyle='#1a0a00'; c.lineWidth=2.5;
      if(f>0.6){ c.beginPath(); c.moveTo(-30,-110); c.lineTo(-40,-80); c.lineTo(-30,-60); c.stroke(); }
      if(f>0.8){ c.beginPath(); c.moveTo(50,-90); c.lineTo(65,-50); c.lineTo(55,-20); c.lineTo(70,10); c.stroke(); }
      if(f>0.92){ c.beginPath(); c.moveTo(-70,20); c.lineTo(-50,40); c.lineTo(-60,70); c.moveTo(0,-120); c.lineTo(10,-90); c.stroke(); } }
    else { for(let i=0;i<6;i++){ c.save(); c.translate(Math.cos(i)*60*(1+s.pt),60+Math.sin(i*2)*20); c.rotate(i); c.fillStyle='#b8693a'; c.fillRect(-20,-10,40,20); c.restore(); } }
    c.restore();
    if(s.ph==='fill') for(let i=0;i<6;i++){ G.coinIcon(c,480+Math.sin(i*2+t*9)*8,80+((t*400+i*50)%110),9); }
    G.txt(c,s.ph==='broke'?'SHATTERED!':s.ph==='bank'?'+'+s.res[s.res.length-1]+' banked!':s.ph==='ready'?'HOLD to pour!':Math.floor(s.coins)+' coins',480,470,38,s.ph==='broke'?'#ff5a5a':'#ffcf33');
    CH.draw(c,250,500,100,look,t,{pose:s.ph==='broke'?'sad':s.ph==='bank'?'win':'idle'});
    for(let i=0;i<3;i++){ const v=s.res[i]; G.rr(c,700+i*76,70,64,40,10,v===undefined?'#3a2a1a':v?'#3bb273':'#a02020','#1a0a00',3); G.txt(c,v===undefined?'?':String(v),732+i*76,90,22); }
  }
});

// 28 PLATE PATH -------------------------------------------------
const PC=5, PR=6, PS=74, PX=480-PC*PS/2, PY=78;
G.addGame({ id:'plates', name:'Plate Path', desc:'Only some floor plates are safe! Memorize the glowing path, then walk it from memory. One wrong step and the floor crumbles!', controls:'Arrow keys / D-pad', touch:'dpad', dur:35, lower:true,
  init(r){ const path=[]; let x=r.int(0,PC-1); for(let y=PR-1;y>=0;y--){ path.push(y*PC+x); if(y>0&&r()<0.75){ const nx=G.clamp(x+(r()<0.5?-1:1)*r.int(1,2),0,PC-1); const st=nx>x?1:-1; while(x!==nx){ x+=st; path.push(y*PC+x); } } }
    return {path,set:new Set(path),start:path[0],pos:-1,ph:'show',pt:0,showT:3.0,fin:false,ft:0,falls:0,face:1,mv:1}; },
  update(s,dt,inp){ if(s.fin){ s.done=true; return; } s.pt+=dt; s.mv=Math.min(1,s.mv+dt/0.12);
    if(s.ph==='show'){ if(s.pt>s.showT){ s.ph='walk'; s.pt=0; } return; }
    if(s.ph==='fall'){ if(s.pt>0.9){ s.pos=-1; s.ph='show'; s.pt=0; s.showT=1.4; } return; }
    let d=inp.pu?0:inp.pr?1:inp.pd?2:inp.pl?3:-1; if(d<0||s.mv<1) return;
    let n; if(s.pos<0){ if(d!==0) return; n=s.start; } else { const x=s.pos%PC,y=(s.pos/PC)|0; if(d===0){ if(y===0){ s.fin=true; s.ft=s.t; G.sfx.fanfare(); return; } n=s.pos-PC; } else if(d===1){ if(x===PC-1) return; n=s.pos+1; } else if(d===3){ if(x===0) return; n=s.pos-1; } else { if(y===PR-1) return; n=s.pos+PC; } }
    s.prev=s.pos; s.pos=n; s.mv=0; if(d===1)s.face=1; if(d===3)s.face=-1;
    if(s.set.has(n)) G.sfx.step(); else { s.ph='fall'; s.pt=0; s.falls++; s.bad=n; G.sfx.thud(); } },
  score:s=>s.fin?s.ft:35+(s.pos<0?PR:(s.pos/PC|0)+1)*2, fmt:v=>v<35?tsec(v):'Didn\'t cross', live:s=>'Falls: '+s.falls,
  ai(s,k,r){ if(s.ph!=='walk'||s.mv<1) return {}; s._ai=s._ai||{n:0}; const A=s._ai; if(s.t<A.n) return {}; A.n=s.t+0.22-0.12*k+r()*0.08;
    if(s.pos<0) return {pu:true}; const i=s.path.indexOf(s.pos); let d;
    if(i===s.path.length-1) d=0; else { const nx=s.path[i+1]; d=nx===s.pos-PC?0:nx===s.pos+1?1:3; }
    if(r()<(0.02+(1-k)*0.12)/(1+s.falls)){ const alt=[0,1,3].filter(x=>x!==d); d=r.pick(alt); }
    return {[DK['urdl'[d]]]:true}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#20283a','#080a12']); const pos=i=>[PX+(i%PC)*PS+PS/2, PY+((i/PC)|0)*PS+PS/2];
    G.rr(c,PX-14,PY-40,PC*PS+28,30,8,'#ffcf33','#8a5a00',3); G.txt(c,'EXIT ▲',480,PY-25,18,'#5a3a00',undefined,{outline:false});
    for(let i=0;i<PC*PR;i++){ const [x,y]=pos(i); let col='#7a7a8a'; if(s.ph==='show'){ const k=s.path.indexOf(i); if(k>=0&&s.pt>k*(s.showT*0.55/s.path.length)) col='#3bd1ff'; }
      if(s.ph==='fall'&&i===s.bad){ c.fillStyle='#000'; c.fillRect(x-PS/2+4,y-PS/2+4,PS-8,PS-8); continue; }
      G.rr(c,x-PS/2+4,y-PS/2+4,PS-8,PS-8,8,col,'#2a2a3a',3); G.glyphIcon(c,'urdl'[i%4],x,y,30); }
    G.rr(c,PX,PY+PR*PS+6,PC*PS,40,6,'#5a4a3a','#2a1a0c',3);
    let p; if(s.pos<0) p=[PX+((s.start%PC)+0.5)*PS,PY+PR*PS+30]; else { const a=s.prev===undefined||s.prev<0?[PX+((s.start%PC)+0.5)*PS,PY+PR*PS+30]:pos(s.prev), b=pos(s.pos); p=[G.lerp(a[0],b[0],s.mv),G.lerp(a[1],b[1],s.mv)]; }
    if(s.ph==='fall') { c.save(); c.globalAlpha=1-s.pt; CH.draw(c,p[0],p[1]+20+s.pt*60,50*(1-s.pt*0.6),look,t,{pose:'sad'}); c.restore(); }
    else CH.draw(c,p[0],p[1]+22,54,look,t,{pose:s.mv<1?'run':'idle',dir:s.face});
    G.txt(c,s.ph==='show'?'MEMORIZE!':s.ph==='fall'?'CRUMBLE!':'GO!',840,270,36,s.ph==='fall'?'#ff5a5a':'#fff6a0');
  }
});

// 29 GLYPH COMBO ------------------------------------------------
G.addGame({ id:'combo', name:'Glyph Combo', desc:'Enter the arrow combos as fast as you can to unlock the vault doors! Longer combos are worth more. A mistake resets the current combo.', controls:'Arrow keys / D-pad', touch:'dpad', dur:15,
  init:r=>({seqs:Array.from({length:40},(_,i)=>Array.from({length:Math.min(8,4+Math.floor(i/2))},()=>r.pick(['u','r','d','l']))),k:0,i:0,pts:0,stun:0,flash:0}),
  update(s,dt,inp){ s.stun-=dt; s.flash-=dt; if(s.stun>0) return; const d=inp.pu?'u':inp.pr?'r':inp.pd?'d':inp.pl?'l':null; if(!d) return; const q=s.seqs[s.k];
    if(d===q[s.i]){ s.i++; G.sfx.blip(); if(s.i>=q.length){ s.pts+=q.length; s.k++; s.i=0; s.flash=0.3; G.sfx.good(); } } else { s.i=0; s.stun=0.35; G.sfx.bad(); } },
  score:s=>s.pts, live:s=>'Points: '+s.pts,
  ai(s,k,r){ if(s.stun>0) return {}; s._ai=s._ai||{n:0}; const A=s._ai; if(s.t<A.n) return {}; A.n=s.t+0.27-0.15*k+Math.abs(r.gauss())*0.05; const q=s.seqs[s.k]; let d=q[s.i]; if(r()<0.02+(1-k)*0.06) d=r.pick(['u','r','d','l']); return {[DK[d]]:true}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#2a1a3a','#0a0612']); const q=s.seqs[s.k];
    const dw=Math.min(100,760/q.length); q.forEach((d,i)=>{ const x=480+(i-(q.length-1)/2)*dw, y=250; const done=i<s.i; G.rr(c,x-dw/2+6,y-40,dw-12,80,12,done?'#3bd16f':i===s.i?'#ffb627':'#5a4a6a','#1a0a20',3); G.txt(c,{u:'▲',r:'▶',d:'▼',l:'◀'}[d],x,y,36,'#fff'); });
    const nx=s.seqs[s.k+1]; G.txt(c,'Next: '+nx.map(d=>({u:'▲',r:'▶',d:'▼',l:'◀'}[d])).join(' '),480,350,22,'rgba(255,255,255,.5)');
    if(s.stun>0) G.txt(c,'RESET!',480,150,40,'#ff5a5a'); if(s.flash>0) G.txt(c,'UNLOCKED +'+s.seqs[s.k-1].length,480,150,40,'#ffcf33');
    G.rr(c,330,400,300,110,10,'#5a4a3a','#2a1a0c',4); for(let i=0;i<Math.min(10,s.k);i++) G.circle(c,360+i*27,455,10,'#ffcf33','#8a5a00',2);
    CH.draw(c,120,500,100,look,t,{pose:s.flash>0?'win':'idle'});
  }
});

// 30 ROLLING BALL -----------------------------------------------
const RB={x0:60,y0:80,x1:900,y1:510};
G.addGame({ id:'ball', name:'Rolling Ball', desc:'Ride the rolling stone ball around the trap room! Steer to collect gems but don\'t roll into the pits. The ball has momentum — plan ahead!', controls:'Arrow keys / D-pad', touch:'dpad', dur:18,
  init(r){ const pits=[]; while(pits.length<6){ const p={x:r.range(140,820),y:r.range(150,450),r:r.range(26,38)}; if(G.dist(p.x,p.y,480,295)>110&&pits.every(q=>G.dist(q.x,q.y,p.x,p.y)>110)) pits.push(p); }
    const gems=[]; while(gems.length<60){ const g={x:r.range(100,860),y:r.range(120,480)}; if(pits.every(p=>G.dist(p.x,p.y,g.x,g.y)>p.r+30)) gems.push(g); }
    return {x:480,y:295,vx:0,vy:0,pits,gems,gi:0,act:[0,1,2],pts:0,stun:0,falls:0}; },
  update(s,dt,inp){ s.stun-=dt; if(s.stun>0) return; const ax=((inp.right?1:0)-(inp.left?1:0))*700, ay=((inp.down?1:0)-(inp.up?1:0))*700;
    s.vx+=ax*dt; s.vy+=ay*dt; s.vx*=1-0.9*dt; s.vy*=1-0.9*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
    if(s.x<RB.x0+20){s.x=RB.x0+20;s.vx=Math.abs(s.vx)*0.6;} if(s.x>RB.x1-20){s.x=RB.x1-20;s.vx=-Math.abs(s.vx)*0.6;} if(s.y<RB.y0+20){s.y=RB.y0+20;s.vy=Math.abs(s.vy)*0.6;} if(s.y>RB.y1-20){s.y=RB.y1-20;s.vy=-Math.abs(s.vy)*0.6;}
    for(let j=0;j<s.act.length;j++){ const g=s.gems[s.act[j]]; if(G.dist(g.x,g.y,s.x,s.y)<32){ s.pts++; G.sfx.coin(); s.act[j]=(3+s.gi++)%60; } }
    for(const p of s.pits) if(G.dist(p.x,p.y,s.x,s.y)<p.r-4){ s.stun=1; s.falls++; s.x=480; s.y=295; s.vx=s.vy=0; G.sfx.lose(); } },
  score:s=>s.pts, live:s=>'Gems: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{n:0,o:{}}; const A=s._ai; if(s.t<A.n) return A.o; A.n=s.t+0.06+(1-k)*0.12;
    let tg=null,bd=1e9; for(const i of s.act){ const g=s.gems[i]; const d=G.dist(g.x,g.y,s.x,s.y); if(d<bd){bd=d;tg=g;} }
    let dx=tg.x-s.x, dy=tg.y-s.y; const dd=Math.hypot(dx,dy)||1; const sp=180+180*k; let wx=dx/dd*sp, wy=dy/dd*sp;
    for(const p of s.pits){ const px=s.x-p.x, py=s.y-p.y, d=Math.hypot(px,py); if(d<p.r+90){ const f=(p.r+90-d)/(p.r+90)*400*(0.5+0.8*k); wx+=px/d*f; wy+=py/d*f; } }
    const ex=wx-s.vx, ey=wy-s.vy, th=40+(1-k)*60; A.o={left:ex<-th,right:ex>th,up:ey<-th,down:ey>th}; return A.o; },
  draw(c,s,look,t){ c.fillStyle='#1a120a'; c.fillRect(0,0,W,H); G.rr(c,RB.x0,RB.y0,RB.x1-RB.x0,RB.y1-RB.y0,16,'#7a6a52','#3a2a1a',8);
    c.strokeStyle='rgba(0,0,0,.15)'; c.lineWidth=2; for(let x=RB.x0;x<RB.x1;x+=60){ c.beginPath(); c.moveTo(x,RB.y0); c.lineTo(x,RB.y1); c.stroke(); } for(let y=RB.y0;y<RB.y1;y+=60){ c.beginPath(); c.moveTo(RB.x0,y); c.lineTo(RB.x1,y); c.stroke(); }
    for(const p of s.pits){ const g=c.createRadialGradient(p.x,p.y,2,p.x,p.y,p.r); g.addColorStop(0,'#000'); g.addColorStop(0.8,'#100800'); g.addColorStop(1,'#3a2a1a'); c.fillStyle=g; c.beginPath(); c.arc(p.x,p.y,p.r,0,7); c.fill(); }
    for(const i of s.act){ const g=s.gems[i]; G.gem(c,g.x,g.y+Math.sin(t*4+i)*3,14,['#ff5fa2','#3bd1ff','#3bd16f'][i%3]); }
    if(s.stun<=0){ c.save(); c.translate(s.x,s.y); G.circle(c,0,0,24,'#9a8a7a','#4a3a2a',3); c.rotate((s.x+s.y)/24); c.strokeStyle='#5a4a3a'; c.lineWidth=3; c.beginPath(); c.moveTo(-16,0); c.lineTo(16,0); c.moveTo(0,-16); c.lineTo(0,16); c.stroke(); c.restore(); CH.draw(c,s.x,s.y-18,46,look,t,{pose:'run',dir:s.vx<0?-1:1}); }
    else G.txt(c,'FELL IN!',480,295,44,'#ff5a5a');
  }
});
})();
