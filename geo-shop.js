// GEO-SPACERACE shop: one cash wallet for the whole site. Cash is earned in Space Race, the Elimination games
// and Clue Duo, and lives in the Space Race garage save (sr_garage_v1.cash) so it is the same money everywhere.
// You can spend it on character items (window.DuoAvatar) and on Elimination looks: the color a correct country
// lights up and the celebration that plays. Everything is saved on this device.
(function () {
    const WALLET = 'sr_garage_v1', KEY = 'geo_shop_v1';
    const money = n => '$' + Math.round(n).toLocaleString('en-US');
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    function wallet() { try { return JSON.parse(localStorage.getItem(WALLET) || '{}') || {}; } catch (e) { return {}; } }
    function writeWallet(w) { try { localStorage.setItem(WALLET, JSON.stringify(w)); } catch (e) {} }
    function state() { try { return Object.assign({ owned: [], color: 'green', fx: 'none' }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { owned: [], color: 'green', fx: 'none' }; } }
    function saveState(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

    const listeners = [];
    const changed = () => { listeners.forEach(f => { try { f(); } catch (e) {} }); paintWallets(); };
    const cash = () => { const c = wallet().cash; return typeof c === 'number' ? c : 0; };
    function earn(n) {
        n = Math.round(n); if (!(n > 0)) return cash();
        const w = wallet();
        // a brand-new player gets the same starting garage Space Race would make
        if (!w.owned) Object.assign(w, { boosts: 1, owned: ['classic', 'fire'], skin: 'classic', trail: 'fire', victory: 'snd_classic' });
        w.cash = (w.cash || 0) + n; w.earned = (w.earned || 0) + n; writeWallet(w); changed(); return w.cash;
    }
    function spend(n) { const w = wallet(); if ((w.cash || 0) < n) return false; w.cash -= n; writeWallet(w); changed(); return true; }
    const owns = id => state().owned.includes(id);
    function buy(id, price, name) {
        if (owns(id)) return true;
        if (!spend(price)) { toast(`You need ${money(price - cash())} more for ${name || 'that'}.`); return false; }
        const s = state(); s.owned.push(id); saveState(s); toast(`🎉 ${name || 'Item'} unlocked!`, true); changed(); return true;
    }

    // ---------- Elimination looks ----------
    const COLORS = [
        { id: 'green', name: 'Classic green', c: '#22c55e', price: 0 },
        { id: 'gold', name: 'Gold', c: '#eab308', price: 300 },
        { id: 'ocean', name: 'Ocean blue', c: '#0ea5e9', price: 300 },
        { id: 'pink', name: 'Hot pink', c: '#ec4899', price: 300 },
        { id: 'purple', name: 'Royal purple', c: '#8b5cf6', price: 300 },
        { id: 'ice', name: 'Ice', c: '#a5f3fc', price: 500 },
        { id: 'lava', name: 'Lava orange', c: '#f97316', price: 500 },
        { id: 'rainbow', name: 'Rainbow', c: 'rainbow', price: 1200 }
    ];
    const FX = [
        { id: 'none', name: 'No celebration', icon: '➖', price: 0 },
        { id: 'confetti', name: 'Confetti', icon: '🎊', price: 250 },
        { id: 'stars', name: 'Star burst', icon: '⭐', price: 350 },
        { id: 'balloons', name: 'Balloons', icon: '🎈', price: 400 },
        { id: 'emoji', name: 'Emoji rain', icon: '😂', price: 450 },
        { id: 'rockets', name: 'Mini rockets', icon: '🚀', price: 600 },
        { id: 'fireworks', name: 'Fireworks', icon: '🎆', price: 800 }
    ];
    const RAINBOW = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];
    let rb = 0;
    const ownsLook = (kind, it) => !it.price || owns(kind + ':' + it.id);
    function correctColor() {
        const s = state(), it = COLORS.find(c => c.id === s.color) || COLORS[0];
        if (!ownsLook('elimcolor', it)) return COLORS[0].c;
        return it.c === 'rainbow' ? RAINBOW[rb++ % RAINBOW.length] : it.c;
    }

    // celebration: a short particle show on top of the page (pointer-events off). big = winning the game.
    function celebrate(big) {
        const s = state(), fx = FX.find(f => f.id === s.fx);
        if (!fx || fx.id === 'none' || !ownsLook('elimfx', fx)) return;
        if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        play(fx.id, big);
    }
    function play(kind, big) {
        const cv = document.createElement('canvas'), W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
        cv.width = W * dpr; cv.height = H * dpr;
        cv.style.cssText = `position:fixed;inset:0;width:${W}px;height:${H}px;pointer-events:none;z-index:99999`;
        document.body.appendChild(cv);
        const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
        const n = big ? 90 : 34, P = [], R = Math.random, cols = RAINBOW;
        const EMO = ['😂', '🤪', '🥳', '😎', '🤩', '🌍', '🗺️', '⭐'];
        for (let i = 0; i < n; i++) {
            const p = { x: W / 2, y: H * 0.55, vx: (R() - 0.5) * 12, vy: -6 - R() * 10, c: cols[i % cols.length], r: 3 + R() * 4, a: R() * 6, va: (R() - 0.5) * 0.4, life: 1, e: EMO[i % EMO.length] };
            if (kind === 'confetti') { p.x = R() * W; p.y = -20 - R() * H * 0.4; p.vx = (R() - 0.5) * 2; p.vy = 2 + R() * 3; }
            if (kind === 'emoji') { p.x = R() * W; p.y = -30 - R() * H * 0.5; p.vx = (R() - 0.5) * 1.5; p.vy = 2.5 + R() * 3; p.r = 18 + R() * 14; }
            if (kind === 'balloons') { p.x = R() * W; p.y = H + 30 + R() * H * 0.3; p.vx = (R() - 0.5) * 0.8; p.vy = -(2 + R() * 2.5); p.r = 14 + R() * 10; }
            if (kind === 'rockets') { p.x = R() * W; p.y = H + 20 + R() * 120; p.vx = (R() - 0.5) * 2; p.vy = -(7 + R() * 5); p.r = 16 + R() * 8; }
            if (kind === 'fireworks') { const bx = W * (0.2 + R() * 0.6), by = H * (0.15 + R() * 0.35), ang = R() * Math.PI * 2, sp = 2 + R() * 5; p.x = bx; p.y = by; p.vx = Math.cos(ang) * sp; p.vy = Math.sin(ang) * sp; p.c = cols[(i / 12 | 0) % cols.length]; p.delay = (i / 12 | 0) * 9; }
            P.push(p);
        }
        let f = 0; const max = big ? 170 : 95;
        (function step() {
            ctx.clearRect(0, 0, W, H); f++;
            for (const p of P) {
                if (p.delay && f < p.delay) continue;
                const g = kind === 'balloons' || kind === 'rockets' ? 0 : kind === 'fireworks' ? 0.06 : kind === 'confetti' || kind === 'emoji' ? 0.02 : 0.25;
                p.vy += g; p.x += p.vx; p.y += p.vy; p.a += p.va;
                if (kind === 'fireworks') p.life -= 0.016;
                ctx.globalAlpha = Math.max(0, Math.min(1, kind === 'fireworks' ? p.life : (max - f) / 25));
                ctx.save(); ctx.translate(p.x, p.y);
                if (kind === 'confetti') { ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); }
                else if (kind === 'stars') { ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? p.r : p.r * 2.4, an = k * Math.PI / 5; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.fill(); }
                else if (kind === 'balloons') { ctx.fillStyle = p.c; ctx.beginPath(); ctx.ellipse(0, 0, p.r * 0.8, p.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(0, p.r); ctx.quadraticCurveTo(5, p.r + 12, 0, p.r + 24); ctx.stroke(); }
                else if (kind === 'emoji' || kind === 'rockets') { ctx.font = `${p.r}px serif`; ctx.textAlign = 'center'; if (kind === 'rockets') ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 4); ctx.fillText(kind === 'rockets' ? '🚀' : p.e, 0, 0); }
                else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill(); }
                ctx.restore();
            }
            if (f < max) requestAnimationFrame(step); else cv.remove();
        })();
    }

    // ---------- Elimination cash ----------
    const ELIM = { perCorrect: 8, moon: 150 };
    let elimRun = 0;
    function elimCorrect() { elimRun += ELIM.perCorrect; earn(ELIM.perCorrect); celebrate(false); return ELIM.perCorrect; }
    // called when a game ends; returns a short HTML line for the result screen
    function elimFinish(won) {
        let total = elimRun; elimRun = 0;
        if (won) { earn(ELIM.moon); total += ELIM.moon; celebrate(true); }
        return total > 0 ? `<div class="geo-earned">💰 +${money(total)} cash${won ? ` (includes ${money(ELIM.moon)} for reaching the Moon)` : ''} · you have ${money(cash())}. <a href="#" onclick="GeoShop.open();return false">Open the shop</a></div>` : '';
    }

    // ---------- toasts ----------
    let tT = 0;
    function toast(msg, good) {
        css();
        let t = document.getElementById('geo-shop-toast');
        if (!t) { t = document.createElement('div'); t.id = 'geo-shop-toast'; document.body.appendChild(t); }
        t.textContent = msg; t.className = good ? 'good show' : 'show';
        clearTimeout(tT); tT = setTimeout(() => { t.className = ''; }, 2600);
    }

    // ---------- shop overlay ----------
    let ov = null, tab = 'char', charSlot = 'hat';
    const SLOTS = [['hat', '🎩 Hats'], ['glasses', '🕶️ Glasses'], ['extra', '🥸 Face extras'], ['outfit', '👕 Outfits'], ['bg', '🖼️ Backgrounds'], ['skin', '👽 Skins']];
    function charHtml() {
        const AV = window.DuoAvatar;
        if (!AV) return '<p class="gs-note">Characters are loading…</p>';
        const me = AV.load();
        const items = Object.keys(AV.PRICES[charSlot] || {}).map(Number);
        return `<div class="gs-me">${AV.svg(me, 74)}<div><b>Your character</b><small>Buy an item and you wear it right away. To change your face, eyes, nose and more, use ✏️ Edit character in Clue Duo.</small></div></div>
            <div class="gs-sub">${SLOTS.map(([k, l]) => `<button type="button" class="gs-chip${k === charSlot ? ' on' : ''}" data-slot="${k}">${l}</button>`).join('')}</div>
            <div class="gs-grid">${items.map(i => {
                const name = (AV.NAMES[charSlot] || [])[i] || charSlot, p = AV.priceOf(charSlot, i), have = AV.owns(charSlot, i), wearing = me[charSlot] === i;
                return `<div class="gs-item${wearing ? ' on' : ''}">${AV.svg({ ...me, [charSlot]: i }, 70)}<div class="gs-nm">${esc(name)}</div>`
                    + (wearing ? `<button type="button" class="gs-btn ghost" data-off="${charSlot}">Take off</button>` : have ? `<button type="button" class="gs-btn" data-wear="${charSlot}:${i}">Wear</button>` : `<button type="button" class="gs-btn${cash() >= p ? ' buy' : ' ghost'}" data-buyav="${charSlot}:${i}">${money(p)}</button>`)
                    + `</div>`;
            }).join('')}</div>`;
    }
    function elimHtml() {
        const s = state();
        const row = (kind, list, cur, prev) => list.map(it => {
            const have = ownsLook(kind, it), on = cur === it.id;
            return `<div class="gs-item${on ? ' on' : ''}">${prev(it)}<div class="gs-nm">${esc(it.name)}</div>`
                + (on ? `<button type="button" class="gs-btn ghost" disabled>Using</button>` : have ? `<button type="button" class="gs-btn" data-use="${kind}:${it.id}">Use</button>` : `<button type="button" class="gs-btn${cash() >= it.price ? ' buy' : ' ghost'}" data-buylook="${kind}:${it.id}">${money(it.price)}</button>`)
                + (kind === 'elimfx' && it.id !== 'none' ? `<button type="button" class="gs-try" data-try="${it.id}">▶ Preview</button>` : '') + `</div>`;
        }).join('');
        const swatch = it => `<div class="gs-sw" style="background:${it.c === 'rainbow' ? 'linear-gradient(135deg,' + RAINBOW.join(',') + ')' : it.c}"><svg viewBox="0 0 40 40" width="40" height="40"><path d="M8 10 L22 6 L32 14 L30 28 L18 34 L8 26 Z" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="1.5"/></svg></div>`;
        return `<p class="gs-note">Used in USA, Europe, Global and themed Elimination. You earn ${money(ELIM.perCorrect)} for every right answer and ${money(ELIM.moon)} for reaching the Moon.</p>
            <h4>Correct-answer color</h4><div class="gs-grid">${row('elimcolor', COLORS, s.color, swatch)}</div>
            <h4>Celebration</h4><div class="gs-grid">${row('elimfx', FX, s.fx, it => `<div class="gs-sw fx">${it.icon}</div>`)}</div>`;
    }
    function render() {
        if (!ov) return;
        ov.querySelector('.gs-wallet').innerHTML = `💰 <b>${money(cash())}</b>`;
        ov.querySelectorAll('.gs-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
        ov.querySelector('.gs-body').innerHTML = (tab === 'char' ? charHtml() : tab === 'elim' ? elimHtml() : earnHtml());
    }
    function earnHtml() {
        return `<div class="gs-earn">
            <div><b>🚀 Space Race</b><span>1st $250 · 2nd $200 · 3rd $150 · 4th $100 · everyone else $50. First race each day: +$100. Rockets and boosts are in the Space Race garage.</span></div>
            <div><b>🗺️ Elimination</b><span>${money(ELIM.perCorrect)} for each country you get right, +${money(ELIM.moon)} for reaching the Moon.</span></div>
            <div><b>🕵️ Clue Duo</b><span>Win $200 · tie $100 · loss $60, plus $20 for each round your team wins.</span></div>
            <p class="gs-note">Cash is saved on this device, so it stays when you come back on the same phone or computer and browser.</p></div>`;
    }
    function open(which) {
        css();
        if (which) tab = which;
        if (!ov) {
            ov = document.createElement('div'); ov.id = 'geo-shop'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Shop');
            ov.innerHTML = `<div class="gs-card"><div class="gs-head"><h3>🛍️ Shop</h3><span class="gs-wallet"></span><button type="button" class="gs-x" aria-label="Close">✕</button></div>
                <div class="gs-tabs"><button type="button" class="gs-tab" data-tab="char">🧑 Character</button><button type="button" class="gs-tab" data-tab="elim">🗺️ Elimination</button><button type="button" class="gs-tab" data-tab="earn">💰 Earn cash</button></div>
                <div class="gs-body"></div></div>`;
            document.body.appendChild(ov);
            ov.addEventListener('click', e => {
                if (e.target === ov || e.target.closest('.gs-x')) return close();
                const b = e.target.closest('button'); if (!b) return;
                const AV = window.DuoAvatar;
                if (b.dataset.tab) { tab = b.dataset.tab; return render(); }
                if (b.dataset.slot) { charSlot = b.dataset.slot; return render(); }
                if (b.dataset.try) return play(b.dataset.try, false);
                if (b.dataset.off && AV) { const me = AV.load(); me[b.dataset.off] = b.dataset.off === 'skin' ? 1 : 0; AV.save(me); changed(); return render(); }
                if ((b.dataset.wear || b.dataset.buyav) && AV) {
                    const [k, v] = (b.dataset.wear || b.dataset.buyav).split(':'), i = +v;
                    if (b.dataset.buyav && !buy('av:' + k + ':' + i, AV.priceOf(k, i), AV.NAMES[k][i])) return render();
                    const me = AV.load(); me[k] = i; AV.save(me); changed(); return render();
                }
                if (b.dataset.use || b.dataset.buylook) {
                    const [kind, id] = (b.dataset.use || b.dataset.buylook).split(':'), list = kind === 'elimcolor' ? COLORS : FX, it = list.find(x => x.id === id);
                    if (!it) return;
                    if (b.dataset.buylook && !buy(kind + ':' + id, it.price, it.name)) return render();
                    const s = state(); if (kind === 'elimcolor') s.color = id; else s.fx = id; saveState(s);
                    if (kind === 'elimfx') play(id, false);
                    changed(); return render();
                }
            });
            document.addEventListener('keydown', e => { if (e.key === 'Escape' && ov && !ov.classList.contains('hidden')) close(); });
        }
        ov.classList.remove('hidden'); render();
    }
    function close() { if (ov) ov.classList.add('hidden'); changed(); }

    // anything with data-geo-cash shows the live wallet
    function paintWallets() { document.querySelectorAll('[data-geo-cash]').forEach(el => { el.textContent = money(cash()); }); if (ov && !ov.classList.contains('hidden')) { const w = ov.querySelector('.gs-wallet'); if (w) w.innerHTML = `💰 <b>${money(cash())}</b>`; } }
    window.addEventListener('storage', e => { if (e.key === WALLET || e.key === KEY || e.key === 'geo_duo_avatar') { listeners.forEach(f => { try { f(); } catch (er) {} }); paintWallets(); if (ov && !ov.classList.contains('hidden')) render(); } });
    document.addEventListener('DOMContentLoaded', paintWallets);
    document.addEventListener('click', e => { const b = e.target.closest('[data-geo-shop]'); if (b) { e.preventDefault(); open(b.getAttribute('data-geo-shop') || undefined); } });

    let cssDone = false;
    function css() {
        if (cssDone) return; cssDone = true;
        const st = document.createElement('style');
        st.textContent = `
#geo-shop{position:fixed;inset:0;z-index:9000;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:12px;font-family:inherit}
#geo-shop.hidden{display:none}
#geo-shop .gs-card{background:#0f172a;color:#e2e8f0;border:1px solid rgba(148,163,184,.3);border-radius:16px;width:min(640px,100%);max-height:92vh;display:flex;flex-direction:column;box-shadow:0 20px 60px rgba(0,0,0,.5)}
#geo-shop .gs-head{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(148,163,184,.2)}
#geo-shop h3{margin:0;font-size:1.15rem;flex:1}
#geo-shop h4{margin:14px 0 6px;font-size:.95rem;color:#93c5fd}
#geo-shop .gs-wallet{background:rgba(250,204,21,.15);color:#fde68a;border-radius:999px;padding:4px 10px;font-size:.9rem}
#geo-shop .gs-x{background:none;border:0;color:#cbd5e1;font-size:1.2rem;cursor:pointer;padding:4px 8px}
#geo-shop .gs-tabs{display:flex;gap:6px;padding:8px 14px 0;flex-wrap:wrap}
#geo-shop .gs-tab,#geo-shop .gs-chip{background:rgba(148,163,184,.12);color:#e2e8f0;border:1px solid rgba(148,163,184,.25);border-radius:999px;padding:6px 12px;cursor:pointer;font:inherit;font-size:.85rem}
#geo-shop .gs-tab.on,#geo-shop .gs-chip.on{background:#2563eb;border-color:#60a5fa}
#geo-shop .gs-body{overflow:auto;padding:10px 14px 16px}
#geo-shop .gs-sub{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#geo-shop .gs-me{display:flex;gap:12px;align-items:center;background:rgba(148,163,184,.08);border-radius:12px;padding:8px}
#geo-shop .gs-me svg{border-radius:12px;background:#1e293b;flex:none}
#geo-shop .gs-me small{display:block;color:#94a3b8;margin-top:2px}
#geo-shop .gs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
#geo-shop .gs-item{background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.18);border-radius:12px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
#geo-shop .gs-item.on{border-color:#22c55e;box-shadow:0 0 0 1px #22c55e inset}
#geo-shop .gs-item svg{border-radius:10px;background:#1e293b}
#geo-shop .gs-nm{font-size:.78rem;line-height:1.2;min-height:2.4em;display:flex;align-items:center}
#geo-shop .gs-btn{width:100%;border:0;border-radius:8px;padding:6px;font:inherit;font-size:.82rem;font-weight:700;cursor:pointer;background:#334155;color:#fff}
#geo-shop .gs-btn.buy{background:#16a34a}
#geo-shop .gs-btn.ghost{background:transparent;border:1px solid rgba(148,163,184,.35);color:#cbd5e1}
#geo-shop .gs-try{background:none;border:0;color:#93c5fd;font:inherit;font-size:.75rem;cursor:pointer}
#geo-shop .gs-item .gs-sw svg{background:none}
#geo-shop .gs-sw{width:70px;height:56px;border-radius:10px;display:flex;align-items:center;justify-content:center}
#geo-shop .gs-sw.fx{background:#1e293b;font-size:1.9rem}
#geo-shop .gs-note{color:#94a3b8;font-size:.85rem;margin:6px 0}
#geo-shop .gs-earn div{background:rgba(148,163,184,.08);border-radius:10px;padding:8px 10px;margin:6px 0}
#geo-shop .gs-earn span{display:block;color:#cbd5e1;font-size:.88rem;margin-top:2px}
#geo-shop-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,30px);opacity:0;background:#1e293b;color:#fff;border:1px solid #475569;border-radius:999px;padding:9px 16px;z-index:9500;transition:.25s;pointer-events:none;font-size:.9rem;max-width:90vw;text-align:center}
#geo-shop-toast.show{opacity:1;transform:translate(-50%,0)}
#geo-shop-toast.good{border-color:#22c55e}
.geo-earned{margin-top:10px;background:rgba(250,204,21,.14);color:#fde68a;border-radius:10px;padding:8px 10px;font-size:.92rem}
.geo-earned a{color:#93c5fd}`;
        document.head.appendChild(st);
    }

    window.GeoShop = { cash, earn, spend, buy, owns, toast, open, close, onChange: f => listeners.push(f), correctColor, celebrate, elimCorrect, elimFinish, money, COLORS, FX };
})();
