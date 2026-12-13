// GEO-SPACERACE · HEAD TO HEAD (1v1 map game)
// Two players get the same 10 questions and click one answer each on the map. On questions with many
// right answers, each answer has a rarity tier (head-to-head-rarity.js): Common 100, Uncommon 200,
// Rare 300, Legendary 500. One-answer questions are worth 300. Most points wins; a tie goes to sudden-death
// tiebreaker questions (up to 3), then to whoever answered faster in total.
//
// Questions: many-answer ones come from the Elimination banks (questions-usa/europe/global-elimination.json),
// one-answer ones from the Space Race clue lists (head-to-head-clues.js, built by tools/build-h2h-data.js).
//
// Online: Supabase Realtime, same project as Clue Duo. Presence = who's in the room, broadcast = game events.
// The player who joined first is the host: it picks the questions, runs the clock, decides when a question
// ends and plays the bot. Play Online finds an open room in a shared lobby channel, or opens one and waits;
// after 20 seconds with nobody, you play a (clearly labeled) bot.
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    // question text may only use <b>; anything else from the network is shown as text
    const safeHtml = s => esc(s).replace(/&amp;(#\d+|#x[0-9a-f]+|[a-z]+);/gi, '&$1;').replace(/&lt;(\/?)b&gt;/g, '<$1b>');
    const R = window.H2H_RARITY, CLUES = window.H2H_CLUES || [];
    const SUPABASE_URL = 'https://ccjlpsapefnnikbschpj.supabase.co', SUPABASE_KEY = 'sb_publishable_q1GbjeHYP7X3Z3DTz4Eftg_0L2toKwO';
    const NAME_KEY = 'astro_geo_player_callsign', STATS_KEY = 'geo_h2h_stats', RECENT_KEY = 'geo_h2h_recent';
    const ME = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
    const Q_COUNT = 10, Q_SECS = 20, REVEAL_MS = 6500, BOT_WAIT_MS = 20000, GRACE_MS = 1500;
    const PATTERN = ['M', 'M', 'S', 'M', 'M', 'S', 'M', 'M', 'S', 'M'];   // M = many answers, S = single answer
    // tied after 10? sudden death: up to 3 tiebreaker questions (sent with the game) until someone is ahead,
    // and if it's still level after those, the faster total answer time wins
    const TIEBREAKERS = 3;
    const BOT_NAMES = ['Nova', 'Orbit', 'Comet', 'Pixel', 'Atlas', 'Luna', 'Rover', 'Quasar', 'Echo', 'Zephyr', 'Vega', 'Cosmo', 'Nebula', 'Juno', 'Kepler', 'Astra'];
    const BOT_SKILL = {   // right = chance of a right answer, w = how it picks among tiers (Common..Legendary), secs = thinking time
        easy: { right: 0.55, w: [6, 2, 1, 0.3], secs: [6, 15] },
        normal: { right: 0.74, w: [4, 3, 2, 1], secs: [4, 13] },
        hard: { right: 0.88, w: [2, 3, 3, 2.5], secs: [3, 10] }
    };
    const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const now = () => Date.now();
    const rand = n => Math.floor(Math.random() * n);
    const pick = a => a[rand(a.length)];
    const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rand(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
    const wpick = (items, weights) => { const t = weights.reduce((s, w) => s + w, 0); let x = Math.random() * t; for (let i = 0; i < items.length; i++) { x -= weights[i]; if (x <= 0) return items[i]; } return items[items.length - 1]; };

    // ---------- Supabase ----------
    let sb = null, authReady = Promise.resolve();
    try {
        if (window.supabase) {
            sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'sb-h2h-auth' } });
            authReady = (async () => { try { const { data: { session } } = await sb.auth.getSession(); if (!session) await sb.auth.signInAnonymously(); } catch (e) {} })();
        }
    } catch (e) { console.warn('[H2H] supabase', e); }

    // ---------- sound (little synth blips; the site-wide switch mutes them) ----------
    let actx = null;
    function tone(f, dur, type = 'sine', vol = 0.08, delay = 0) {
        try {
            if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
            if (actx.state === 'suspended') actx.resume();
            const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
            o.type = type; o.frequency.value = f;
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
            o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
        } catch (e) {}
    }
    const SND = {
        click: () => tone(660, 0.07, 'square', 0.04),
        lock: () => { tone(520, 0.08, 'square', 0.05); tone(780, 0.12, 'square', 0.05, 0.07); },
        tick: () => tone(1000, 0.05, 'sine', 0.04),
        go: () => { tone(523, 0.12, 'triangle', 0.08); tone(784, 0.2, 'triangle', 0.08, 0.1); },
        wrong: () => { tone(220, 0.25, 'sawtooth', 0.05); tone(160, 0.3, 'sawtooth', 0.05, 0.12); },
        tier: t => [[523], [523, 659], [523, 659, 784], [523, 659, 784, 1047, 1319]][t].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, i * 0.07)),
        win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.09, i * 0.12)),
        lose: () => [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.07, i * 0.16))
    };
    const paintSound = () => { $('soundBtn').textContent = (!window.SiteSound || SiteSound.sfxOn()) ? '🔊' : '🔇'; };
    $('soundBtn').onclick = () => { if (window.SiteSound) SiteSound.toggleSfx(); paintSound(); };
    if (window.SiteSound) SiteSound.onChange(paintSound);
    paintSound();

    // ---------- screens ----------
    const SCREENS = ['menu', 'lobby', 'game', 'final'];
    function show(id) {
        SCREENS.forEach(s => $(s).classList.toggle('active', s === id));
        window.scrollTo(0, 0);
        if (id === 'game') setTimeout(() => MapView.resize(), 50);
    }
    function myName() {
        const v = $('nameIn').value.trim().slice(0, 18);
        if (v) { try { localStorage.setItem(NAME_KEY, v); } catch (e) {} }
        return v || 'Player-' + ME.slice(0, 4).toUpperCase();
    }
    try { $('nameIn').value = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}
    $('tierLegend').innerHTML = R.TIERS.map(t => `<span class="tier" style="border-color:${t.color};color:${t.color}">${t.icon} ${t.name} <b>${t.pts}</b></span>`).join('') +
        `<span class="tier" style="border-color:#e2e8f0;color:#e2e8f0">🎯 One answer <b>${R.SINGLE_PTS}</b></span>`;

    // ======================================================================
    // MAP
    // ======================================================================
    const MapView = (function () {
        const NORMAL = { color: '#38bdf8', weight: 0.8, fillColor: '#1e293b', fillOpacity: 0.95, dashArray: null };
        const HOVER = { color: '#67e8f9', weight: 1.6, fillColor: '#334155', fillOpacity: 1 };
        const SELECT = { color: '#fde047', weight: 2.6, fillColor: '#f59e0b', fillOpacity: 0.95 };
        const NEUTRAL = { color: '#334155', weight: 0.6, fillColor: '#0b1220', fillOpacity: 0.9, dashArray: '3 3' };
        const VIEWS = { us: [[17.0, -125.0], [49.4, -62.5]], europe: [[34.5, -24], [70.5, 42]], world: [[-52, -165], [76, 178]] };
        // Alaska and Hawaii sit in boxes below the lower 48, like USA Elimination
        const INSETS = { alaska: { lng: c => -124.5 + (c + 170) * 0.33, lat: c => 20.6 + (c - 51) * 0.45 }, hawaii: { lng: c => c + 50.5, lat: c => c + 3.8 } };
        let map = null, kind = null, interactive = false, selected = null, onPick = null, loading = null;
        const groups = {}, entries = { us: {}, world: {} }, pins = [];

        const styleOf = (s, k) => k === 'zone' ? { ...s, weight: Math.max(1.2, s.weight || 1), dashArray: '5 4', fillOpacity: (s.fillOpacity || 0) * 0.35 } : { ...s, dashArray: s.dashArray || null };
        function setStyle(e, s) { e.paths.forEach(p => p.setStyle(styleOf(s, p.h2hKind))); e.style = s; }
        function center(e) {
            if (e.label) return L.latLng(e.label[0], e.label[1]);
            const b = L.latLngBounds([]); e.paths.forEach(p => { if (p.h2hKind !== 'zone') b.extend(p.getBounds()); });
            return b.isValid() ? b.getCenter() : null;
        }
        function entryFor(set, name, props) {
            if (!entries[set][name]) entries[set][name] = { name, paths: [], label: props && props.label, style: NORMAL };
            return entries[set][name];
        }
        function wire(e, layer, kindName) {
            layer.h2hKind = kindName;
            e.paths.push(layer);
            layer.on('mouseover', () => { if (interactive && selected !== e) setStyle(e, HOVER); });
            layer.on('mouseout', () => { if (interactive && selected !== e) setStyle(e, NORMAL); });
            layer.on('click', () => { if (interactive) select(e); });
        }
        function build(usGeo, worldGeo) {
            map = L.map('map', { zoomControl: true, doubleClickZoom: false, attributionControl: false, zoomSnap: 0.25, zoomDelta: 1, minZoom: 1, maxZoom: 9,
                renderer: L.canvas({ padding: 0.2, tolerance: 4 }), worldCopyJump: false });
            groups.us = L.layerGroup(); groups.world = L.layerGroup(); groups.pins = L.layerGroup().addTo(map);
            usGeo.features.forEach(f => {
                const name = f.properties && f.properties.name; if (!name || !f.geometry) return;
                const t = INSETS[name.toLowerCase()];
                if (t) {
                    let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
                    if (name === 'Alaska') polys = polys.filter(poly => poly[0].every(pt => pt[0] < 0));
                    f = { ...f, geometry: { type: 'MultiPolygon', coordinates: polys.map(poly => poly.map(ring => ring.map(([x, y]) => [t.lng(x), t.lat(y)]))) } };
                }
                const e = entryFor('us', name);
                L.geoJSON(f, { style: () => NORMAL }).eachLayer(l => { wire(e, l, 'land'); l.addTo(groups.us); });
            });
            const ring = r => r.map(([x, y]) => [y, x]);
            // island zones first (bottom), real shapes, then squares for tiny countries on top
            worldGeo.features.forEach(f => {
                const p = f.properties || {}; if (!p.name || p.neutral || !p.zones) return;
                const e = entryFor('world', p.name, p);
                p.zones.forEach(z => { const l = L.polygon(ring(z), styleOf(NORMAL, 'zone')); wire(e, l, 'zone'); l.addTo(groups.world); });
            });
            worldGeo.features.forEach(f => {
                const p = f.properties || {}; if (!p.name || !f.geometry) return;
                if (p.neutral) { L.geoJSON(f, { style: () => NEUTRAL, interactive: false }).addTo(groups.world); return; }
                const e = entryFor('world', p.name, p);
                L.geoJSON(f, { style: () => NORMAL }).eachLayer(l => { wire(e, l, 'land'); l.addTo(groups.world); });
            });
            worldGeo.features.forEach(f => {
                const p = f.properties || {}; if (!p.name || p.neutral || !p.box) return;
                const e = entryFor('world', p.name, p);
                const l = L.polygon(ring(p.box), NORMAL); wire(e, l, 'box'); l.addTo(groups.world);
            });
        }
        function load() {
            if (loading) return loading;
            loading = (async () => {
                if (!window.L) throw new Error('The map library did not load. Check your connection and refresh.');
                const [us, world] = await Promise.all([fetch('us-states.geojson').then(r => r.json()), fetch('world-countries.geojson?v=7').then(r => r.json())]);
                build(us, world);
            })();
            loading.catch(() => { loading = null; });
            return loading;
        }
        const setOf = view => view === 'us' ? 'us' : 'world';
        function select(e) {
            if (selected === e) { if (onPick) onPick(e.name, true); return; }   // second click on the same place locks it in
            if (selected) setStyle(selected, NORMAL);
            selected = e; setStyle(e, SELECT); SND.click();
            if (onPick) onPick(e.name, false);
        }
        function clearPins() { groups.pins && groups.pins.clearLayers(); pins.length = 0; }
        return {
            load,
            has: (view, name) => !!entries[setOf(view)][name],
            names: view => Object.keys(entries[setOf(view)]),
            resize() { if (map) { map.invalidateSize(); if (kind) map.fitBounds(VIEWS[kind], { padding: [4, 4], animate: false }); } },
            // show a fresh map for a question
            start(view, cb) {
                if (!map) return;
                const set = setOf(view);
                Object.keys(entries).forEach(s => { const on = s === set; if (on && !map.hasLayer(groups[s])) groups[s].addTo(map); if (!on && map.hasLayer(groups[s])) map.removeLayer(groups[s]); });
                Object.values(entries[set]).forEach(e => setStyle(e, NORMAL));
                clearPins(); selected = null; onPick = cb; interactive = true; kind = view;
                map.invalidateSize(); map.fitBounds(VIEWS[view], { padding: [4, 4], animate: false });
            },
            freeze() { interactive = false; },
            pickName(name) { const e = kind && entries[setOf(kind)][name]; if (e && interactive) select(e); },
            // color every right answer by tier and pin both picks
            reveal(view, q, picks) {
                interactive = false; const set = setOf(view);
                Object.values(entries[set]).forEach(e => setStyle(e, { ...NORMAL, fillOpacity: 0.55, color: '#1e3a5f' }));
                q.a.forEach(name => {
                    const e = entries[set][name]; if (!e) return;
                    const t = q.multi ? R.TIERS[q.t[name] || 0] : null, c = t ? t.color : '#4ade80';
                    setStyle(e, { color: '#f8fafc', weight: 0.8, fillColor: c, fillOpacity: 0.9 });
                });
                clearPins();
                picks.forEach(({ place, cls, label }, i) => {
                    const e = place && entries[set][place]; if (!e) return;
                    if (!q.a.includes(place)) setStyle(e, { color: '#fecaca', weight: 1.5, fillColor: '#ef4444', fillOpacity: 0.9 });
                    e.paths.forEach(p => { if (p.h2hKind !== 'zone') p.setStyle({ color: cls === 'me' ? '#fde047' : '#f472b6', weight: 3 }); });
                    const c = center(e); if (!c) return;
                    const same = i === 1 && picks[0].place === place;
                    L.marker(c, { interactive: false, keyboard: false, zIndexOffset: 1000, icon: L.divIcon({ className: 'h2h-pin', iconSize: [0, 0], html: `<span class="pin ${cls}${same ? ' lower' : ''}">${esc(label)}</span>` }) }).addTo(groups.pins);
                });
            }
        };
    })();

    // ======================================================================
    // QUESTIONS (built by the host, sent to both players)
    // ======================================================================
    const BANK_FILES = { us: 'questions-usa-elimination.json', europe: 'questions-europe-elimination.json', world: 'questions-global-elimination.json' };
    const MAX_ANSWERS = { us: 30, europe: 28, world: 60 };
    const banks = {};
    async function loadBank(view) {
        if (banks[view]) return banks[view];
        const r = await fetch(BANK_FILES[view] + '?v=h2h1');
        if (!r.ok) throw new Error('Could not load questions.');
        const data = await r.json();
        const cat = view === 'us' ? 'USA' : view === 'europe' ? 'EUROPE' : 'WORLD';
        banks[view] = (data.questions || []).map(q => {
            const a = [...new Set((q.rule && q.rule.list) || [])].filter(n => MapView.has(view, n));
            if (a.length < 2 || a.length > MAX_ANSWERS[view] || !q.prompt) return null;
            return { key: view + ':' + q.id, m: view, p: esc(q.prompt), tag: cat + ' · ' + String(q.category || 'Trivia').toUpperCase(), a };
        }).filter(Boolean);
        return banks[view];
    }
    function singles(view) {
        return CLUES.map(([m, p, a, lvl, tag], i) => ({ key: 'c:' + i, m, p, a, lvl, tag })).filter(c => {
            if (view === 'us') return c.m === 'us';
            if (view === 'world') return c.m === 'world';
            if (view === 'europe') return c.m === 'world' && c.a.every(n => R.EUROPE.includes(n));
            return true;
        }).map(c => ({ ...c, m: view === 'europe' ? 'europe' : c.m })).filter(c => c.a.every(n => MapView.has(c.m, n)));
    }
    function recent() { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch (e) { return []; } }
    async function buildMatch(setting) {
        const used = new Set(recent()), out = [];
        const plan = PATTERN.concat(Array(TIEBREAKERS).fill('M'));
        for (let i = 0; i < plan.length; i++) {
            const multi = plan[i] === 'M';
            const view = setting !== 'mix' ? setting : multi ? wpick(['world', 'us', 'europe'], [4, 3, 3]) : pick(['world', 'us']);
            let pool;
            if (multi) pool = await loadBank(view);
            else {
                const maxLvl = i < 3 ? 2 : 3, minLvl = i > 6 ? 2 : 1;
                pool = singles(view); const byLvl = pool.filter(c => c.lvl >= minLvl && c.lvl <= maxLvl); if (byLvl.length > 10) pool = byLvl;
            }
            const fresh = pool.filter(q => !used.has(q.key) && !out.some(o => o.key === q.key));
            const q = pick(fresh.length ? fresh : pool);
            used.add(q.key);
            const item = { key: q.key, m: q.m, p: q.p, tag: multi ? q.tag + ' · MANY ANSWERS' : q.tag, a: q.a, multi: multi && q.a.length > 1 };
            if (item.multi) item.t = R.tiersFor(q.a, q.m);
            out.push(item);
        }
        try { localStorage.setItem(RECENT_KEY, JSON.stringify([...used].slice(-150))); } catch (e) {}
        return out;
    }
    function scoreOf(q, place) {
        if (!place || !q.a.includes(place)) return { pts: 0, tier: -1 };
        if (!q.multi) return { pts: R.SINGLE_PTS, tier: -1 };
        const t = q.t[place] || 0;
        return { pts: R.TIERS[t].pts, tier: t };
    }

    // ======================================================================
    // ROOM
    // ======================================================================
    const isBot = id => typeof id === 'string' && id.startsWith('bot:');
    const Room = {
        code: null, quick: false, local: false, ch: null, lobbyCh: null, players: [], hostId: null, joinedAt: 0, created: 0,
        settings: { map: 'mix', bot: '' }, botName: '', waitT: 0, startT: 0, votes: new Set(),
        get isHost() { return this.local || this.hostId === ME; },
        newCode() { let c = ''; for (let i = 0; i < 4; i++) c += CODE_LETTERS[rand(CODE_LETTERS.length)]; return c; },
        humans() { return this.players.slice(0, 2); },
        async open(code, opts = {}) {
            await this.leave(true);
            Object.assign(this, { code: code.toUpperCase(), quick: !!opts.quick, local: !!opts.local, joinedAt: now(), created: now(), players: [], hostId: opts.create ? ME : null, creator: !!opts.create, openedAt: performance.now(),
                settings: { map: 'mix', bot: '', ...(opts.settings || {}) }, botName: pick(BOT_NAMES), votes: new Set() });
            G = null;
            if (this.local) { this.players = [{ id: ME, name: myName(), joinedAt: this.joinedAt }]; this.hostId = ME; return true; }
            if (!sb) { alert('Online play needs an internet connection. Please try again.'); return false; }
            await authReady;
            show('lobby'); this.render();
            try { history.replaceState(null, '', this.quick ? 'head-to-head.html' : 'head-to-head.html?room=' + this.code); } catch (e) {}
            const ch = sb.channel('h2h-room-' + this.code, { config: { broadcast: { self: false }, presence: { key: ME } } });
            this.ch = ch;
            ch.on('presence', { event: 'sync' }, () => this.onPresence());
            EVENTS.forEach(ev => ch.on('broadcast', { event: ev }, ({ payload }) => handle(ev, payload)));
            if (!this.creator) setTimeout(() => { if (this.ch === ch) this.track(); }, RoomHost.SETTLE_MS + 200);   // now I can vote
            ch.subscribe(st => {
                if (st === 'SUBSCRIBED') this.track();
                else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') $('lobbyStatus').textContent = 'Connection problem. Trying again…';
            });
            return true;
        },
        track() {
            if (!this.ch) return;
            const meta = { name: myName(), joinedAt: this.joinedAt, host: RoomHost.vote(this, ME), inGame: !!(G && !G.over) };
            if (this.isHost) { meta.settings = this.settings; meta.quick = this.quick; meta.botName = this.botName; }
            return this.ch.track(meta);
        },
        onPresence() {
            if (!this.ch) return;
            const st = this.ch.presenceState();
            // the host stays host when others join (room-host.js); the list is host first, then join order
            const { list, hostId } = RoomHost.arrange(Object.keys(st).map(id => ({ id, ...(st[id][st[id].length - 1] || {}) })));
            this.players = list;
            const wasHost = this.isHost;
            this.hostId = hostId;
            const mine = st[ME] && st[ME][st[ME].length - 1];
            if (mine && mine.host !== RoomHost.vote(this, ME) && !(this.isHost && !wasHost)) this.track();   // tell the room who I follow
            const host = list[0];
            if (host && host.id !== ME && host.settings) { this.settings = host.settings; if (host.botName) this.botName = host.botName; }
            if (this.isHost && !wasHost) this.track();
            // a third person: the room is full
            if (list.findIndex(p => p.id === ME) >= 2 && !(G && G.ids.includes(ME))) {
                const wasQuick = this.quick;
                this.leave().then(() => { if (wasQuick) quickMatch(); else { show('menu'); alert('That room already has two players.'); } });
                return;
            }
            // a friend took the seat: the bot steps aside
            if (this.isHost && !this.quick && list.length >= 2 && this.settings.bot && !(G && !G.over)) { this.settings = { ...this.settings, bot: '' }; this.track(); }
            if (this.quick && this.isHost && list.length >= 2 && !(G && !G.over) && !this.startT) {
                this.stopWaiting();
                this.startT = setTimeout(() => { this.startT = 0; if (this.players.length >= 2 && !(G && !G.over)) hostStart(); }, 1200);
            }
            if (G && !G.over) checkOpponent();
            this.render();
        },
        render() {
            if (!$('lobby').classList.contains('active')) return;
            $('lobbyTitle').textContent = this.quick ? '⚡ ONLINE MATCH' : '🔒 PRIVATE ROOM';
            $('codeBox').classList.toggle('hidden', this.quick);
            $('settings').classList.toggle('hidden', this.quick);
            $('roomCode').textContent = this.code || '----';
            const [a, b] = this.humans();
            const slot = (el, p, botOk) => {
                if (p) { el.className = 'slot' + (p.id === ME ? ' me' : ''); el.textContent = (p.name || 'Player') + (p.id === this.hostId ? ' 👑' : ''); }
                else if (botOk && this.settings.bot) { el.className = 'slot'; el.textContent = `🤖 ${this.botName} (${this.settings.bot} bot)`; }
                else { el.className = 'slot empty'; el.textContent = this.quick ? 'Searching…' : 'Waiting for a friend…'; }
            };
            slot($('slotA'), a, false); slot($('slotB'), b, true);
            document.querySelectorAll('[data-map]').forEach(c => { c.classList.toggle('on', c.dataset.map === this.settings.map); c.disabled = !this.isHost; });
            document.querySelectorAll('[data-bot]').forEach(c => { c.classList.toggle('on', c.dataset.bot === (this.settings.bot || '')); c.disabled = !this.isHost || this.players.length >= 2; });
            const ready = this.players.length >= 2 || !!this.settings.bot;
            $('startBtn').classList.toggle('hidden', this.quick || !this.isHost);
            $('startBtn').disabled = !ready;
            $('nowBotBtn').classList.toggle('hidden', !(this.quick && this.isHost && this.players.length < 2));
            let s;
            if (this.quick) {
                if (this.players.length >= 2) s = 'Opponent found! Starting…';
                else { const left = Math.max(0, Math.ceil((BOT_WAIT_MS - (now() - this.created)) / 1000)); s = `Looking for an opponent… a bot joins in ${left}s`; }
            } else if (!this.isHost) s = 'Waiting for the host to start…';
            else s = ready ? 'Ready! Press start.' : 'Send your friend the code, or add a bot.';
            $('lobbyStatus').textContent = s;
        },
        stopWaiting() {
            clearInterval(this.waitT); this.waitT = 0;
            const lob = this.lobbyCh; this.lobbyCh = null;
            if (lob) { try { lob.untrack(); } catch (e) {} try { sb.removeChannel(lob); } catch (e) {} }
        },
        async leave(silent) {
            clearTimeout(this.startT); this.startT = 0;
            this.stopWaiting();
            clearAllTimers();
            const ch = this.ch; this.ch = null; this.code = null; this.players = []; G = null;
            if (ch) await Promise.race([(async () => { try { await ch.untrack(); } catch (e) {} try { sb.removeChannel(ch); } catch (e) {} })(), new Promise(r => setTimeout(r, 1500))]);
            if (!silent) { try { history.replaceState(null, '', 'head-to-head.html'); } catch (e) {} }
        }
    };

    async function quickMatch() {
        if (!sb) { alert('Online play needs an internet connection. Please try again.'); return; }
        $('quickBtn').disabled = true;
        try {
            await authReady;
            const lobby = sb.channel('h2h-quick-lobby', { config: { presence: { key: ME } } });
            const openRooms = () => Object.entries(lobby.presenceState()).map(([id, m]) => ({ id, ...(m[m.length - 1] || {}) })).filter(m => m.room && m.open && m.id !== ME);
            const oldest = () => openRooms().sort((a, b) => a.created - b.created || (a.room < b.room ? -1 : 1))[0] || null;
            const found = await new Promise(res => {
                let done = false; const fin = v => { if (!done) { done = true; res(v); } };
                lobby.on('presence', { event: 'sync' }, () => {
                    if (!done) { const r = oldest(); if (r) fin(r); return; }
                    // two people opened rooms at the same moment: the newer one moves into the older one
                    if (Room.lobbyCh === lobby && Room.isHost && Room.players.length < 2 && !G) {
                        const r = oldest();
                        if (r && (r.created < Room.created || (r.created === Room.created && r.room < Room.code))) { Room.stopWaiting(); Room.open(r.room, { quick: true }); }
                    }
                });
                lobby.subscribe(st => { if (st === 'SUBSCRIBED') setTimeout(() => fin(oldest()), 1500); });
                setTimeout(() => fin(oldest()), 4000);
            });
            if (found) { try { sb.removeChannel(lobby); } catch (e) {} await Room.open(found.room, { quick: true }); return; }
            const code = 'Q' + Room.newCode().slice(1);
            await Room.open(code, { quick: true, create: true });
            Room.lobbyCh = lobby;
            lobby.track({ room: code, open: true, created: Room.created });
            Room.waitT = setInterval(() => {
                if (!Room.quick || Room.players.length >= 2 || (G && !G.over)) { Room.stopWaiting(); return; }
                if (now() - Room.created >= BOT_WAIT_MS) { startQuickBot(); return; }
                Room.render();
            }, 500);
        } finally { $('quickBtn').disabled = false; }
    }
    function startQuickBot() {
        if (!Room.isHost || Room.players.length >= 2 || (G && !G.over)) return;
        Room.stopWaiting();
        Room.settings = { ...Room.settings, bot: 'normal' }; Room.track();
        hostStart();
    }

    // ======================================================================
    // GAME
    // ======================================================================
    let G = null;
    const timers = new Set();
    const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
    function clearAllTimers() { timers.forEach(t => clearTimeout(t)); timers.clear(); stopClock(); }
    const EVENTS = ['start', 'q', 'ans', 'res', 'end', 'again'];
    function send(ev, payload) { return sendAs(ME, ev, payload); }
    function sendAs(who, ev, payload) {
        payload = { ...payload, from: who };
        if (!Room.local) { try { Room.ch && Room.ch.send({ type: 'broadcast', event: ev, payload }); } catch (e) {} }
        handle(ev, payload);
    }
    const oppId = () => G && G.ids.find(id => id !== ME);
    const nameOf = id => (G && G.names[id]) || 'Player';

    async function hostStart() {
        if (!Room.isHost || (G && !G.over) || Room.starting) return;
        const humans = Room.humans();
        const botLvl = humans.length < 2 ? (Room.settings.bot || '') : '';
        if (humans.length < 2 && !botLvl) return;
        Room.starting = true;
        try {
            await MapView.load();
            const qs = await buildMatch(Room.settings.map || 'mix');
            const ids = humans.map(p => p.id), names = {};
            humans.forEach(p => { names[p.id] = p.id === ME ? myName() : (p.name || 'Player'); });
            let bot = null;
            if (botLvl) { const id = 'bot:' + Room.botName; ids.push(id); names[id] = `🤖 ${Room.botName}`; bot = { id, level: botLvl }; }
            send('start', { gid: (Room.code || 'LOCAL') + ':' + now(), qs, ids, names, bot });
        } catch (e) {
            alert('Could not start the game: ' + e.message);
        } finally { Room.starting = false; }
    }

    function handle(ev, m) {
        if (ev === 'start') return onStart(m);
        if (ev === 'again') { if (Room.isHost) { Room.votes.add(m.from); maybeRematch(); } return; }
        if (!G || m.gid !== G.gid) return;
        if (ev === 'q') return onQuestion(m.i);
        if (ev === 'ans') return onAnswer(m);
        if (ev === 'res') return onResult(m);
        if (ev === 'end') return onEnd();
    }

    async function onStart(m) {
        if (!Array.isArray(m.qs) || m.qs.length < Q_COUNT || !Array.isArray(m.ids) || !m.ids.includes(ME)) return;
        clearAllTimers();
        G = { gid: m.gid, qs: m.qs, main: Q_COUNT, ids: m.ids.slice(0, 2), names: m.names || {}, bot: m.bot || null, i: -1, picks: [], score: {}, ms: {}, over: false, phase: 'ready', counted: false };
        G.ids.forEach(id => { G.score[id] = 0; G.ms[id] = 0; });
        Room.votes = new Set();
        Room.track();
        show('game');
        $('reveal').classList.add('hidden');
        $('sbMeName').textContent = nameOf(ME); $('sbOppName').textContent = nameOf(oppId());
        paintScores();
        $('qText').textContent = 'Get ready…'; $('qTag').textContent = 'LOADING MAP'; $('qHint').textContent = '';
        try { await MapView.load(); } catch (e) { $('qText').textContent = e.message; return; }
        MapView.resize();
        // 3-2-1, then the host sends the first question
        const cd = $('countdown'); cd.classList.remove('hidden');
        [3, 2, 1].forEach((n, k) => later(() => { cd.textContent = n; SND.tick(); }, k * 800));
        later(() => cd.classList.add('hidden'), 2400);
        if (Room.isHost) later(() => send('q', { gid: G.gid, i: 0 }), 2500);
    }

    // ---------- one question ----------
    let clockT = 0;
    function stopClock() { cancelAnimationFrame(clockT); clockT = 0; }
    function onQuestion(i) {
        if (!G || i !== G.i + 1 || i >= G.qs.length) return;
        G.i = i; G.phase = 'q'; G.t0 = now(); G.mine = null; G.locked = false;
        G.picks[i] = G.picks[i] || {};
        const q = G.qs[i];
        $('countdown').classList.add('hidden');
        $('reveal').classList.add('hidden');
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
        const tb = i >= G.main;
        $('qLbl').textContent = tb ? `⚡ TIEBREAKER ${i - G.main + 1}` : `Q ${i + 1} / ${G.main}`;
        $('qTag').textContent = q.tag || '';
        $('qText').innerHTML = safeHtml(q.p);
        $('qHint').textContent = (tb ? 'Sudden death: whoever scores more on this one wins · ' : '') + (q.multi ? `${q.a.length} right answers · the rarer yours is, the more it's worth` : `One right answer · ${R.SINGLE_PTS} points`);
        setPick(null);
        paintOpp();
        SND.go();
        MapView.start(q.m, (name, confirm) => {
            if (G.locked || G.phase !== 'q') return;
            G.mine = name; setPick(name);
            if (confirm) lockIn();
        });
        // my clock
        const end = G.t0 + Q_SECS * 1000; let lastSec = Q_SECS;
        stopClock();
        const step = () => {
            if (!G || G.phase !== 'q' || G.i !== i) return;
            const left = Math.max(0, end - now()), frac = left / (Q_SECS * 1000);
            const bar = $('timerBar'); bar.style.transform = `scaleX(${frac})`; bar.classList.toggle('low', left < 5000);
            const sec = Math.ceil(left / 1000);
            if (sec !== lastSec && sec <= 5 && sec > 0 && !G.locked) SND.tick();
            lastSec = sec;
            if (left <= 0) { if (!G.locked) lockIn(true); return; }
            clockT = requestAnimationFrame(step);
        };
        clockT = requestAnimationFrame(step);
        if (Room.isHost) {
            if (G.bot) botAnswer(i);
            later(() => { if (G && G.i === i && G.phase === 'q') hostFinish(i); }, Q_SECS * 1000 + GRACE_MS);
        }
    }
    function setPick(name) {
        const el = $('pickName');
        el.textContent = name || 'Click the map'; el.classList.toggle('none', !name);
        $('lockBtn').disabled = !name || (G && G.locked);
        $('lockBtn').textContent = G && G.locked ? '✅ LOCKED' : '🔒 LOCK IN';
    }
    function lockIn(timeUp) {
        if (!G || G.locked || G.phase !== 'q') return;
        G.locked = true; MapView.freeze();
        const ms = Math.min(Q_SECS * 1000, now() - G.t0);
        if (G.mine) SND.lock();
        setPick(G.mine);
        if (!G.mine) $('pickName').textContent = timeUp ? "⏰ Time's up" : 'No answer';
        send('ans', { gid: G.gid, i: G.i, place: G.mine, ms });
    }
    $('lockBtn').onclick = () => lockIn(false);
    function onAnswer(m) {
        if (!G.ids.includes(m.from) || typeof m.i !== 'number' || !G.picks[m.i] || G.picks[m.i][m.from]) return;
        const q = G.qs[m.i]; if (!q) return;
        const place = typeof m.place === 'string' && MapView.has(q.m, m.place) ? m.place : null;
        G.picks[m.i][m.from] = { place, ms: Math.max(0, Math.min(Q_SECS * 1000, +m.ms || Q_SECS * 1000)) };
        if (m.i === G.i) paintOpp();
        if (Room.isHost && m.i === G.i && G.ids.every(id => G.picks[m.i][id])) later(() => hostFinish(m.i), 400);
    }
    function paintOpp() {
        const o = oppId(), done = G && G.picks[G.i] && G.picks[G.i][o];
        $('oppStatus').textContent = done ? `🔒 ${nameOf(o)} locked in` : `🤔 ${nameOf(o)} is thinking…`;
    }
    function hostFinish(i) {
        if (!G || G.i !== i || G.phase !== 'q' || G.closing === i) return;
        G.closing = i;
        const picks = {};
        G.ids.forEach(id => { picks[id] = G.picks[i][id] || { place: null, ms: Q_SECS * 1000 }; });
        send('res', { gid: G.gid, i, picks });
    }
    function onResult(m) {
        if (m.i !== G.i || G.phase === 'reveal') return;
        const q = G.qs[m.i];
        G.phase = 'reveal'; stopClock(); MapView.freeze();
        const picks = {};
        G.ids.forEach(id => {
            const p = (m.picks && m.picks[id]) || {};
            const place = typeof p.place === 'string' && MapView.has(q.m, p.place) ? p.place : null;
            picks[id] = { place, ms: Math.max(0, Math.min(Q_SECS * 1000, +p.ms || Q_SECS * 1000)), ...scoreOf(q, place) };
        });
        G.picks[m.i] = picks;
        G.ids.forEach(id => { G.score[id] += picks[id].pts; G.ms[id] += picks[id].ms; });
        paintScores();
        const o = oppId(), mine = picks[ME], theirs = picks[o];
        MapView.reveal(q.m, q, [{ place: mine.place, cls: 'me', label: `YOU +${mine.pts}` }, { place: theirs.place, cls: 'opp', label: `${nameOf(o).replace(/^🤖 /, '')} +${theirs.pts}` }]);
        if (mine.pts === 0) SND.wrong(); else SND.tier(mine.tier < 0 ? 2 : mine.tier);
        $('reveal').innerHTML = revealHtml(q, mine, theirs, o, m.i);
        $('reveal').classList.remove('hidden');
        try { $('reveal').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {}
        $('lockBtn').disabled = true;
        if (Room.isHost) later(() => {
            if (!G || G.over) return;
            if (nextQ(m.i) != null) send('q', { gid: G.gid, i: m.i + 1 }); else send('end', { gid: G.gid });
        }, REVEAL_MS);
    }
    function tierChip(p, q) {
        if (!p.place) return '<span class="muted">No answer</span>';
        if (p.pts === 0) return '<span style="color:var(--bad)">✖ Wrong</span>';
        if (!q.multi) return '<span style="color:var(--ok)">✔ Right</span>';
        const t = R.TIERS[p.tier]; return `<span style="color:${t.color}">${t.icon} ${t.name}</span>`;
    }
    function revealHtml(q, mine, theirs, o, i) {
        const card = (cls, who, p) => `<div class="rv-pick ${cls}"><div class="rv-who">${esc(who)}</div><div class="rv-place">${esc(p.place || '—')}</div>
            <div>${tierChip(p, q)} · <span class="rv-pts${p.pts ? '' : ' zero'}">+${p.pts}</span></div></div>`;
        let answers;
        if (q.multi) {
            const by = [[], [], [], []]; q.a.forEach(n => by[q.t[n] || 0].push(n));
            answers = by.map((list, t) => list.length ? `<div class="rv-tier"><b style="color:${R.TIERS[t].color}">${R.TIERS[t].icon} ${R.TIERS[t].name.toUpperCase()} ${R.TIERS[t].pts}</b> ${list.slice(0, 14).map(esc).join(', ')}${list.length > 14 ? ` <span class="muted">+${list.length - 14} more</span>` : ''}</div>` : '').join('');
        } else answers = `<div class="rv-tier"><b style="color:var(--ok)">ANSWER</b> ${q.a.map(esc).join(' or ')}</div>`;
        const next = nextQ(i), tbNext = next != null && next >= G.main;
        return `<div class="rv-picks">${card('me', 'YOU', mine)}${card('opp', nameOf(o), theirs)}</div><div class="rv-answers">${answers}</div>
            <div class="rv-next">${next == null ? 'Final results next…' : !tbNext ? 'Next question coming up…' : next === G.main ? `🤝 Tied at ${G.score[ME]}! Sudden-death tiebreaker next…` : '🤝 Still tied! Another tiebreaker…'}</div>`;
    }
    // the question after i, or null when the game is over (after 10, only while the score is tied)
    function nextQ(i) {
        if (i + 1 < G.main) return i + 1;
        const [x, y] = G.ids;
        if (G.score[x] === G.score[y] && i + 1 < G.qs.length) return i + 1;
        return null;
    }
    function paintScores() {
        if (!G) return;
        $('sbMe').textContent = G.score[ME] || 0; $('sbOpp').textContent = G.score[oppId()] || 0;
    }

    // ---------- bot (the host's browser plays it) ----------
    function botAnswer(i) {
        const q = G.qs[i], sk = BOT_SKILL[G.bot.level] || BOT_SKILL.normal, id = G.bot.id;
        const secs = sk.secs[0] + Math.random() * (sk.secs[1] - sk.secs[0]);
        let right = sk.right;
        if (!q.multi) right -= 0.12 * ((q.lvl || 2) - 1);
        let place;
        if (Math.random() < right) {
            if (q.multi) {
                const by = [[], [], [], []]; q.a.forEach(n => by[q.t[n] || 0].push(n));
                const tiers = [0, 1, 2, 3].filter(t => by[t].length);
                place = pick(by[wpick(tiers, tiers.map(t => sk.w[t]))]);
            } else place = pick(q.a);
        } else {
            let pool = MapView.names(q.m).filter(n => !q.a.includes(n));
            if (q.m === 'europe') pool = pool.filter(n => R.EUROPE.includes(n));
            place = pick(pool);
        }
        later(() => { if (G && G.i === i && G.phase === 'q') sendAs(id, 'ans', { gid: G.gid, i, place, ms: Math.round(secs * 1000) }); }, secs * 1000);
    }

    // ---------- opponent left ----------
    let oppT = 0;
    function checkOpponent() {
        const o = oppId();
        if (!G || G.over || !o || isBot(o) || Room.local) return;
        const here = Room.players.some(p => p.id === o);
        clearTimeout(oppT);
        if (!here) oppT = setTimeout(() => {
            if (!G || G.over || Room.players.some(p => p.id === oppId())) return;
            G.forfeit = true; onEnd();
        }, 4000);
    }

    // ---------- end ----------
    function onEnd() {
        if (!G || G.over) return;
        G.over = true; G.phase = 'over';
        clearAllTimers();
        const o = oppId(), a = G.score[ME], b = G.score[o];
        let result = a > b ? 'win' : a < b ? 'loss' : G.ms[ME] < G.ms[o] ? 'win' : G.ms[ME] > G.ms[o] ? 'loss' : 'draw';
        if (G.forfeit) result = 'win';
        const tieBreak = a === b && !G.forfeit, played = G.picks.filter(Boolean).length, suddenDeath = played > G.main;
        $('finWinner').textContent = result === 'win' ? '🏆 YOU WIN!' : result === 'loss' ? `${nameOf(o)} wins` : "🤝 IT'S A DRAW";
        $('finWinner').style.color = result === 'win' ? 'var(--me)' : result === 'loss' ? 'var(--opp)' : 'var(--txt)';
        $('finScore').innerHTML = `<span class="me">YOU ${a}</span><span class="opp">${esc(nameOf(o))} ${b}</span>`;
        const notes = [];
        if (G.forfeit) notes.push(`${nameOf(o)} left the game.`);
        if (tieBreak) notes.push(result === 'draw' ? `Still tied after ${played - G.main} tiebreakers, with the same total time.` : `Still tied after ${suddenDeath ? played - G.main + ' tiebreakers' : 'every question'}: ${result === 'win' ? 'you were' : 'they were'} faster (${(G.ms[ME] / 1000).toFixed(1)}s vs ${(G.ms[o] / 1000).toFixed(1)}s).`);
        else if (suddenDeath && !G.forfeit) notes.push(`Tied after ${G.main} questions, so it went to sudden death. Decided on tiebreaker ${played - G.main}.`);
        $('finStatus').textContent = notes.join(' ');
        $('finLog').innerHTML = G.qs.slice(0, played).map((q, i) => {
            const p = G.picks[i] || {}, mi = p[ME] || {}, th = p[o] || {};
            const part = (x, cls) => x.place === undefined ? '' : `<span class="${cls}">${esc(x.place || '—')} +${x.pts || 0}</span>`;
            return `<li><div class="q">${i >= G.main ? '<b>⚡ Tiebreaker:</b> ' : ''}${safeHtml(q.p)}</div>${part(mi, 'me')} · ${part(th, 'opp')}</li>`;
        }).join('');
        const pay = recordStats(result);
        $('finCash').textContent = pay ? `+$${pay} cash for the shop` : '';
        $('againBtn').disabled = false;
        $('againBtn').textContent = '🔁 PLAY AGAIN';
        if (result === 'win') SND.win(); else if (result === 'loss') SND.lose();
        Room.track();
        show('final');
    }

    function loadStats() { try { return Object.assign({ games: 0, wins: 0, losses: 0, draws: 0, legendary: 0, best: 0 }, JSON.parse(localStorage.getItem(STATS_KEY)) || {}); } catch (e) { return { games: 0, wins: 0, losses: 0, draws: 0, legendary: 0, best: 0 }; } }
    function recordStats(result) {
        if (G.counted) return 0; G.counted = true;
        const s = loadStats(); s.games++;
        if (result === 'win') s.wins++; else if (result === 'loss') s.losses++; else s.draws++;
        G.picks.forEach(p => { if (p && p[ME] && p[ME].tier === 3) s.legendary++; });
        s.best = Math.max(s.best, G.score[ME] || 0);
        try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) {}
        paintStats();
        const pay = (result === 'win' ? 150 : result === 'draw' ? 90 : 50) + Math.round((G.score[ME] || 0) / 50) * 5;
        if (window.GeoShop && GeoShop.earn) { try { GeoShop.earn(pay); } catch (e) {} }
        return pay;
    }
    function paintStats() {
        const s = loadStats();
        $('statsLine').textContent = s.games ? `Your record: ${s.wins} W · ${s.losses} L · ${s.draws} D · 💎 ${s.legendary} Legendary answers · Best score ${s.best}` : '';
    }
    paintStats();

    // ---------- rematch ----------
    function maybeRematch() {
        if (!Room.isHost || (G && !G.over)) return;
        const humans = Room.humans().map(p => p.id);
        if (Room.local || humans.length < 2) { if (Room.local || Room.settings.bot) hostStart(); return; }
        if (humans.every(id => Room.votes.has(id))) hostStart();
        else $('finStatus').textContent = 'Waiting for your opponent to press Play Again…';
    }
    $('againBtn').onclick = () => {
        SND.click();
        if (!Room.local && !Room.ch) { show('menu'); return; }
        const o = G && oppId();
        if (!Room.local && o && !isBot(o) && !Room.players.some(p => p.id === o)) { $('finStatus').textContent = 'Your opponent has left. Head back to the menu to find a new game.'; return; }
        $('againBtn').disabled = true; $('againBtn').textContent = '⏳ WAITING…';
        if (!Room.isHost) $('finStatus').textContent = 'Waiting for your opponent…';
        send('again', {});
    };
    $('menuBtn').onclick = async () => { SND.click(); await Room.leave(); show('menu'); paintStats(); };

    // ======================================================================
    // MENU + LOBBY BUTTONS
    // ======================================================================
    $('quickBtn').onclick = () => { SND.click(); myName(); quickMatch(); };
    $('createBtn').onclick = () => { SND.click(); myName(); Room.open(Room.newCode(), { create: true }); };
    $('joinBtn').onclick = () => {
        const c = $('codeIn').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
        if (c.length !== 4) { $('codeIn').focus(); return; }
        SND.click(); myName(); Room.open(c);
    };
    $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
    $('botBtn').onclick = async () => {
        SND.click(); myName();
        await Room.open('LOCAL', { local: true, settings: { map: 'mix', bot: 'normal' } });
        hostStart();
    };
    $('leaveBtn').onclick = async () => { SND.click(); await Room.leave(); show('menu'); };
    $('startBtn').onclick = () => { SND.click(); hostStart(); };
    $('nowBotBtn').onclick = () => { SND.click(); startQuickBot(); };
    $('copyBtn').onclick = async () => {
        const url = location.origin + location.pathname.replace(/[^/]*$/, '') + 'head-to-head.html?room=' + Room.code;
        try { await navigator.clipboard.writeText(url); $('copyBtn').textContent = '✅ Copied!'; } catch (e) { prompt('Copy this link:', url); }
        setTimeout(() => { $('copyBtn').textContent = '📋 Copy invite link'; }, 1600);
    };
    document.querySelectorAll('[data-map]').forEach(c => c.onclick = () => { if (!Room.isHost) return; SND.click(); Room.settings = { ...Room.settings, map: c.dataset.map }; Room.track(); Room.render(); });
    document.querySelectorAll('[data-bot]').forEach(c => c.onclick = () => { if (!Room.isHost) return; SND.click(); Room.settings = { ...Room.settings, bot: c.dataset.bot }; Room.track(); Room.render(); });

    // closing the tab: tell the room right away instead of waiting for the connection to time out
    window.addEventListener('pagehide', () => { try { Room.ch && Room.ch.untrack(); } catch (e) {} });

    // load the map in the background so the first game starts fast
    setTimeout(() => MapView.load().catch(() => {}), 600);

    // invite link: head-to-head.html?room=ABCD
    const roomParam = new URLSearchParams(location.search).get('room');
    if (roomParam && /^[A-Za-z]{4}$/.test(roomParam)) Room.open(roomParam);

    window.__h2h = { Room, get G() { return G; }, MapView, buildMatch };   // handy for testing in the console
})();
