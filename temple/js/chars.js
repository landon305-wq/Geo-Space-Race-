// Temple of Trials — explorer characters
(function(){
const C = G.CHAR = {
  skins: ['#ffd9b8','#f1c09a','#d9a074','#b57a50','#8a5634','#5e3a22','#9be08a','#9fc9ff'],
  outfits: ['#e63946','#ff8c1a','#ffd23f','#3bb273','#1fa2ff','#5b5bd6','#b04fd6','#ff5fa2','#f4f1de','#3a3a3a'],
  hats: ['none','explorer','crown','headband','wizard','horns','leaf','fez','pharaoh','cap'],
  eyes: ['dots','happy','shades','sleepy','star','angry','wink'],
  accs: ['none','scarf','cape','backpack','necklace','bowtie','torch'],
  hatNames: {none:'None',explorer:'Explorer Hat',crown:'Crown',headband:'Headband',wizard:'Wizard Hat',horns:'Viking Horns',leaf:'Leaf Sprout',fez:'Fez',pharaoh:'Pharaoh',cap:'Ball Cap'},
  eyeNames: {dots:'Classic',happy:'Happy',shades:'Shades',sleepy:'Sleepy',star:'Starry',angry:'Fierce',wink:'Wink'},
  accNames: {none:'None',scarf:'Scarf',cape:'Hero Cape',backpack:'Backpack',necklace:'Gold Chain',bowtie:'Bow Tie',torch:'Torch'}
};
C.random = function(r){ r=r||Math.random; const pick=a=>a[Math.floor(r()*a.length)];
  return {skin:pick(C.skins), outfit:pick(C.outfits), hat:pick(C.hats.slice(1)), eyes:pick(C.eyes), acc:pick(C.accs), hatColor:pick(C.outfits)}; };
C.presets = [
  {name:'Indy Bones', skin:'#f1c09a', outfit:'#8a5a2b', hat:'explorer', eyes:'dots', acc:'scarf', hatColor:'#6b4423'},
  {name:'Cleo', skin:'#d9a074', outfit:'#1fa2ff', hat:'pharaoh', eyes:'wink', acc:'necklace', hatColor:'#ffd23f'},
  {name:'Raz', skin:'#9be08a', outfit:'#b04fd6', hat:'wizard', eyes:'star', acc:'cape', hatColor:'#5b5bd6'},
  {name:'Tikka', skin:'#8a5634', outfit:'#ff5fa2', hat:'leaf', eyes:'happy', acc:'backpack', hatColor:'#3bb273'},
  {name:'Bruno', skin:'#ffd9b8', outfit:'#e63946', hat:'horns', eyes:'angry', acc:'bowtie', hatColor:'#f4f1de'},
  {name:'Zuri', skin:'#5e3a22', outfit:'#3bb273', hat:'headband', eyes:'shades', acc:'torch', hatColor:'#ff8c1a'},
];
function shade(hex,amt){ let n=parseInt(hex.slice(1),16); let r=(n>>16)+amt,g=(n>>8&255)+amt,b=(n&255)+amt; r=G.clamp(r,0,255);g=G.clamp(g,0,255);b=G.clamp(b,0,255); return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1); }
C.shade = shade;

// Draw explorer with feet at (x,y), total height ~size. opts: {pose:'idle'|'run'|'jump'|'win'|'sad'|'climb', dir:1|-1, t}
C.draw = function(c,x,y,size,look,t=0,opts={}){
  const pose=opts.pose||'idle', dir=opts.dir||1;
  const s=size/100; c.save(); c.translate(x,y); c.scale(s*dir,s);
  let bob=0, legA=0, armA=0;
  if(pose==='idle'){ bob=Math.sin(t*3)*1.5; armA=Math.sin(t*3)*0.1; }
  if(pose==='run'){ bob=Math.abs(Math.sin(t*14))*-4; legA=Math.sin(t*14)*0.7; armA=-Math.sin(t*14)*0.8; }
  if(pose==='jump'){ legA=0.5; armA=-2.2; }
  if(pose==='win'){ bob=-Math.abs(Math.sin(t*8))*10; armA=-2.6+Math.sin(t*16)*0.3; }
  if(pose==='sad'){ bob=2; armA=0.2; }
  if(pose==='climb'){ legA=Math.sin(t*10)*0.5; armA=-2.5+Math.sin(t*10)*0.5; }
  const out=look.outfit||'#e63946', skin=look.skin||'#f1c09a', dark=shade(out,-50);
  // shadow
  c.fillStyle='rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(0,0,24,6,0,0,7); c.fill();
  c.translate(0,bob);
  // cape (behind)
  if(look.acc==='cape'){ c.fillStyle=shade(out,-70); c.beginPath(); c.moveTo(-14,-62); c.lineTo(14,-62); c.lineTo(22+Math.sin(t*6)*3,-14); c.lineTo(-22+Math.sin(t*6+1)*3,-14); c.closePath(); c.fill(); }
  if(look.acc==='backpack'){ G.rr(c,-26,-58,14,30,5,'#8a5a2b','#3a2412',2); }
  // legs
  const leg=(ang,lx)=>{ c.save(); c.translate(lx,-24); c.rotate(ang); G.rr(c,-5,0,10,20,4,dark); G.rr(c,-6,16,14,8,4,'#3a2412'); c.restore(); };
  leg(legA,-7); leg(-legA,7);
  // body
  G.rr(c,-17,-62,34,42,12,out,shade(out,-80),3);
  c.fillStyle=shade(out,25); G.rr(c,-12,-58,10,22,5,shade(out,30));
  // belt
  c.fillStyle='#4a2e14'; c.fillRect(-17,-30,34,5); c.fillStyle='#ffcf33'; c.fillRect(-4,-31,8,7);
  // arms
  const arm=(ang,ax,front)=>{ c.save(); c.translate(ax,-56); c.rotate(ang); G.rr(c,-4.5,0,9,22,4,out,shade(out,-80),2); G.circle(c,0,24,5.5,skin,shade(skin,-60),2);
    if(front&&look.acc==='torch'){ c.fillStyle='#5a3a1e'; c.fillRect(-2,20,4,16); c.fillStyle='#ff8c1a'; c.beginPath(); c.arc(0,38,5+Math.sin(t*20),0,7); c.fill(); c.fillStyle='#ffd23f'; c.beginPath(); c.arc(0,38,2.5,0,7); c.fill(); }
    c.restore(); };
  arm(-armA*0.6+0.25,-17,false); arm(armA+ -0.25,17,true);
  // accessories on body
  if(look.acc==='scarf'){ G.rr(c,-16,-66,32,9,4,'#e8d5a8','#8a6a3a',2); c.fillStyle='#e8d5a8'; c.fillRect(8,-60,7,14+Math.sin(t*5)*2); }
  if(look.acc==='necklace'){ c.strokeStyle='#ffcf33'; c.lineWidth=3; c.beginPath(); c.arc(0,-62,11,0.2,Math.PI-0.2); c.stroke(); G.gem(c,0,-49,5,'#1fa2ff'); }
  if(look.acc==='bowtie'){ c.fillStyle='#e63946'; c.beginPath(); c.moveTo(0,-60); c.lineTo(-9,-65); c.lineTo(-9,-55); c.closePath(); c.moveTo(0,-60); c.lineTo(9,-65); c.lineTo(9,-55); c.closePath(); c.fill(); G.circle(c,0,-60,3,'#b0222f'); }
  // head
  const hy=-82;
  G.circle(c,0,hy,22,skin,shade(skin,-70),3);
  G.circle(c,-15,hy+8,4,'rgba(255,120,120,.35)'); G.circle(c,15,hy+8,4,'rgba(255,120,120,.35)');
  // eyes
  const blink = (Math.sin(t*1.3+x)>0.985);
  c.fillStyle='#1a1008'; c.strokeStyle='#1a1008'; c.lineWidth=2.5;
  const ex=8, ey=hy+1;
  switch(look.eyes){
    case 'happy': c.beginPath(); c.arc(-ex,ey+2,4,Math.PI*1.1,Math.PI*1.9); c.stroke(); c.beginPath(); c.arc(ex,ey+2,4,Math.PI*1.1,Math.PI*1.9); c.stroke(); break;
    case 'shades': G.rr(c,-17,ey-5,14,9,3,'#111'); G.rr(c,3,ey-5,14,9,3,'#111'); c.fillRect(-4,ey-3,8,2); c.fillStyle='rgba(255,255,255,.5)'; c.fillRect(-14,ey-3,4,2); c.fillRect(6,ey-3,4,2); break;
    case 'sleepy': c.beginPath(); c.moveTo(-ex-4,ey); c.lineTo(-ex+4,ey); c.moveTo(ex-4,ey); c.lineTo(ex+4,ey); c.stroke(); break;
    case 'star': [-ex,ex].forEach(px=>{ c.save(); c.translate(px,ey); c.fillStyle='#ffcf33'; c.strokeStyle='#7a4a00'; c.lineWidth=1.2; c.beginPath(); for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2, r=i%2?2.5:6; c.lineTo(Math.cos(a)*r,Math.sin(a)*r);} c.closePath(); c.fill(); c.stroke(); c.restore(); }); break;
    case 'angry': G.circle(c,-ex,ey+1,3.2,'#1a1008'); G.circle(c,ex,ey+1,3.2,'#1a1008'); c.beginPath(); c.moveTo(-ex-5,ey-7); c.lineTo(-ex+4,ey-4); c.moveTo(ex+5,ey-7); c.lineTo(ex-4,ey-4); c.stroke(); break;
    case 'wink': G.circle(c,-ex,ey,3.5,'#1a1008'); c.beginPath(); c.moveTo(ex-4,ey); c.quadraticCurveTo(ex,ey-4,ex+4,ey); c.stroke(); break;
    default: if(blink){ c.beginPath(); c.moveTo(-ex-3,ey); c.lineTo(-ex+3,ey); c.moveTo(ex-3,ey); c.lineTo(ex+3,ey); c.stroke(); } else { G.circle(c,-ex,ey,3.5,'#1a1008'); G.circle(c,ex,ey,3.5,'#1a1008'); G.circle(c,-ex+1,ey-1.2,1.2,'#fff'); G.circle(c,ex+1,ey-1.2,1.2,'#fff'); }
  }
  // mouth
  c.strokeStyle='#5a2010'; c.lineWidth=2.5; c.beginPath();
  if(pose==='sad') c.arc(0,hy+15,5,Math.PI*1.15,Math.PI*1.85); else if(pose==='win'){ c.fillStyle='#5a2010'; c.arc(0,hy+9,6,0,Math.PI); c.fill(); } else c.arc(0,hy+9,5,0.2,Math.PI-0.2);
  c.stroke();
  // hat
  const hc=look.hatColor||shade(out,-30);
  switch(look.hat){
    case 'explorer': c.fillStyle='#a8783e'; c.beginPath(); c.ellipse(0,hy-14,32,7,0,0,7); c.fill(); c.strokeStyle='#5a3a1e'; c.lineWidth=2; c.stroke();
      G.rr(c,-17,hy-34,34,22,9,'#b8894a','#5a3a1e',2); c.fillStyle='#5a3a1e'; c.fillRect(-17,hy-19,34,5); break;
    case 'crown': c.fillStyle='#ffcf33'; c.strokeStyle='#8a5a00'; c.lineWidth=2; c.beginPath(); c.moveTo(-17,hy-14); c.lineTo(-19,hy-36); c.lineTo(-9,hy-24); c.lineTo(0,hy-40); c.lineTo(9,hy-24); c.lineTo(19,hy-36); c.lineTo(17,hy-14); c.closePath(); c.fill(); c.stroke(); G.circle(c,0,hy-20,3.5,'#e63946'); break;
    case 'headband': G.rr(c,-22,hy-16,44,8,4,hc,shade(hc,-60),2); c.fillStyle=hc; c.beginPath(); c.moveTo(-20,hy-12); c.lineTo(-34,hy-4+Math.sin(t*6)*3); c.lineTo(-32,hy+2+Math.sin(t*6)*3); c.closePath(); c.fill(); break;
    case 'wizard': c.fillStyle=hc; c.strokeStyle=shade(hc,-70); c.lineWidth=2; c.beginPath(); c.moveTo(-24,hy-12); c.lineTo(6,hy-62); c.lineTo(24,hy-12); c.closePath(); c.fill(); c.stroke(); c.fillStyle='#ffcf33'; c.beginPath(); c.arc(-2,hy-34,3,0,7); c.arc(8,hy-24,2,0,7); c.fill(); break;
    case 'horns': G.rr(c,-21,hy-24,42,16,8,'#9aa0a6','#4a4f55',2); c.fillStyle='#f4f1de'; c.strokeStyle='#8a8570'; c.lineWidth=2;
      c.beginPath(); c.moveTo(-18,hy-20); c.quadraticCurveTo(-34,hy-26,-32,hy-46); c.quadraticCurveTo(-24,hy-32,-12,hy-24); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(18,hy-20); c.quadraticCurveTo(34,hy-26,32,hy-46); c.quadraticCurveTo(24,hy-32,12,hy-24); c.fill(); c.stroke(); break;
    case 'leaf': c.strokeStyle='#2d6a2d'; c.lineWidth=3; c.beginPath(); c.moveTo(0,hy-21); c.lineTo(0,hy-32); c.stroke(); c.fillStyle='#3bb273';
      c.beginPath(); c.ellipse(-8,hy-34,9,4.5,-0.5+Math.sin(t*3)*0.1,0,7); c.fill(); c.beginPath(); c.ellipse(8,hy-34,9,4.5,0.5-Math.sin(t*3)*0.1,0,7); c.fill(); break;
    case 'fez': c.fillStyle='#c1121f'; c.strokeStyle='#6a0a10'; c.lineWidth=2; c.beginPath(); c.moveTo(-13,hy-16); c.lineTo(-10,hy-40); c.lineTo(10,hy-40); c.lineTo(13,hy-16); c.closePath(); c.fill(); c.stroke();
      c.strokeStyle='#ffcf33'; c.beginPath(); c.moveTo(0,hy-40); c.quadraticCurveTo(10,hy-38,12+Math.sin(t*5)*2,hy-26); c.stroke(); break;
    case 'pharaoh': c.fillStyle='#1fa2ff'; c.beginPath(); c.moveTo(-23,hy-8); c.lineTo(-30,hy+22); c.lineTo(-18,hy+22); c.lineTo(-16,hy-4); c.moveTo(23,hy-8); c.lineTo(30,hy+22); c.lineTo(18,hy+22); c.lineTo(16,hy-4); c.fill();
      c.fillStyle='#ffcf33'; c.beginPath(); c.moveTo(-24,hy-6); c.quadraticCurveTo(0,hy-44,24,hy-6); c.lineTo(17,hy-10); c.quadraticCurveTo(0,hy-30,-17,hy-10); c.closePath(); c.fill();
      c.strokeStyle='#1fa2ff'; c.lineWidth=3; for(let i=-1;i<=1;i++){ c.beginPath(); c.moveTo(i*12,hy-26+Math.abs(i)*6); c.lineTo(i*16,hy-12); c.stroke(); } G.circle(c,0,hy-26,4,'#e63946'); break;
    case 'cap': c.fillStyle=hc; c.beginPath(); c.arc(0,hy-10,21,Math.PI,0); c.fill(); c.strokeStyle=shade(hc,-70); c.lineWidth=2; c.stroke(); G.rr(c,4,hy-14,30,6,3,shade(hc,-30)); G.circle(c,0,hy-31,3,shade(hc,40)); break;
  }
  c.restore();
};
})();
