// Temple of Trials — core engine: canvas, input, audio, RNG, drawing helpers
(function(){
const G = window.G = {};
const W = G.W = 960, H = G.H = 540;
G.FONT = "'Lilita One','Arial Black',Impact,sans-serif";
G.BODY = "'Nunito','Segoe UI',Arial,sans-serif";

// ---------- RNG ----------
G.makeRng = function(seed){
  let a = (seed>>>0) || 1;
  const r = function(){ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  r.range = (lo,hi)=>lo+(hi-lo)*r();
  r.int = (lo,hi)=>Math.floor(lo+(hi-lo+1)*r());
  r.pick = arr=>arr[Math.floor(r()*arr.length)];
  r.chance = p=>r()<p;
  r.gauss = ()=>{ let u=0,v=0; while(!u)u=r(); while(!v)v=r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
  r.shuffle = arr=>{ for(let i=arr.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];} return arr; };
  return r;
};
G.clamp=(v,a,b)=>v<a?a:v>b?b:v;
G.lerp=(a,b,t)=>a+(b-a)*t;
G.ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
G.easeOutBack=t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
G.dist=(ax,ay,bx,by)=>Math.hypot(ax-bx,ay-by);

// ---------- Canvas ----------
let canvas, ctx, scale=1;
G.initCanvas = function(el){
  canvas = el; ctx = G.ctx = el.getContext('2d');
  const fit = ()=>{
    const portrait = innerHeight > innerWidth;
    const availH = portrait && G.touch ? innerHeight*0.62 : innerHeight;
    const s = Math.min(innerWidth/W, availH/H);
    const dpr = Math.min(window.devicePixelRatio||1, 2);
    el.style.width = Math.floor(W*s)+'px'; el.style.height = Math.floor(H*s)+'px';
    el.width = Math.floor(W*s*dpr); el.height = Math.floor(H*s*dpr);
    scale = s*dpr; G.cssScale = s;
    document.body.classList.toggle('portrait', portrait);
  };
  addEventListener('resize', fit); fit(); G.refit = fit;
};
G.begin = function(){ ctx.setTransform(scale,0,0,scale,0,0); };

// ---------- Input ----------
const keys = {}, edge = {}, rawK = {}, rawE = {};
const KEYMAP = { ' ':'a', 'Enter':'a', 'z':'a', 'Z':'a', 'x':'a', 'X':'a',
  'ArrowLeft':'l','a':'l','A':'l','ArrowRight':'r','d':'r','D':'r','ArrowUp':'u','w':'u','W':'u','ArrowDown':'d','s':'d','S':'d',
  'Escape':'esc','p':'esc','P':'esc' };
G.pointer = {x:W/2,y:H/2,down:false,clicked:false,moved:false};
G.touch = ('ontouchstart' in window) || navigator.maxTouchPoints>0;
function press(k){ if(!keys[k]) edge[k]=true; keys[k]=true; G.audioUnlock(); }
function release(k){ keys[k]=false; }
G.press = press; G.release = release;
addEventListener('keydown', e=>{
  if(e.target && (e.target.tagName==='INPUT'||e.target.tagName==='SELECT')) return;
  rawK[e.code]=true; if(!e.repeat) rawE[e.code]=true;
  const k = KEYMAP[e.key]; if(!k) return;
  e.preventDefault(); if(!e.repeat) press(k);
});
addEventListener('keyup', e=>{ rawK[e.code]=false; const k=KEYMAP[e.key]; if(k) release(k); });
addEventListener('blur', ()=>{ for(const k in keys) keys[k]=false; for(const k in rawK) rawK[k]=false; });
G.bindPointer = function(el){
  const pos = e=>{ const r=el.getBoundingClientRect(); G.pointer.x=(e.clientX-r.left)/r.width*W; G.pointer.y=(e.clientY-r.top)/r.height*H; };
  el.addEventListener('pointerdown', e=>{ e.preventDefault(); pos(e); G.pointer.down=true; G.pointer.clicked=true; press('tap'); });
  el.addEventListener('pointermove', e=>{ pos(e); G.pointer.moved=true; });
  addEventListener('pointerup', ()=>{ G.pointer.down=false; release('tap'); });
  el.addEventListener('contextmenu', e=>e.preventDefault());
};
// Snapshot of input for this frame (used by minigames + menus)
G.readInput = function(){
  const p = G.pointer;
  const inp = {
    press: !!(edge.a||edge.tap), held: !!(keys.a||keys.tap),
    left: !!keys.l, right: !!keys.r, up: !!keys.u, down: !!keys.d,
    pl: !!edge.l, pr: !!edge.r, pu: !!edge.u, pd: !!edge.d,
    click: p.clicked, x: p.x, y: p.y, mdown: p.down, moved: p.moved,
    esc: !!edge.esc, keyA: !!edge.a, raw:{k:Object.assign({},rawK), e:Object.assign({},rawE)}
  };
  for(const k in rawE) delete rawE[k];
  for(const k in edge) edge[k]=false; p.clicked=false; p.moved=false;
  return inp;
};
G.SETS={ wasd:{u:['KeyW'],d:['KeyS'],l:['KeyA'],r:['KeyD'],a:['Space','KeyF','KeyE','KeyQ']}, arrows:{u:['ArrowUp'],d:['ArrowDown'],l:['ArrowLeft'],r:['ArrowRight'],a:['Enter','NumpadEnter','ShiftRight','Slash','Numpad0','ControlRight']} };
G.fromSet=function(raw,set){ const any=(m,l)=>l.some(c=>m[c]); const K=raw.k,E=raw.e;
  return {press:any(E,set.a),held:any(K,set.a),left:any(K,set.l),right:any(K,set.r),up:any(K,set.u),down:any(K,set.d),pl:any(E,set.l),pr:any(E,set.r),pu:any(E,set.u),pd:any(E,set.d),click:false,x:G.W/2,y:G.H/2,mdown:false}; };
G.emptyInput = ()=>({press:false,held:false,left:false,right:false,up:false,down:false,pl:false,pr:false,pu:false,pd:false,click:false,x:W/2,y:H/2,mdown:false});

// ---------- Audio ----------
let ac=null, master=null, musicGain=null;
G.muted = localStorage.getItem('tot_mute')==='1';
G.musicOn = localStorage.getItem('tot_music')!=='0' && localStorage.getItem('geo_music_on')!=='0';
G.audioUnlock = function(){
  if(ac){ if(ac.state==='suspended') ac.resume(); return; }
  try{
    ac = new (window.AudioContext||window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = G.muted?0:0.5; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = G.musicOn?0.22:0; musicGain.connect(master);
  }catch(e){ ac=null; }
};
G.setMute = m=>{ G.muted=m; localStorage.setItem('tot_mute',m?'1':'0'); if(master) master.gain.value=m?0:0.5; };
G.setMusic = m=>{ G.musicOn=m; localStorage.setItem('tot_music',m?'1':'0'); if(musicGain) musicGain.gain.value=m?0.22:0; };
function tone(freq,dur,type='square',vol=0.2,slide=0,delay=0,dest){
  if(!ac||G.silent) return; const t=ac.currentTime+delay;
  const o=ac.createOscillator(), g=ac.createGain();
  o.type=type; o.frequency.setValueAtTime(freq,t);
  if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,freq+slide),t+dur);
  g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+0.01); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(dest||master); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur,vol=0.2,filt=1200,delay=0,dest){
  if(!ac||G.silent) return; const t=ac.currentTime+delay;
  const len=Math.floor(ac.sampleRate*dur), buf=ac.createBuffer(1,len,ac.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*(1-i/len);
  const s=ac.createBufferSource(); s.buffer=buf; const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=filt;
  const g=ac.createGain(); g.gain.value=vol; s.connect(f); f.connect(g); g.connect(dest||master); s.start(t);
}
G.sfx = {
  blip:()=>tone(660,0.07,'square',0.12),
  select:()=>{tone(520,0.06,'square',0.12);tone(780,0.08,'square',0.12,0,0.05);},
  coin:()=>{tone(988,0.06,'square',0.13);tone(1319,0.18,'square',0.13,0,0.06);},
  lose:()=>{tone(300,0.15,'sawtooth',0.15,-120);},
  hit:()=>{noise(0.2,0.35,800);tone(120,0.2,'square',0.15,-60);},
  jump:()=>tone(300,0.15,'square',0.12,400),
  step:()=>tone(200+Math.random()*60,0.05,'triangle',0.2),
  whoosh:()=>noise(0.25,0.2,2500),
  thud:()=>{noise(0.15,0.4,300);tone(80,0.2,'sine',0.3,-30);},
  tick:()=>tone(1200,0.03,'square',0.08),
  good:()=>{tone(660,0.08,'triangle',0.2);tone(990,0.12,'triangle',0.2,0,0.07);},
  perfect:()=>{[660,880,1320].forEach((f,i)=>tone(f,0.1,'triangle',0.2,0,i*0.05));},
  bad:()=>tone(180,0.2,'square',0.13,-60),
  magic:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,0.15,'sine',0.15,0,i*0.06));},
  fanfare:()=>{[[523,0],[659,.12],[784,.24],[1047,.36],[784,.52],[1047,.62]].forEach(([f,d])=>{tone(f,0.25,'square',0.12,0,d);tone(f/2,0.25,'triangle',0.15,0,d);});},
  sad:()=>{[392,370,349,330].forEach((f,i)=>tone(f,0.3,'triangle',0.18,0,i*0.25));},
  count:()=>tone(440,0.12,'square',0.15),
  go:()=>tone(880,0.3,'square',0.15),
  drum:()=>{tone(90,0.15,'sine',0.4,-40);noise(0.05,0.15,500);},
  rattle:()=>{for(let i=0;i<5;i++) noise(0.03,0.15,4000,i*0.04);},
  snake:()=>{noise(0.6,0.15,6000);tone(500,0.6,'sawtooth',0.05,-300);},
  vine:()=>{[392,494,587,784].forEach((f,i)=>tone(f,0.12,'triangle',0.18,0,i*0.07));},
  roll:()=>{for(let i=0;i<6;i++) noise(0.04,0.2,2000,i*0.05);}
};
// Background music: tribal marimba loop
let musicTimer=null, musicStep=0, musicMode='board';
const SCALE=[0,3,5,7,10,12,15];
const PAT={board:{bpm:112,root:220,mel:[0,2,4,2,5,4,2,1,0,2,4,6,5,4,2,-1]}, mini:{bpm:150,root:262,mel:[0,0,4,0,5,4,2,0,0,0,4,0,6,5,4,2]}, win:{bpm:130,root:262,mel:[0,2,4,5,6,5,4,6,6,-1,6,-1,6,5,6,-1]}};
G.music = function(mode){
  musicMode = mode; if(musicTimer) clearInterval(musicTimer); musicTimer=null;
  if(!mode) return;
  const p=PAT[mode]; musicStep=0;
  musicTimer=setInterval(()=>{
    if(!ac||!G.musicOn||document.hidden) {musicStep++;return;}
    const i=musicStep%16, n=p.mel[i];
    if(n>=0){ const f=p.root*Math.pow(2,SCALE[n]/12); tone(f,0.18,'triangle',0.35,0,0,musicGain); tone(f*2,0.08,'sine',0.12,0,0,musicGain); }
    if(i%4===0) { tone(70,0.18,'sine',0.7,-30,0,musicGain); }
    if(i%4===2) noise(0.05,0.25,3000,0,musicGain);
    if(i%8===6) tone(140,0.1,'sine',0.4,-40,0,musicGain);
    if(i%16===0){ const b=p.root/2*Math.pow(2,SCALE[Math.floor(musicStep/16)%2?3:0]/12); tone(b,0.9,'sawtooth',0.08,0,0,musicGain); }
    musicStep++;
  }, 60000/p.bpm/2);
};

// ---------- Drawing helpers ----------
G.rr = function(c,x,y,w,h,r,fill,stroke,lw){
  r=Math.min(r,w/2,h/2); c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath();
  if(fill){c.fillStyle=fill;c.fill();} if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke();}
};
G.txt = function(c,s,x,y,size=24,color='#fff',align='center',opts={}){
  c.font=(opts.weight||'')+' '+size+'px '+(opts.font||G.FONT); c.textAlign=align; c.textBaseline=opts.base||'middle';
  if(opts.outline!==false){ c.lineJoin='round'; c.lineWidth=opts.ow||Math.max(3,size/6); c.strokeStyle=opts.oc||'rgba(30,15,5,.9)'; c.strokeText(s,x,y); }
  c.fillStyle=color; c.fillText(s,x,y);
};
G.circle=(c,x,y,r,fill,stroke,lw)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw||2;c.stroke();}};
G.wrapText=function(c,s,x,y,maxW,lh,size,color,align='center'){
  c.font=size+'px '+G.BODY; const words=s.split(' '); let line='', lines=[];
  for(const w of words){ const t=line?line+' '+w:w; if(c.measureText(t).width>maxW&&line){lines.push(line);line=w;} else line=t; }
  if(line) lines.push(line);
  lines.forEach((l,i)=>G.txt(c,l,x,y+i*lh,size,color,align,{font:G.BODY,weight:'800',ow:4}));
  return lines.length;
};
// Stone wall background
G.stoneBg = function(c,t,tint){
  const g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,tint?tint[0]:'#3b2a1c'); g.addColorStop(1,tint?tint[1]:'#1c120b');
  c.fillStyle=g; c.fillRect(0,0,W,H);
  c.strokeStyle='rgba(0,0,0,.25)'; c.lineWidth=2;
  for(let y=0;y<H;y+=40){ c.beginPath(); c.moveTo(0,y); c.lineTo(W,y); c.stroke();
    const off=(y/40)%2?0:40; for(let x=off;x<W;x+=80){ c.beginPath(); c.moveTo(x,y); c.lineTo(x,y+40); c.stroke(); } }
  c.fillStyle='rgba(255,220,150,.04)';
  for(let y=0;y<H;y+=40) c.fillRect(0,y+2,W,3);
};
G.torch = function(c,x,y,t,s=1){
  c.save(); c.translate(x,y); c.scale(s,s);
  const gl=c.createRadialGradient(0,-20,2,0,-20,70); gl.addColorStop(0,'rgba(255,180,60,.45)'); gl.addColorStop(1,'rgba(255,120,20,0)');
  c.fillStyle=gl; c.beginPath(); c.arc(0,-20,70,0,7); c.fill();
  c.fillStyle='#5a3a1e'; c.fillRect(-4,-8,8,30); G.rr(c,-9,-12,18,8,3,'#8a6a3a');
  const f=Math.sin(t*20+x)*2, f2=Math.cos(t*14+y)*2;
  c.fillStyle='#ff6a00'; c.beginPath(); c.moveTo(-9,-12); c.quadraticCurveTo(-10+f,-30,0+f2,-44+f); c.quadraticCurveTo(10+f,-30,9,-12); c.fill();
  c.fillStyle='#ffd23f'; c.beginPath(); c.moveTo(-5,-12); c.quadraticCurveTo(-5+f2,-24,0+f,-32+f2); c.quadraticCurveTo(5,-24,5,-12); c.fill();
  c.restore();
};
G.coinIcon=function(c,x,y,r=10){ G.circle(c,x,y,r,'#ffcf33','#a26b00',2); G.circle(c,x,y,r*0.55,null,'#e8a800',1.5); };
G.gem=function(c,x,y,r,col){
  c.save(); c.translate(x,y); c.beginPath(); c.moveTo(0,-r); c.lineTo(r*.85,-r*.2); c.lineTo(0,r); c.lineTo(-r*.85,-r*.2); c.closePath();
  c.fillStyle=col; c.fill(); c.strokeStyle='rgba(0,0,0,.5)'; c.lineWidth=2; c.stroke();
  c.fillStyle='rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(0,-r); c.lineTo(-r*.85,-r*.2); c.lineTo(-r*.2,-r*.2); c.closePath(); c.fill(); c.restore();
};
G.idol=function(c,x,y,s=1,t=0){
  c.save(); c.translate(x,y); c.scale(s,s);
  const gl=c.createRadialGradient(0,-20,2,0,-20,45); gl.addColorStop(0,'rgba(255,230,120,'+(0.4+0.2*Math.sin(t*4))+')'); gl.addColorStop(1,'rgba(255,200,0,0)');
  c.fillStyle=gl; c.beginPath(); c.arc(0,-20,45,0,7); c.fill();
  c.fillStyle='#f2b705'; c.strokeStyle='#8a5a00'; c.lineWidth=2;
  c.beginPath(); c.ellipse(0,-30,12,13,0,0,7); c.fill(); c.stroke();
  G.rr(c,-11,-20,22,22,5,'#f2b705','#8a5a00',2); G.rr(c,-15,0,30,7,2,'#d99a00','#8a5a00',2);
  c.fillStyle='#5a3600'; c.fillRect(-6,-34,4,3); c.fillRect(2,-34,4,3); c.fillRect(-4,-25,8,2);
  c.restore();
};
// Particles
G.particles=[];
G.burst=function(x,y,n,col,spd=200,life=0.7,size=4){ for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=spd*(0.3+Math.random()*0.7); G.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-spd*0.3,life,max:life,col,size});} };
G.drawParticles=function(c,dt){
  for(let i=G.particles.length-1;i>=0;i--){ const p=G.particles[i]; p.life-=dt; if(p.life<=0){G.particles.splice(i,1);continue;}
    p.vy+=500*dt; p.x+=p.vx*dt; p.y+=p.vy*dt; c.globalAlpha=Math.max(0,p.life/p.max); c.fillStyle=p.col; c.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size); }
  c.globalAlpha=1;
};
// Floating texts
G.floaters=[];
G.floatText=(s,x,y,col='#fff',size=26)=>G.floaters.push({s,x,y,col,size,life:1});
G.drawFloaters=function(c,dt){ for(let i=G.floaters.length-1;i>=0;i--){const f=G.floaters[i]; f.life-=dt; f.y-=40*dt; if(f.life<=0){G.floaters.splice(i,1);continue;} c.globalAlpha=Math.min(1,f.life*2); G.txt(c,f.s,f.x,f.y,f.size,f.col); } c.globalAlpha=1; };

// Simple canvas buttons with keyboard navigation
G.Buttons = function(){ this.list=[]; this.sel=0; };
G.Buttons.prototype.set=function(list){ this.list=list; this.sel=Math.min(this.sel,list.length-1); if(this.sel<0)this.sel=0; };
G.Buttons.prototype.update=function(inp){
  const L=this.list; if(!L.length) return;
  if(inp.pl||inp.pu){ this.sel=(this.sel-1+L.length)%L.length; G.sfx.blip(); }
  if(inp.pr||inp.pd){ this.sel=(this.sel+1)%L.length; G.sfx.blip(); }
  if(inp.click){ for(let i=0;i<L.length;i++){const b=L[i]; if(inp.x>=b.x&&inp.x<=b.x+b.w&&inp.y>=b.y&&inp.y<=b.y+b.h&&!b.disabled){ this.sel=i; G.sfx.select(); b.cb(); return true; } } return false; }
  if(inp.keyA){ const b=L[this.sel]; if(b&&!b.disabled){ G.sfx.select(); b.cb(); return true; } }
  return false;
};
G.Buttons.prototype.draw=function(c,t){
  this.list.forEach((b,i)=>{
    const on=i===this.sel, pulse=on?Math.sin(t*6)*2:0;
    G.rr(c,b.x-pulse,b.y-pulse,b.w+pulse*2,b.h+pulse*2,12,b.disabled?'#5b4a3a':(on?(b.color||'#ffb627'):'#7a5230'),on?'#fff6d5':'#2a1a0c',on?4:3);
    const L=String(b.label).split('\n'), sz=b.size||22; L.forEach((ln,k)=>G.txt(c,ln,b.x+b.w/2,b.y+b.h/2+1+(k-(L.length-1)/2)*sz*1.15,k?sz*0.95:sz,b.disabled?'#a99':(k?'#ffcf33':'#fff')));
  });
};
})();
