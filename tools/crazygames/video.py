import asyncio, os, mimetypes, sys, shutil, glob
from playwright.async_api import async_playwright
ROOT='/home/claude/cg_build/geospacerace-crazygames'
W,H,NAME=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
VD='/home/claude/cgtest/vid_'+NAME
async def main():
    shutil.rmtree(VD,ignore_errors=True)
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={'width':W,'height':H},record_video_dir=VD,record_video_size={'width':W,'height':H})
        pg=await ctx.new_page()
        async def h(route):
            u=route.request.url
            if u.startswith('https://game.test/'):
                f=os.path.join(ROOT,u[18:].split('?')[0].split('#')[0] or 'index.html')
                return await (route.fulfill(path=f, content_type=mimetypes.guess_type(f)[0]) if os.path.isfile(f) else route.fulfill(status=404,body=''))
            await route.abort()
        await pg.route('**/*', h)
        await pg.add_init_script("try{localStorage.setItem('geo_music_on','0');localStorage.setItem('geo_sfx_on','0')}catch(e){}")
        await pg.goto('https://game.test/index.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("L.Map.addInitHook(function(){(window.__maps=window.__maps||[]).push(this)}); 0")
        import time; t0=time.time()
        await pg.click('text=MAP GAMES'); await pg.wait_for_timeout(700)
        await pg.click('#show-practice-btn'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='dbg.png')
        print(await pg.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.id+':'+b.textContent.trim().slice(0,30))"))
        await pg.click('#prac-start-btn'); await pg.wait_for_timeout(1500)
        JS="""async (wrong)=>{try{const map=window.__maps[window.__maps.length-1]; const name=document.querySelector('#prac-prompt b').textContent.trim();
          let hit=null; map.eachLayer(l=>{if(l.feature&&!l.getLayers){const n=(l.feature.properties.name||l.feature.properties.NAME); if(n===name) hit=l;}});
          if(!hit) return 'nf '+name; const ll=hit.getBounds().getCenter(); const fire=()=>{try{hit.fire('click',{latlng:ll,originalEvent:new MouseEvent('click')},true)}catch(e){window.__err=String(e.stack)}}; fire(); await new Promise(r=>setTimeout(r,380)); fire(); if(window.__err) return 'ERR '+window.__err.slice(0,400); return name;}catch(e){return 'X '+e.stack.slice(0,500)+' maps='+(window.__maps||[]).length}}"""
        n=0
        while time.time()-t0 < 17.5:
            r=await pg.evaluate(JS, False); n+=1
            if n<3: print(r)
            await pg.wait_for_timeout(650)
        print('clicked',n,r)
        await ctx.close(); await b.close()
    v=glob.glob(VD+'/*.webm')[0]; print(v)
asyncio.run(main())
