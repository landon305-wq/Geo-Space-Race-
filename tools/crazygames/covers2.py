import asyncio, base64
from playwright.async_api import async_playwright
SVG=open('lunar.svg.html').read()
FONT=base64.b64encode(open('/home/claude/vendor/orb/package/files/orbitron-latin-900-normal.woff2','rb').read()).decode()
OBJS=['sun-object','earth-object','flag-object','astronaut-object','rocket-object']
PAGE="""<!doctype html><html><head><style>
@font-face{font-family:Orb;src:url(data:font/woff2;base64,%s) format('woff2');font-weight:900}
html,body{margin:0;width:100%%;height:100%%;overflow:hidden;background:radial-gradient(ellipse at 50%% 30%%,#16213d 0%%,#0a0f1f 55%%,#05070f 100%%)}
svg{position:absolute;display:block}
#title{position:absolute;left:0;right:0;text-align:center;font-family:Orb;font-weight:900;color:#eaf6ff;letter-spacing:.03em;line-height:1.02;
 text-shadow:0 0 14px rgba(90,200,255,.95),0 0 40px rgba(60,150,255,.7),0 5px 0 #0d4f8f,0 9px 0 #082f57,0 16px 30px rgba(0,0,0,.85)}
#title b{color:#ffcf4a;text-shadow:0 0 14px rgba(255,190,60,.9),0 0 40px rgba(255,150,40,.6),0 5px 0 #9a5a00,0 9px 0 #5e3700,0 16px 30px rgba(0,0,0,.85)}
</style></head><body></body></html>"""
JS="""([svg, objs, L]) => {
 const W=innerWidth,H=innerHeight;
 // measure each object in a 1600x900 copy
 const m=document.createElement('div'); m.innerHTML=svg; const ms=m.firstElementChild;
 ms.setAttribute('width',1600); ms.setAttribute('height',900); ms.setAttribute('preserveAspectRatio','none'); ms.style.cssText='left:0;top:0';
 document.body.appendChild(ms); const r0=ms.getBoundingClientRect(); const box={};
 objs.forEach(c=>{const e=ms.querySelector('.'+c); const r=e.getBoundingClientRect(); box[c]=[r.left-r0.left,r.top-r0.top,r.width,r.height];});
 ms.remove();
 const mk=(vb,x,y,w,h,only)=>{const d=document.createElement('div'); d.innerHTML=svg; const s=d.firstElementChild;
   s.removeAttribute('class'); s.setAttribute('viewBox',vb.join(' ')); s.setAttribute('width',w); s.setAttribute('height',h);
   s.setAttribute('preserveAspectRatio', only?'xMidYMid meet':'xMidYMid slice'); s.style.left=x+'px'; s.style.top=y+'px';
   objs.forEach(c=>{const e=s.querySelector('.'+c); if(!e) return; const keep=only&&only.includes(c);
     if(!keep) e.style.display='none'; });
   if(only){ // hide everything that is not one of the kept objects
     const keepEls=only.map(c=>s.querySelector('.'+c));
     s.querySelectorAll('*').forEach(el=>{ if(el.closest('defs')) return; if(keepEls.some(k=>k===el||k.contains(el)||el.contains(k))) return; el.style.display='none';});}
   document.body.appendChild(s); return s;};
 // background: sky + ground only
 mk(L.bg, 0,0,W,H,null);
 L.objs.forEach(o=>{const b=o.ids.map(c=>box[c]); const x0=Math.min(...b.map(v=>v[0])),y0=Math.min(...b.map(v=>v[1])),x1=Math.max(...b.map(v=>v[0]+v[2])),y1=Math.max(...b.map(v=>v[1]+v[3]));
   const pad=8, vb=[x0-pad,y0-pad,x1-x0+2*pad,y1-y0+2*pad], h=o.h, w=h*vb[2]/vb[3];
   mk(vb, o.cx-w/2, o.by-h, w, h, o.ids);});
 const t=document.createElement('div'); t.id='title'; t.innerHTML=L.title; t.style.top=L.ty+'px'; t.style.fontSize=L.fs+'px'; document.body.appendChild(t);
 return box;}"""
LAYOUTS={
 'landscape':(1920,1080,dict(bg=[0,0,1600,900],title='GEO-<b>SPACERACE</b>',ty=330,fs=138,objs=[
   dict(ids=['sun-object'],cx=240,by=420,h=330),dict(ids=['earth-object'],cx=1690,by=380,h=260),
   dict(ids=['flag-object','astronaut-object'],cx=330,by=1000,h=520),dict(ids=['rocket-object'],cx=1560,by=990,h=470)])),
 'portrait':(800,1200,dict(bg=[400,0,600,900],title='GEO-<br><b>SPACE<br>RACE</b>',ty=250,fs=118,objs=[
   dict(ids=['sun-object'],cx=130,by=230,h=230),dict(ids=['earth-object'],cx=670,by=210,h=190),
   dict(ids=['flag-object','astronaut-object'],cx=230,by=1130,h=450),dict(ids=['rocket-object'],cx=600,by=1120,h=420)])),
 'square':(800,800,dict(bg=[350,0,900,900],title='GEO-<br><b>SPACERACE</b>',ty=205,fs=86,objs=[
   dict(ids=['sun-object'],cx=95,by=170,h=170),dict(ids=['earth-object'],cx=705,by=160,h=140),
   dict(ids=['flag-object','astronaut-object'],cx=175,by=760,h=330),dict(ids=['rocket-object'],cx=650,by=755,h=310)])),
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        for n,(w,h,L) in LAYOUTS.items():
            pg=await b.new_page(viewport={'width':w,'height':h})
            await pg.set_content(PAGE%FONT); await pg.evaluate("document.fonts.load('900 40px Orb')")
            box=await pg.evaluate(JS,[SVG,OBJS,L]); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'/home/claude/cg_build/covers/cover-{n}-{w}x{h}.png'); await pg.close()
        print(box)
        await b.close()
asyncio.run(main())
