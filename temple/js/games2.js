// Temple of Trials — minigames 11-20
(function(){
const W=G.W,H=G.H, CH=G.CHAR;
const tsec=v=>v.toFixed(2)+'s';

// 11 SCARAB CATCH -----------------------------------------------
G.addGame({ id:'scarab', name:'Scarab Catch', desc:'Golden scarabs rain from the ceiling! Catch them in your basket. Gems are worth 3 — but dodge the black bomb beetles!', controls:'◀ ▶ to move', touch:'lr', dur:15,
  init(r){ const it=[]; let tt=0.3; while(tt<15){ const k=r(); it.push({t0:tt,x:r.range(60,900),sp:r.range(190,300)+tt*8,type:k<0.18?'bomb':k<0.28?'gem':'gold'}); tt+=r.range(0.16,0.36); } return {px:480,it,pts:0,stun:0}; },
  update(s,dt,inp){ s.stun-=dt; const v=s.stun>0?0:(inp.right?1:0)-(inp.left?1:0); s.px=G.clamp(s.px+v*520*dt,50,910); s.mv=v;
    for(const o of s.it){ if(o.got) continue; const y=(s.t-o.t0)*o.sp; if(y>415&&y<455&&Math.abs(o.x-s.px)<46){ o.got=true;
      if(o.type==='bomb'){ s.pts=Math.max(0,s.pts-3); s.stun=0.6; G.sfx.hit(); G.burst(o.x,430,18,'#333'); } else { const p=o.type==='gem'?3:1; s.pts+=p; G.sfx.coin(); G.floatText('+'+p,o.x,400,'#ffcf33'); } } } },
  score:s=>s.pts, live:s=>'Treasure: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{n:0,tx:480}; const A=s._ai; if(s.t>=A.n){ A.n=s.t+0.2-0.14*k+r()*0.06; let best=null,bv=-1e9;
      for(const o of s.it){ if(o.got||o.type==='bomb') continue; const y=(s.t-o.t0)*o.sp; const ta=(435-y)/o.sp; if(ta<0||ta>2) continue; const need=Math.abs(o.x-s.px)/520; if(need>ta+0.05) continue;
        let v=(o.type==='gem'?3:1)*(1.4+k)-ta*1.5-need; if(v>bv){bv=v;best=o;} }
      A.tx=best?best.x+r.gauss()*(1-k)*40:A.tx;
      for(const o of s.it){ if(o.got||o.type!=='bomb') continue; const y=(s.t-o.t0)*o.sp; const ta=(435-y)/o.sp; if(ta>0&&ta<0.5&&Math.abs(o.x-A.tx)<60&&r()<0.4+0.6*k) A.tx = o.x+(A.tx>o.x?70:-70); } }
    return {left:A.tx<s.px-10,right:A.tx>s.px+10}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#40301a','#140c04']); G.floor(c,470);
    for(const o of s.it){ if(o.got) continue; const y=(s.t-o.t0)*o.sp; if(y<-20||y>520) continue;
      if(o.type==='gem') G.gem(c,o.x,y,15,'#c04fff'); else { c.save(); c.translate(o.x,y); c.rotate(Math.sin(t*8+o.x)*0.3); c.fillStyle=o.type==='bomb'?'#222':'#ffcf33'; c.strokeStyle=o.type==='bomb'?'#e63946':'#8a5a00'; c.lineWidth=2;
        c.beginPath(); c.ellipse(0,0,13,16,0,0,7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0,-16); c.lineTo(0,16); c.stroke(); for(const sx of[-1,1])for(let i=-1;i<=1;i++){ c.beginPath(); c.moveTo(sx*12,i*7); c.lineTo(sx*20,i*9+3); c.stroke(); }
        if(o.type==='bomb'){ c.fillStyle='#ff5a1f'; c.beginPath(); c.arc(0,-20,4+Math.sin(t*30),0,7); c.fill(); } c.restore(); } }
    CH.draw(c,s.px,472,80,look,t,{pose:s.stun>0?'sad':s.mv?'run':'idle',dir:s.mv<0?-1:1});
    G.rr(c,s.px-48,394,96,34,10,'#a8783e','#4a2e14',3); c.strokeStyle='#4a2e14'; c.lineWidth=2; for(let i=1;i<4;i++){c.beginPath();c.moveTo(s.px-48+i*24,396);c.lineTo(s.px-48+i*24,426);c.stroke();}
  }
});

// 12 ECHO GLYPHS (memory) ---------------------------------------
const GL=['u','r','d','l'], GLC=['#ffcf33','#1fa2ff','#3bd16f','#e63946'], GLN={u:'SUN',r:'EYE',d:'SNAKE',l:'BIRD'};
function glyphIcon(c,d,x,y,sz){ c.save(); c.translate(x,y); c.strokeStyle='#2a1a0c'; c.fillStyle='#2a1a0c'; c.lineWidth=sz*0.1; c.lineCap='round';
  if(d==='u'){ c.beginPath(); c.arc(0,0,sz*0.25,0,7); c.fill(); for(let i=0;i<8;i++){const a=i*Math.PI/4; c.beginPath(); c.moveTo(Math.cos(a)*sz*0.35,Math.sin(a)*sz*0.35); c.lineTo(Math.cos(a)*sz*0.5,Math.sin(a)*sz*0.5); c.stroke();} }
  if(d==='r'){ c.beginPath(); c.moveTo(-sz*0.45,0); c.quadraticCurveTo(0,-sz*0.4,sz*0.45,0); c.quadraticCurveTo(0,sz*0.4,-sz*0.45,0); c.stroke(); c.beginPath(); c.arc(0,0,sz*0.12,0,7); c.fill(); c.beginPath(); c.moveTo(-sz*0.1,sz*0.2); c.lineTo(-sz*0.2,sz*0.45); c.stroke(); }
  if(d==='d'){ c.beginPath(); c.moveTo(-sz*0.45,sz*0.2); c.bezierCurveTo(-sz*0.2,-sz*0.4,0,sz*0.5,sz*0.25,-sz*0.1); c.lineTo(sz*0.4,-sz*0.25); c.stroke(); }
  if(d==='l'){ c.beginPath(); c.arc(sz*0.1,0,sz*0.22,0,7); c.fill(); c.beginPath(); c.arc(-sz*0.18,-sz*0.22,sz*0.12,0,7); c.fill(); c.beginPath(); c.moveTo(-sz*0.3,-sz*0.22); c.lineTo(-sz*0.45,-sz*0.18); c.stroke(); c.beginPath(); c.moveTo(0,sz*0.2); c.lineTo(-sz*0.05,sz*0.45); c.moveTo(sz*0.2,sz*0.2); c.lineTo(sz*0.22,sz*0.45); c.stroke(); c.beginPath(); c.moveTo(sz*0.3,0); c.lineTo(sz*0.5,sz*0.15); c.stroke(); }
  c.restore(); }
G.glyphIcon=glyphIcon;
G.addGame({ id:'echo', name:'Echo Glyphs', desc:'The temple wall flashes a sequence of glyphs. Repeat it back! Each round adds one more. How long can your memory last?', controls:'Arrow keys / D-pad', touch:'dpad', dur:60,
  init:r=>({seq:Array.from({length:30},()=>r.pick(GL)),n:3,ph:'show',pt:0,idx:0,best:0,flash:null,fail:false,wait:0}),
  update(s,dt,inp){
    if(s.fail){ s.wait-=dt; if(s.wait<=0) s.done=true; return; }
    s.pt+=dt; const per=Math.max(0.32,0.62-s.n*0.025);
    if(s.ph==='show'){ const i=Math.floor(s.pt/per); s.flash=(i<s.n&&(s.pt%per)<per*0.75)?s.seq[i]:null; if(s.flash&&s._lf!==i){ s._lf=i; G.sfx.tick(); } if(i>=s.n+0.5){ s.ph='input'; s.idx=0; s.pt=0; s._lf=-1; } return; }
    if(s.ph==='good'){ if(s.pt>0.7){ s.n++; s.ph='show'; s.pt=0; } return; }
    const d=inp.pu?'u':inp.pr?'r':inp.pd?'d':inp.pl?'l':null;
    if(s.pt>5){ s.fail=true; s.wait=1; G.sfx.sad(); return; }
    if(!d) return; s.flash=d; s.ft=s.t; s.pt=0;
    if(d===s.seq[s.idx]){ s.idx++; G.sfx.blip(); if(s.idx>=s.n){ s.best=s.n; s.ph='good'; s.pt=0; G.sfx.good(); } }
    else { s.fail=true; s.wait=1.2; G.sfx.sad(); }
  },
  score:s=>s.best, fmt:v=>v+' glyphs', live:s=>'Sequence: '+s.n,
  ai(s,k,r){ if(s.ph!=='input'||s.fail) return {}; s._ai=s._ai||{}; const A=s._ai; const key=s.n+':'+s.idx;
    if(A.key!==key){ A.key=key; A.at=s.pt+0.25+r()*0.25; const p=1-(0.006+(1-k)*0.05)*(1+s.n/5); A.d= r()<p ? s.seq[s.idx] : r.pick(GL); }
    if(s.pt>=A.at) return {['p'+A.d]:true}; return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a3020','#141008']);
    const pos={u:[480,130],r:[640,270],d:[480,410],l:[320,270]};
    for(const d of GL){ const [x,y]=pos[d], on=s.flash===d&&(s.ph==='show'||s.t-(s.ft||-9)<0.25), i=GL.indexOf(d);
      G.rr(c,x-62,y-62,124,124,16,on?GLC[i]:'#8a6a4a','#2a1a0c',5); if(on){ c.fillStyle='rgba(255,255,255,.25)'; c.fillRect(x-58,y-58,116,40); }
      glyphIcon(c,d,x,y,90); G.txt(c,{u:'▲',r:'▶',d:'▼',l:'◀'}[d],x+44,y+44,18,'#fff6d5'); }
    G.txt(c,s.fail?'WRONG!':s.ph==='show'?'WATCH…':s.ph==='good'?'CORRECT!':'YOUR TURN '+s.idx+'/'+s.n,480,270,s.ph==='input'?24:30,s.fail?'#ff5a5a':'#fff6a0');
    CH.draw(c,120,500,100,look,t,{pose:s.fail?'sad':s.ph==='good'?'win':'idle'});
  }
});

// 13 MUMMY FREEZE -----------------------------------------------
G.addGame({ id:'mummy', name:'Mummy Freeze', desc:'Sneak up to the treasure while the mummy isn\'t looking. HOLD to walk, LET GO when it turns around — if it catches you moving, back you go!', controls:'HOLD Ⓐ to walk', touch:'tap', dur:30, lower:true,
  init(r){ const ph=[]; let tt=0; while(tt<32){ const a=r.range(1.0,3.2); ph.push({s:'away',t:tt,e:tt+a}); tt+=a; ph.push({s:'turn',t:tt,e:tt+0.7}); tt+=0.7; const l=r.range(1.0,2.0); ph.push({s:'look',t:tt,e:tt+l}); tt+=l; } return {d:0,v:0,ph,stun:0,fin:false,ft:0,caught:0}; },
  update(s,dt,inp){
    if(s.fin) { s.done=true; return; }
    const st=(s.ph.find(p=>s.t>=p.t&&s.t<p.e)||{s:'away'}).s; s.state=st;
    s.stun-=dt;
    if(s.stun<=0&&inp.held) s.v=Math.min(9,s.v+40*dt); else s.v=Math.max(0,s.v-35*dt);
    s.d+=s.v*dt;
    if(st==='look'&&s.v>0.6&&s.stun<=0){ s.d=Math.max(0,s.d-25); s.v=0; s.stun=1; s.caught++; G.sfx.lose(); G.floatText('CAUGHT! -25m',480,200,'#ff5a5a',36); }
    if(s.d>=100){ s.fin=true; s.ft=s.t; G.sfx.fanfare(); }
    if(s._lst!==st){ s._lst=st; if(st==='turn') G.sfx.rattle(); }
  },
  score:s=>s.fin?s.ft:30+(100-s.d)/5, fmt:v=>v<30?tsec(v):'Didn\'t make it', live:s=>Math.floor(Math.min(100,s.d))+' / 100 m',
  ai(s,k,r){ s._ai=s._ai||{}; const A=s._ai; const st=s.state||'away';
    if(st==='away'){ A.rt=null; return {held:true}; }
    if(st==='turn'){ if(A.rt==null) A.rt=s.t+0.08+(1-k)*0.4+Math.abs(r.gauss())*0.1; return {held:s.t<A.rt}; }
    return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a3a2a','#121208']); G.floor(c,430);
    const x0=110,x1=820, px=G.lerp(x0,x1,Math.min(1,s.d/100));
    c.fillStyle='rgba(255,220,150,.15)'; c.fillRect(x0,440,x1-x0,6);
    G.rr(c,x1+20,350,90,80,8,'#8a5a2b','#3a2412',3); G.rr(c,x1+14,338,102,24,6,'#a8783e','#3a2412',3); G.gem(c,x1+65,320,14,'#ffcf33');
    // mummy
    const st=s.state||'away', mx=870, shake=st==='turn'?Math.sin(t*60)*4:0; c.save(); c.translate(mx+shake,200);
    if(st==='look') { c.fillStyle='rgba(255,40,40,.12)'; c.beginPath(); c.moveTo(0,-20); c.lineTo(-800,-120); c.lineTo(-800,300); c.closePath(); c.fill(); }
    G.rr(c,-35,-70,70,190,26,'#d8cfae','#6a6040',3); c.strokeStyle='#9a9070'; c.lineWidth=3; for(let i=-60;i<110;i+=16){c.beginPath();c.moveTo(-34,i);c.lineTo(34,i+8);c.stroke();}
    if(st==='look'){ G.circle(c,-12,-40,7,'#ff2a2a'); G.circle(c,12,-40,7,'#ff2a2a'); } else if(st==='turn'){ G.circle(c,-20,-40,5,'#ff8a2a'); }
    c.restore(); if(st==='look') G.txt(c,'👁 FREEZE!',480,110,40,'#ff5a5a'); if(st==='turn') G.txt(c,'!!',mx-60,120,40,'#ffcf33');
    CH.draw(c,px,432,84,look,t,{pose:s.stun>0?'sad':s.v>0.5?'run':'idle'});
  }
});

// 14 LAVA LEAP --------------------------------------------------
const LL=['l','u','r'];
G.addGame({ id:'lava', name:'Lava Leap', desc:'Hop across the stepping stones over the lava river! Press the direction of the next stone. Miss and you get singed!', controls:'◀ ▲ ▶', touch:'dpad', dur:15,
  init:r=>({path:Array.from({length:120},()=>r.int(0,2)),i:0,stun:0,hop:0}),
  update(s,dt,inp){ s.stun-=dt; s.hop-=dt; if(s.stun>0) return; const d=inp.pl?0:inp.pu?1:inp.pr?2:-1; if(d<0) return;
    if(d===s.path[s.i+1]){ s.i++; s.hop=0.12; G.sfx.jump(); } else { s.stun=0.7; s.miss=(s.miss||0)+1; G.sfx.hit(); G.burst(480,400,14,'#ff6a00'); } },
  score:s=>s.i, fmt:v=>v+' stones', live:s=>'Stones: '+s.i,
  ai(s,k,r){ if(s.stun>0) return {}; s._ai=s._ai||{}; const A=s._ai; const key=s.i+'/'+(s.miss||0); if(A.i!==key){ A.i=key; A.at=s.t+0.36-0.2*k+Math.abs(r.gauss())*0.05; A.d=r()<0.86+0.12*k?s.path[s.i+1]:r.int(0,2); }
    if(s.t>=A.at) return {['p'+LL[A.d]]:true}; return {}; },
  draw(c,s,look,t){ const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,'#ff8a00'); g.addColorStop(1,'#b81d00'); c.fillStyle=g; c.fillRect(0,0,W,H);
    for(let i=0;i<30;i++){ const x=(i*97+t*40)%W, y=(i*53)%H; G.circle(c,x,y,8+Math.sin(t*3+i)*4,'rgba(255,220,0,.25)'); }
    c.fillStyle='#3a2a1a'; c.fillRect(0,0,150,H); c.fillRect(W-150,0,150,H);
    const lx=[340,480,620]; const off=Math.max(0,s.hop)/0.12;
    for(let j=-1;j<7;j++){ const idx=s.i+j; if(idx<0) continue; const y=430-j*80-off*80; G.rr(c,lx[s.path[idx]]-50,y-22,100,44,18,j===1?'#8a7a6a':'#6a5a4a','#2a1a0c',3); if(j===1&&!G.touch) G.txt(c,['◀','▲','▶'][s.path[idx]],lx[s.path[idx]],y,20,'#fff6d5'); }
    CH.draw(c,lx[s.path[s.i]],440-(s.hop>0?Math.sin(off*Math.PI)*30:0),80,look,t,{pose:s.stun>0?'sad':s.hop>0?'jump':'idle'});
  }
});

// 15 TREASURE COUNT ---------------------------------------------
G.addGame({ id:'count', name:'Treasure Count', desc:'Treasure flies into the chest — count ONLY the gems of the color shown! Then dial in your answer. 3 rounds.', controls:'Watch · ▲▼ to set · Ⓐ to lock in', touch:'dpad', dur:45,
  init(r){ const rounds=[]; for(let k=0;k<3;k++){ const tg=r.int(0,2), items=[]; const n=r.int(6,12)+k*2; const total=n+r.int(8,14)+k*3; const arr=[]; for(let i=0;i<total;i++) arr.push(i<n?tg:(tg+r.int(1,2))%3); r.shuffle(arr);
      arr.forEach((ty,i)=>items.push({ty,t:0.8+i*(3.6+k*0.6)/total,y:r.range(150,380),sp:r.range(0.6,0.9)})); rounds.push({tg,n,items,dur:0.8+3.6+k*0.6+1}); }
    return {rounds,k:0,ph:'watch',pt:0,ans:5,pts:0,res:[]}; },
  update(s,dt,inp){ if(s.k>=3){ s.done=true; return; } s.pt+=dt; const R=s.rounds[s.k];
    if(s.ph==='watch'){ if(s.pt>R.dur){ s.ph='answer'; s.pt=0; s.ans=5; } }
    else if(s.ph==='answer'){ if(inp.pu||inp.pr){ s.ans=Math.min(40,s.ans+1); G.sfx.tick(); } if(inp.pd||inp.pl){ s.ans=Math.max(0,s.ans-1); G.sfx.tick(); }
      if(inp.click){ if(inp.x>580&&inp.x<680&&inp.y>230&&inp.y<310){ s.ans=Math.min(40,s.ans+1); G.sfx.tick(); } else if(inp.x>280&&inp.x<380&&inp.y>230&&inp.y<310){ s.ans=Math.max(0,s.ans-1); G.sfx.tick(); } else if(inp.y>360&&inp.y<430&&inp.x>390&&inp.x<570) s.lock=true; }
      if(inp.keyA||s.lock||s.pt>10){ s.lock=false; const diff=Math.abs(s.ans-R.n); const p=diff===0?10:diff===1?6:diff===2?2:0; s.pts+=p; s.res.push({ans:s.ans,n:R.n,p}); s.ph='reveal'; s.pt=0; (p===10?G.sfx.perfect:p?G.sfx.good:G.sfx.bad)(); } }
    else if(s.ph==='reveal'){ if(s.pt>1.6){ s.k++; s.ph='watch'; s.pt=0; } } },
  score:s=>s.pts, live:s=>'Round '+Math.min(3,s.k+1)+'/3 · '+s.pts+' pts',
  ai(s,k,r){ if(s.ph!=='answer') return {}; s._ai=s._ai||{}; const A=s._ai; if(A.k!==s.k){ A.k=s.k; A.g=Math.max(0,s.rounds[s.k].n+Math.round(r.gauss()*(1.7-1.5*k))); A.n=s.pt+0.8; }
    if(s.pt<A.n) return {}; A.n=s.pt+0.08; if(s.ans<A.g) return {pu:true}; if(s.ans>A.g) return {pd:true}; return {keyA:true}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#2a3a4a','#0a1018']); const R=s.rounds[Math.min(2,s.k)], cols=['#e63946','#3bd16f','#1fa2ff'], names=['RED','GREEN','BLUE'];
    G.rr(c,330,60,300,50,14,'rgba(0,0,0,.4)'); G.txt(c,'Count the '+names[R.tg]+' gems!',480,85,26,cols[R.tg]);
    G.rr(c,760,330,150,110,12,'#8a5a2b','#3a2412',4); G.rr(c,750,300,170,40,10,'#a8783e','#3a2412',4); c.fillStyle='#ffcf33'; c.fillRect(825,330,20,20);
    if(s.ph==='watch') for(const it of R.items){ const a=(s.pt-it.t)/it.sp; if(a<0||a>1) continue; const x=G.lerp(-30,830,a), y=it.y+(320-it.y)*a*a-Math.sin(a*Math.PI)*60; G.gem(c,x,y,18,cols[it.ty]); }
    if(s.ph==='answer'||s.ph==='reveal'){ G.rr(c,280,230,100,80,14,'#7a5230','#2a1a0c',3); G.txt(c,'−',330,270,50); G.rr(c,580,230,100,80,14,'#7a5230','#2a1a0c',3); G.txt(c,'+',630,270,50);
      G.rr(c,400,210,160,120,18,'#2a1a0c','#ffcf33',4); G.txt(c,String(s.ans),480,270,70,'#fff');
      if(s.ph==='answer'){ G.rr(c,390,360,180,60,14,'#ffb627','#fff6d5',3); G.txt(c,'LOCK IN',480,390,26); }
      else { const rs=s.res[s.res.length-1]; G.txt(c,'Answer: '+rs.n+'  →  +'+rs.p,480,390,32,rs.p===10?'#ffcf33':'#fff'); } }
    CH.draw(c,110,500,100,look,t,{pose:'idle'});
  }
});

// 16 CRUSHER CORRIDOR -------------------------------------------
function crU(cr,t){ return (((t+cr.ph)/cr.p)%1+1)%1; }
function crH(u){ // 0 = up/safe, 1 = fully down
  if(u<0.1) return u/0.1; if(u<0.33) return 1; if(u<0.58) return 1-(u-0.33)/0.25; return 0; }
G.addGame({ id:'crusher', name:'Crusher Corridor', desc:'Stone crushers slam up and down! Dash under each one while it\'s raised. Get squished and you\'re stunned. Fastest time wins!', controls:'Press Ⓐ to dash', touch:'tap', dur:25, lower:true,
  init:r=>({cr:Array.from({length:8},()=>({p:r.range(1.2,1.9),ph:r.range(0,2)})),pos:0,dash:-1,stun:0,fin:false,ft:0,squish:0}),
  update(s,dt,inp){ if(s.fin){ s.done=true; return; } s.stun-=dt;
    if(s.dash>=0){ s.dash+=dt/0.32; const cr=s.cr[s.pos]; if(s.dash>0.2&&s.dash<0.85&&crH(crU(cr,s.t))>0.35){ s.dash=-1; s.stun=1.1; s.squish++; G.sfx.thud(); G.floatText('SQUISH!',150+s.pos*85+40,300,'#ff5a5a'); }
      else if(s.dash>=1){ s.dash=-1; s.pos++; if(s.pos>=8){ s.fin=true; s.ft=s.t; G.sfx.fanfare(); } } }
    else if(inp.press&&s.stun<=0){ s.dash=0; G.sfx.whoosh(); } },
  score:s=>s.fin?s.ft:25+(8-s.pos)*2, fmt:v=>v<25?tsec(v):'Stuck!', live:s=>'Crushers passed: '+s.pos+'/8',
  ai(s,k,r){ if(s.dash>=0||s.stun>0||s.fin) return {}; const cr=s.cr[s.pos]; const err=r.gauss()*(0.02+0.14*(1-k)); let safe=true; for(let x=0.05;x<=0.3;x+=0.03) if(crH(crU(cr,s.t+x+err))>0.25) safe=false;
    if(safe&&r()<0.25+0.6*k) return {press:true}; return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a2a2a','#140a0a']); G.floor(c,420);
    const cx=i=>150+i*85+40;
    for(let i=0;i<8;i++){ const h=crH(crU(s.cr[i],s.t)); const y=80+h*270; c.fillStyle='#2a1a1a'; c.fillRect(cx(i)-6,60,12,y-60);
      G.rr(c,cx(i)-36,y,72,70,6,'#7a6a5a','#2a1a0c',3); c.fillStyle='#5a4a3a'; for(let j=0;j<4;j++){ c.beginPath(); c.moveTo(cx(i)-36+j*18,y+70); c.lineTo(cx(i)-27+j*18,y+82); c.lineTo(cx(i)-18+j*18,y+70); c.fill(); }
      const u=crU(s.cr[i],s.t); if(u>0.85) G.txt(c,'!',cx(i),50,24,'#ffcf33'); }
    G.rr(c,cx(8)-10,320,70,100,8,'#ffcf33','#8a5a00',3); G.txt(c,'GOAL',cx(8)+25,300,18,'#ffcf33');
    let px = s.dash>=0 ? G.lerp(cx(s.pos)-42,cx(s.pos)+43,s.dash) : (s.pos===0?cx(0)-42:cx(s.pos-1)+43);
    CH.draw(c,px,422,70,look,t,{pose:s.stun>0?'sad':s.dash>=0?'run':s.fin?'win':'idle'});
  }
});

// 17 CART RUSH --------------------------------------------------
G.addGame({ id:'cart', name:'Cart Rush', desc:'Ride the mine cart down three tracks! Switch lanes to grab gems and avoid the barrels. Crashing spills 3 gems!', controls:'▲ ▼ to switch tracks', touch:'dpad', dur:15,
  init(r){ const ob=[]; let x=600; while(x<11000){ const b=r.int(0,2); ob.push({x,lane:b,type:'barrel'}); for(let l=0;l<3;l++) if(l!==b&&r()<0.55) for(let j=0;j<r.int(1,3);j++) ob.push({x:x+j*60+r.range(-20,20),lane:l,type:'gem'}); x+=r.range(200,340); }
    return {x:0,v:430,lane:1,ly:1,ob,pts:0,inv:0}; },
  update(s,dt,inp){ if(inp.pu) s.lane=Math.max(0,s.lane-1); if(inp.pd) s.lane=Math.min(2,s.lane+1); if(inp.pu||inp.pd) G.sfx.blip();
    s.ly=G.lerp(s.ly,s.lane,Math.min(1,dt*14)); s.v=Math.min(700,s.v+12*dt); s.x+=s.v*dt; s.inv-=dt;
    const cx=s.x+200; for(const o of s.ob){ if(o.got) continue; if(Math.abs(o.x-cx)<34&&Math.round(s.ly)===o.lane&&Math.abs(s.ly-o.lane)<0.4){ if(o.type==='gem'){ o.got=true; s.pts++; G.sfx.coin(); } else if(s.inv<=0){ o.got=true; s.crash=(s.crash||0)+1; s.pts=Math.max(0,s.pts-3); s.inv=1; G.sfx.hit(); } } } },
  score:s=>s.pts, live:s=>'Gems: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{n:0,tl:1}; const A=s._ai; if(s.t>=A.n){ A.n=s.t+0.3-0.22*k+r()*0.08; const hz=320+120*k, cx=s.x+200; const val=[0,0,0];
      for(const o of s.ob){ if(o.got) continue; const d=o.x-cx; if(d<-10||d>hz) continue; const w=1-d/(hz+50); val[o.lane]+= o.type==='gem'?w:(d<200?-12:-2*w); }
      for(let l=0;l<3;l++) val[l]-=Math.abs(l-s.lane)*0.3; let b=s.lane; for(let l=0;l<3;l++) if(val[l]>val[b]) b=l; if(Math.abs(b-s.lane)===2){ let ok=true; for(const o of s.ob) if(!o.got&&o.type==='barrel'&&o.lane===1&&o.x-cx>-10&&o.x-cx<120) ok=false; if(!ok) b=s.lane; } if(r()<(1-k)*0.25) b=r.int(0,2); A.tl=b; }
    return {pu:A.tl<s.lane,pd:A.tl>s.lane}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#2a2018','#0c0804']); const ly=l=>250+l*100, cam=s.x;
    for(let l=0;l<3;l++){ const y=ly(l)+30; c.fillStyle='#3a2a1a'; for(let x=-((cam)%40);x<W;x+=40) c.fillRect(x,y-4,10,14); c.fillStyle='#9aa0a6'; c.fillRect(0,y-6,W,4); c.fillRect(0,y+6,W,4); }
    for(const o of s.ob){ if(o.got) continue; const x=o.x-cam; if(x<-40||x>W+40) continue; const y=ly(o.lane);
      if(o.type==='gem') G.gem(c,x,y+5+Math.sin(t*5+o.x)*4,14,'#3bd1ff'); else { G.rr(c,x-24,y-18,48,48,8,'#8a5a2b','#3a2412',3); c.fillStyle='#3a2412'; c.fillRect(x-24,y-4,48,4); c.fillRect(x-24,y+14,48,4); } }
    const y=ly(s.ly); if(!(s.inv>0&&Math.floor(s.t*12)%2)){ CH.draw(c,200,y+8,64,look,t,{pose:'idle'}); G.rr(c,160,y-6,80,36,6,'#6a6a72','#2a2a30',3); G.circle(c,178,y+32,9,'#333'); G.circle(c,222,y+32,9,'#333'); }
  }
});

// 18 ARROW ARCHERY ----------------------------------------------
G.addGame({ id:'archery', name:'Arrow Archery', desc:'Stone targets float through the hall. Aim and fire! Bullseyes are worth 3, golden idol targets 5.', controls:'Mouse/Tap to shoot · or arrows + Ⓐ', touch:'point', dur:15,
  init(r){ const tg=[]; let tt=0; while(tt<15){ const dir=r()<0.5?1:-1, gold=r()<0.12; tg.push({t0:tt,dir,y:r.range(130,400),sp:r.range(120,240)*(gold?1.6:1),amp:r.range(0,60),fr:r.range(1,3),rad:gold?26:r.range(30,44),gold}); tt+=r.range(0.4,0.9); }
    return {tg,pts:0,cd:0,shots:[]}; },
  update(s,dt,inp){ const a=G.aim(s,inp,dt); s.cd-=dt; if(a.fire&&s.cd<=0){ s.cd=0.3; s.shots.push({x:a.x,y:a.y,t:s.t}); G.sfx.whoosh(); let hit=false;
      for(const o of s.tg){ if(o.hit) continue; const p=tgPos(o,s.t); if(!p) continue; const d=G.dist(p.x,p.y,a.x,a.y); if(d<o.rad){ o.hit=s.t; const pts=o.gold?5:d<o.rad*0.35?3:1; s.pts+=pts; hit=true; G.sfx.coin(); G.floatText('+'+pts,p.x,p.y-30,'#ffcf33'); G.burst(p.x,p.y,16,'#c9a26b'); break; } } } },
  score:s=>s.pts, live:s=>'Points: '+s.pts,
  ai(s,k,r){ s._ai=s._ai||{x:480,y:270,tg:null}; const A=s._ai; if(!A.tg||A.tg.hit||!tgPos(A.tg,s.t)){ A.tg=null; let bd=1e9; for(const o of s.tg){ if(o.hit) continue; const p=tgPos(o,s.t); if(!p||p.x<40||p.x>W-40) continue; const d=G.dist(p.x,p.y,A.x,A.y)-(o.gold?200:0); if(d<bd){bd=d;A.tg=o;} } A.e={x:r.gauss()*(4+30*(1-k)),y:r.gauss()*(4+30*(1-k))}; }
    if(!A.tg) return {}; const p=tgPos(A.tg,s.t+0.05); if(!p){ A.tg=null; return {}; } const tx=p.x+A.e.x, ty=p.y+A.e.y; const sp=(300+700*k)/30; const dx=tx-A.x, dy=ty-A.y, d=Math.hypot(dx,dy);
    if(d>sp){ A.x+=dx/d*sp; A.y+=dy/d*sp; return {moved:true,x:A.x,y:A.y}; } A.x=tx; A.y=ty; if(s.cd<=0) return {click:true,x:A.x,y:A.y}; return {moved:true,x:A.x,y:A.y}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#3a2a1a','#100804']); G.torch(c,60,200,t); G.torch(c,900,200,t);
    for(const o of s.tg){ const p=tgPos(o,s.t); if(!p) continue; if(o.hit){ const a=s.t-o.hit; if(a>0.4) continue; c.globalAlpha=1-a/0.4; }
      if(o.gold) { G.circle(c,p.x,p.y,o.rad,'#ffcf33','#8a5a00',3); G.idol(c,p.x,p.y+18,0.55,t); }
      else { G.circle(c,p.x,p.y,o.rad,'#c9a26b','#4a2e14',3); G.circle(c,p.x,p.y,o.rad*0.68,'#e63946','#4a2e14',2); G.circle(c,p.x,p.y,o.rad*0.35,'#fff6d5','#4a2e14',2); }
      c.globalAlpha=1; }
    for(const sh of s.shots){ const a=s.t-sh.t; if(a>0.3) continue; G.circle(c,sh.x,sh.y,6+a*60,null,'rgba(255,255,255,'+(1-a/0.3)+')',3); }
    CH.draw(c,480,560,110,look,t,{pose:'idle'}); G.drawCross(c,s.cx===undefined?480:s.cx,s.cy===undefined?270:s.cy,'#fff6a0');
  }
});
function tgPos(o,t){ const a=t-o.t0; if(a<0) return null; const x=o.dir>0?-50+a*o.sp:W+50-a*o.sp; if(x<-60||x>W+60) return null; return {x,y:o.y+Math.sin(a*o.fr)*o.amp}; }

// 19 SAND TIMER -------------------------------------------------
G.addGame({ id:'sand', name:'Sand Timer', desc:'Feel the flow of time! Press exactly when the target seconds have passed. The hourglass gets covered after 2 seconds… trust your inner clock!', controls:'Press Ⓐ when time is up', touch:'tap', dur:40, lower:true,
  init:r=>({tg:[r.int(4,6),r.int(7,10)],k:0,pt:0,err:0,ph:'run',res:[]}),
  update(s,dt,inp){ if(s.k>=2){ s.done=true; return; } s.pt+=dt; const T=s.tg[s.k];
    if(s.ph==='run'){ if((inp.press&&s.pt>0.3)||s.pt>T+4){ const e=Math.min(4,Math.abs(s.pt-T)); s.err+=e; s.res.push({e,at:s.pt}); s.ph='show'; s.pt=0; (e<0.15?G.sfx.perfect:e<0.5?G.sfx.good:G.sfx.bad)(); } }
    else if(s.pt>2){ s.k++; s.ph='run'; s.pt=0; } },
  score:s=>Math.round(s.err*100)/100, fmt:v=>v.toFixed(2)+'s off', live:s=>'Round '+Math.min(2,s.k+1)+'/2',
  ai(s,k,r){ if(s.ph!=='run') return {}; s._ai=s._ai||{}; const A=s._ai; if(A.k!==s.k){ A.k=s.k; A.at=s.tg[s.k]+r.gauss()*(0.05+0.8*(1-k)); }
    if(s.pt>=A.at) return {press:true}; return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#4a3a1a','#1a1006']); const T=s.tg[Math.min(1,s.k)];
    G.txt(c,'Press at exactly '+T+' seconds!',480,90,36,'#fff6a0');
    const hide=s.ph==='run'&&s.pt>2; const f=Math.min(1,s.pt/T);
    c.save(); c.translate(480,290); G.rr(c,-80,-150,160,20,6,'#8a5a2b'); G.rr(c,-80,130,160,20,6,'#8a5a2b');
    c.fillStyle='rgba(200,230,255,.25)'; c.beginPath(); c.moveTo(-60,-130); c.lineTo(60,-130); c.lineTo(8,0); c.lineTo(60,130); c.lineTo(-60,130); c.lineTo(-8,0); c.closePath(); c.fill(); c.strokeStyle='#ddd'; c.lineWidth=3; c.stroke();
    if(s.ph==='run'){ c.fillStyle='#e8c070'; const top=(1-f)*120; c.beginPath(); c.moveTo(-top/2,-10-top+10); c.lineTo(top/2,-10-top+10); c.lineTo(0,-5); c.fill(); const b=f*110; c.beginPath(); c.moveTo(-60*Math.min(1,b/60)-5,130); c.lineTo(60*Math.min(1,b/60)+5,130); c.lineTo(0,130-b); c.fill(); }
    if(hide){ G.rr(c,-110,-170,220,340,30,'#6a1a2a','#2a0a10',4); c.fillStyle='#ffcf33'; for(let i=0;i<5;i++) G.circle(c,-80+i*40,150,6,'#ffcf33'); G.txt(c,'?',0,0,90,'#ffcf33'); }
    c.restore();
    if(s.ph==='run'&&!hide) G.txt(c,s.pt.toFixed(1),480,500,30,'#fff'); if(s.ph==='run'&&hide) G.txt(c,'…',480,500,30,'#fff');
    if(s.ph==='show'){ const rs=s.res[s.res.length-1]; G.txt(c,'You pressed at '+rs.at.toFixed(2)+'s',480,470,30,'#fff'); G.txt(c,rs.e<0.15?'INCREDIBLE!':rs.e<0.5?'Nice timing!':'Way off!',480,510,30,rs.e<0.5?'#3bd16f':'#ff5a5a'); }
    CH.draw(c,150,500,110,look,t,{pose:'idle'});
  }
});

// 20 BAT SWARM --------------------------------------------------
G.addGame({ id:'bats', name:'Bat Swarm', desc:'Bats are swooping in from both sides! Swat them when they enter the strike zone. Golden bats are worth 3. Swinging at nothing costs a point!', controls:'◀ ▶ to swat', touch:'lr', dur:15,
  init(r){ const b=[]; let tt=0.5; while(tt<15){ b.push({t0:tt,side:r()<0.5?-1:1,sp:r.range(260,360)+tt*12,y:r.range(300,400),gold:r()<0.12}); if(tt>6&&r()<0.25) b.push({t0:tt+0.05,side:r()<0.5?-1:1,sp:r.range(260,360)+tt*12,y:r.range(300,400),gold:false}); tt+=r.range(0.35,0.8)-tt*0.012; } return {b,pts:0,sw:0,swt:-9}; },
  update(s,dt,inp){ const side=inp.pl?-1:inp.pr?1:0;
    for(const o of s.b){ if(o.gone) continue; const x=batX(o,s.t); if(Math.abs(x-480)<40){ o.gone=true; s.pts=Math.max(0,s.pts-1); G.sfx.hit(); } }
    if(side){ s.sw=side; s.swt=s.t; G.sfx.whoosh(); let hit=null; for(const o of s.b){ if(o.gone||o.side!==side) continue; const dx=Math.abs(batX(o,s.t)-480); if(dx<170&&dx>=40){ hit=o; break; } }
      if(hit){ hit.gone=true; const p=hit.gold?3:1; s.pts+=p; G.sfx.coin(); G.floatText('+'+p,batX(hit,s.t),hit.y-30,'#ffcf33'); } else { s.pts=Math.max(0,s.pts-1); } } },
  score:s=>s.pts, live:s=>'Swats: '+s.pts,
  ai(s,k,r){ for(const o of s.b){ if(o.gone) continue; const dx=Math.abs(batX(o,s.t)-480); if(dx<170){ if(o.aiR===undefined){ o.aiR=s.t+0.04+(1-k)*0.28+Math.abs(r.gauss())*0.05; o.aiW=r()<(1-k)*0.08; } if(s.t>=o.aiR&&!o.aiD){ o.aiD=true; const sd=o.aiW?-o.side:o.side; return sd<0?{pl:true}:{pr:true}; } } } return {}; },
  draw(c,s,look,t){ G.stoneBg(c,t,['#1a1a2a','#06060c']); G.floor(c,440,'#2a2a3a','#1a1a26');
    c.fillStyle='rgba(255,220,100,.08)'; c.fillRect(310,250,130,190); c.fillRect(520,250,130,190);
    for(const o of s.b){ if(o.gone) continue; const x=batX(o,s.t); if(x<-40||x>W+40) continue; const fl=Math.sin(t*30+o.t0*10)*0.6; c.save(); c.translate(x,o.y); c.scale(-o.side,1);
      c.fillStyle=o.gold?'#ffcf33':'#3a2a4a'; c.beginPath(); c.ellipse(0,0,14,11,0,0,7); c.fill();
      c.beginPath(); c.moveTo(-4,-2); c.quadraticCurveTo(-24,-20*fl-10,-40,-4*fl); c.lineTo(-28,4); c.lineTo(-16,2); c.closePath(); c.fill(); c.beginPath(); c.moveTo(4,-2); c.quadraticCurveTo(24,-20*fl-10,40,-4*fl); c.lineTo(28,4); c.lineTo(16,2); c.closePath(); c.fill();
      G.circle(c,-5,-3,2.5,'#ff3030'); G.circle(c,5,-3,2.5,'#ff3030'); c.restore(); }
    const sw=s.t-s.swt<0.15; CH.draw(c,480,442,96,look,t,{pose:sw?'jump':'idle',dir:s.sw||1});
    if(sw){ c.strokeStyle='rgba(255,255,255,.8)'; c.lineWidth=6; c.beginPath(); c.arc(480,360,110,s.sw>0?-0.8:Math.PI-0.8,s.sw>0?0.8:Math.PI+0.8); c.stroke(); }
  }
});
function batX(o,t){ const a=t-o.t0; return o.side<0? -40+a*o.sp : W+40-a*o.sp; }
})();
