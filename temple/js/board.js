// Temple of Trials — the pyramid board
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
const SP = G.SPACE = {
  start:{col:'#f4f1de',ic:'★',name:'Start'},
  stone:{col:'#a89a84',ic:'',name:'Stone',info:'Nothing happens… for now.'},
  gold:{col:'#ffcf33',ic:'$',name:'Gold',info:'+3 coins'},
  trap:{col:'#e63946',ic:'!',name:'Trap',info:'Lose coins or get knocked back'},
  glyph:{col:'#9b5de5',ic:'?',name:'Glyph',info:'Draw a mystery glyph card'},
  vine:{col:'#3bb273',ic:'⇡',name:'Vine',info:'Climb the vine up to a higher tier!'},
  snake:{col:'#2d5a27',ic:'~',name:'Snake',info:'Slide down the snake!'},
  shrine:{col:'#3bd1ff',ic:'◆',name:'Shrine',info:'Receive a free item'},
  shop:{col:'#ff8c1a',ic:'⚱',name:'Merchant',info:'Buy items with coins'},
  duel:{col:'#ff5fa2',ic:'⚔',name:'Duel',info:'Challenge a rival to a 1-on-1 minigame for coins!'},
  goal:{col:'#ffd23f',ic:'☀',name:'Sun Idol',info:'Reach it to win!'}
};
G.ITEMS = {
  die:{name:'Golden Die',ic:'🎲',price:6,desc:'+4 to your roll'},
  sandals:{name:'Turbo Sandals',ic:'👟',price:8,desc:'Roll an extra die'},
  charm:{name:'Lucky Charm',ic:'🍀',price:5,desc:'Blocks one snake, trap or setback'},
  mirror:{name:'Swap Mirror',ic:'🪞',price:12,desc:'Swap places with the leader'}
};
G.Board = function(size){
  const rows = size==='short' ? [8,7,7,6,5] : size==='long' ? [11,10,10,9,8,7,6] : [10,9,9,8,7,6];
  this.rows=rows; const sp=[], rowH=150, base=rows.length>6?1150:1000;
  rows.forEach((n,r)=>{ const y=base-r*rowH, gap=Math.min(84,780/(n-1)), w=(n-1)*gap; for(let i=0;i<n;i++){ const k=r%2?n-1-i:i; sp.push({x:480-w/2+k*gap,y,row:r,type:'stone'}); } });
  const top=base-(rows.length-1)*rowH; sp.push({x:480,y:top-150,row:rows.length,type:'goal'});
  this.base=base; this.top=top-150;
  const N=sp.length; sp[0].type='start';
  const pat=['stone','gold','glyph','stone','trap','gold','glyph','stone','shop','trap','gold','stone','glyph','duel','stone','gold','trap','glyph'];
  for(let i=1;i<N-1;i++) sp[i].type=pat[(i*7+3)%pat.length];
  // shrines
  [0.24,0.5,0.76].forEach(f=>{ sp[Math.round(N*f)].type='shrine'; });
  // vines (up) and snakes (down)
  this.links={};
  const free=i=>i>0&&i<N-1&&!['shrine','vine','snake'].includes(sp[i].type)&&!this.links[i]&&!sp[i].land;
  const near=(i,dir)=>{ while(!free(i)) i+=dir; return i; };
  const mkLink=(fromF,jump,type)=>{ let a=near(Math.round(N*fromF),1); let b=a+jump; b=G.clamp(b,1,N-2); while(this.links[b]||sp[b].land||['shrine','vine','snake'].includes(sp[b].type)) b+=type==='vine'?-1:1; sp[a].type=type; sp[b].type=sp[b].type==='goal'?'goal':'stone'; sp[b].land=true; this.links[a]=b; };
  mkLink(0.1,9,'vine'); mkLink(0.44,8,'vine'); mkLink(0.66,7,'vine');
  mkLink(0.36,-9,'snake'); mkLink(0.6,-8,'snake'); mkLink(0.88,-9,'snake');
  this.sp=sp; this.N=N;
  this.decor=[]; for(let r=0;r<rows.length;r++){ const y=base-r*rowH, w=Math.min(84,780/(rows[r]-1))*(rows[r]-1)+150; this.decor.push({x:480-w/2-10,y:y-60},{x:480+w/2+10,y:y-60}); }
};
G.Board.prototype.pos=function(i){ const s=this.sp[G.clamp(i,0,this.N-1)]; return {x:s.x,y:s.y}; };
G.Board.prototype.draw=function(c,cam,t,players,focus){
  const B=this; c.save();
  // sky
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#2b1b4a'); g.addColorStop(0.55,'#c8553d'); g.addColorStop(1,'#f2a541'); c.fillStyle=g; c.fillRect(0,0,W,H);
  const sunY=120-cam*0.08; G.circle(c,760,sunY,60,'rgba(255,230,120,.9)'); G.circle(c,760,sunY,90,'rgba(255,230,120,.15)');
  c.fillStyle='rgba(255,255,255,.6)'; for(let i=0;i<30;i++){ const x=(i*137)%W, y=((i*71)%200)-cam*0.05; c.fillRect(x,y,2,2); }
  c.fillStyle='#1d3b2a'; c.beginPath(); c.moveTo(0,H); for(let x=0;x<=W;x+=40) c.lineTo(x,380-cam*0.15+Math.sin(x*0.05)*20+Math.sin(x*0.13)*12); c.lineTo(W,H); c.fill();
  c.translate(0,-cam);
  // pyramid tiers
  const rows=B.rows;
  for(let r=rows.length;r>=0;r--){ const y=r===rows.length?B.top:B.base-r*150; const n=r===rows.length?1:rows[r]; const w=r===rows.length?200:Math.min(84,780/(n-1))*(n-1)+150;
    const yb=r===0?y+400:y+120;
    c.fillStyle='#8a6e4b'; c.fillRect(480-w/2,y-34,w,yb-(y-34)); c.fillStyle='#a8875c'; c.fillRect(480-w/2,y-40,w,16);
    c.strokeStyle='rgba(60,40,20,.35)'; c.lineWidth=2; for(let yy=y-10;yy<yb;yy+=28){ c.beginPath(); c.moveTo(480-w/2,yy); c.lineTo(480+w/2,yy); c.stroke(); for(let xx=480-w/2+((yy/28|0)%2)*30;xx<480+w/2;xx+=60){ c.beginPath(); c.moveTo(xx,yy); c.lineTo(xx,yy+28); c.stroke(); } }
    c.fillStyle='rgba(0,0,0,.18)'; c.fillRect(480-w/2,y-24,w,6); }
  // stairs between rows
  for(let i=0;i<B.N-1;i++){ const a=B.sp[i], b=B.sp[i+1]; if(a.row!==b.row){ c.fillStyle='#6d5538'; const x=(a.x+b.x)/2; for(let k=0;k<5;k++){ const yy=G.lerp(a.y,b.y,k/5); c.fillRect(x-30,yy-6,60,10); } } }
  // path line
  c.strokeStyle='rgba(60,40,20,.5)'; c.lineWidth=10; c.beginPath(); B.sp.forEach((s,i)=>i?c.lineTo(s.x,s.y):c.moveTo(s.x,s.y)); c.stroke();
  for(const d of B.decor) G.torch(c,d.x,d.y+40,t,0.8);
  // links
  for(const a in B.links){ const A=B.sp[a], Bb=B.sp[B.links[a]];
    if(A.type==='vine'){ c.strokeStyle='#2d7a2d'; c.lineWidth=8; c.beginPath(); c.moveTo(A.x,A.y); const mx=(A.x+Bb.x)/2+60*Math.sin(+a), my=(A.y+Bb.y)/2; c.quadraticCurveTo(mx,my,Bb.x,Bb.y); c.stroke();
      for(let k=1;k<6;k++){ const u=k/6, x=(1-u)*(1-u)*A.x+2*u*(1-u)*mx+u*u*Bb.x, y=(1-u)*(1-u)*A.y+2*u*(1-u)*my+u*u*Bb.y; c.fillStyle='#3bb273'; c.beginPath(); c.ellipse(x+8,y,12,5,0.6,0,7); c.fill(); } }
    else { c.strokeStyle='#3b6b2b'; c.lineWidth=14; c.lineCap='round'; c.beginPath(); const steps=24; for(let k=0;k<=steps;k++){ const u=k/steps; const x=G.lerp(A.x,Bb.x,u)+Math.sin(u*Math.PI*4+t*2)*22*(1-u*0.5), y=G.lerp(A.y,Bb.y,u); k?c.lineTo(x,y):c.moveTo(x,y); } c.stroke();
      c.strokeStyle='#c8d86b'; c.lineWidth=3; c.setLineDash([6,10]); c.stroke(); c.setLineDash([]); c.lineCap='butt';
      c.fillStyle='#3b6b2b'; c.beginPath(); c.ellipse(A.x,A.y-26,18,14,0,0,7); c.fill(); G.circle(c,A.x-6,A.y-30,3,'#ff3030'); G.circle(c,A.x+6,A.y-30,3,'#ff3030'); c.strokeStyle='#e63946'; c.lineWidth=2; c.beginPath(); c.moveTo(A.x,A.y-14); c.lineTo(A.x,A.y-6+Math.sin(t*10)*3); c.stroke(); } }
  // spaces
  B.sp.forEach((s,i)=>{ const T=SP[s.type];
    if(s.type==='goal'){ G.rr(c,s.x-90,s.y-10,180,40,8,'#c9a26b','#5a3a1a',3); G.idol(c,s.x,s.y,1.8,t); return; }
    c.fillStyle='rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(s.x,s.y+8,30,13,0,0,7); c.fill();
    c.fillStyle=T.col; c.beginPath(); c.ellipse(s.x,s.y,30,13,0,0,7); c.fill(); c.strokeStyle='rgba(30,15,5,.7)'; c.lineWidth=3; c.stroke();
    c.fillStyle='rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(s.x,s.y-3,20,6,0,0,7); c.fill();
    if(T.ic) G.txt(c,T.ic,s.x,s.y,18,'#fff',undefined,{ow:3});
    if(i%5===0&&i>0) G.txt(c,String(i),s.x,s.y+24,12,'#ffe7b0'); });
  // players
  const groups={}; players.forEach((p,i)=>{ const k=p.drawAt?'m'+i:p.pos; (groups[k]=groups[k]||[]).push(i); });
  const order=players.map((p,i)=>i).sort((a,b)=>(players[a].drawAt?players[a].drawAt.y:B.pos(players[a].pos).y)-(players[b].drawAt?players[b].drawAt.y:B.pos(players[b].pos).y));
  for(const i of order){ const p=players[i]; let x,y; if(p.drawAt){x=p.drawAt.x;y=p.drawAt.y;} else { const P=B.pos(p.pos), gp=groups[p.pos], k=gp.indexOf(i); x=P.x+(k-(gp.length-1)/2)*22; y=P.y+2-(gp.length>1?k%2*4:0); }
    if(i===focus){ c.fillStyle='rgba(255,240,150,.35)'; c.beginPath(); c.ellipse(x,y,34,14,0,0,7); c.fill(); G.txt(c,'▼',x,y-92+Math.sin(t*6)*4,20,p.color); }
    CH.draw(c,x,y,64,p.look,t+i,{pose:p.pose||'idle',dir:p.dir||1}); }
  c.restore();
};
})();
