// Temple of Trials — 4-player simultaneous minigames (everyone on the same map at once)
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
G.FFA=[];
G.addFFA=def=>{ def.ffa=true; def.lower=!!def.lower; def.fmt=def.fmt||(v=>Math.round(v)+' pts'); G.FFA.push(def); };
const PCOL=['#e63946','#1fa2ff','#3bd16f','#ffcf33'];
// ---------- shared helpers ----------
const ARENA={x0:60,y0:100,x1:900,y1:515};
function spawnPts(n,cx=480,cy=310,rad=150){ return Array.from({length:n},(_,i)=>{ const a=-Math.PI*0.75+i*(Math.PI*2/n); return {x:cx+Math.cos(a)*rad,y:cy+Math.sin(a)*rad*0.75}; }); }
function mkP(n,pts){ return Array.from({length:n},(_,i)=>({x:pts[i].x,y:pts[i].y,vx:0,vy:0,dir:1,mv:0,stun:0,dash:0,dcd:0,sc:0,alive:1})); }
function move(p,inp,dt,sp=250){ let ax=(inp.right?1:0)-(inp.left?1:0), ay=(inp.down?1:0)-(inp.up?1:0); const l=Math.hypot(ax,ay); if(l){ax/=l;ay/=l;}
  p.stun=Math.max(0,p.stun-dt); p.dcd=Math.max(0,p.dcd-dt); p.dash=Math.max(0,p.dash-dt);
  if(p.stun>0){ ax=0; ay=0; }
  if(inp.press&&p.dcd<=0&&p.stun<=0){ const dx=l?ax:p.dir, dy=l?ay:0; p.vx=dx*720; p.vy=dy*720; p.dash=0.17; p.dcd=0.85; G.sfx.whoosh(); }
  if(p.dash<=0){ const k=Math.min(1,dt*(p.stun>0?3:11)); p.vx+=(ax*sp-p.vx)*k; p.vy+=(ay*sp-p.vy)*k; }
  p.x+=p.vx*dt; p.y+=p.vy*dt; if(ax) p.dir=ax<0?-1:1; p.mv=(l>0||p.dash>0)?1:0; }
function bounds(p,b=ARENA){ p.x=G.clamp(p.x,b.x0+18,b.x1-18); p.y=G.clamp(p.y,b.y0+10,b.y1-6); }
function collide(ps,onHit){ for(let i=0;i<ps.length;i++) for(let j=i+1;j<ps.length;j++){ const a=ps[i], b=ps[j]; if(!a.alive||!b.alive) continue; const dx=b.x-a.x, dy=(b.y-a.y)*1.4, d=Math.hypot(dx,dy); if(d>=40||d===0) continue;
    const nx=dx/d, ny=dy/d/1.4, push=(40-d)/2; a.x-=nx*push; a.y-=ny*push; b.x+=nx*push; b.y+=ny*push;
    if(a.dash>0&&b.dash<=0){ b.vx=nx*560; b.vy=ny*560; b.stun=0.45; onHit&&onHit(i,j); G.sfx.hit(); }
    else if(b.dash>0&&a.dash<=0){ a.vx=-nx*560; a.vy=-ny*560; a.stun=0.45; onHit&&onHit(j,i); G.sfx.hit(); } } }
function steer(p,tx,ty,k,r,dead=10){ const e=(1-k)*28; tx+=Math.sin(p.x*0.05+p.y*0.03)*e; const dx=tx-p.x, dy=ty-p.y; return {left:dx<-dead,right:dx>dead,up:dy<-dead,down:dy>dead}; }
function nearest(p,list){ let b=null,bd=1e9; for(const o of list){ const d=Math.hypot(o.x-p.x,o.y-p.y); if(d<bd){bd=d;b=o;} } return b; }
function drawPlayers(c,s,looks,t,me,extra){ const order=s.p.map((p,i)=>i).sort((a,b)=>s.p[a].y-s.p[b].y);
  for(const i of order){ const p=s.p[i]; if(p.hide) continue; const fall=p.fall||0; c.save(); if(fall){ c.globalAlpha=Math.max(0,1-fall); }
    c.fillStyle=PCOL[i]+'aa'; c.beginPath(); c.ellipse(p.x,p.y+fall*40,24*(1-fall*0.5),8,0,0,7); c.fill(); c.strokeStyle=PCOL[i]; c.lineWidth=3; c.stroke();
    if(p.stun>0&&Math.floor(t*14)%2) c.globalAlpha*=0.5;
    CH.draw(c,p.x,p.y+fall*40,(66)*(1-fall*0.5),looks[i],t+i,{pose:!p.alive?'sad':p.stun>0?'sad':p.dash>0?'jump':p.mv?'run':'idle',dir:p.dir});
    c.restore(); if(extra) extra(p,i);
    if(i===me&&p.alive) G.txt(c,'▼',p.x,p.y-84+Math.sin(t*6)*3,18,PCOL[i]); } }
function stoneFloor(c,b,col1,col2,t){ G.rr(c,b.x0-12,b.y0-12,b.x1-b.x0+24,b.y1-b.y0+24,18,'#2a1a0c'); c.fillStyle=col1; c.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);
  c.strokeStyle=col2; c.lineWidth=2; for(let x=b.x0;x<b.x1;x+=60){ c.beginPath(); c.moveTo(x,b.y0); c.lineTo(x,b.y1); c.stroke(); } for(let y=b.y0;y<b.y1;y+=60){ c.beginPath(); c.moveTo(b.x0,y); c.lineTo(b.x1,y); c.stroke(); } }
G.ffaUtil={move,bounds,collide,steer,drawPlayers,PCOL};

// 1 SCARAB SCRAMBLE ---------------------------------------------
G.addFFA({ id:'f_scramble', name:'Scarab Scramble', desc:'Everyone in the same chamber! Grab golden scarabs (+1) and rare idols (+5). Dash into rivals to make them drop 2!', controls:'Move · Ⓐ dash', touch:'dpad', dur:30,
  init(r,n){ return {p:mkP(n,spawnPts(n)),items:[],nid:0,spawn:0}; },
  update(s,dt,inps,r){ s.spawn-=dt; while(s.items.length<9){ s.items.push({x:r.range(90,870),y:r.range(130,500),id:s.nid++,gold:r()<0.07}); }
    s.p.forEach((p,i)=>{ move(p,inps[i],dt,260); bounds(p); }); collide(s.p,(a,b)=>{ const v=s.p[b]; const d=Math.min(2,v.sc); v.sc-=d; for(let k=0;k<d;k++) s.items.push({x:G.clamp(v.x+r.range(-60,60),90,870),y:G.clamp(v.y+r.range(-50,50),130,500),id:s.nid++,gold:false}); });
    for(const p of s.p) for(let k=s.items.length-1;k>=0;k--){ const o=s.items[k]; if(Math.hypot(o.x-p.x,(o.y-p.y)*1.3)<32){ p.sc+=o.gold?5:1; s.items.splice(k,1); G.sfx.coin(); } } },
  scores:s=>s.p.map(p=>p.sc),
  ai(s,i,k,r){ const p=s.p[i]; let best=null,bv=-1e9; for(const o of s.items){ const d=Math.hypot(o.x-p.x,o.y-p.y); const v=(o.gold?5:1)*300-d; if(v>bv){bv=v;best=o;} } if(!best) return {};
    const o=steer(p,best.x,best.y,k,r); const foe=s.p.find((q,j)=>j!==i&&q.sc>2&&Math.hypot(q.x-p.x,q.y-p.y)<110); if(foe&&r()<0.04*k){ const o2=steer(p,foe.x,foe.y,k,r); o2.press=true; return o2; } return o; },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#3a2a18','#140c04']); stoneFloor(c,ARENA,'#6b5236','rgba(0,0,0,.2)',t);
    for(const o of s.items){ if(o.gold) G.idol(c,o.x,o.y+10,0.6,t); else { c.save(); c.translate(o.x,o.y); c.rotate(Math.sin(t*5+o.id)*0.3); c.fillStyle='#ffcf33'; c.strokeStyle='#8a5a00'; c.lineWidth=2; c.beginPath(); c.ellipse(0,0,10,13,0,0,7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0,-13); c.lineTo(0,13); c.stroke(); c.restore(); } }
    drawPlayers(c,s,looks,t,me); }
});

// 2 SUMO SANCTUM ------------------------------------------------
const SUMO={cx:480,cy:318,rx:300,ry:175};
G.addFFA({ id:'f_sumo', name:'Sumo Sanctum', desc:'A round altar above a bottomless pit! Dash into rivals to knock them off. Ring-outs score you a point — falling costs you one.', controls:'Move · Ⓐ shove', touch:'dpad', dur:40,
  init(r,n){ return {p:mkP(n,spawnPts(n,480,318,130)).map(p=>({...p,last:-1,lt:0,fall:0})),shrink:0}; },
  update(s,dt,inps,r){ s.shrink=Math.min(0.35,s.t/40*0.35);
    s.p.forEach((p,i)=>{ if(p.fall>0){ p.fall+=dt*1.5; if(p.fall>1.6){ const a=r()*Math.PI*2; p.x=SUMO.cx+Math.cos(a)*60; p.y=SUMO.cy+Math.sin(a)*40; p.vx=p.vy=0; p.fall=0; p.stun=0.6; p.inv=1.2; } return; }
      p.inv=Math.max(0,(p.inv||0)-dt); move(p,inps[i],dt,240); p.lt=Math.max(0,p.lt-dt);
      const rx=SUMO.rx*(1-s.shrink), ry=SUMO.ry*(1-s.shrink); if(((p.x-SUMO.cx)/rx)**2+((p.y-SUMO.cy)/ry)**2>1){ p.fall=0.01; p.sc-=1; if(p.last>=0&&p.lt>0) s.p[p.last].sc+=2; G.sfx.lose(); } });
    collide(s.p.filter(p=>!p.fall).length===s.p.length?s.p:s.p.map(p=>p.fall?{...p,alive:0}:p),(a,b)=>{ s.p[b].last=a; s.p[b].lt=2.5; });
    s.p.forEach(p=>{ if(p.inv>0) p.stun=Math.min(p.stun,0.05); }); },
  scores:s=>s.p.map(p=>p.sc), fmt:v=>(v>0?'+':'')+v+' pts',
  ai(s,i,k,r){ const p=s.p[i]; if(p.fall) return {}; const rx=SUMO.rx*(1-s.shrink), ry=SUMO.ry*(1-s.shrink); const e=((p.x-SUMO.cx)/rx)**2+((p.y-SUMO.cy)/ry)**2;
    if(e>0.55) return steer(p,SUMO.cx,SUMO.cy,k,r);
    let tg=null,bd=1e9; s.p.forEach((q,j)=>{ if(j===i||q.fall) return; const d=Math.hypot(q.x-p.x,q.y-p.y); const qe=((q.x-SUMO.cx)/rx)**2+((q.y-SUMO.cy)/ry)**2; const v=d-qe*200; if(v<bd){bd=v;tg=q;} });
    if(!tg) return steer(p,SUMO.cx,SUMO.cy,k,r); const o=steer(p,tg.x,tg.y,k,r); if(Math.hypot(tg.x-p.x,tg.y-p.y)<95&&r()<0.12*k+0.02) o.press=true; return o; },
  draw(c,s,looks,t,me){ c.fillStyle='#07040a'; c.fillRect(0,0,W,H); for(let i=0;i<40;i++){ G.circle(c,(i*137+t*5)%W,(i*91)%H,1.5,'rgba(255,200,120,.3)'); }
    const rx=SUMO.rx*(1-s.shrink), ry=SUMO.ry*(1-s.shrink);
    c.fillStyle='#4a3420'; c.beginPath(); c.ellipse(SUMO.cx,SUMO.cy+26,rx,ry,0,0,7); c.fill(); c.fillStyle='#a88a5c'; c.beginPath(); c.ellipse(SUMO.cx,SUMO.cy,rx,ry,0,0,7); c.fill();
    c.strokeStyle='#e8c070'; c.lineWidth=4; c.beginPath(); c.ellipse(SUMO.cx,SUMO.cy,rx*0.6,ry*0.6,0,0,7); c.stroke(); G.glyphIcon(c,'u',SUMO.cx,SUMO.cy,80);
    drawPlayers(c,s,looks,t,me); }
});

// 3 CRUMBLING FLOOR ---------------------------------------------
const CF={cols:14,rows:7,x0:60,y0:110,w:60,h:58};
G.addFFA({ id:'f_crumble', name:'Crumbling Floor', desc:'The temple floor is collapsing! Shaking tiles drop out a moment later — move to solid ground, hop gaps with Ⓐ, and dash rivals toward the holes. Last explorer standing wins!', controls:'Move · Ⓐ hop', touch:'dpad', dur:60,
  init(r,n){ const pts=[{x:CF.x0+CF.w*2.5,y:CF.y0+CF.h*1.5},{x:CF.x0+CF.w*11.5,y:CF.y0+CF.h*5.5},{x:CF.x0+CF.w*11.5,y:CF.y0+CF.h*1.5},{x:CF.x0+CF.w*2.5,y:CF.y0+CF.h*5.5}];
    return {p:mkP(n,pts).map(p=>({...p,hop:0,fall:0,out:0})),tiles:new Array(CF.cols*CF.rows).fill(0),ct:1.5}; },
  update(s,dt,inps,r){ for(let k=0;k<s.tiles.length;k++){ if(s.tiles[k]>0&&s.tiles[k]<1){ s.tiles[k]=Math.min(1,s.tiles[k]+dt/1.3); if(s.tiles[k]>=1) G.sfx.thud(); } }
    s.ct-=dt; if(s.ct<=0){ s.ct=Math.max(0.22,0.8-s.t*0.012); const cnt=1+(s.t>15?1:0)+(s.t>35?1:0);
      for(let c=0;c<cnt;c++){ let k=-1; const al=s.p.filter(p=>p.alive);
        if(al.length&&r()<0.45){ const p=al[r.int(0,al.length-1)]; const cx=Math.floor((p.x-CF.x0)/CF.w), cy=Math.floor((p.y-CF.y0-4)/CF.h); k=G.clamp(cy,0,CF.rows-1)*CF.cols+G.clamp(cx,0,CF.cols-1); }
        if(k<0||s.tiles[k]!==0){ const solid=[]; s.tiles.forEach((v,j)=>{ if(v===0) solid.push(j); }); if(!solid.length) break; k=solid[r.int(0,solid.length-1)]; }
        s.tiles[k]=0.001; } }
    s.p.forEach((p,i)=>{ if(!p.alive){ if(p.fall<1) p.fall+=dt*1.5; return; } const inp=inps[i]; const hopNow=inp.press&&p.hop<=0&&p.stun<=0; move(p,{...inp,press:false},dt,240);
      if(hopNow){ p.hop=0.45; G.sfx.jump(); } p.hop=Math.max(0,p.hop-dt); bounds(p,{x0:CF.x0,y0:CF.y0,x1:CF.x0+CF.w*CF.cols,y1:CF.y0+CF.h*CF.rows});
      if(p.hop>0) return; const cx=Math.floor((p.x-CF.x0)/CF.w), cy=Math.floor((p.y-CF.y0-4)/CF.h); const k=G.clamp(cy,0,CF.rows-1)*CF.cols+G.clamp(cx,0,CF.cols-1);
      if(s.tiles[k]>=1){ p.alive=0; p.fall=0.01; p.out=s.t; G.sfx.lose(); } });
    collide(s.p.map(p=>p.alive&&p.hop<=0?p:{...p,alive:0})); const alive=s.p.filter(p=>p.alive).length; if((alive<=1&&s.p.length>1)||alive===0) s.done=true; },
  scores:s=>s.p.map(p=>p.alive?s.t+1:p.out), fmt:v=>v.toFixed(1)+'s survived',
  ai(s,i,k,r){ const p=s.p[i]; if(!p.alive) return {}; s._a=s._a||{}; const A=s._a[i]=s._a[i]||{tk:-1,n:0};
    const cx=G.clamp(Math.floor((p.x-CF.x0)/CF.w),0,CF.cols-1), cy=G.clamp(Math.floor((p.y-CF.y0-4)/CF.h),0,CF.rows-1);
    const T=(x,y)=>(x<0||y<0||x>=CF.cols||y>=CF.rows)?9:s.tiles[y*CF.cols+x];
    const safeScore=(x,y)=>{ let f=0; for(let ax=-1;ax<=1;ax++) for(let ay=-1;ay<=1;ay++) if(T(x+ax,y+ay)===0) f++; return f; };
    if(s.t>=A.n||(A.tk>=0&&T(A.tk%CF.cols,(A.tk/CF.cols)|0)>0)){ A.n=s.t+0.35-0.25*k+r()*0.15;
      const start=cy*CF.cols+cx, prev={}, dist={}; dist[start]=0; const q=[start]; let bt=-1,bv=-1e9;
      if(T(cx,cy)===0){ bt=start; bv=safeScore(cx,cy)*1.2+1.5; }
      while(q.length){ const c=q.shift(), x=c%CF.cols, y=(c/CF.cols)|0; if(dist[c]>6) continue; for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const xx=x+ox,yy=y+oy, v=T(xx,yy); if(v>=0.55) continue; const nn=yy*CF.cols+xx; if(dist[nn]!==undefined) continue; dist[nn]=dist[c]+1; prev[nn]=c; q.push(nn);
          if(v===0){ let sc=safeScore(xx,yy)*1.2-dist[nn]*0.5+r()*(1.5-k); if(sc>bv){bv=sc;bt=nn;} } } }
      A.tk=bt; A.hop=false; if(bt<0){ for(const [ox,oy] of [[2,0],[-2,0],[0,2],[0,-2]]){ if(T(cx+ox,cy+oy)===0){ A.tk=(cy+oy)*CF.cols+cx+ox; A.hop=true; break; } } } }
    if(A.tk<0) return {}; const tx=CF.x0+(A.tk%CF.cols+0.5)*CF.w, ty=CF.y0+((A.tk/CF.cols|0)+0.5)*CF.h+4; const o=steer(p,tx,ty,0.9+k*0.1,r,8);
    if(A.hop&&p.hop<=0&&r()<0.3+0.6*k) o.press=true; return o; },
  draw(c,s,looks,t,me){ c.fillStyle='#0a0604'; c.fillRect(0,0,W,H); const g=c.createRadialGradient(480,320,50,480,320,500); g.addColorStop(0,'rgba(255,90,0,.25)'); g.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g; c.fillRect(0,0,W,H);
    for(let y=0;y<CF.rows;y++) for(let x=0;x<CF.cols;x++){ const v=s.tiles[y*CF.cols+x]; if(v>=1) continue; const X=CF.x0+x*CF.w, Y=CF.y0+y*CF.h; const sh=v>0?Math.sin(t*50+x)*v*3:0;
      G.rr(c,X+2+sh,Y+2,CF.w-4,CF.h-4,6,v>0?`rgb(${150-v*60},${120-v*70},${90-v*60})`:'#a88a5c','#4a3420',2); c.fillStyle='#4a3420'; c.fillRect(X+2,Y+CF.h-8,CF.w-4,6);
      if(v>0.25){ c.strokeStyle='#2a1a0c'; c.lineWidth=2; c.beginPath(); c.moveTo(X+10,Y+12); c.lineTo(X+30,Y+30); c.lineTo(X+22,Y+48); c.stroke(); } }
    drawPlayers(c,s.p.some(p=>p.hop)?{...s,p:s.p.map(p=>({...p,y:p.y-(p.hop>0?Math.sin((p.hop/0.42)*Math.PI)*26:0)}))}:s,looks,t,me); }
});

// 4 BOMB SCARAB -------------------------------------------------
G.addFFA({ id:'f_bomb', name:'Bomb Scarab', desc:'A ticking scarab bomb! Touch a rival to pass it on. When it explodes, the holder loses a life. Last explorer with lives wins!', controls:'Move · Ⓐ dash', touch:'dpad', dur:60,
  init(r,n){ return {p:mkP(n,spawnPts(n)).map(p=>({...p,lives:2,imm:0,out:0})),hold:r.int(0,n-1),fuse:r.range(5,8),boom:0,bx:0,by:0}; },
  update(s,dt,inps,r){ s.boom=Math.max(0,s.boom-dt);
    s.p.forEach((p,i)=>{ if(!p.alive) return; p.imm=Math.max(0,p.imm-dt); move(p,inps[i],dt,i===s.hold?315:250); bounds(p); });
    const H0=s.p[s.hold]; collide(s.p.map(p=>p.alive?p:{...p,alive:0}));
    if(H0&&H0.alive&&H0.imm<=0) s.p.forEach((q,j)=>{ if(j===s.hold||!q.alive) return; if(Math.hypot(q.x-H0.x,(q.y-H0.y)*1.3)<54){ s.hold=j; q.imm=0.7; G.sfx.blip(); } });
    s.fuse-=dt; if(s.fuse<=0){ const v=s.p[s.hold]; v.lives--; s.boom=0.8; s.bx=v.x; s.by=v.y; v.stun=0.8; G.sfx.thud(); G.sfx.hit(); if(v.lives<=0){ v.alive=0; v.out=s.t; }
      const al=s.p.map((p,i)=>i).filter(i=>s.p[i].alive); if(al.length<=1){ s.done=true; return; } s.hold=al[r.int(0,al.length-1)]; s.p[s.hold].imm=1; s.fuse=r.range(5,9); } },
  scores:s=>s.p.map(p=>p.alive?100+p.lives*10+s.t*0:p.out), fmt:v=>v>=100?'Survived!':v.toFixed(1)+'s',
  ai(s,i,k,r){ const p=s.p[i]; if(!p.alive) return {}; if(i===s.hold){ const tg=nearest(p,s.p.filter((q,j)=>j!==i&&q.alive)); if(!tg) return {}; const o=steer(p,tg.x,tg.y,k,r); if(Math.hypot(tg.x-p.x,tg.y-p.y)<120&&r()<0.1*k) o.press=true; return o; }
    const h=s.p[s.hold]; const dx=p.x-h.x, dy=p.y-h.y, d=Math.hypot(dx,dy)||1; if(d>300) return steer(p,p.x+(480-p.x)*0.3,p.y+(310-p.y)*0.3,k,r,30); let tx=p.x+dx/d*200, ty=p.y+dy/d*200;
    if(tx<120||tx>840) tx=480+(480-tx)*0.2; if(ty<150||ty>480) ty=310; const o=steer(p,tx,ty,k,r); if(d<90&&r()<0.08*k) o.press=true; return o; },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#2a1a2a','#0a060a']); stoneFloor(c,ARENA,'#5a4a4a','rgba(0,0,0,.25)',t);
    drawPlayers(c,s,looks,t,me,(p,i)=>{ if(p.alive) for(let l=0;l<p.lives;l++) G.txt(c,'❤',p.x-8+l*16,p.y+20,13,'#ff4a5a');
      if(i===s.hold&&p.alive){ const bob=Math.sin(t*12)*3; c.save(); c.translate(p.x,p.y-92+bob); const urg=s.fuse<2; c.fillStyle=urg&&Math.floor(t*10)%2?'#ff3030':'#222'; c.beginPath(); c.ellipse(0,0,16,13,0,0,7); c.fill(); c.strokeStyle='#e63946'; c.lineWidth=2; c.stroke();
        c.fillStyle='#ff9a1f'; c.beginPath(); c.arc(0,-16,4+Math.sin(t*30)*2,0,7); c.fill(); c.restore(); G.txt(c,s.fuse.toFixed(1),p.x,p.y-118,14,'#fff'); } });
    if(s.boom>0){ G.circle(c,s.bx,s.by-40,(1-s.boom/0.8)*160,'rgba(255,160,40,'+s.boom+')'); G.txt(c,'BOOM!',s.bx,s.by-120,40,'#ffcf33'); } }
});

// 5 BOULDER RUSH ------------------------------------------------
G.addFFA({ id:'f_boulder', name:'Boulder Rush', desc:'Boulders roll through the hall from every direction! Dodge them and grab coins. Getting flattened costs you 3 coins.', controls:'Move · Ⓐ dash', touch:'dpad', dur:35,
  init(r,n){ return {p:mkP(n,spawnPts(n)),b:[],coins:[],nb:0,cid:0}; },
  update(s,dt,inps,r){ s.nb-=dt; if(s.nb<=0){ s.nb=Math.max(0.45,1.4-s.t*0.03); const hor=r()<0.5, dir=r()<0.5?1:-1; s.b.push(hor?{x:dir>0?-60:W+60,y:r.range(140,490),vx:dir*r.range(230,330)*(1+s.t*0.015),vy:0,w:0}:{x:r.range(110,850),y:dir>0?40:H+60,vx:0,vy:dir*r.range(180,260)*(1+s.t*0.015),w:0}); }
    while(s.coins.length<6) s.coins.push({x:r.range(100,860),y:r.range(140,490),id:s.cid++});
    for(const b of s.b){ b.x+=b.vx*dt; b.y+=b.vy*dt; b.w=(b.w||0)+dt; } s.b=s.b.filter(b=>b.x>-100&&b.x<W+100&&b.y>-100&&b.y<H+100);
    s.p.forEach((p,i)=>{ move(p,inps[i],dt,260); bounds(p); p.inv=Math.max(0,(p.inv||0)-dt);
      for(const b of s.b) if(p.inv<=0&&Math.hypot(b.x-p.x,(b.y-p.y+20)*1.2)<52){ p.sc=Math.max(0,p.sc-3); p.stun=1; p.inv=1.8; G.sfx.thud(); }
      for(let k=s.coins.length-1;k>=0;k--){ const o=s.coins[k]; if(Math.hypot(o.x-p.x,(o.y-p.y)*1.3)<30){ p.sc++; s.coins.splice(k,1); G.sfx.coin(); } } }); collide(s.p); },
  scores:s=>s.p.map(p=>p.sc), fmt:v=>v+' coins',
  ai(s,i,k,r){ const p=s.p[i]; let tg=nearest(p,s.coins); let tx=tg?tg.x:480, ty=tg?tg.y:310;
    for(const b of s.b){ const fx=b.x+b.vx*0.6, fy=b.y+b.vy*0.6; const dx=p.x-fx, dy=p.y-fy; const d=Math.hypot(dx,dy); if(d<140*(0.5+k)){ tx=p.x+(b.vx?0:dx/d*150); ty=p.y+(b.vy?0:dy/d*150); if(b.vx) ty=p.y+(p.y>b.y?140:-140); if(b.vy) tx=p.x+(p.x>b.x?140:-140); } }
    return steer(p,tx,ty,k,r); },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#3a2e20','#120c06']); stoneFloor(c,ARENA,'#7a6a4f','rgba(0,0,0,.2)',t);
    for(const o of s.coins) G.coinIcon(c,o.x,o.y+Math.sin(t*5+o.id)*3,12);
    for(const b of s.b){ if(b.x<-40||b.x>W+40||b.y<20||b.y>H+40){ const wx=G.clamp(b.x,30,W-30), wy=G.clamp(b.y,110,H-20); G.txt(c,'⚠',wx,wy,28,'#ffcf33'); } }
    drawPlayers(c,s,looks,t,me);
    for(const b of s.b){ c.save(); c.translate(b.x,b.y-28); c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0,40,40,10,0,0,7); c.fill(); c.rotate(b.w*(b.vx||b.vy)/60); G.circle(c,0,0,40,'#7d6b5d','#3a2e25',4); c.strokeStyle='#4f4238'; c.lineWidth=3; c.beginPath(); c.moveTo(-28,-8); c.lineTo(14,-22); c.moveTo(-12,20); c.lineTo(24,12); c.stroke(); c.restore(); } }
});

// 6 SUN CIRCLE --------------------------------------------------
G.addFFA({ id:'f_zone', name:'Sun Circle', desc:'A beam of sunlight hits the floor and keeps moving. Stand in it ALONE to score points — if two explorers share it, nobody scores. Shove them out!', controls:'Move · Ⓐ shove', touch:'dpad', dur:35,
  init(r,n){ return {p:mkP(n,spawnPts(n,480,310,200)),z:{x:480,y:310,r:70},zt:6,tx:480,ty:310}; },
  update(s,dt,inps,r){ s.zt-=dt; if(s.zt<=0){ s.zt=r.range(4.5,7); s.tx=r.range(170,790); s.ty=r.range(180,450); } s.z.x+=(s.tx-s.z.x)*Math.min(1,dt*1.2); s.z.y+=(s.ty-s.z.y)*Math.min(1,dt*1.2);
    s.p.forEach((p,i)=>{ move(p,inps[i],dt,255); bounds(p); }); collide(s.p);
    const inZ=s.p.map(p=>Math.hypot(p.x-s.z.x,(p.y-s.z.y)*1.4)<s.z.r); const n=inZ.filter(Boolean).length; s.contest=n>1; if(n===1){ const i=inZ.indexOf(true); s.p[i].sc+=dt*10; } },
  scores:s=>s.p.map(p=>Math.round(p.sc)),
  ai(s,i,k,r){ const p=s.p[i]; const o=steer(p,s.tx*(0.3+k*0.5)+s.z.x*(0.7-k*0.5),s.z.y,k,r,14); const rival=s.p.find((q,j)=>j!==i&&Math.hypot(q.x-s.z.x,(q.y-s.z.y)*1.4)<s.z.r+20&&Math.hypot(q.x-p.x,q.y-p.y)<110);
    if(rival&&r()<0.15*k+0.02){ const o2=steer(p,rival.x,rival.y,k,r,4); o2.press=true; return o2; } return o; },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#2a2a3a','#08080c']); stoneFloor(c,ARENA,'#4e4a5c','rgba(0,0,0,.25)',t); c.fillStyle='rgba(0,0,0,.35)'; c.fillRect(ARENA.x0,ARENA.y0,ARENA.x1-ARENA.x0,ARENA.y1-ARENA.y0);
    const z=s.z; c.fillStyle=s.contest?'rgba(255,120,80,.35)':'rgba(255,230,120,.42)'; c.beginPath(); c.ellipse(z.x,z.y,z.r,z.r/1.4,0,0,7); c.fill(); c.strokeStyle='#ffe066'; c.lineWidth=4; c.setLineDash([10,8]); c.stroke(); c.setLineDash([]);
    const g=c.createLinearGradient(z.x,0,z.x,z.y); g.addColorStop(0,'rgba(255,240,150,0)'); g.addColorStop(1,'rgba(255,240,150,.35)'); c.fillStyle=g; c.beginPath(); c.moveTo(z.x-30,0); c.lineTo(z.x+30,0); c.lineTo(z.x+z.r,z.y); c.lineTo(z.x-z.r,z.y); c.fill();
    if(s.contest) G.txt(c,'CONTESTED!',z.x,z.y-z.r/1.4-24,20,'#ff8a5a'); drawPlayers(c,s,looks,t,me); }
});

// 7 TREASURE THIEVES --------------------------------------------
const CHESTS=[{x:120,y:150},{x:840,y:470},{x:840,y:150},{x:120,y:470}];
G.addFFA({ id:'f_thieves', name:'Treasure Thieves', desc:'Gems appear in the middle. Carry them to YOUR chest in your corner, one at a time. You can raid rivals\' chests too — and a dash makes carriers drop their gem!', controls:'Move · Ⓐ dash', touch:'dpad', dur:40,
  init(r,n){ return {p:mkP(n,CHESTS.slice(0,n).map(c=>({x:c.x+(c.x<480?60:-60),y:c.y}))).map(p=>({...p,carry:0,cd:0})),gems:[],gid:0,chest:new Array(n).fill(0)}; },
  update(s,dt,inps,r){ while(s.gems.length<4) s.gems.push({x:r.range(330,630),y:r.range(220,400),id:s.gid++});
    s.p.forEach((p,i)=>{ move(p,inps[i],dt,p.carry?220:260); bounds(p); p.cd=Math.max(0,p.cd-dt);
      if(!p.carry&&p.stun<=0){ for(let k=s.gems.length-1;k>=0;k--){ const o=s.gems[k]; if(Math.hypot(o.x-p.x,(o.y-p.y)*1.3)<30){ p.carry=1; s.gems.splice(k,1); G.sfx.blip(); break; } }
        if(!p.carry&&p.cd<=0) s.chest.forEach((n,j)=>{ if(j!==i&&n>0&&!p.carry&&Math.hypot(CHESTS[j].x-p.x,(CHESTS[j].y-p.y)*1.3)<44){ s.chest[j]--; p.carry=1; p.cd=0.8; G.sfx.bad(); } }); }
      if(p.carry&&Math.hypot(CHESTS[i].x-p.x,(CHESTS[i].y-p.y)*1.3)<44){ p.carry=0; s.chest[i]++; G.sfx.coin(); } });
    collide(s.p,(a,b)=>{ const v=s.p[b]; if(v.carry){ v.carry=0; s.gems.push({x:G.clamp(v.x+r.range(-40,40),90,870),y:G.clamp(v.y+r.range(-30,30),130,500),id:s.gid++}); } }); },
  scores:s=>s.chest.slice(), fmt:v=>v+' gems',
  ai(s,i,k,r){ const p=s.p[i]; if(p.carry) return steer(p,CHESTS[i].x,CHESTS[i].y,k,r);
    const carrier=s.p.find((q,j)=>j!==i&&q.carry&&Math.hypot(q.x-p.x,q.y-p.y)<120); if(carrier&&r()<0.5*k){ const o=steer(p,carrier.x,carrier.y,k,r); if(Math.hypot(carrier.x-p.x,carrier.y-p.y)<90) o.press=true; return o; }
    let tg=nearest(p,s.gems); const rich=s.chest.map((n,j)=>({n,j})).filter(e=>e.j!==i&&e.n>=2).sort((a,b)=>Math.hypot(CHESTS[a.j].x-p.x,CHESTS[a.j].y-p.y)-Math.hypot(CHESTS[b.j].x-p.x,CHESTS[b.j].y-p.y))[0];
    if(rich&&(!tg||Math.hypot(CHESTS[rich.j].x-p.x,CHESTS[rich.j].y-p.y)<Math.hypot(tg.x-p.x,tg.y-p.y)*0.7)&&r()<0.6+0.3*k) return steer(p,CHESTS[rich.j].x,CHESTS[rich.j].y,k,r);
    return tg?steer(p,tg.x,tg.y,k,r):{}; },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#2a3a2a','#081008']); stoneFloor(c,ARENA,'#5a6a48','rgba(0,0,0,.2)',t);
    s.chest.forEach((n,j)=>{ const ch=CHESTS[j]; G.circle(c,ch.x,ch.y,48,PCOL[j]+'44',PCOL[j],3); G.rr(c,ch.x-30,ch.y-22,60,40,8,'#8a5a2b','#3a2412',3); G.rr(c,ch.x-33,ch.y-30,66,14,6,'#a8783e','#3a2412',3); G.txt(c,String(n),ch.x,ch.y-48,22,'#fff'); });
    for(const o of s.gems) G.gem(c,o.x,o.y+Math.sin(t*4+o.id)*3,13,'#3bd1ff');
    drawPlayers(c,s,looks,t,me,(p)=>{ if(p.carry) G.gem(c,p.x,p.y-96,12,'#3bd1ff'); }); }
});

// 8 GLYPH PAINTERS ----------------------------------------------
const GP={cols:14,rows:7,x0:60,y0:110,w:60,h:58};
G.addFFA({ id:'f_paint', name:'Glyph Painters', desc:'Every floor tile you walk over glows in YOUR color. Paint the most tiles before time runs out — and paint over your rivals!', controls:'Move · Ⓐ dash', touch:'dpad', dur:30,
  init(r,n){ const pts=[{x:GP.x0+GP.w*1.5,y:GP.y0+GP.h*1.5},{x:GP.x0+GP.w*12.5,y:GP.y0+GP.h*5.5},{x:GP.x0+GP.w*12.5,y:GP.y0+GP.h*1.5},{x:GP.x0+GP.w*1.5,y:GP.y0+GP.h*5.5}]; return {p:mkP(n,pts),tiles:new Array(GP.cols*GP.rows).fill(-1)}; },
  update(s,dt,inps,r){ s.p.forEach((p,i)=>{ move(p,inps[i],dt,265); bounds(p,{x0:GP.x0,y0:GP.y0,x1:GP.x0+GP.w*GP.cols,y1:GP.y0+GP.h*GP.rows}); if(p.stun>0) return;
      const cx=Math.floor((p.x-GP.x0)/GP.w), cy=Math.floor((p.y-GP.y0-4)/GP.h); if(cx>=0&&cy>=0&&cx<GP.cols&&cy<GP.rows){ const k=cy*GP.cols+cx; if(s.tiles[k]!==i){ s.tiles[k]=i; } } }); collide(s.p); },
  scores:s=>s.p.map((p,i)=>s.tiles.filter(v=>v===i).length), fmt:v=>v+' tiles',
  ai(s,i,k,r){ const p=s.p[i]; s._t=s._t||{}; let tg=s._t[i]; const cur=tg?s.tiles[tg.k]:i;
    if(!tg||cur===i||r()<0.01){ let best=null,bv=-1e9; for(let y=0;y<GP.rows;y++) for(let x=0;x<GP.cols;x++){ const v=s.tiles[y*GP.cols+x]; if(v===i) continue; const tx=GP.x0+(x+0.5)*GP.w, ty=GP.y0+(y+0.5)*GP.h; const val=(v>=0?1.05:1)-Math.hypot(tx-p.x,ty-p.y)/(120+120*k)+r()*0.3*(1-k); if(val>bv){bv=val;best={k:y*GP.cols+x,x:tx,y:ty+4};} } tg=s._t[i]=best; }
    return tg?steer(p,tg.x,tg.y,k,r,8):{}; },
  draw(c,s,looks,t,me){ G.stoneBg(c,t,['#2a1a3a','#0a060f']);
    for(let y=0;y<GP.rows;y++) for(let x=0;x<GP.cols;x++){ const v=s.tiles[y*GP.cols+x]; const X=GP.x0+x*GP.w, Y=GP.y0+y*GP.h; G.rr(c,X+2,Y+2,GP.w-4,GP.h-4,6,v>=0?PCOL[v]:'#5a4a60','#2a1a30',2); if(v>=0){ c.globalAlpha=0.35; G.glyphIcon(c,'urdl'[(x+y)%4],X+GP.w/2,Y+GP.h/2,34); c.globalAlpha=1; } }
    drawPlayers(c,s,looks,t,me); }
});
})();
