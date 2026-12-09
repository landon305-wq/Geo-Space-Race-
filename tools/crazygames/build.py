#!/usr/bin/env python3
"""Build the CrazyGames version of GEO-SPACERACE.

    python3 tools/crazygames/build.py [out_dir]

Copies the three game pages (index, Space Race, Clue Duo) and everything they load into
out_dir (default: dist/crazygames), then for that copy only:
  * removes Google AdSense and the site's own ad code (CrazyGames allows only its SDK ads)
  * removes links to the website's other pages, the e-mail link and the site URL in shared results
  * loads the CrazyGames SDK v3 and crazygames.js (gameplay events, midgame ads, mute setting)
  * adds SiteSound.forceMute() so the CrazyGames mute setting overrides the sound buttons
and zips it as out_dir + '.zip'. The website itself is not changed.
"""
import os, re, shutil, sys, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'crazygames'))
PAGES = ['index.html', 'space-race.html', 'clue-duo.html']
GAME_PAGES = set(PAGES)
SDK_TAG = '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>'


def must_sub(pattern, repl, text, flags=re.S, count=0, what=''):
    new, n = re.subn(pattern, repl, text, count=count, flags=flags)
    if n == 0:
        raise SystemExit('build: pattern not found (%s): %s' % (what, pattern[:80]))
    return new


def strip_block(html, open_re, tag):
    """Remove an element that starts with open_re, matching nested <tag> pairs."""
    m = re.search(open_re, html)
    if not m:
        return html, False
    depth, i = 0, m.start()
    tok = re.compile(r'<(/?)%s\b[^>]*>' % tag, re.I)
    for t in tok.finditer(html, m.start()):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return html[:m.start()] + html[t.end():], True
    raise SystemExit('build: unclosed <%s> for %s' % (tag, open_re))


def strip_all(html, open_re, tag):
    while True:
        html, done = strip_block(html, open_re, tag)
        if not done:
            return html


def unwrap_site_links(html):
    """<a href="guides.html">Guides</a> -> Guides, for any page that is not part of the game build."""
    def fix(m):
        href = m.group(2).split('#')[0].split('?')[0]
        if href in GAME_PAGES or href == '':
            return m.group(0)
        return m.group(3)
    return re.sub(r'<a\b([^>]*?)href="([^"]*)"[^>]*>(.*?)</a>', fix, html, flags=re.S)


def build_page(name, html):
    # Google AdSense loader (may span two lines) and ad slots
    html = re.sub(r'<script[^>]*pagead2\.googlesyndication\.com[^>]*>\s*</script>', '', html, flags=re.S)
    html = strip_all(html, r'<div class="home-ad"', 'div')
    html = re.sub(r'<script>\s*\(adsbygoogle[^<]*</script>', '', html)
    # site navigation and the long "about" text written for search engines
    html = strip_all(html, r'<nav class="home-site-links"', 'nav')
    html = strip_all(html, r'<section id="home-about"', 'section')
    html = strip_all(html, r'<nav class="mini-foot"', 'nav')
    html = strip_all(html, r'<details class="(?:sr|duo)-about"', 'details')
    html = strip_all(html, r'<footer class="foot"', 'footer')
    html = re.sub(r'<p class="muted small"><a href="how-to-play\.html#clue-duo">Full rules</a> · ', '<p class="muted small">', html)
    # answer-dispute e-mail button
    html = strip_all(html, r'<a id="dispute-btn"', 'a')
    html = unwrap_site_links(html)
    if 'mailto:' in html:
        raise SystemExit('build: mailto link left in ' + name)
    # bundle Leaflet and Supabase so the game does not depend on outside CDNs
    html = html.replace('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css', 'leaflet.css')
    html = html.replace('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js', 'leaflet.js')
    html = html.replace('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2', 'supabase.js')
    # SDK first in <head>, then our glue instead of the AdSense game-ads.js
    html = must_sub(r'<head>', '<head>\n    ' + SDK_TAG, html, count=1, what='head')
    if 'game-ads.js' in html:
        html = re.sub(r'<script src="game-ads\.js[^"]*"></script>', '<script src="crazygames.js?v=1"></script>', html)
    else:
        html = must_sub(r'(<script src="site-music\.js[^"]*"></script>)', r'<script src="crazygames.js?v=1"></script>\n\1', html, what='site-music')
    for bad in ('googlesyndication', 'adsbygoogle', 'game-ads.js'):
        if bad in html:
            raise SystemExit('build: %s left in %s' % (bad, name))
    return html


def patch_site_sound(js):
    js = must_sub(r"let sfx = ", "let force = false;\n    let sfx = ", js, count=1, what='sfx')
    js = must_sub(r"g\.gain\.value = sfx \? 1 : 0; g\.connect", "g.gain.value = sfx && !force ? 1 : 0; g.connect", js, what='gain init')
    js = must_sub(r"if \(!this\.__siteMusic\) this\.muted = !sfx;", "this.muted = this.__siteMusic ? force : (!sfx || force);", js, what='play')
    js = must_sub(r"gains\.forEach\(g => \{ try \{ g\.gain\.value = sfx \? 1 : 0;", "gains.forEach(g => { try { g.gain.value = sfx && !force ? 1 : 0;", js, what='setSfx')
    js = must_sub(r"window\.SiteSound = \{ ", """function forceMute(v) {
        force = !!v;
        gains.forEach(g => { try { g.gain.value = sfx && !force ? 1 : 0; } catch (e) {} });
        document.querySelectorAll('audio, video').forEach(m => { m.muted = m.__siteMusic ? force : (!sfx || force); });
        (window.__siteAudios || []).forEach(m => { m.muted = m.__siteMusic ? force : (!sfx || force); });
    }
    // remember Audio() objects that are never put in the page (the music player) so forceMute reaches them
    const A = window.Audio;
    if (A) { window.Audio = function (src) { const a = new A(src); (window.__siteAudios = window.__siteAudios || []).push(a); return a; }; window.Audio.prototype = A.prototype; }
    window.SiteSound = { forceMute, """, js, count=1, what='export')
    return js


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    src_pages = {p: open(os.path.join(ROOT, p), encoding='utf-8').read() for p in PAGES}

    # every local file the pages and their scripts load
    needed = set()
    for html in src_pages.values():
        for ref in re.findall(r'(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"', html):
            if not ref.endswith('.html') and os.path.isfile(os.path.join(ROOT, ref)):
                needed.add(ref)
    js_text = ''.join(open(os.path.join(ROOT, f), encoding='utf-8').read() for f in needed if f.endswith('.js'))
    for f in os.listdir(ROOT):
        if f.endswith(('.json', '.geojson', '.mp3')):
            needed.add(f)
    needed.discard('game-ads.js')
    for f in sorted(needed):
        if '/' in f:
            raise SystemExit('build: file in a subfolder: ' + f)
        shutil.copy2(os.path.join(ROOT, f), os.path.join(OUT, f))
    # music: re-encoded at 96 kb/s to keep the upload small, stored at the top level
    import subprocess
    for f in sorted(os.listdir(os.path.join(ROOT, 'music'))):
        if f.endswith('.mp3'):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(ROOT, 'music', f), '-map', '0:a',
                            '-c:a', 'libmp3lame', '-b:a', '96k', os.path.join(OUT, 'music-' + f)], check=True)
    shutil.copy2(os.path.join(os.path.dirname(__file__), 'crazygames.js'), os.path.join(OUT, 'crazygames.js'))
    V = os.path.join(os.path.dirname(__file__), 'vendor')
    for src, dst in [('leaflet/leaflet.js', 'leaflet.js'), ('supabase.js', 'supabase.js')]:
        shutil.copy2(os.path.join(V, src), os.path.join(OUT, dst))
    css = open(os.path.join(V, 'leaflet/leaflet.css'), encoding='utf-8').read().replace('url(images/', 'url(leaflet-')
    open(os.path.join(OUT, 'leaflet.css'), 'w', encoding='utf-8').write(css)
    for f in os.listdir(os.path.join(V, 'leaflet/images')):
        shutil.copy2(os.path.join(V, 'leaflet/images', f), os.path.join(OUT, 'leaflet-' + f))
    sm = os.path.join(OUT, 'site-music.js')
    js = open(sm, encoding='utf-8').read()
    js = must_sub(r"base \+ 'music/' \+ cur\(\)\.file", "base + 'music-' + cur().file", js, what='music path')
    open(sm, 'w', encoding='utf-8').write(js)

    for p, html in src_pages.items():
        open(os.path.join(OUT, p), 'w', encoding='utf-8').write(build_page(p, html))

    ss = os.path.join(OUT, 'site-sound.js')
    patched = patch_site_sound(open(ss, encoding='utf-8').read())
    open(ss, 'w', encoding='utf-8').write(patched)
    dd = os.path.join(OUT, 'game-usa-daily.js')
    if os.path.exists(dd):
        js = open(dd, encoding='utf-8').read()
        js = must_sub(r"const SITE_URL = 'https://geospacerace\.com/';", "const SITE_URL = '';", js, what='SITE_URL')
        js = js.replace("+ `<br><a href=\"${SITE_URL}\">${SITE_URL}</a>`", "")
        open(dd, 'w', encoding='utf-8').write(js)

    zpath = OUT + '.zip'
    if os.path.exists(zpath):
        os.remove(zpath)
    count, size = 0, 0
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED) as z:
        if any(os.path.isdir(os.path.join(OUT, f)) for f in os.listdir(OUT)):
            raise SystemExit('build: output has subfolders')
        for d, _, files in os.walk(OUT):
            for f in files:
                full = os.path.join(d, f)
                z.write(full, os.path.relpath(full, OUT))
                count += 1; size += os.path.getsize(full)
    print('built %s: %d files, %.1f MB (zip %.1f MB)' % (OUT, count, size / 1e6, os.path.getsize(zpath) / 1e6))


if __name__ == '__main__':
    main()
