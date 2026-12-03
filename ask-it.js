// GEO-SPACERACE · Reverse Trivia (Unkrillion-style): we give you the answer, you write a rare clue it fits.
// Grading lives in ask-it-engine.js. Rarity = how obvious the fact is, adjusted by what other players wrote.
(function () {
    const E = window.AskEngine, $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const SECS = 60, DAILY_N = 7, MOON_KM = 384400;
    const RANKS = [
        { p: 100, key: 'moon', name: 'MOONSHOT', em: '🌕', col: '#fde047', desc: 'A clue almost nobody would find. Straight to the Moon.' },
        { p: 85, key: 'deep', name: 'DEEP SPACE', em: '🌌', col: '#c084fc', desc: 'True obscurity. Few people think this far.' },
        { p: 60, key: 'rare', name: 'RARE ORBIT', em: '🛰️', col: '#38bdf8', desc: 'Genuinely uncommon. A nice pull.' },
        { p: 30, key: 'lift', name: 'LIFTOFF', em: '🚀', col: '#4ade80', desc: 'Solid and sensible. Plenty of people think of it.' },
        { p: 15, key: 'clever', name: 'TOO CLEVER', em: '🤓', col: '#fb923c', desc: 'A famously "obscure" pick that everyone reaches for.' },
        { p: 10, key: 'pad', name: 'LAUNCH PAD', em: '🧱', col: '#94a3b8', desc: 'The clue everyone blurts out first.' },
        { p: 0, key: 'none', name: 'NO LIFTOFF', em: '💥', col: '#f87171', desc: 'Time ran out before a clue that fits.' }];
    const rankOf = p => RANKS.find(r => r.p === p) || RANKS[RANKS.length - 1];
    const SQUARE = { moon: '🟨', deep: '🟪', rare: '🟦', lift: '🟩', clever: '🟧', pad: '🟫', none: '⬛' };
    $('rankTable').innerHTML = RANKS.map(r => `<tr><td style="color:${r.col}">${r.em} ${r.name}</td><td>${r.p ? '+' + r.p : '0'}</td><td>${esc(r.desc)}</td></tr>`).join('');

    // ---------- answer pools ----------
    const STATES = E.STATES.filter(s => s !== 'Puerto Rico' && s !== 'District of Columbia');
    const FAMOUS = E.COUNTRIES.filter(c => E.factCount(c, 'world') >= 30);
    const ALLC = E.COUNTRIES.filter(c => E.factCount(c, 'world') >= 20);
    const mapOf = name => STATES.includes(name) ? 'us' : 'world';

    // ---------- daily puzzle (same 7 answers for everyone) ----------
    const EPOCH = Date.UTC(2026, 11, 3);
    const todayNum = () => Math.floor((Date.now() - EPOCH) / 86400000) + 1;
    function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function dailyRaw(n) { const r = rng(n * 2654435761 + 12345), out = []; let g = 0; while (out.length < 3 && g++ < 200) { const x = STATES[Math.floor(r() * STATES.length)]; if (!out.includes(x)) out.push(x); } while (out.length < 7 && g++ < 400) { const x = FAMOUS[Math.floor(r() * FAMOUS.length)]; if (!out.includes(x)) out.push(x); } return out; }
    function dailySet(n) {
        const r = rng(n * 7919 + 777), recent = [];
        for (let d = Math.max(1, n - 6); d < n; d++) recent.push(...dailyRaw(d));   // don't repeat last week's answers
        const pick = (arr, k) => { const out = []; let g = 0; while (out.length < k && g++ < 800) { const x = arr[Math.floor(r() * arr.length)]; if (!out.includes(x) && (g > 600 || !recent.includes(x))) out.push(x); } return out; };
        const set = pick(STATES, 3).concat(pick(FAMOUS, 4));
        for (let i = set.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [set[i], set[j]] = [set[j], set[i]]; }
        return set;
    }
    const DKEY = n => 'geo_rt_daily_' + n;

    // ---------- crowd rarity (Supabase table reverse_prompts; the game works fine without it) ----------
    const SB_URL = 'https://ccjlpsapefnnikbschpj.supabase.co', SB_KEY = 'sb_publishable_q1GbjeHYP7X3Z3DTz4Eftg_0L2toKwO';
    const SBH = { apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' };
    let crowdOK = true;
    const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
    async function crowdStats(bucket, answer) {
        if (!crowdOK) return null;
        try { const r = await withTimeout(fetch(`${SB_URL}/rest/v1/reverse_prompts?select=sig&bucket=eq.${encodeURIComponent(bucket)}&answer=eq.${encodeURIComponent(answer)}&limit=3000`, { headers: SBH }), 3000);
            if (!r.ok) { crowdOK = false; return null; } return await r.json(); } catch (e) { return null; }
    }
    function crowdSave(bucket, answer, sig, prompt, pts) {
        if (!crowdOK || !sig) return;
        try { fetch(`${SB_URL}/rest/v1/reverse_prompts`, { method: 'POST', headers: Object.assign({ Prefer: 'return=minimal' }, SBH), body: JSON.stringify({ bucket, answer, sig: sig.slice(0, 280), prompt: prompt.slice(0, 140), pts }) }).catch(() => {}); } catch (e) {}
    }
    function crowdAdjust(pts, rows, sig) {
        if (!rows || rows.length < 5) return { pts, note: '' };
        const n = rows.length, same = rows.filter(r => r.sig === sig).length, share = same / n;
        let out = pts;
        if (share >= 0.35) out = pts >= 60 ? 15 : 10;
        else if (share >= 0.15) out = Math.min(pts, 30);
        else if (share >= 0.05) out = Math.min(pts, 60);
        else if (n >= 15 && pts >= 60) out = pts === 60 ? 85 : 100;
        const note = same === 0 ? `🌟 None of the ${n} other players used that clue.` : `👥 ${Math.round(share * 100)}% of ${n} players used a similar clue.`;
        return { pts: out, note };
    }

    // ---------- sound + starfield ----------
    let ac = null, muted = localStorage.getItem('geo_reverse_mute') === '1', lift = 0;
    function tone(f, d, type = 'triangle', v = 0.12, delay = 0) { if (muted) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
    const SND = { rank: p => { const n = p >= 100 ? 6 : p >= 85 ? 5 : p >= 60 ? 4 : p >= 30 ? 3 : p > 0 ? 2 : 0; if (!n) { tone(160, 0.35, 'sawtooth', 0.08); return; } [392, 523, 659, 784, 1047, 1319].slice(0, n).forEach((f, i) => tone(f, 0.16, 'triangle', 0.12, i * 0.08)); },
        warn: () => tone(330, 0.18, 'square', 0.06), tick: () => tone(1200, 0.04, 'square', 0.04), click: () => tone(700, 0.05, 'square', 0.05) };
    const paintSound = () => $('soundBtn').textContent = muted ? '🔇' : '🔊';
    paintSound(); $('soundBtn').onclick = () => { muted = !muted; localStorage.setItem('geo_reverse_mute', muted ? '1' : '0'); paintSound(); };
    (function sky() { const c = $('sky'), x = c.getContext('2d'); const stars = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.2, s: Math.random() * 0.3 + 0.05 }));
        function fit() { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; } addEventListener('resize', fit); fit();
        (function loop(t) { x.clearRect(0, 0, c.width, c.height); const g = x.createRadialGradient(c.width / 2, 0, 0, c.width / 2, 0, c.height); g.addColorStop(0, '#0f1f3d'); g.addColorStop(1, '#030712'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
            stars.forEach(s => { s.y += s.s * 0.0004 * (1 + lift * 6); if (s.y > 1) s.y -= 1; x.globalAlpha = 0.5 + 0.5 * Math.sin(t / 700 + s.x * 30); x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x * c.width, s.y * c.height, s.r * devicePixelRatio, 0, 7); x.fill(); });
            x.globalAlpha = 1; lift *= 0.97; requestAnimationFrame(loop); })(0); })();

    // ---------- the place's outline ----------
    const geo = {};
    async function loadGeo(map) { if (geo[map]) return geo[map]; try { const r = await fetch(map === 'us' ? 'us-states.geojson' : 'world-countries.geojson?v=7'); const g = await r.json(); const by = {}; g.features.forEach(f => { const n = f.properties && (f.properties.name || f.properties.NAME); if (n) by[n] = f; }); geo[map] = by; } catch (e) { geo[map] = {}; } return geo[map]; }
    async function drawShape(name) {
        const c = $('shape'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
        const by = await loadGeo(mapOf(name)); const f = by[name]; if (!f || cur !== name) return;
        let polys = []; const g = f.geometry;
        if (g && g.type === 'Polygon') polys = [g.coordinates[0]]; else if (g && g.type === 'MultiPolygon') polys = g.coordinates.map(p => p[0]);
        if (name === 'Alaska') polys = polys.filter(r => r.every(p => p[0] < 0));
        if (!polys.length) return;
        const area = r => { let a = 0; for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(a / 2); };
        const big = Math.max(...polys.map(area)); polys = polys.filter(r => area(r) >= big * 0.04);
        let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9; polys.forEach(r => r.forEach(([lon, lat]) => { minX = Math.min(minX, lon); maxX = Math.max(maxX, lon); minY = Math.min(minY, lat); maxY = Math.max(maxY, lat); }));
        const k = Math.cos(((minY + maxY) / 2) * Math.PI / 180), w = (maxX - minX) * k || 1, h = (maxY - minY) || 1, pad = 14;
        const s = Math.min((c.width - pad * 2) / w, (c.height - pad * 2) / h), ox = (c.width - w * s) / 2, oy = (c.height - h * s) / 2;
        x.fillStyle = '#38bdf8'; x.strokeStyle = '#bae6fd'; x.lineWidth = 2; x.shadowColor = '#38bdf8'; x.shadowBlur = 14;
        polys.forEach(r => { x.beginPath(); r.forEach(([lon, lat], i) => { const px = ox + (lon - minX) * k * s, py = oy + (maxY - lat) * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fill(); x.stroke(); });
    }

    // ---------- game state ----------
    let mode = 'daily', unlMap = 'mix', deck = [], idx = 0, score = 0, log = [], cur = '', left = SECS, timer = null, busy = false, locked = false;
    const dayNo = todayNum();
    const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
    const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
    function show(id) { ['startCard', 'playCard', 'resCard'].forEach(k => $(k).classList.toggle('hidden', k !== id)); window.scrollTo(0, 0); }
    function setRocket() { const max = mode === 'daily' ? DAILY_N * 100 : Math.max(700, (log.length + 1) * 100), f = Math.min(1, score / max);
        $('rocket').style.bottom = (7 + f * 80) + '%'; $('altLbl').textContent = Math.round(score / 700 * MOON_KM).toLocaleString() + ' km'; }
    function dots() { $('dots').innerHTML = mode === 'daily' ? Array.from({ length: DAILY_N }, (_, i) => `<i class="${i < idx ? 'done' : i === idx ? 'cur' : ''}"></i>`).join('') : `<span style="font-size:.75rem">ANSWER ${log.length + 1}</span>`; }
    function refreshStart() {
        const st = load(DKEY(dayNo)), streak = +localStorage.getItem('geo_rt_streak') || 0;
        $('dailyBtn').textContent = st && st.done ? `✅ LAUNCH #${dayNo} DONE: ${st.score} PTS (SEE RESULTS)` : st && st.log && st.log.length ? `🚀 CONTINUE LAUNCH #${dayNo} (${st.log.length}/7)` : `🚀 TODAY'S LAUNCH #${dayNo}`;
        $('dailyInfo').textContent = `7 answers, the same for everyone today. 60 seconds each.${streak ? ' 🔥 Streak: ' + streak : ''}`;
    }

    function startDaily() {
        mode = 'daily'; deck = dailySet(dayNo); const st = load(DKEY(dayNo));
        log = (st && st.log) || []; idx = log.length; score = log.reduce((a, l) => a + l.pts, 0);
        $('scoreLbl').textContent = score;
        if (st && st.done) return results();
        $('modeLbl').textContent = 'DAILY #' + dayNo; $('unlRow').classList.add('hidden'); show('playCard'); setRocket(); nextRound();
    }
    function startUnlimited() {
        mode = 'unl'; log = []; score = 0; idx = 0; deck = []; $('scoreLbl').textContent = 0;
        $('modeLbl').textContent = '∞ UNLIMITED'; $('unlRow').classList.remove('hidden'); show('playCard'); setRocket(); nextRound();
    }
    function unlPick() { const pool = unlMap === 'us' ? STATES : unlMap === 'world' ? ALLC : (Math.random() < 0.45 ? STATES : FAMOUS); let x; do { x = pool[Math.floor(Math.random() * pool.length)]; } while (x === cur && pool.length > 1); return x; }
    function nextRound() {
        if (mode === 'daily' && idx >= DAILY_N) return results();
        cur = mode === 'daily' ? deck[idx] : unlPick(); locked = false; busy = false;
        $('askBox').classList.remove('hidden'); $('revealBox').classList.add('hidden');
        $('roundLbl').textContent = (mode === 'daily' ? `ROUND ${idx + 1} OF ${DAILY_N} · ` : '') + 'YOUR ANSWER IS';
        $('answerName').textContent = cur.toUpperCase();
        $('qBox').value = ''; $('qBox').disabled = false; $('goBtn').disabled = false; msg('');
        dots(); drawShape(cur); startTimer(); setTimeout(() => $('qBox').focus(), 60);
    }
    function msg(t, bad) { $('msg').innerHTML = t; $('msg').classList.toggle('bad', !!bad); }
    function startTimer() {
        clearInterval(timer); left = SECS; paintTimer();
        timer = setInterval(() => { left--; paintTimer(); if (left <= 5 && left > 0) SND.tick(); if (left <= 0) { clearInterval(timer); submit(true); } }, 1000);
    }
    function paintTimer() { $('tLbl').textContent = Math.max(0, left); $('ring').style.strokeDashoffset = String(157.1 * (1 - Math.max(0, left) / SECS)); $('ring').style.stroke = left <= 10 ? '#f87171' : '#38bdf8'; }

    // ---------- grading ----------
    const BUMP = { 10: 30, 15: 30, 30: 60, 60: 85, 85: 100, 100: 100 };
    const listYes = ps => { let y = [...new Set(ps.map(p => p.yes))]; y = y.filter(a => !y.some(b => b !== a && b.includes(a.replace(/^is /, '')))); return y.length <= 1 ? y.join('') : y.slice(0, -1).join(', ') + ' and ' + y[y.length - 1]; };
    function fitNote(fit, map) { const n = fit.length, u = map === 'us' ? (n === 1 ? 'state' : 'states') : (n === 1 ? 'country' : 'countries');
        return n === 1 ? ` It's the only ${u} that fits!` : n <= 5 ? ` ${n} ${u} fit: ${fit.join(', ')}.` : ` ${n} ${u} fit.`; }
    async function grade(text) {
        const map = mapOf(cur), base = E.assess(text, cur, map);
        if (base.kind === 'giveaway') return base;
        if (base.kind === 'nofit' && /ruled out/.test(base.why || '')) return Object.assign(base, { full: true });
        let R = { preds: [] };
        try { R = await window.AskRules.check(text, cur, map); } catch (e) {}
        if (R.preds.length) {
            if (!R.ok) return { kind: 'nofit', full: true, why: `${cur} ${R.bad[0].no}.` };
            let pts = window.AskRules.points(R), why = `${cur} ${listYes(R.preds)}.` + fitNote(R.fit, map), sig = 'rule:' + R.preds.map(p => p.yes).sort().join('+');
            if (E.content(R.rest).filter(w => w.length >= 3 || /^\d+$/.test(w)).length) {
                const a = E.assess(R.rest, cur, map);
                if (a.kind === 'nofit') return a;
                if (a.kind === 'fits') { pts = BUMP[Math.max(pts, a.pts)]; why = a.why + ' ' + `${cur} ${listYes(R.preds)}.`; sig += '+' + a.sig; }
                else { msg('🌐 Checking the rest of your clue on Wikipedia…'); const v = await E.verify(R.rest, cur, map);
                    if (v.kind === 'fits') { pts = BUMP[Math.max(pts, v.pts)]; why += ` Wikipedia (${v.page}): “${v.snip}”`; sig += '+' + v.sig; }
                    else why += ' (I couldn\'t check the rest of your clue, so it scores on the part I could.)'; }
            }
            return { kind: 'fits', pts, why, sig };
        }
        if (base.kind === 'empty' || base.kind === 'fits' || base.kind === 'nofit') return base;
        msg('🌐 Checking that clue on Wikipedia…');
        const v = await E.verify(text, cur, map);
        if (v.kind === 'fits') return { kind: 'fits', pts: v.pts, why: `Wikipedia (${v.page}): “${v.snip}”`, sig: v.sig };
        return { kind: v.kind === 'offline' ? 'offline' : 'unknown' };
    }
    async function submit(timeUp) {
        if (locked || busy) return;
        const text = $('qBox').value.trim();
        if (!text) { if (timeUp) return finishRound({ pts: 0, text: '', why: 'The clock ran out before you launched a clue.' }); $('qBox').focus(); return; }
        busy = true; $('goBtn').disabled = true;
        let r; try { r = await grade(text); } catch (e) { r = { kind: 'unknown' }; }
        busy = false; $('goBtn').disabled = false;
        if (locked) return;
        if (r.kind === 'fits') {
            const bucket = mode === 'daily' ? 'd' + dayNo : 'any';
            const rows = await crowdStats(bucket, cur), adj = crowdAdjust(r.pts, rows, r.sig);
            crowdSave(bucket, cur, r.sig, text, adj.pts);
            return finishRound({ pts: adj.pts, text, why: r.why, note: adj.note });
        }
        let m;
        if (r.kind === 'giveaway') m = `🙈 You can't say <b>${esc(cur)}</b> itself. Describe it instead!`;
        else if (r.kind === 'empty') m = `✏️ Write a clue that ${esc(cur)} is the answer to.`;
        else if (r.kind === 'nofit') m = r.full ? `🧭 ${esc(r.why)}` : `🧭 That doesn't fit ${esc(cur)}. ${r.why ? esc(r.why) : ''}`;
        else if (r.kind === 'offline') m = `📡 Couldn't reach Wikipedia to check that. Try a clue about a city, landmark, neighbor, or the name's letters.`;
        else m = `🔎 I couldn't confirm that about ${esc(cur)}: it's not in my fact bank and Wikipedia doesn't back it up. Try wording it differently.`;
        if (timeUp || left <= 0) return finishRound({ pts: 0, text, why: m.replace(/<[^>]+>/g, '') });
        SND.warn(); msg(m + ` <span class="sub">(${left}s left, try again)</span>`, true);
        $('qBox').classList.remove('shake'); void $('qBox').offsetWidth; $('qBox').classList.add('shake'); $('qBox').focus();
    }
    function finishRound(res) {
        locked = true; clearInterval(timer);
        const rk = rankOf(res.pts); score += res.pts; log.push({ name: cur, q: res.text, pts: res.pts, rank: rk.key }); idx++;
        if (mode === 'daily') save(DKEY(dayNo), { log, score, done: idx >= DAILY_N });
        $('askBox').classList.add('hidden'); $('revealBox').classList.remove('hidden');
        $('rvAnswer').textContent = cur.toUpperCase(); $('rvRank').textContent = rk.em + ' ' + rk.name; $('rvRank').style.color = rk.col;
        $('rvRank').style.animation = 'none'; void $('rvRank').offsetWidth; $('rvRank').style.animation = '';
        $('rvQuote').textContent = res.text ? `“${res.text}”` : '';
        $('rvPts').textContent = res.pts ? `+${res.pts} PTS · climbed ${Math.round(res.pts / 700 * MOON_KM).toLocaleString()} km` : 'NO POINTS';
        $('rvWhy').textContent = res.why || ''; $('rvCrowd').textContent = res.note || '';
        $('nextBtn').textContent = mode === 'daily' && idx >= DAILY_N ? '🏁 SEE RESULTS' : 'NEXT ANSWER ▲';
        $('scoreLbl').textContent = score; dots(); setRocket(); lift = res.pts / 25; SND.rank(res.pts);
        setTimeout(() => $('nextBtn').focus(), 80);
    }
    function results() {
        clearInterval(timer); show('resCard');
        if (mode === 'daily') {
            const st = load(DKEY(dayNo)) || {};
            if (!st.counted) { const last = +localStorage.getItem('geo_rt_lastday') || 0, s = +localStorage.getItem('geo_rt_streak') || 0;
                localStorage.setItem('geo_rt_streak', last === dayNo - 1 ? s + 1 : last === dayNo ? s : 1); localStorage.setItem('geo_rt_lastday', dayNo);
                save(DKEY(dayNo), Object.assign(st, { log, score, done: true, counted: true })); }
        }
        $('resKicker').textContent = mode === 'daily' ? `DAILY LAUNCH #${dayNo}` : '∞ UNLIMITED RUN';
        $('resScore').textContent = score + ' pts';
        const km = Math.round(Math.min(score, 700) / 700 * MOON_KM);
        $('resAlt').textContent = score >= 700 ? '🌕 You landed on the Moon!' : score >= 450 ? `🛰️ ${km.toLocaleString()} km up: deep space!` : score >= 200 ? `🚀 ${km.toLocaleString()} km up: well past orbit.` : `🌍 ${km.toLocaleString()} km up. Rarer clues fly higher!`;
        $('resEmoji').textContent = log.map(l => SQUARE[l.rank] || '⬛').join('');
        $('resLog').innerHTML = log.map(l => { const rk = rankOf(l.pts); return `<li><b>${esc(l.name)}</b><span class="q">${esc(l.q || '(no clue)')}</span><span class="p" style="color:${rk.col}">${rk.em} +${l.pts}</span></li>`; }).join('');
        $('shareBtn').classList.toggle('hidden', mode !== 'daily');
        if (mode === 'daily') { const ms = EPOCH + dayNo * 86400000 - Date.now(), h = Math.floor(ms / 3600000), m = Math.floor(ms % 3600000 / 60000);
            $('resNext').textContent = `Next launch in ${h}h ${m}m · 🔥 Streak: ${localStorage.getItem('geo_rt_streak') || 1}`; } else $('resNext').textContent = '';
        refreshStart();
    }
    $('shareBtn').onclick = () => { const txt = `🔁 Reverse Trivia #${dayNo}\n${log.map(l => SQUARE[l.rank] || '⬛').join('')}\n🚀 ${score}/700 pts\ngeospacerace.com/ask-it.html`;
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => { $('shareBtn').textContent = '✅ COPIED!'; setTimeout(() => $('shareBtn').textContent = '📋 SHARE RESULT', 1600); }, () => prompt('Copy your result:', txt)); };

    // ---------- wiring ----------
    $('dailyBtn').onclick = () => { SND.click(); startDaily(); };
    $('unlBtn').onclick = () => { SND.click(); startUnlimited(); };
    $('moreBtn').onclick = () => { SND.click(); startUnlimited(); };
    document.querySelectorAll('#unlChips .chip').forEach(b => b.onclick = () => { unlMap = b.dataset.map; document.querySelectorAll('#unlChips .chip').forEach(c => c.classList.toggle('on', c === b)); SND.click(); });
    $('goBtn').onclick = () => submit(false);
    $('qBox').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submit(false); } });
    $('nextBtn').onclick = () => { if (mode === 'daily' && idx >= DAILY_N) results(); else nextRound(); };
    $('skipBtn').onclick = () => { if (locked) return; clearInterval(timer); SND.click(); nextRound(); };
    $('endBtn').onclick = () => { clearInterval(timer); results(); };
    document.addEventListener('keydown', e => { if (e.key === 'Enter' && !$('revealBox').classList.contains('hidden') && document.activeElement !== $('qBox')) { e.preventDefault(); $('nextBtn').click(); } });
    refreshStart(); show('startCard');
    window.ReverseTrivia = { grade: async (t, c) => { const old = cur; cur = c; try { return await grade(t); } finally { cur = old; } }, startDaily, startUnlimited, state: () => ({ mode, cur, idx, score, log, left }), dailySet, setLeft: v => { left = v; }, crowdAdjust };
})();
