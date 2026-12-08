// GEO-SPACERACE background music: original tracks made for this site plus free-licensed songs, played in shuffled order.
// Remembers on/off (localStorage) and keeps playing from the same spot when you move between pages (sessionStorage).
// Browsers only allow sound after a click or key press, so music starts on your first interaction.
// Geo Space Race Radio: after about half the songs, a radio host reads a station ID or a geography fun fact
// (music/radio/radio-01.mp3 ... 41, shuffled so none repeats until all have played). The voice was made with
// Kokoro (open-weight text-to-speech by hexgrad, Apache 2.0); credits: how-to-play.html#music.
(function () {
    if (window.SiteMusic) return;
    const TRACKS = [
        { file: 'orbit-lounge.mp3', title: 'Orbit Lounge' },
        { file: 'passport.mp3', title: 'Passport' },
        { file: 'starlight.mp3', title: 'Starlight' },
        { file: 'fiesta-plaza.mp3', title: 'Fiesta Plaza' },
        { file: 'night-drive.mp3', title: 'Night Drive' },
        // free-licensed songs from OpenGameArt.org (credits: how-to-play.html#music)
        { file: 'awestruck.mp3', title: 'Awestruck', by: 'isaiah658' },
        { file: 'stage-select-mix.mp3', title: 'Sci-fi Puzzle Stage Select (mix)', by: 'glitchart, MintoDog, Joth & ERH' },
        { file: 'gone-fishin.mp3', title: "Gone Fishin'", by: 'Memoraphile' },
        { file: 'nighttime-solitude.mp3', title: 'Nighttime Solitude', by: 'celestialghost8' },
        { file: 'out-there.mp3', title: 'Out There', by: 'yd' },
        { file: 'observing-the-star.mp3', title: 'Observing the Star', by: 'yd' },
        { file: 'space-echo.mp3', title: 'Space Echo', by: 'Centurion_of_war' },
        { file: 'outer-space-loop.mp3', title: 'Outer Space Loop', by: 'wipics' },
        { file: 'spacy-loop.mp3', title: 'SpacyLoop', by: 'ElectronicFreaker' }
    ];
    const RADIO = Array.from({ length: 41 }, (_, i) => 'radio-' + String(i + 1).padStart(2, '0') + '.mp3');
    const RADIO_CHANCE = 0.5;
    const base = (document.currentScript && document.currentScript.src.replace(/site-music\.js.*$/, '')) || '';
    const VOL = 0.3, KEY = 'geo_music_on', SKEY = 'geo_music_state';
    let on = (() => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } })();
    // shared by every tab and page on the site; picked up again if you come back within 30 minutes
    let st = (() => { try { const v = JSON.parse(localStorage.getItem(SKEY) || sessionStorage.getItem(SKEY)); return v && (!v.at || Date.now() - v.at < 30 * 60e3) ? v : null; } catch (e) { return null; } })();
    const shuffle = (avoid) => { const o = TRACKS.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
        if (o[0] === avoid && o.length > 1) [o[0], o[1]] = [o[1], o[0]]; return o; };
    if (!st || !Array.isArray(st.order) || st.order.length !== TRACKS.length) st = { order: shuffle(-1), idx: 0, t: 0 };
    const audio = new Audio(); audio.__siteMusic = true; audio.preload = 'none'; audio.volume = 0;
    let started = false, fadeT = 0;
    // the radio host has its own player, so the next song can be loaded (and remembered) while it talks
    const dj = new Audio(); dj.__siteMusic = true; dj.preload = 'none';
    let djing = false, djThen = null, djT = 0;
    const cur = () => TRACKS[st.order[st.idx % st.order.length]];
    let resuming = false, leaving = false;
    const save = () => { try { if (!resuming && !audio.seeking && audio.currentTime > 0) st.t = audio.currentTime; st.at = Date.now(); localStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) {} };
    function fadeTo(v, ms, then) { clearInterval(fadeT); const from = audio.volume, steps = Math.max(1, ms / 50); let i = 0;
        fadeT = setInterval(() => { i++; audio.volume = Math.max(0, Math.min(1, from + (v - from) * i / steps)); if (i >= steps) { clearInterval(fadeT); then && then(); } }, 50); }
    function load(resumeAt) {
        resumeAt = resumeAt > 1 ? resumeAt : 0;
        // the #t= start time makes the browser begin at the saved spot instead of the start of the song
        audio.src = base + 'music/' + cur().file + (resumeAt ? '#t=' + resumeAt.toFixed(2) : '');
        resuming = !!resumeAt;
        if (resumeAt) audio.addEventListener('loadedmetadata', () => { try { if (Math.abs(audio.currentTime - resumeAt) > 1) audio.currentTime = Math.min(resumeAt, (audio.duration || 0) - 1); } catch (e) {} }, { once: true });
        if (resumeAt) audio.addEventListener('playing', () => { setTimeout(() => { resuming = false; }, 300); }, { once: true });
        paint();
    }
    function play() { if (!on) return; if (!audio.src) load(st.t); if (!audio.paused && started) return; const p = audio.play(); if (p && p.catch) p.catch(() => {}); fadeTo(VOL, 700); started = true; paint(); }
    function advance() {
        const last = st.order[st.idx % st.order.length];
        st.idx++; if (st.idx >= st.order.length) { st.order = shuffle(last); st.idx = 0; }
        st.t = 0; load(0); save();
    }
    function startSong() { if (on && started) { audio.volume = 0; const p = audio.play(); if (p && p.catch) p.catch(() => {}); fadeTo(VOL, 800); } }
    function next() { stopDj(); advance(); startSong(); }
    // ⏭ while the host is talking cuts the host off and starts the song that was coming next
    function skip() { if (djing) { stopDj(); startSong(); paint(); } else next(); }

    // ---------- Geo Space Race Radio ----------
    function nextClip() {
        let d = st.dj;
        if (!d || !Array.isArray(d.order) || d.order.length !== RADIO.length || d.idx >= RADIO.length) {
            const o = RADIO.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
            d = st.dj = { order: o, idx: 0 };
        }
        return RADIO[d.order[d.idx++]];
    }
    function playDj(then) {
        djing = true; djThen = then; dj.src = base + 'music/radio/' + nextClip(); dj.volume = VOL; st.t = 0.01; save(); paint();   // t > 0 so another page picks the next song up right away
        clearTimeout(djT); djT = setTimeout(() => { if (!djing) return; const p = dj.play(); if (p && p.catch) p.catch(() => doneDj()); }, 700);   // a short pause after the song, like a real station
    }
    function doneDj() { if (!djing) return; djing = false; const t = djThen; djThen = null; paint(); clearTimeout(djT); djT = setTimeout(() => t && t(), 400); }
    function stopDj() { clearTimeout(djT); if (!djing) return; djing = false; djThen = null; try { dj.pause(); } catch (e) {} }
    dj.addEventListener('ended', doneDj);
    dj.addEventListener('error', () => { if (djing && dj.error) doneDj(); });

    // when a song finishes: load the next one, and about half the time let the host talk before it starts
    audio.addEventListener('ended', () => { advance(); if (on && started && RADIO.length && Math.random() < RADIO_CHANCE) playDj(startSong); else startSong(); });
    audio.addEventListener('error', () => setTimeout(() => { if (!leaving && audio.error) next(); }, 1000));
    setInterval(save, 1000); addEventListener('pagehide', () => { save(); leaving = true; }); addEventListener('beforeunload', () => { save(); leaving = true; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
    function setOn(v) { on = v; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
        if (on) play(); else { stopDj(); fadeTo(0, 400, () => audio.pause()); } paint(); (window.__musicListeners || []).forEach(f => { try { f(on); } catch (e) {} }); }
    // first click / key press starts the music
    const kick = () => { removeEventListener('pointerdown', kick, true); removeEventListener('keydown', kick, true); if (on) play(); };
    addEventListener('pointerdown', kick, true); addEventListener('keydown', kick, true);

    // ---------- the little player ----------
    let pill = null;
    function paint() {
        if (!pill) return;
        pill.classList.toggle('off', !on);
        pill.querySelector('.sm-t').textContent = on ? (djing ? '📻 Geo Space Race Radio' : started ? '♪ ' + cur().title : '♪ Music on') : 'Music off';
        const t = cur(); pill.querySelector('.sm-t').title = t.by ? t.title + ' by ' + t.by + ' (click for music credits)' : t.title + ' (click for music credits)';
        pill.querySelector('.sm-play').textContent = on ? '⏸' : '▶';
        pill.querySelector('.sm-play').title = on ? 'Turn music off' : 'Turn music on';
    }
    function mount() {
        if (window.SITE_MUSIC_NO_PILL || document.getElementById('site-music')) return;
        const css = document.createElement('style');
        css.textContent = `#site-music{position:fixed;left:12px;bottom:12px;z-index:9999;display:flex;align-items:center;gap:4px;padding:4px 6px 4px 10px;border-radius:999px;background:rgba(15,23,42,.82);border:1px solid rgba(56,189,248,.35);color:#e2e8f0;font:600 12px/1.2 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.35);backdrop-filter:blur(6px);opacity:.85;transition:opacity .2s}
#site-music:hover{opacity:1}#site-music.off{opacity:.55}#site-music .sm-t{max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-right:2px;cursor:pointer}
#site-music button{border:0;background:rgba(56,189,248,.18);color:#e2e8f0;width:26px;height:26px;border-radius:50%;cursor:pointer;font-size:12px;line-height:26px;padding:0}#site-music button:hover{background:rgba(56,189,248,.35)}
@media (max-width:520px){#site-music .sm-t{display:none}}`;
        document.head.appendChild(css);
        pill = document.createElement('div'); pill.id = 'site-music';
        pill.innerHTML = '<span class="sm-t"></span><button class="sm-play" aria-label="Music on or off"></button><button class="sm-next" title="Next song" aria-label="Next song">⏭</button>';
        pill.querySelector('.sm-t').onclick = e => { e.stopPropagation(); location.href = base + 'how-to-play.html#music'; };
        pill.querySelector('.sm-play').onclick = e => { e.stopPropagation(); setOn(!on); };
        pill.querySelector('.sm-next').onclick = e => { e.stopPropagation(); if (!on) setOn(true); else { started = true; skip(); } };
        document.body.appendChild(pill); paint();
    }
    if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
    // if music was already playing on the last page, try to keep going right away (browsers allow this once you've used the site)
    if (on && st.t > 0) { load(st.t); audio.volume = 0; const p = audio.play(); if (p && p.then) p.then(() => { started = true; fadeTo(VOL, 500); paint(); removeEventListener('pointerdown', kick, true); removeEventListener('keydown', kick, true); }).catch(() => {}); }
    window.SiteMusic = { toggle: () => setOn(!on), set: setOn, isOn: () => on, next: skip, onChange: f => { (window.__musicListeners = window.__musicListeners || []).push(f); }, title: () => djing ? 'Geo Space Race Radio' : cur().title, radio: () => djing };
})();
