// GEO-SPACERACE · Reverse Trivia: the game screens (the grading lives in ask-it-engine.js)
(function () {
    const E = window.AskEngine, $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const ROUND = 10;
    const STATES = E.STATES.filter(s => s !== 'Puerto Rico' && s !== 'District of Columbia');
    const FAMOUS = E.COUNTRIES.filter(c => E.factCount(c, 'world') >= 30);
    const POOLS = { us: STATES, world: FAMOUS, all: E.COUNTRIES };
    const MAPOF = m => m === 'us' ? 'us' : 'world';
    const bestKey = m => 'geo_reverse_best_' + m;
    let mode = 'us', deck = [], idx = 0, score = 0, log = [], hinted = false, solved = false, tries = 0;

    // ---------- sound ----------
    let ac = null, muted = localStorage.getItem('geo_reverse_mute') === '1';
    function tone(f, d, type = 'triangle', v = 0.12, delay = 0) { if (muted) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
    const SND = { good: () => [660, 880, 1320].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, i * 0.07)), combo: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'square', 0.07, i * 0.06)),
        warn: () => tone(440, 0.16, 'sine', 0.1), bad: () => { tone(220, 0.22, 'sawtooth', 0.08); }, click: () => tone(700, 0.05, 'square', 0.05) };
    $('soundBtn').textContent = muted ? '🔇' : '🔊';
    $('soundBtn').onclick = () => { muted = !muted; localStorage.setItem('geo_reverse_mute', muted ? '1' : '0'); $('soundBtn').textContent = muted ? '🔇' : '🔊'; };

    // ---------- outline of the place ----------
    const geo = {};
    async function loadGeo(map) { if (geo[map]) return geo[map]; try { const r = await fetch(map === 'us' ? 'us-states.geojson' : 'world-countries.geojson?v=7'); const g = await r.json(); const by = {}; g.features.forEach(f => { const n = f.properties && (f.properties.name || f.properties.NAME); if (n) by[n] = f; }); geo[map] = by; } catch (e) { geo[map] = {}; } return geo[map]; }
    async function drawShape(name, map) {
        const c = $('shape'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
        const by = await loadGeo(map); const f = by[name]; if (!f || deck[idx] !== name) return;
        let polys = []; const g = f.geometry;
        if (g && g.type === 'Polygon') polys = [g.coordinates[0]]; else if (g && g.type === 'MultiPolygon') polys = g.coordinates.map(p => p[0]);
        if (f.properties.box && (!polys.length || f.properties.box)) polys = polys.length ? polys : [f.properties.box];
        if (name === 'Alaska') polys = polys.filter(r => r.every(p => p[0] < 0));
        if (!polys.length) { x.font = '64px serif'; x.textAlign = 'center'; x.fillText('📍', c.width / 2, c.height / 2 + 22); return; }
        // keep the biggest pieces, so far-away islands don't shrink the main shape to a dot
        const area = r => { let a = 0; for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(a / 2); };
        const big = Math.max(...polys.map(area)); polys = polys.filter(r => area(r) >= big * 0.04);
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9; polys.forEach(r => r.forEach(([lon, lat]) => { minX = Math.min(minX, lon); maxX = Math.max(maxX, lon); minY = Math.min(minY, lat); maxY = Math.max(maxY, lat); }));
        const k = Math.cos(((minY + maxY) / 2) * Math.PI / 180), w = (maxX - minX) * k || 1, h = (maxY - minY) || 1, pad = 18;
        const s = Math.min((c.width - pad * 2) / w, (c.height - pad * 2) / h), ox = (c.width - w * s) / 2, oy = (c.height - h * s) / 2;
        x.fillStyle = '#4ade80'; x.strokeStyle = '#bbf7d0'; x.lineWidth = 2; x.shadowColor = '#4ade80'; x.shadowBlur = 12;
        polys.forEach(r => { x.beginPath(); r.forEach(([lon, lat], i) => { const px = ox + (lon - minX) * k * s, py = oy + (maxY - lat) * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fill(); x.stroke(); });
    }

    // ---------- screens ----------
    function showStart() {
        ['us', 'world', 'all'].forEach(m => { const b = +localStorage.getItem(bestKey(m)) || 0; $('best-' + m).textContent = b ? `Best: ${b} pts` : ''; });
        $('startCard').classList.remove('hidden'); $('playCard').classList.add('hidden'); $('resCard').classList.add('hidden');
    }
    function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    function start(m) {
        mode = m; deck = shuffle(POOLS[m].slice()).slice(0, ROUND); idx = 0; score = 0; log = [];
        $('startCard').classList.add('hidden'); $('resCard').classList.add('hidden'); $('playCard').classList.remove('hidden');
        showPlace();
    }
    function showPlace() {
        const name = deck[idx]; hinted = false; solved = false; tries = 0;
        $('answerName').textContent = name;
        $('answerSub').textContent = `Write a question whose answer is this ${mode === 'us' ? 'state' : 'country'}.`;
        $('qBox').value = ''; $('qBox').disabled = false; $('qBox').placeholder = mode === 'us' ? 'Which state is home to…?' : 'Which country is famous for…?';
        $('fb').className = 'fb'; $('fb').innerHTML = '';
        $('nextRow').classList.add('hidden'); ['submitBtn', 'hintBtn', 'skipBtn'].forEach(id => $(id).disabled = false);
        $('prog').textContent = `${idx + 1} / ${deck.length}`; $('barFill').style.width = (idx / deck.length * 100) + '%'; $('scoreLbl').textContent = score + ' pts';
        drawShape(name, MAPOF(mode)); setTimeout(() => $('qBox').focus(), 50);
    }
    function feedback(kind, html) { const fb = $('fb'); fb.className = 'fb show ' + kind; fb.innerHTML = html; }
    const chip = (f, ok = true) => `<span class="chip ${ok ? 'ok' : 'no'}">${esc(f.cat)}: ${esc(f.label)}</span>`;
    function exampleList(name, n) { const ex = E.examples(name, MAPOF(mode), n, idx * 7 + 3); return ex.length ? `<ul class="ex">${ex.map(f => `<li>${esc(f.ask)}</li>`).join('')}</ul>` : ''; }
    let busy = false;
    async function check() {
        if (busy) return;
        if (solved) return next();
        const q = $('qBox').value.trim(), name = deck[idx]; if (!q) { $('qBox').focus(); return; }
        tries++; let r = E.judge(q, name, MAPOF(mode)); const where = mode === 'us' ? 'state' : 'country';
        // not in the fact bank (or the bank thinks it's about somewhere else): look it up on Wikipedia
        if ((r.kind === 'unknown' || r.kind === 'elsewhere') && E.webCheck) {
            busy = true; $('submitBtn').disabled = true; feedback('', '<div class="big">🌐 That clue isn\'t in my fact bank. Checking Wikipedia…</div>');
            const w = await E.webCheck(q, name, MAPOF(mode)); busy = false; $('submitBtn').disabled = false;
            if (deck[idx] !== name || solved) return;
            if (w.kind === 'right') r = { kind: 'right', pts: w.pts, used: [{ cat: '🌐 Wikipedia', label: w.page }], web: true };
            else if (w.kind === 'vague' && r.kind === 'unknown') r = Object.assign(w, { used: [{ cat: '🌐 Wikipedia', label: w.page }] });
            else if (w.kind === 'elsewhere' && r.kind === 'unknown') r = w;
            else if (r.kind === 'unknown') r.webTried = w.kind !== 'offline';
        }
        if (r.kind === 'right') {
            let pts = r.pts; if (hinted) pts = Math.round(pts / 2);
            solved = true; score += pts; log.push({ name, q, pts });
            (r.combo ? SND.combo : SND.good)();
            const title = r.web ? '🌐 VERIFIED ON WIKIPEDIA!' : r.combo ? '🕵️ DETECTIVE COMBO!' : r.easy ? '✅ Correct! (capitals are the easy way: try something juicier for 100)' : '✅ NICE QUESTION!';
            feedback('good', `<div class="big">${title} +${pts}${hinted ? ' (hint used: half points)' : ''}</div>${r.web ? `My fact bank didn't know that one, so I looked it up. The Wikipedia article <b>${esc(r.used[0].label)}</b> points to <b>${esc(name)}</b>.` : `Your question points only to <b>${esc(name)}</b> using:<div class="chips">${r.used.map(f => chip(f)).join('')}</div>`}`
                + (r.wrongBits && r.wrongBits.length ? `<div class="sub" style="margin-top:6px">Heads up: ${r.wrongBits.map(f => esc(f.label)).join(', ')} is about somewhere else.</div>` : '')
                + `<div class="sub" style="margin-top:8px">Other ways to ask:</div>${exampleList(name, 2)}`);
            $('qBox').disabled = true; ['hintBtn', 'skipBtn'].forEach(id => $(id).disabled = true); $('submitBtn').textContent = 'NEXT ▶';
            $('scoreLbl').textContent = score + ' pts'; return;
        }
        $('qBox').classList.remove('shake'); void $('qBox').offsetWidth; $('qBox').classList.add('shake');
        if (r.kind === 'giveaway') { SND.bad(); feedback('bad', `<div class="big">🙈 No peeking!</div>Your question can't say <b>${esc(name)}</b> itself. Describe it instead: a city, a landmark, a neighbor, a famous person…`); return; }
        if (r.kind === 'vague') { SND.warn(); const o = r.others || []; feedback('warn', `<div class="big">🤔 Too vague: that could also be ${o.length <= 6 ? o.map(esc).join(', ') : o.slice(0, 6).map(esc).join(', ') + ` and ${o.length - 6} more`}.</div>`
            + (r.used.length ? `So far you used:<div class="chips">${r.used.map(f => chip(f)).join('')}</div>` : '') + `Add another clue that only fits <b>${esc(name)}</b>, then check again.`); return; }
        if (r.kind === 'elsewhere') { SND.bad(); feedback('bad', `<div class="big">🧭 That fits ${r.fits.length === 1 ? esc(r.fits[0]) : r.fits.map(esc).join(', ') + (r.more ? ` and ${r.more} more` : '')}, but not ${esc(name)}.</div>`
            + (r.web ? `I looked it up: the Wikipedia article <b>${esc(r.page || '')}</b> points to ${esc(r.guess)}.<br>` : `<div class="chips">${r.bad.map(f => chip(f, false)).join('')}</div>`) + `Try a different clue (no penalty).`); return; }
        SND.warn(); feedback('warn', `<div class="big">🔎 I couldn't find a fact I know in that question${r.webTried ? ', and Wikipedia didn\'t clearly point to ' + esc(name) + ' either' : ''}.</div>Try a capital, a big city, a famous landmark, a sports team, a food, a famous person, a nickname, or a ${where} it borders. Spelling can be a little off.`);
    }
    function hint() {
        if (solved || hinted) return; hinted = true; SND.click();
        const ex = E.examples(deck[idx], MAPOF(mode), 1, idx * 13 + 5)[0];
        feedback('warn', ex ? `<div class="big">💡 Hint (this ${mode === 'us' ? 'state' : 'country'} is worth half points now)</div>Think about its ${esc(ex.cat.replace(/^\S+\s/, ''))}: <b>${esc(ex.label.replace(/^(capital|biggest city): /, ''))}</b>` : 'No hint for this one, sorry!');
        $('hintBtn').disabled = true; $('qBox').focus();
    }
    function skip() {
        if (solved) return; SND.click(); solved = true; log.push({ name: deck[idx], q: '(skipped)', pts: 0 });
        feedback('warn', `<div class="big">⏭ Skipped ${esc(deck[idx])}</div>Some questions that would have worked:${exampleList(deck[idx], 3)}`);
        $('qBox').disabled = true; ['hintBtn', 'skipBtn'].forEach(id => $(id).disabled = true); $('submitBtn').textContent = 'NEXT ▶';
    }
    function next() {
        $('submitBtn').textContent = '✔ CHECK MY QUESTION';
        idx++; if (idx >= deck.length) return finish(); showPlace();
    }
    function finish() {
        $('playCard').classList.add('hidden'); $('resCard').classList.remove('hidden');
        const prev = +localStorage.getItem(bestKey(mode)) || 0; if (score > prev) localStorage.setItem(bestKey(mode), score);
        $('resKicker').textContent = ({ us: 'USA', world: 'WORLD', all: 'EXPERT' })[mode] + ' · ROUND COMPLETE';
        $('resScore').textContent = score + ' pts';
        $('resBest').innerHTML = score > prev ? `⭐ <b>New personal best!</b> (max ${ROUND * 150})` : `Personal best: <b>${Math.max(prev, score)}</b> pts`;
        $('resLog').innerHTML = log.map(l => `<li><b>${esc(l.name)}</b><span class="q">${esc(l.q)}</span><span class="p">+${l.pts}</span></li>`).join('');
        if (score > 0) SND.combo();
    }
    // ---------- wire up ----------
    document.querySelectorAll('.mapbtn').forEach(b => b.onclick = () => { SND.click(); start(b.dataset.map); });
    $('submitBtn').onclick = check; $('hintBtn').onclick = hint; $('skipBtn').onclick = skip; $('nextBtn').onclick = next;
    $('againBtn').onclick = () => start(mode); $('menuBtn').onclick = showStart;
    $('qBox').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); check(); } });
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && solved && document.activeElement !== $('qBox') && !$('playCard').classList.contains('hidden')) { e.preventDefault(); next(); } });
    showStart();
    window.ReverseTrivia = { start, check, state: () => ({ mode, deck, idx, score, solved }) };
})();
