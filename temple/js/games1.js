// Temple of Trials — minigames 1-10
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
G.GAMES = [];
G.addGame = def => { def.lower=!!def.lower; def.fmt=def.fmt||(v=>Math.round(v)+' pts'); G.GAMES.push(def); };
const tsec = v=>v.toFixed(2)+'s';
// shared helpers -------------------------------------------------
// Grid cursor: arrows move a cell, Ⓐ picks; mouse/tap picks directly. Returns index picked or -1.
G.gridPick = function(s,inp,cells,cols){
  if(s.gc===undefined) s.gc=0;
  const n=cells.length;
  if(inp.pl) s.gc=(s.gc-1+n)%n; if(inp.pr) s.gc=(s.gc+1)%n;
  if(inp.pu) s.gc=(s.gc-cols+n)%n; if(inp.pd) s.gc=(s.gc+cols)%n;
  if(inp.click){ for(let i=0;i<n;i++){const c=cells[i]; if(Math.abs(inp.x-c.x)<c.r&&Math.abs(inp.y-c.y)<c.r){ s.gc=i; return i; }} return -1; }
  if(inp.keyA) return s.gc;
  return -1;
};
G.drawGridCursor=function(c,s,cells,t){ if(!G.touch&&cells[s.gc||0]){const k=cells[s.gc||0], r=k.r+6+Math.sin(t*8)*3; c.strokeStyle='#fff6a0'; c.lineWidth=4; c.setLineDash([12,8]); c.strokeRect(k.x-r,k.y-r,r*2,r*2); c.setLineDash([]);} };
// Free crosshair aim: mouse/touch or arrows. Returns {fire,x,y}
G.aim = function(s,inp,dt){
  if(s.cx===undefined){s.cx=W/2;s.cy=H/2;}
  if(inp.moved||inp.click){ s.cx=inp.x; s.cy=inp.y; }
  const sp=520*dt; if(inp.left)s.cx-=sp; if(inp.right)s.cx+=sp; if(inp.up)s.cy-=sp; if(inp.down)s.cy+=sp;
  s.cx=G.clamp(s.cx,10,W-10); s.cy=G.clamp(s.cy,60,H-10);
  return {fire: inp.click||inp.keyA, x:s.cx, y:s.cy};
};
G.drawCross=function(c,x,y,col='#fff'){ c.strokeStyle=col; c.lineWidth=3; c.beginPath(); c.arc(x,y,16,0,7); c.moveTo(x-26,y); c.lineTo(x-8,y); c.moveTo(x+8,y); c.lineTo(x+26,y); c.moveTo(x,y-26); c.lineTo(x,y-8); c.moveTo(x,y+8); c.lineTo(x,y+26); c.stroke(); G.circle(c,x,y,2.5,col); };
G.floor=function(c,y,col1='#6b4a2b',col2='#4a321c'){ c.fillStyle=col1; c.fillRect(0,y,W,H-y); c.fillStyle=col2; for(let x=0;x<W;x+=60) c.fillRect(x,y,3,H-y); c.fillRect(0,y,W,5); };
G.lagAI = (s,skill,r,base,spread)=>{ s._ai=s._ai||{}; return base*(1-skill*0.7)+Math.abs(r.gauss())*spread; };

// 1 BOULDER DASH ------------------------------------------------
G.addGame({ id:'boulder', name:'Boulder Dash', desc:'A giant boulder is rolling your way! Mash to sprint 100m to the exit before it flattens you.', controls:'Mash Ⓐ / Tap', touch:'tap', dur:18, lower:true,
  init:r=>({d:0,v:0,t:0,b:-12,caught:false,fin:false,time:0,pillars:Array.from({length:30},(_,i)=>i*9+r.range(0,5))}),
  update(s,dt,inp){
    if(s.fin||s.caught) return;
    if(inp.press){ s.v=Math.min(s.v+1.6,14); if(Math.random()<0.5)G.sfx.step(); }
    s.v-=s.v*1.5*dt; s.d+=s.v*dt; s.b+=6.2*dt;
    if(s.d>=100){ s.fin=true; s.time=s.t; s.done=true; G.sfx.fanfare&&G.sfx.good(); }
    else if(s.b>=s.d-0.6){ s.caught=true; s.done=true; G.sfx.thud(); }
  },
  score:s=> s.fin? s.time : 100+(100-s.d),
  fmt:v=> v<100? tsec(v) : 'Flattened at '+Math.round(200-v)+'m',
  live:s=>Math.floor(Math.min(100,s.d))+' / 100 m',
  ai(s,k,r){ s._ai=s._ai||{n:0}; const rate=4.8+k*6.5; if(s.t>=s._ai.n){ s._ai.n=s.t+1/(rate*(0.75+r()*0.5)); return {press:true}; } return {}; },
  draw(c,s,look,t){
    G.stoneBg(c,t); const cam=s.d, px=560, sc=40;
    // pillars
    for(const p of s.pillars){ const x=px+(p-cam)*sc*0.6; if(x<-80||x>W+80) continue; G.rr(c,x-26,90,52,330,6,'#5a4030','#2a1a0c',3); c.fillStyle='#7a5a40'; c.fillRect(x-32,84,64,14); c.fillRect(x-32,410,64,14); }
    for(let i=0;i<12;i++){ const x=((i*130-cam*sc*0.6)%1560+1560)%1560-100; G.torch(c,x,170,t,0.8); }
    G.floor(c,430);
    for(let m=0;m<=100;m+=10){ const x=px+(m-cam)*sc; if(x>-50&&x<W+50){ c.fillStyle='rgba(255,220,150,.35)'; c.fillRect(x-1,430,3,20); G.txt(c,m+'m',x,465,16,'#ffe7b0'); } }
    // exit gate
    const gx=px+(100-cam)*sc; if(gx<W+120){ G.rr(c,gx,240,120,190,10,'#2a1a0c','#ffcf33',5); c.fillStyle='rgba(255,230,140,.5)'; c.fillRect(gx+10,250,100,180); G.txt(c,'EXIT',gx+60,225,28,'#ffcf33'); }
    // runner
    CH.draw(c,px,432,92,look,t,{pose:s.fin?'win':s.caught?'sad':(s.v>0.5?'run':'idle')});
    // boulder
    const bx=px+(s.b-cam)*sc-70; c.save(); c.translate(bx,362); c.rotate(s.b*1.6);
    G.circle(c,0,0,70,'#7d6b5d','#3a2e25',5); c.strokeStyle='#4f4238'; c.lineWidth=4; c.beginPath(); c.moveTo(-50,-10); c.lineTo(20,-30); c.moveTo(-20,30); c.lineTo(40,20); c.moveTo(0,-60); c.lineTo(-10,-20); c.stroke(); c.restore();
    if(s.b>-4) { c.fillStyle='rgba(120,100,80,.4)'; for(let i=0;i<5;i++) c.fillRect(bx-90-i*18+Math.random()*10,400+Math.random()*25,10,10); }
    // speed bar
    G.rr(c,330,490,300,22,10,'#2a1a0c'); G.rr(c,333,493,294*Math.min(1,s.v/12),16,8,s.v>8?'#3bd16f':'#ffb627');
    G.txt(c,'SPEED',300,501,18,'#ffe7b0','right');
    const gap=s.d-s.b; G.txt(c,'Boulder: '+Math.max(0,gap).toFixed(1)+'m behind',W/2,80,22,gap<4?'#ff5a5a':'#fff');
  }
});

// 2 IDOL SWAP --------------------------------------------------
G.addGame({ id:'idolswap', name:'Idol Swap', desc:'Swap the golden idol for a sandbag of the exact same weight! Stop the swinging needle in the gold zone. 5 swaps, each faster.', controls:'Press Ⓐ to stop', touch:'tap', dur:30,
  init:r=>({round:0,ph:r.range(0,6),res:[],zones:[0,1,2,3,4].map(i=>({c:r.range(-0.55,0.55),w:0.32-i*0.04})),wait:0,total:0,msg:''}),
  update(s,dt,inp){
    if(s.round>=5){ s.done=true; return; }
    if(s.wait>0){ s.wait-=dt; if(s.wait<=0){ s.round++; s.rt=0; } return; }
    s.rt=(s.rt||0)+dt; s.ph+=dt*(2.2+s.round*0.6);
    const p=Math.sin(s.ph), z=s.zones[s.round];
    if(inp.press||s.rt>5){
      const off=Math.abs(p-z.c); let acc = Math.max(0,Math.round(100*(1-off/(z.w*1.6))));
      if(off<z.w*0.18) acc=100; if(s.rt>5) acc=0;
      s.total+=acc; s.res.push(acc); s.wait=0.9; s.last=p;
      s.msg = acc>=95?'PERFECT!':acc>=70?'Great!':acc>=40?'Close…':'TRAP SPRUNG!';
      (acc>=95?G.sfx.perfect:acc>=40?G.sfx.good:G.sfx.hit)();
    }
  },
  score:s=>s.total, live:s=>'Swap '+Math.min(5,s.round+1)+'/5 · '+s.total+' pts',
  ai(s,k,r){ if(s.wait>0||s.round>=5) return {}; s._ai=s._ai||{}; const A=s._ai; const z=s.zones[s.round];
    if(A.r!==s.round){ A.r=s.round; A.c=z.c+r.gauss()*z.w*(0.1+(1-k)*0.9); A.skip=r.int(0,2); }
    const w=(2.2+s.round*0.6)/30, p=Math.sin(s.ph), pn=Math.sin(s.ph+w), pnn=Math.sin(s.ph+2*w); const e=Math.abs(pn-A.c);
    if(e<z.w*0.6 && e<=Math.abs(pnn-A.c) && e<=Math.abs(p-A.c)){ if(A.skip>0){ A.skip--; return {}; } return {press:true}; } return {}; },
  draw(c,s,look,t){
    G.stoneBg(c,t,['#4a3422','#20140a']); G.torch(c,120,250,t); G.torch(c,840,250,t);
    // pedestal
    G.rr(c,400,270,160,30,6,'#8c6c4c','#3a2412',3); G.rr(c,420,300,120,140,4,'#7a5a3a','#3a2412',3);
    const r=Math.min(s.round,4), sw = s.wait>0 && s.res[s.res.length-1]>=40;
    if(sw){ c.fillStyle='#c9a26b'; G.rr(c,452,228,56,44,14,'#c9a26b','#6a4a2a',3); G.txt(c,'SAND',480,250,13,'#5a3a1a',undefined,{outline:false}); }
    else G.idol(c,480,272,1.3,t);
    CH.draw(c,280,440,110,look,t,{pose:s.wait>0?(sw?'win':'sad'):'idle'});
    G.floor(c,440);
    // meter
    const mx=180,mw=600,my=470; G.rr(c,mx-6,my-6,mw+12,40,14,'#2a1a0c');
    const z=s.zones[r]; const zx=mx+(z.c+1)/2*mw, zw=z.w*mw/2;
    G.rr(c,mx,my,mw,28,10,'#5a2a1a'); G.rr(c,zx-zw,my,zw*2,28,6,'#ffcf33'); G.rr(c,zx-zw*0.18,my,zw*0.36,28,3,'#fff6c0');
    const p = s.wait>0? s.last : Math.sin(s.ph); const nx=mx+(p+1)/2*mw;
    c.fillStyle='#fff'; c.beginPath(); c.moveTo(nx,my+34); c.lineTo(nx-10,my+50); c.lineTo(nx+10,my+50); c.fill(); c.fillRect(nx-2,my-8,4,42);
    for(let i=0;i<5;i++){ const v=s.res[i]; G.circle(c,400+i*40,110,14,v===undefined?'#3a2a1a':v>=95?'#ffcf33':v>=40?'#3bb273':'#e63946','#1a0f06',3); }
    if(s.wait>0) G.txt(c,s.msg,W/2,190,44,'#fff6a0');
  }
});

// 3 DART TRAP DODGE --------------------------------------------
G.addGame({ id:'darts', name:'Dart Trap Dodge', desc:'The ceiling is shooting poison darts! Dodge left and right to survive. Points for every second plus a bonus for lives left.', controls:'◀ ▶ to move', touch:'lr', dur:20,
  init(r){ const darts=[]; let tt=0.8; while(tt<20){ const n=1+(tt>5&&r()<0.4?1:0)+(tt>12&&r()<0.4?1:0); for(let i=0;i<n;i++) darts.push({t0:tt,x:r.range(60,900),sp:r.range(360,460)+tt*16}); tt+=Math.max(0.1,0.36-tt*0.016)*r.range(0.7,1.3); }
    return {px:480,lives:3,inv:0,darts,alive:0}; },
  update(s,dt,inp){
    if(s.lives<=0){ s.done=true; return; }
    const v=(inp.right?1:0)-(inp.left?1:0); s.px=G.clamp(s.px+v*430*dt,40,920); s.mv=v;
    s.inv-=dt; s.alive=s.t;
    for(const d of s.darts){ if(d.hit) continue; const y=(s.t-d.t0)*d.sp-40; if(y>405&&y<480&&Math.abs(d.x-s.px)<27&&s.inv<=0){ d.hit=true; s.lives--; s.inv=1; G.sfx.hit(); G.burst&&G.burst(s.px,430,12,'#7bd16f'); } }
    if(s.t>=20) s.done=true;
  },
  score:s=>Math.round(Math.min(20,s.alive)*10+s.lives*25), live:s=>'❤'.repeat(Math.max(0,s.lives))+'  '+Math.floor(s.alive)+'s',
  ai(s,k,r){ s._ai=s._ai||{n:0,tx:480}; const A=s._ai;
    if(s.t>=A.n){ A.n=s.t+0.3-0.22*k+r()*0.08; const hz=0.25+0.55*k; let best=s.px,bc=1e9;
      for(let dx=-300;dx<=300;dx+=25){ const x=s.px+dx; if(x<40||x>920) continue; let cost=Math.abs(dx)*0.01;
        for(const d of s.darts){ if(d.hit) continue; const arr=d.t0+(440)/d.sp, dtA=arr-s.t; if(dtA<-0.1||dtA>hz) continue; const need=Math.abs(dx)/430; const near=Math.abs(d.x-x);
          if(near<50) cost+=100*(1+(hz-dtA)); const pathHit=Math.min(s.px,x)-30<d.x&&d.x<Math.max(s.px,x)+30&&need>dtA; if(pathHit) cost+=40; }
        if(cost<bc){bc=cost;best=x;} }
      A.tx=best; }
    return {left:A.tx<s.px-8,right:A.tx>s.px+8}; },
  draw(c,s,look,t){
    G.stoneBg(c,t,['#2e3a2a','#121a10']);
    c.fillStyle='#1a120a'; c.fillRect(0,50,W,24); for(let x=20;x<W;x+=46){ c.fillStyle='#000'; c.fillRect(x,64,24,10); }
    G.floor(c,470,'#4a5a3a','#2a3a20');
    for(const d of s.darts){ if(d.hit) continue; const y=(s.t-d.t0)*d.sp-40; if(y<20||y>500) continue;
      if(y<80){ c.fillStyle='rgba(255,60,60,.5)'; c.fillRect(d.x-12,74,24,6); }
      c.save(); c.translate(d.x,y); c.fillStyle='#ddd'; c.fillRect(-2,-34,4,34); c.fillStyle='#7bd16f'; c.beginPath(); c.moveTo(0,10); c.lineTo(-6,-2); c.lineTo(6,-2); c.fill(); c.fillStyle='#e63946'; c.fillRect(-6,-40,12,8); c.restore();
      c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(d.x,472,10*Math.min(1,y/400),4,0,0,7); c.fill(); }
    if(!(s.inv>0&&Math.floor(s.t*12)%2)) CH.draw(c,s.px,472,86,look,t,{pose:s.mv?'run':'idle',dir:s.mv<0?-1:1});
  }
});

// 4 TORCH LIGHTER -----------------------------------------------
G.addGame({ id:'torches', name:'Torch Lighter', desc:'Torches keep blowing out! Relight them before they go cold — but never touch the cursed BLUE flames (-2).', controls:'Click/Tap torches · or arrows + Ⓐ', touch:'point', dur:15,
  init(r){ const ev=[]; let tt=0.5; while(tt<15){ ev.push({t:tt,i:r.int(0,11),blue:r()<0.18,life:r.range(1.3,2.0)-tt*0.03}); tt+=r.range(0.35,0.75)-tt*0.012; }
    const cells=[]; for(let y=0;y<3;y++)for(let x=0;x<4;x++) cells.push({x:210+x*180,y:190+y*120,r:48}); return {ev,cells,pts:0,lit:{}}; },
  update(s,dt,inp){
    const pick=G.gridPick(s,inp,s.cells,4); if(pick<0) return;
    const act=s.ev.find(e=>!e.used&&e.i===pick&&s.t>=e.t&&s.t<e.t+e.life);
    if(act){ act.used=true; if(act.blue){ s.pts-=2; G.sfx.bad(); G.floatText('-2',s.cells[pick].x,s.cells[pick].y-40,'#6ab8ff'); } else { s.pts++; s.lit[pick]=s.t; G.sfx.coin(); G.burst(s.cells[pick].x,s.cells[pick].y-30,14,'#ffb627'); } }
  },
  score:s=>s.pts, live:s=>'Lit: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{}; const A=s._ai; if(A.cd>s.t) return {};
    const act=s.ev.filter(e=>!e.used&&s.t>=e.t&&s.t<e.t+e.life);
    for(const e of act){ if(!e.react) e.react=0.5-0.32*k+Math.abs(r.gauss())*0.12; if(s.t-e.t>=e.react){ if(e.blue){ if(e.aiBlue===undefined) e.aiBlue=r()<(1-k)*0.3; if(!e.aiBlue) continue; } A.cd=s.t+0.12; const c=s.cells[e.i]; return {click:true,x:c.x,y:c.y}; } }
    return {}; },
  draw(c,s,look,t){
    G.stoneBg(c,t,['#3a2a3a','#140c14']);
    s.cells.forEach((cl,i)=>{ G.rr(c,cl.x-50,cl.y-60,100,110,14,'rgba(0,0,0,.25)');
      const act=s.ev.find(e=>!e.used&&e.i===i&&s.t>=e.t&&s.t<e.t+e.life);
      if(act){ const f=1-(s.t-act.t)/act.life; if(act.blue){ c.save(); c.filter='hue-rotate(190deg) saturate(2)'; G.torch(c,cl.x,cl.y+20,t,1.1); c.restore(); }
        else { c.fillStyle='#5a3a1e'; c.fillRect(cl.x-5,cl.y+8,10,36); G.rr(c,cl.x-11,cl.y+2,22,9,3,'#8a6a3a'); c.fillStyle='rgba(200,200,200,'+(0.4+0.3*Math.sin(t*10))+')'; c.beginPath(); c.arc(cl.x+Math.sin(t*3)*4,cl.y-14-((t*30)%20),6,0,7); c.fill(); G.txt(c,'!',cl.x,cl.y-36,36,'#ffcf33'); }
        G.rr(c,cl.x-36,cl.y+48,72,7,3,'#2a1a0c'); G.rr(c,cl.x-36,cl.y+48,72*f,7,3,act.blue?'#6ab8ff':'#ffb627'); }
      else if(s.lit[i]!==undefined && s.t-s.lit[i]<1.2) G.torch(c,cl.x,cl.y+20,t,1.1);
      else { c.fillStyle='#3a2a1a'; c.fillRect(cl.x-5,cl.y+8,10,36); G.rr(c,cl.x-11,cl.y+2,22,9,3,'#5a4a3a'); } });
    G.drawGridCursor(c,s,s.cells,t);
    CH.draw(c,90,520,90,look,t,{pose:'idle'});
  }
});

// 5 ROPE SWING --------------------------------------------------
const RS={px:250,py:60,L:230,A:1.05,w:2.7,g:900,ground:430,edge:480};
function rsLand(th,om){ const x=RS.px+RS.L*Math.sin(th), y=RS.py+RS.L*Math.cos(th); const vx=RS.L*om*Math.cos(th), vy=-RS.L*om*Math.sin(th);
  const a=0.5*RS.g, b=vy, cc=y-(RS.ground-40); const tt=(-b+Math.sqrt(b*b-4*a*cc))/(2*a); return x+vx*tt; }
G.addGame({ id:'rope', name:'Rope Swing', desc:'Swing across the bottomless pit! Let go at the perfect moment to fly as far as you can. Best of 3 jumps.', controls:'Press Ⓐ to let go', touch:'tap', dur:30,
  init:r=>({att:0,best:0,ph:'swing',st:0,res:[],off:r.range(0,1)}),
  update(s,dt,inp){
    if(s.att>=3){ s.done=true; return; }
    s.st+=dt;
    if(s.ph==='swing'){ const th=RS.A*Math.sin(RS.w*s.st+s.off*0), om=RS.A*RS.w*Math.cos(RS.w*s.st);
      s.th=th; if(inp.press||s.st>5){ s.x=RS.px+RS.L*Math.sin(th); s.y=RS.py+RS.L*Math.cos(th); s.vx=RS.L*om*Math.cos(th); s.vy=-RS.L*om*Math.sin(th); s.ph='fly'; G.sfx.jump(); if(s.st>5){s.vx=0;s.vy=0;} } }
    else if(s.ph==='fly'){ s.vy+=RS.g*dt; s.x+=s.vx*dt; s.y+=s.vy*dt;
      if(s.y>=RS.ground-40 && s.x>=RS.edge){ s.y=RS.ground; s.ph='land'; s.st=0; const d=(s.x-RS.edge)/20; s.res.push(d); s.best=Math.max(s.best,d); G.sfx.thud(); }
      else if(s.y>H+60 || (s.x<RS.edge && s.y>RS.ground)){ if(s.y>H+60){ s.ph='land'; s.st=0; s.res.push(0); G.sfx.lose(); } } }
    else if(s.ph==='land'){ if(s.st>1.1){ s.att++; s.ph='swing'; s.st=0; } }
  },
  score:s=>Math.round(s.best*10)/10, fmt:v=>v.toFixed(1)+' m', live:s=>'Jump '+Math.min(3,s.att+1)+'/3 · Best '+s.best.toFixed(1)+'m',
  ai(s,k,r){ s._ai=s._ai||{}; const A=s._ai; if(s.ph!=='swing') { A.tr=null; return {}; }
    if(A.tr==null){ let bt=0,bd=-1; for(let tt=0;tt<2*Math.PI/RS.w;tt+=0.005){ const th=RS.A*Math.sin(RS.w*tt), om=RS.A*RS.w*Math.cos(RS.w*tt); const d=rsLand(th,om); if(d>bd){bd=d;bt=tt;} }
      A.tr = bt + (r()<0.5?0:2*Math.PI/RS.w) + r.gauss()*(0.015+0.22*(1-k)); }
    if(s.st>=A.tr) return {press:true}; return {}; },
  draw(c,s,look,t){
    const camX = s.ph==='fly'||s.ph==='land' ? G.clamp((s.x||0)-560,0,2000) : 0;
    const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#2b4a3a'); g.addColorStop(1,'#0c1a12'); c.fillStyle=g; c.fillRect(0,0,W,H);
    c.save(); c.translate(-camX,0);
    for(let i=0;i<14;i++){ c.fillStyle='rgba(30,70,40,.6)'; c.fillRect(i*180-40,0,30,H); }
    c.fillStyle='#5a3a24'; c.fillRect(0,RS.ground-40+40,140,200); G.rr(c,-10,RS.ground,150,20,4,'#7a5a3a');
    c.fillStyle='#000'; c.fillRect(140,RS.ground+10,RS.edge-140,200);
    c.fillStyle='#6b4a2b'; c.fillRect(RS.edge,RS.ground,3000,200); c.fillStyle='#8a6a40'; c.fillRect(RS.edge,RS.ground,3000,8);
    for(let m=0;m<=60;m+=5){ const x=RS.edge+m*20; c.fillStyle='#ffe7b0'; c.fillRect(x-1,RS.ground,3,14); if(m%10===0) G.txt(c,m+'m',x,RS.ground+30,16,'#ffe7b0'); }
    if(s.best>0){ const bx=RS.edge+s.best*20; c.fillStyle='#ffcf33'; c.fillRect(bx-2,RS.ground-60,4,60); c.beginPath(); c.moveTo(bx+2,RS.ground-60); c.lineTo(bx+30,RS.ground-50); c.lineTo(bx+2,RS.ground-40); c.fill(); }
    c.fillStyle='#4a3020'; c.fillRect(RS.px-200,40,400,22);
    let hx,hy; if(s.ph==='swing'){ hx=RS.px+RS.L*Math.sin(s.th||0); hy=RS.py+RS.L*Math.cos(s.th||0); } else { const th=RS.A*Math.sin(RS.w*(s.st+1)); hx=RS.px+RS.L*Math.sin(th); hy=RS.py+RS.L*Math.cos(th); }
    c.strokeStyle='#3bb273'; c.lineWidth=6; c.beginPath(); c.moveTo(RS.px,RS.py); c.quadraticCurveTo((RS.px+hx)/2+8,(RS.py+hy)/2,hx,hy); c.stroke();
    if(s.ph==='swing') CH.draw(c,hx,hy+70,80,look,t,{pose:'climb'});
    else CH.draw(c,s.x,s.ph==='land'?Math.min(s.y,RS.ground):s.y+40,80,look,t,{pose:s.ph==='land'?(s.res[s.res.length-1]>0?'win':'sad'):'jump'});
    c.restore();
    if(s.ph==='land'){ const d=s.res[s.res.length-1]; G.txt(c,d>0?d.toFixed(1)+' m!':'FELL!',W/2,150,52,d>0?'#ffcf33':'#ff5a5a'); }
  }
});

// 6 SNAKE CHARMER -----------------------------------------------
const DIRS=['l','u','d','r'], DCH={l:'◀',u:'▲',d:'▼',r:'▶'};
G.addGame({ id:'snake', name:'Snake Charmer', desc:'Play the flute to the beat to charm the cobra! Hit each arrow as it reaches the ring. Perfect hits score triple.', controls:'Arrow keys / D-pad', touch:'dpad', dur:17,
  init(r){ const notes=[]; let tt=1.4; while(tt<15.5){ notes.push({t:tt,d:r.pick(DIRS)}); tt+=r.pick([0.3,0.45,0.45,0.6,0.6,0.9]); } return {notes,pts:0,combo:0,fx:[]}; },
  update(s,dt,inp){
    const pr={l:inp.pl,u:inp.pu,d:inp.pd,r:inp.pr};
    for(const d of DIRS){ if(!pr[d]) continue; let best=null,bd=1;
      for(const n of s.notes){ if(n.h||n.d!==d) continue; const e=Math.abs(n.t-s.t); if(e<bd){bd=e;best=n;} }
      if(best&&bd<0.16){ best.h=true; const p=bd<0.07?3:1; s.pts+=p; s.combo++; s.fx.push({d,t:s.t,txt:p===3?'PERFECT':'GOOD'}); (p===3?G.sfx.perfect:G.sfx.good)(); }
      else { s.combo=0; s.fx.push({d,t:s.t,txt:'MISS'}); G.sfx.bad(); } }
    for(const n of s.notes) if(!n.h&&!n.m&&s.t-n.t>0.16){ n.m=true; s.combo=0; }
  },
  score:s=>s.pts, live:s=>s.pts+' pts · combo '+s.combo,
  ai(s,k,r){ const o={}; for(const n of s.notes){ if(n.h||n.m) continue; if(n.ai===undefined) n.ai = r()<0.08+(1-k)*0.35 ? 99 : r.gauss()*(0.02+0.09*(1-k));
      if(n.ai<1 && s.t>=n.t+n.ai && !n.aiDone){ n.aiDone=true; o['p'+n.d]=true; } } return o; },
  draw(c,s,look,t){
    const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#5a2a1a'); g.addColorStop(1,'#1a0a05'); c.fillStyle=g; c.fillRect(0,0,W,H);
    const lx=i=>520+i*95, hy=110, sp=280;
    DIRS.forEach((d,i)=>{ c.fillStyle='rgba(0,0,0,.25)'; c.fillRect(lx(i)-38,60,76,H-60); G.circle(c,lx(i),hy,34,null,'#ffe7b0',4); G.txt(c,DCH[d],lx(i),hy,30,'rgba(255,231,176,.5)'); });
    for(const n of s.notes){ if(n.h) continue; const y=hy+(n.t-s.t)*sp; if(y<40||y>H+40) continue; const i=DIRS.indexOf(n.d);
      G.circle(c,lx(i),y,30,n.m?'#555':['#e63946','#3bb273','#1fa2ff','#ffb627'][i],'#1a0a05',3); G.txt(c,DCH[n.d],lx(i),y+1,28,'#fff'); }
    for(const f of s.fx){ const a=s.t-f.t; if(a>0.5) continue; const i=DIRS.indexOf(f.d); G.circle(c,lx(i),hy,34+a*40,null,'rgba(255,255,200,'+(1-a*2)+')',5); G.txt(c,f.txt,lx(i),hy-50-a*30,18,f.txt==='MISS'?'#ff7070':'#fff6a0'); }
    // charmer & cobra
    CH.draw(c,150,470,110,look,t,{pose:'idle'});
    G.rr(c,250,400,110,70,20,'#a8783e','#4a2e14',3); c.fillStyle='#8a5a2b'; for(let i=0;i<4;i++) c.fillRect(255,412+i*14,100,4);
    const rise=Math.min(1,s.combo/8)*90+40, sway=Math.sin(t*3)*14;
    c.strokeStyle='#3b8a3b'; c.lineWidth=18; c.lineCap='round'; c.beginPath(); c.moveTo(305,410); c.quadraticCurveTo(305+sway,410-rise/2,305-sway*0.5,400-rise); c.stroke();
    c.fillStyle='#3b8a3b'; c.beginPath(); c.ellipse(305-sway*0.5,392-rise,24,20,0,0,7); c.fill(); G.circle(c,297-sway*0.5,388-rise,3,'#ffcf33'); G.circle(c,313-sway*0.5,388-rise,3,'#ffcf33');
    c.lineCap='butt'; if(s.combo>=4) G.txt(c,s.combo+'x COMBO',305,330-rise,24,'#ffcf33');
  }
});

// 7 GEM SORT ----------------------------------------------------
const GS=[{k:'l',col:'#e63946',n:'Ruby'},{k:'r',col:'#3bd16f',n:'Emerald'},{k:'d',col:'#ddd',n:'Skull'}];
G.addGame({ id:'gemsort', name:'Gem Sort', desc:'Treasure is pouring out of the chute! Rubies go LEFT, emeralds go RIGHT, cursed skulls go DOWN the pit. Wrong sorts cost you!', controls:'◀ ▶ ▼', touch:'dpad', dur:15,
  init:r=>({seq:Array.from({length:80},()=>r.int(0,2)),i:0,pts:0,stun:0,fly:[],gap:0}),
  update(s,dt,inp){
    s.stun-=dt; s.gap-=dt; if(s.stun>0||s.gap>0) return;
    const k=inp.pl?'l':inp.pr?'r':inp.pd?'d':null; if(!k) return;
    const g=GS[s.seq[s.i]]; const ok=g.k===k; s.fly.push({g:s.seq[s.i],k,t:s.t,ok}); s.i++; s.gap=0.08;
    if(ok){ s.pts++; G.sfx.coin(); } else { s.pts=Math.max(0,s.pts-1); s.stun=0.6; G.sfx.bad(); }
  },
  score:s=>s.pts, live:s=>'Sorted: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{i:-1}; const A=s._ai; if(s.stun>0||s.gap>0) return {};
    if(A.i!==s.i){ A.i=s.i; A.at=s.t+0.5-0.33*k+Math.abs(r.gauss())*0.08; A.k= r()<0.82+0.16*k ? GS[s.seq[s.i]].k : r.pick(['l','r','d']); }
    if(s.t>=A.at) return {['p'+A.k]:true}; return {}; },
  draw(c,s,look,t){
    G.stoneBg(c,t,['#2a2a40','#0e0e1a']);
    G.rr(c,40,300,180,170,20,'#6a4a2a','#2a1a0c',4); G.gem(c,130,270,26,'#e63946'); G.txt(c,'◀ RUBIES',130,500,22,'#ffb0b0');
    G.rr(c,740,300,180,170,20,'#6a4a2a','#2a1a0c',4); G.gem(c,830,270,26,'#3bd16f'); G.txt(c,'EMERALDS ▶',830,500,22,'#b0ffc0');
    c.fillStyle='#000'; c.beginPath(); c.ellipse(480,470,90,30,0,0,7); c.fill(); G.txt(c,'▼ CURSED PIT',480,515,20,'#ccc');
    c.fillStyle='#3a2a1a'; c.fillRect(440,50,80,90);
    const g=GS[s.seq[s.i]]; const y=210+Math.sin(t*6)*4;
    if(g.k==='d') skull(c,480,y,34); else G.gem(c,480,y,40,g.col);
    for(let j=1;j<4;j++){ const n=GS[s.seq[s.i+j]]; c.globalAlpha=0.5-j*0.1; if(n.k==='d') skull(c,480,140-j*26,14); else G.gem(c,480,140-j*26,14,n.col); } c.globalAlpha=1;
    for(const f of s.fly){ const a=(s.t-f.t)/0.3; if(a>1) continue; const tx=f.k==='l'?130:f.k==='r'?830:480, ty=f.k==='d'?470:360; const x=G.lerp(480,tx,a),yy=G.lerp(210,ty,a)-Math.sin(a*Math.PI)*80; const gg=GS[f.g]; if(gg.k==='d') skull(c,x,yy,24); else G.gem(c,x,yy,26,gg.col); }
    if(s.stun>0) G.txt(c,'WRONG!',480,120,48,'#ff5a5a');
    CH.draw(c,480,420,70,look,t,{pose:s.stun>0?'sad':'idle'});
  }
});
function skull(c,x,y,r){ G.circle(c,x,y-r*0.1,r,'#eee','#444',3); G.rr(c,x-r*0.55,y+r*0.5,r*1.1,r*0.6,4,'#eee','#444',2); G.circle(c,x-r*0.38,y,r*0.26,'#222'); G.circle(c,x+r*0.38,y,r*0.26,'#222'); }
G.skull=skull;

// 8 TEMPLE RUN --------------------------------------------------
G.addGame({ id:'run', name:'Temple Run', desc:'Sprint through the corridor! Jump over spike traps and pits. Tripping slows you down — go the farthest distance!', controls:'Press Ⓐ to jump', touch:'tap', dur:15,
  init(r){ const ob=[]; let x=700; while(x<12000){ const pit=r()<0.4; ob.push({x,w:pit?r.range(90,140):r.range(40,60),pit}); x+=r.range(380,720); } return {x:0,v:330,y:0,vy:0,ob,stun:0,trips:0}; },
  update(s,dt,inp){
    const ground=s.y>=0; if(inp.press&&ground&&s.stun<=0){ s.vy=-640; G.sfx.jump(); }
    s.vy+=1800*dt; s.y=Math.min(0,s.y+s.vy*dt); if(s.y>=0) s.vy=0;
    if(s.stun>0){ s.stun-=dt; s.x+=s.v*0.25*dt; } else { s.v=Math.min(560,s.v+16*dt); s.x+=s.v*dt; }
    if(s.stun<=0) for(const o of s.ob){ if(o.hit) continue; const px=s.x+200; if(px+14>o.x&&px-14<o.x+o.w&&s.y>-30){ o.hit=true; s.stun=0.8; s.trips++; G.sfx.hit(); if(o.pit) s.x=o.x+o.w-200+20; } }
  },
  score:s=>Math.round(s.x/40), fmt:v=>v+' m', live:s=>Math.round(s.x/40)+' m',
  ai(s,k,r){ s._ai=s._ai||{}; const px=s.x+200; const o=s.ob.find(o=>!o.hit&&o.x+o.w>px); if(!o) return {};
    if(o.aiJ===undefined) o.aiJ = r.gauss()*(8+55*(1-k)) + (r()<(1-k)*0.12?120:0);
    const ideal=o.x+o.w/2 - s.v*0.355 + o.aiJ; if(px>=ideal&&s.y>=0&&!o.aiDone){ o.aiDone=true; return {press:true}; } return {}; },
  draw(c,s,look,t){
    const cam=s.x; G.stoneBg(c,t,['#4a3020','#1a0e06']);
    for(let i=0;i<10;i++){ const x=((i*220-cam*0.5)%2200+2200)%2200-100; G.torch(c,x,200,t,0.8); }
    const gy=430; c.fillStyle='#6b4a2b'; c.fillRect(0,gy,W,H-gy); c.fillStyle='#8a6a40'; c.fillRect(0,gy,W,6);
    for(let i=0;i<20;i++){ const x=((i*60-cam)%1200+1200)%1200; c.fillStyle='#4a321c'; c.fillRect(x,gy,3,H-gy); }
    for(const o of s.ob){ const x=o.x-cam; if(x<-200||x>W+50) continue;
      if(o.pit){ c.fillStyle='#000'; c.fillRect(x,gy,o.w,H-gy); c.fillStyle='rgba(255,80,0,.3)'; c.fillRect(x,H-20,o.w,20); }
      else { c.fillStyle='#bbb'; for(let i=0;i<o.w;i+=14){ c.beginPath(); c.moveTo(x+i,gy); c.lineTo(x+i+7,gy-34); c.lineTo(x+i+14,gy); c.fill(); } } }
    CH.draw(c,200,gy+s.y,84,look,t,{pose:s.stun>0?'sad':s.y<0?'jump':'run'});
    G.txt(c,Math.round(s.x/40)+' m',W-40,90,30,'#ffe7b0','right');
  }
});

// 9 STONE STACK -------------------------------------------------
G.addGame({ id:'stack', name:'Stone Stack', desc:'Build a stairway to the sun! Drop each sliding stone block onto the tower. Overhangs get chopped off. Stack as high as you can!', controls:'Press Ⓐ to drop', touch:'tap', dur:30,
  init:r=>({blocks:[{x:380,w:200}],cur:{x:r.range(80,600),w:200,dir:r()<0.5?1:-1},n:0,dead:false,cam:0,chips:[]}),
  update(s,dt,inp){
    if(s.dead){ s.done=true; return; }
    const cu=s.cur, sp=260+s.n*22; cu.x+=cu.dir*sp*dt; if(cu.x<40){cu.x=40;cu.dir=1;} if(cu.x+cu.w>920){cu.x=920-cu.w;cu.dir=-1;}
    s.cam=G.lerp(s.cam,Math.max(0,s.n-6)*32,dt*4);
    if(inp.press){ const b=s.blocks[s.blocks.length-1]; let L=Math.max(cu.x,b.x), R=Math.min(cu.x+cu.w,b.x+b.w);
      if(Math.abs(cu.x-b.x)<7){ L=b.x; R=b.x+b.w; G.sfx.perfect(); G.floatText('PERFECT!',480,380-s.n*32+s.cam,'#ffcf33'); }
      if(R-L<=2){ s.dead=true; s.chips.push({x:cu.x,w:cu.w,y:s.n+1,t:s.t}); G.sfx.thud(); return; }
      if(R-L<cu.w-1) { G.sfx.thud(); s.chips.push({x:cu.x<L?cu.x:R,w:cu.w-(R-L),y:s.n+1,t:s.t}); } else G.sfx.good();
      s.blocks.push({x:L,w:R-L}); s.n++; s.cur={x:s.n%2?40:920-(R-L),w:R-L,dir:s.n%2?1:-1}; }
  },
  score:s=>s.n, fmt:v=>v+' blocks', live:s=>'Height: '+s.n,
  ai(s,k,r){ const b=s.blocks[s.blocks.length-1], cu=s.cur; const sp=(260+s.n*22)/30; if(s._ai_n!==s.n){ s._ai_n=s.n; s._ai_e=r.gauss()*(2+34*(1-k)); }
    const dx=cu.x-(b.x+s._ai_e); if(Math.abs(dx)<=sp*0.6) return {press:true}; return {}; },
  draw(c,s,look,t){
    const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#ff9a3c'); g.addColorStop(1,'#5a2a5a'); c.fillStyle=g; c.fillRect(0,0,W,H);
    G.circle(c,800,110,50,'#ffe066'); G.circle(c,800,110,70,null,'rgba(255,230,100,.3)',10);
    const base=480+s.cam, bh=32;
    c.fillStyle='#4a2e14'; c.fillRect(0,base+bh*0.5,W,200);
    s.blocks.forEach((b,i)=>{ const y=base-i*bh; G.rr(c,b.x,y-bh/2,b.w,bh-2,4,i%2?'#c9a26b':'#b38a55','#5a3a1a',2); c.fillStyle='rgba(90,58,26,.4)'; for(let x=b.x+10;x<b.x+b.w-10;x+=40) c.fillRect(x,y-6,20,3); });
    for(const ch of s.chips){ const a=s.t-ch.t; const y=base-ch.y*bh+a*a*900; G.rr(c,ch.x,y-bh/2,ch.w,bh-2,4,'#8a6a40'); }
    if(!s.dead){ const y=base-(s.n+1)*bh; G.rr(c,s.cur.x,y-bh/2,s.cur.w,bh-2,4,'#ffd28a','#5a3a1a',3); }
    const top=s.blocks[s.blocks.length-1]; CH.draw(c,G.clamp(top.x+top.w/2,60,900),base-s.n*bh-bh/2,60,look,t,{pose:s.dead?'sad':'idle'});
  }
});

// 10 MIRROR BEAM ------------------------------------------------
G.addGame({ id:'mirror', name:'Mirror Beam', desc:'The sun mirror spins around the chamber. Fire a beam when it points at an unlit crystal to light it up. Light them all for a bonus!', controls:'Press Ⓐ to fire', touch:'tap', dur:15,
  init(r){ const sets=[]; for(let k=0;k<6;k++){ const a=[]; for(let i=0;i<6;i++) a.push(r.range(0,Math.PI*2)); sets.push(a); }
    const flips=[]; let tt=r.range(2,4); while(tt<16){ flips.push(tt); tt+=r.range(2,4); } return {sets,set:0,lit:[],ang:0,dir:1,flips,pts:0,cd:0,shots:[]}; },
  update(s,dt,inp){
    const spd=2.0+s.t*0.06; if(s.flips.length&&s.t>=s.flips[0]){ s.flips.shift(); s.dir*=-1; G.sfx.whoosh(); }
    s.ang=(s.ang+s.dir*spd*dt+Math.PI*2)%(Math.PI*2); s.cd-=dt;
    if(inp.press&&s.cd<=0){ s.cd=0.35; s.shots.push({a:s.ang,t:s.t}); const cur=s.sets[s.set%6]; let hit=-1;
      cur.forEach((a,i)=>{ if(s.lit.includes(i)) return; let d=Math.abs(((a-s.ang+Math.PI*3)%(Math.PI*2))-Math.PI); if(d<0.13) hit=i; });
      if(hit>=0){ s.lit.push(hit); s.pts++; G.sfx.magic(); if(s.lit.length===cur.length){ s.pts+=3; s.set++; s.lit=[]; G.sfx.fanfare(); G.floatText('ALL LIT +3',480,270,'#ffcf33',34); } } else G.sfx.bad(); }
  },
  score:s=>s.pts, live:s=>'Crystals: '+s.pts,
  ai(s,k,r){ if(s.cd>0) return {}; const cur=s.sets[s.set%6]; const tol=0.03+(1-k)*0.12; for(let i=0;i<cur.length;i++){ if(s.lit.includes(i)) continue; const d=Math.abs(((cur[i]-s.ang+Math.PI*3)%(Math.PI*2))-Math.PI); if(d<tol&&r()<0.5+0.4*k) return {press:true}; }
    if(r()<(1-k)*0.01) return {press:true}; return {}; },
  draw(c,s,look,t){
    c.fillStyle='#120a1c'; c.fillRect(0,0,W,H); const cx=480,cy=290,R=200;
    G.circle(c,cx,cy,R+30,'#22142e'); G.circle(c,cx,cy,R+30,null,'#4a3060',6);
    const cur=s.sets[s.set%6];
    cur.forEach((a,i)=>{ const x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R; const on=s.lit.includes(i); if(on){ G.circle(c,x,y,30,'rgba(120,220,255,.25)'); } G.gem(c,x,y,20,on?'#9ff0ff':'#3a5a7a'); });
    c.strokeStyle='rgba(255,240,150,.25)'; c.lineWidth=14; c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.cos(s.ang)*R,cy+Math.sin(s.ang)*R); c.stroke();
    for(const sh of s.shots){ const a=s.t-sh.t; if(a>0.25) continue; c.strokeStyle='rgba(255,250,200,'+(1-a*4)+')'; c.lineWidth=8; c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+Math.cos(sh.a)*(R+20),cy+Math.sin(sh.a)*(R+20)); c.stroke(); }
    c.save(); c.translate(cx,cy); c.rotate(s.ang); G.rr(c,-10,-30,20,60,6,'#ffe066','#8a6a00',3); c.restore(); G.circle(c,cx,cy,14,'#ffcf33','#8a5a00',3);
    CH.draw(c,110,500,100,look,t,{pose:'idle'}); G.txt(c,s.dir>0?'↻':'↺',cx,cy-R-56,36,'#ffe7b0');
  }
});
})();
