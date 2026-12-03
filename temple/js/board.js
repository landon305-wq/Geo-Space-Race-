// Temple of Trials — 3D stepped-pyramid board (custom perspective renderer on canvas 2D)
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
const SP = G.SPACE = {
  start:{col:'#f4f1de',ic:'★',name:'Start'},
  stone:{col:'#b3a58c',ic:'',name:'Stone',info:'Nothing happens… for now.'},
  gold:{col:'#ffcf33',ic:'$',name:'Gold',info:'+3 coins'},
  trap:{col:'#e63946',ic:'!',name:'Trap',info:'Lose coins or get knocked back'},
  glyph:{col:'#9b5de5',ic:'?',name:'Glyph',info:'Draw a mystery glyph card'},
  vine:{col:'#3bb273',ic:'⇡',name:'Vine',info:'Climb the vine up to a higher tier!'},
  snake:{col:'#2d5a27',ic:'~',name:'Snake',info:'Slide down the snake!'},
  shrine:{col:'#3bd1ff',ic:'◆',name:'Shrine',info:'Receive a free item'},
  shop:{col:'#ff8c1a',ic:'⚱',name:'Shop',info:'Buy items with coins — you can stop in just by walking past!'},
  duel:{col:'#ff5fa2',ic:'⚔',name:'Duel',info:'Challenge a rival to a 1-on-1 minigame for coins!'},
  goal:{col:'#ffd23f',ic:'☀',name:'Sun Idol',info:'Reach it to win!'},
  gate:{col:'#8a8a9a',ic:'#',name:'Stone Gate',info:'Roll at least the number on the gate to pass, or you stop in front of it'}
};
G.ITEMS = {
  die:{name:'Golden Die',ic:'🎲',price:6,desc:'+4 to your roll'},
  sandals:{name:'Double Dice',ic:'👟',price:8,desc:'Roll one extra die'},
  triple:{name:'Triple Dice',ic:'🎰',price:14,desc:'Roll two extra dice'},
  key:{name:'Gate Key',ic:'🗝️',price:6,desc:'Opens any stone gate automatically'},
  charm:{name:'Lucky Charm',ic:'🍀',price:5,desc:'Blocks one snake, trap or setback'},
  glove:{name:'Thief Glove',ic:'🧤',price:10,desc:'Steal 8 coins from a rival of your choice'},
  warp:{name:'Warp Idol',ic:'🗿',price:12,desc:'Teleport 4–9 spaces ahead'},
  mirror:{name:'Swap Mirror',ic:'🪞',price:12,desc:'Swap places with the leader'}
};
G.MAXITEMS=3;
const TH=4; // tier height
G.Board = function(size){
  const rows = size==='short' ? [12,9,7,5] : size==='long' ? [17,15,12,10,7] : [15,12,10,7,5];
  const T=rows.length; this.rows=rows; this.T=T;
  this.r=rows.map(n=>n*8.4/4); this.S=this.r.map(r=>r+2.2); this.S.push(this.r[T-1]-2.4);
  const sp=[];
  rows.forEach((n,k)=>{ const r=this.r[k], L=4*r, c0=(2*k)%4, y=(k+1)*TH; for(let j=0;j<n;j++){ const s=(j+0.5)*L/n; const p=sqPoint(r,c0,s); sp.push({x:p.x,z:p.z,y,tier:k,side:p.side,type:'stone'}); } });
  this.capTop=(T+1)*TH; sp.push({x:0,z:0,y:this.capTop,tier:T,type:'goal'});
  const N=sp.length; this.N=N; sp[0].type='start';
  const pat=['stone','gold','glyph','stone','trap','gold','glyph','stone','shop','trap','gold','stone','glyph','duel','stone','gold','trap','glyph'];
  for(let i=1;i<N-1;i++) sp[i].type=pat[(i*7+3)%pat.length];
  [0.24,0.5,0.76].forEach(f=>{ sp[Math.round(N*f)].type='shrine'; });
  for(let i=1;i<N-1;i++) if(sp[i].type==='shop') sp[i].type='gold';
  (size==='short'?[0.17,0.6]:[0.13,0.42,0.68,0.9]).forEach(f=>{ let i=Math.round(N*f); while(sp[i].type==='shrine') i++; sp[i].type='shop'; });
  this.links={};
  const free=i=>i>0&&i<N-1&&!['shrine','vine','snake','shop'].includes(sp[i].type)&&!this.links[i]&&!sp[i].land&&!sp[i].gate;
  const near=(i,dir)=>{ while(!free(i)) i+=dir; return i; };
  const mkLink=(fromF,jump,type)=>{ let a=near(Math.round(N*fromF),1); let b=G.clamp(a+jump,1,N-2); while(this.links[b]||sp[b].land||['shrine','vine','snake','shop'].includes(sp[b].type)) b+=type==='vine'?-1:1; sp[a].type=type; sp[b].type='stone'; sp[b].land=true; this.links[a]=b; };
  mkLink(0.1,9,'vine'); mkLink(0.44,8,'vine'); mkLink(0.66,7,'vine');
  mkLink(0.36,-9,'snake'); mkLink(0.6,-8,'snake'); mkLink(0.88,-9,'snake');
  const gates = size==='short'?[[0.35,5],[0.7,7]]:[[0.3,4],[0.55,6],[0.82,8]];
  gates.forEach(([f,n])=>{ let i=Math.round(N*f); while(!free(i)||!free(i+1)) i++; sp[i].gate=n; });
  this.sp=sp;
  const R=G.makeRng(777); this.palms=[]; for(let i=0;i<46;i++){ const a=R()*Math.PI*2, d=R.range(48,66); this.palms.push({x:Math.cos(a)*d,z:Math.sin(a)*d,h:R.range(9,14),lean:R.range(-0.3,0.3),ph:R()*6}); }
  this.rocks=[]; for(let i=0;i<20;i++){ const a=R()*Math.PI*2,d=R.range(40,58); this.rocks.push({x:Math.cos(a)*d,z:Math.sin(a)*d,s:R.range(1,2.5)}); }
};
function sqPoint(r,c0,s){ const C=[[r,r],[-r,r],[-r,-r],[r,-r]]; let c=c0; s=s%(8*r);
  while(s>2*r){ s-=2*r; c=(c+1)%4; }
  const a=C[c], b=C[(c+1)%4], u=s/(2*r); return {x:a[0]+(b[0]-a[0])*u, z:a[1]+(b[1]-a[1])*u, side:c}; }
G.Board.prototype.pos=function(i){ const s=this.sp[G.clamp(i,0,this.N-1)]; return {x:s.x,y:s.y,z:s.z}; };
G.Board.prototype.camFor=function(p,far){ if(far) return {tx:0,ty:this.capTop*0.4,tz:0,yaw:0.6,pitch:0.6,dist:118};
  const yaw=Math.atan2(p.x,p.z); return {tx:p.x*0.55,ty:p.y+1.5,tz:p.z*0.55,yaw,pitch:0.6,dist:30+Math.hypot(p.x,p.z)*0.45}; };
G.camLerp=function(cam,to,k){ let dy=to.yaw-cam.yaw; while(dy>Math.PI) dy-=2*Math.PI; while(dy<-Math.PI) dy+=2*Math.PI;
  return {tx:G.lerp(cam.tx,to.tx,k),ty:G.lerp(cam.ty,to.ty,k),tz:G.lerp(cam.tz,to.tz,k),yaw:cam.yaw+dy*k,pitch:G.lerp(cam.pitch,to.pitch,k),dist:G.lerp(cam.dist,to.dist,k)}; };

let V=null; const F=560;
function setupCam(cam){ const cp=Math.cos(cam.pitch), P={x:cam.tx+Math.sin(cam.yaw)*cp*cam.dist, y:cam.ty+Math.sin(cam.pitch)*cam.dist, z:cam.tz+Math.cos(cam.yaw)*cp*cam.dist};
  let f={x:cam.tx-P.x,y:cam.ty-P.y,z:cam.tz-P.z}; const fl=Math.hypot(f.x,f.y,f.z); f={x:f.x/fl,y:f.y/fl,z:f.z/fl};
  const rl=Math.hypot(f.x,f.z)||1; const r={x:-f.z/rl,y:0,z:f.x/rl};
  const u={x:r.y*f.z-r.z*f.y,y:r.z*f.x-r.x*f.z,z:r.x*f.y-r.y*f.x}; V={P,f,r,u}; }
function proj(x,y,z){ const vx=x-V.P.x, vy=y-V.P.y, vz=z-V.P.z; const zc=vx*V.f.x+vy*V.f.y+vz*V.f.z; if(zc<0.5) return null;
  return {x:480+(vx*V.r.x+vy*V.r.y+vz*V.r.z)/zc*F, y:270-(vx*V.u.x+vy*V.u.y+vz*V.u.z)/zc*F, z:zc}; }
G.proj3=(cam,x,y,z)=>{ setupCam(cam); return proj(x,y,z); };
function poly(c,pts,fill,stroke,lw){ const P=[]; for(const p of pts){ const q=proj(p[0],p[1],p[2]); if(!q) return false; P.push(q); }
  c.beginPath(); P.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)); c.closePath(); if(fill){c.fillStyle=fill;c.fill();} if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||1;c.stroke();} return true; }
function line3(c,a,b,col,lw){ const p=proj(a[0],a[1],a[2]), q=proj(b[0],b[1],b[2]); if(!p||!q) return; c.strokeStyle=col; c.lineWidth=lw; c.beginPath(); c.moveTo(p.x,p.y); c.lineTo(q.x,q.y); c.stroke(); }
function drawBox(c,S,y0,y1,shade){ const faces=[['x',1],['x',-1],['z',1],['z',-1]];
  for(const [ax,sg] of faces){ const camSide = ax==='x'? V.P.x*sg>S : V.P.z*sg>S; if(!camSide) continue;
    const pts = ax==='x'? [[sg*S,y0,-S],[sg*S,y0,S],[sg*S,y1,S],[sg*S,y1,-S]] : [[-S,y0,sg*S],[S,y0,sg*S],[S,y1,sg*S],[-S,y1,sg*S]];
    const lit = ax==='x'?(sg>0?0.92:0.62):(sg>0?0.78:0.55);
    poly(c,pts,shadeCol(shade,lit),'rgba(40,25,10,.5)',1.5);
    for(let yy=y0+1;yy<y1;yy+=1){ const a=ax==='x'?[sg*S,yy,-S]:[-S,yy,sg*S], b=ax==='x'?[sg*S,yy,S]:[S,yy,sg*S]; line3(c,a,b,'rgba(50,30,12,.28)',1); }
    for(let k=-S+2;k<S;k+=4){ for(let yy=y0;yy<y1;yy+=1){ const kk=k+(((yy-y0)%2)?2:0); if(kk>=S) continue; const a=ax==='x'?[sg*S,yy,kk]:[kk,yy,sg*S], b=ax==='x'?[sg*S,yy+1,kk]:[kk,yy+1,sg*S]; line3(c,a,b,'rgba(50,30,12,.2)',1); } } }
  poly(c,[[-S,y1,-S],[S,y1,-S],[S,y1,S],[-S,y1,S]],shadeCol(shade,1.05),'rgba(40,25,10,.4)',1.5); }
function shadeCol(hex,k){ const n=parseInt(hex.slice(1),16); const f=v=>Math.max(0,Math.min(255,Math.round(v*k))); return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`; }
function disc(c,x,y,z,rad,col,rim){ const pts=[],pts2=[]; for(let i=0;i<20;i++){ const a=i/20*Math.PI*2; pts.push([x+Math.cos(a)*rad,y+0.06,z+Math.sin(a)*rad]); pts2.push([x+Math.cos(a)*rad,y-0.5,z+Math.sin(a)*rad]); }
  poly(c,pts2,rim||'#3a2a1a'); poly(c,pts,col,'rgba(30,15,5,.75)',2); }

G.Board.prototype.draw=function(c,cam,t,players,focus,opts={}){
  const B=this; setupCam(cam);
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#3b2a6b'); g.addColorStop(0.45,'#e0734e'); g.addColorStop(0.62,'#ffc46b'); g.addColorStop(1,'#1d6f8f'); c.fillStyle=g; c.fillRect(0,0,W,H);
  const sun=proj(-400,90,-600); if(sun){ G.circle(c,sun.x,sun.y,60,'rgba(255,236,150,.85)'); G.circle(c,sun.x,sun.y,100,'rgba(255,236,150,.15)'); }
  poly(c,[[-900,-0.6,-900],[900,-0.6,-900],[900,-0.6,900],[-900,-0.6,900]],'#1f7fa3');
  const isl=[],isl2=[],gr=[]; for(let i=0;i<28;i++){ const a=i/28*Math.PI*2, d=72+Math.sin(i*2.3)*5; isl.push([Math.cos(a)*d,0,Math.sin(a)*d]); isl2.push([Math.cos(a)*(d+5),-0.5,Math.sin(a)*(d+5)]); const d2=60+Math.sin(i*1.7)*4; gr.push([Math.cos(a)*d2,0.02,Math.sin(a)*d2]); }
  poly(c,isl2,'#8fd3c7'); poly(c,isl,'#e8cc8a'); poly(c,gr,'#5f9a3a');
  const T=B.T, items=[];
  const add=(k,x,y,z,fn)=>{ const p=proj(x,y,z); if(!p) return; items.push({k,x,z,d:p.z,p,fn}); };
  B.palms.forEach(pl=>add(-1,pl.x,0,pl.z,()=>palm(c,pl,t)));
  B.rocks.forEach(r=>add(-1,r.x,0,r.z,(p)=>{ G.circle(c,p.x,p.y-r.s*F/p.z*0.4,r.s*F/p.z,'#8a7f70','#4a4038',2); }));
  for(let k=0;k<T;k++){ const S=B.S[k], y=(k+1)*TH; for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]) add(k,sx*(S-0.8),y,sz*(S-0.8),(p)=>G.torch(c,p.x,p.y,t,Math.min(1.6,22/p.z))); }
  for(let i=0;i<B.N-2;i++){ const a=B.sp[i], b=B.sp[i+1]; if(a.tier!==b.tier){ for(let s=0;s<5;s++){ const u=(s+0.5)/5; const x=G.lerp(a.x,b.x,u), z=G.lerp(a.z,b.z,u), y=G.lerp(a.y,b.y,u); add(a.tier,x,y,z,()=>{ const w=1.6; poly(c,[[x-w,y,z-w],[x+w,y,z-w],[x+w,y,z+w],[x-w,y,z+w]],'#9a7b52','rgba(40,20,5,.5)',1); }); } } }
  B.sp.forEach((s,i)=>{ const T2=SP[s.type];
    if(s.type==='goal'){ add(T,0,s.y,0,(p)=>{ disc(c,0,s.y,0,4,'#e8c060','#7a5a20'); G.idol(c,p.x,p.y,Math.min(3,60/p.z),t); }); return; }
    add(s.tier,s.x,s.y,s.z,(p)=>{ disc(c,s.x,s.y,s.z,1.95,T2.col,'#4a3420'); if(T2.ic) G.txt(c,T2.ic,p.x,p.y,Math.max(9,26*18/p.z),'#fff',undefined,{ow:3});
      if(i%5===0&&i>0&&p.z<60) G.txt(c,String(i),p.x,p.y+Math.max(10,40*12/p.z),Math.max(9,13*18/p.z),'#ffe7b0'); });
    if(s.gate){ const n=B.sp[i+1]; const gx=(s.x+n.x)/2, gz=(s.z+n.z)/2, dx=n.x-s.x, dz=n.z-s.z, l=Math.hypot(dx,dz)||1; const px=-dz/l*2.6, pz=dx/l*2.6;
      add(s.tier,gx,s.y,gz,()=>{ const open=opts.gateFlash===i; for(const sg of[-1,1]){ const x=gx+px*sg, z=gz+pz*sg; const a=proj(x,s.y,z), b=proj(x,s.y+5,z); if(a&&b){ c.strokeStyle='#7d7468'; c.lineWidth=Math.max(3,1.5*F/a.z); c.beginPath(); c.moveTo(a.x,a.y); c.lineTo(b.x,b.y); c.stroke(); } }
        const l1=proj(gx-px,s.y+5,gz-pz), l2=proj(gx+px,s.y+5,gz+pz); if(l1&&l2){ c.strokeStyle='#9a9084'; c.lineWidth=Math.max(4,1.8*F/l1.z); c.beginPath(); c.moveTo(l1.x,l1.y); c.lineTo(l2.x,l2.y); c.stroke(); }
        const drop=open?4.6:0; const b1=proj(gx-px,s.y+0.3+drop,gz-pz), b2=proj(gx+px,s.y+0.3+drop,gz+pz), t1=proj(gx-px,s.y+4.8,gz-pz), t2=proj(gx+px,s.y+4.8,gz+pz);
        if(b1&&b2&&t1&&t2){ c.fillStyle='rgba(110,100,90,.93)'; c.beginPath(); c.moveTo(b1.x,b1.y); c.lineTo(b2.x,b2.y); c.lineTo(t2.x,t2.y); c.lineTo(t1.x,t1.y); c.closePath(); c.fill(); c.strokeStyle='rgba(40,30,20,.6)'; c.lineWidth=2; c.stroke(); }
        const m=proj(gx,s.y+3,gz); if(m){ const sz=Math.max(10,1.7*F/m.z); G.rr(c,m.x-sz,m.y-sz*0.7,sz*2,sz*1.4,sz*0.3,'#ffcf33','#5a3a00',2); G.txt(c,s.gate+'+',m.x,m.y+1,sz,'#5a2a00',undefined,{outline:false}); } }); } });
  for(const a in B.links){ const A=B.sp[a], Bb=B.sp[B.links[a]]; const lo=A.y<Bb.y?A:Bb; const vine=A.type==='vine';
    add(lo.tier,lo.x*1.03,lo.y,lo.z*1.03,()=>{ const pts=[]; for(let k=0;k<=18;k++){ const u=k/18; const out=1+Math.sin(u*Math.PI)*0.16; let x=G.lerp(A.x,Bb.x,u)*out, z=G.lerp(A.z,Bb.z,u)*out, y=G.lerp(A.y,Bb.y,u)+Math.sin(u*Math.PI)*3;
        if(!vine){ const w=Math.sin(u*Math.PI*5+t*2)*0.8; x+=w*Math.cos(u*9); z+=w*Math.sin(u*9); } const p=proj(x,y+0.6,z); if(p) pts.push(p); }
      if(pts.length<2) return; c.lineCap='round'; c.strokeStyle=vine?'#2d7a2d':'#3b6b2b'; c.lineWidth=Math.max(4,1.2*F/pts[0].z); c.beginPath(); pts.forEach((q,i)=>i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y)); c.stroke();
      if(vine) pts.forEach((q,i)=>{ if(i%3===1){ c.fillStyle='#3bb273'; c.beginPath(); c.ellipse(q.x+6,q.y,9,4,0.6,0,7); c.fill(); } });
      else { c.strokeStyle='#c8d86b'; c.lineWidth=2; c.setLineDash([5,9]); c.stroke(); c.setLineDash([]); const h=pts[0]; G.circle(c,h.x,h.y-6,Math.max(6,1.1*F/h.z),'#3b6b2b'); G.circle(c,h.x-3,h.y-8,2.5,'#ff3030'); G.circle(c,h.x+3,h.y-8,2.5,'#ff3030'); }
      c.lineCap='butt'; }); }
  const groups={}; players.forEach((p,i)=>{ if(!p.drawAt) (groups[p.pos]=groups[p.pos]||[]).push(i); });
  players.forEach((p,i)=>{ let w; if(p.drawAt) w=p.drawAt; else { const s=B.pos(p.pos), gp=groups[p.pos], k=gp.indexOf(i), n=gp.length; const ox=(k-(n-1)/2)*1.7; w={x:s.x+V.r.x*ox,y:s.y,z:s.z+V.r.z*ox}; }
    const tier=p.drawAt?(p.drawTier!==undefined?p.drawTier:tierAt(B,w)):B.sp[G.clamp(p.pos,0,B.N-1)].tier;
    add(tier,w.x,w.y,w.z,(q)=>{ const sz=5.2*F/q.z; if(i===focus){ c.fillStyle='rgba(255,240,150,.45)'; c.beginPath(); c.ellipse(q.x,q.y,sz*0.38,sz*0.12,0,0,7); c.fill(); G.txt(c,'▼',q.x,q.y-sz*1.25+Math.sin(t*6)*4,Math.max(14,sz*0.22),p.color); }
      CH.draw(c,q.x,q.y,sz,p.look,t+i,{pose:p.pose||'idle',dir:p.dir||1}); }); });
  const nearOf=it=>{ if(it.k>=T) return true; const S=B.S[it.k+1]; return (V.P.x>S&&it.x>S)||(V.P.x<-S&&it.x<-S)||(V.P.z>S&&it.z>S)||(V.P.z<-S&&it.z<-S); };
  const far={}, near={}; for(const it of items){ const L=nearOf(it)?near:far; (L[it.k]=L[it.k]||[]).push(it); }
  const run=L=>{ if(!L) return; L.sort((a,b)=>b.d-a.d); for(const it of L) it.fn(it.p); };
  run(far[-1]);
  for(let k=0;k<=T;k++){ drawBox(c,B.S[k],k*TH,(k+1)*TH,k===T?'#c9a26b':'#b08a5c'); run(far[k]); }
  for(let k=T;k>=-1;k--) run(near[k]);
};
function tierAt(B,w){ let k=-1; for(let i=0;i<=B.T;i++){ if(Math.abs(w.x)<=B.S[i]+0.01&&Math.abs(w.z)<=B.S[i]+0.01&&w.y>=(i+1)*TH-0.6) k=i; } return k; }
function palm(c,pl,t){ const base=proj(pl.x,0,pl.z); if(!base) return; const sway=Math.sin(t*1.2+pl.ph)*0.4; const top=proj(pl.x+pl.lean*pl.h+sway,pl.h,pl.z); if(!top) return;
  c.strokeStyle='#7a5530'; c.lineWidth=Math.max(2,0.9*F/base.z); c.beginPath(); c.moveTo(base.x,base.y); c.quadraticCurveTo((base.x+top.x)/2+6,(base.y+top.y)/2,top.x,top.y); c.stroke();
  const L=4.5*F/top.z; c.fillStyle='#2f8a3a'; for(let i=0;i<6;i++){ const a=i/6*Math.PI*2+sway*0.2; c.beginPath(); c.ellipse(top.x+Math.cos(a)*L*0.5,top.y+Math.sin(a)*L*0.22+L*0.08,L*0.55,L*0.13,a,0,7); c.fill(); } G.circle(c,top.x,top.y+2,L*0.08,'#6a4a2a'); }
})();
