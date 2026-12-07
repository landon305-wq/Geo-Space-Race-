// Fore! — a guessing game scored like golf. Ask yes/no questions, guess the thing, fewest strokes wins.
(function () {
const { THINGS, Q, GROUPS, CAT } = window.FORE_DATA;
const $ = (id) => document.getElementById(id);
const PAR = 10, MAXS = 20, YDS = 420;
const COLORS = ['#ffffff', '#ffd23f', '#ff6b4a', '#ff5fa2', '#4fc3f7', '#7c5cff', '#3ddc84', '#222222'];
const ANS = { y: 'Yes', n: 'No', s: 'Sometimes' };
const store = { get(k, d) { try { const v = localStorage.getItem('fore_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fore_' + k, JSON.stringify(v)); } catch (e) {} } };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------------------------------------------------------------- sound (all synthesized)
const Sfx = {
  ctx: null, out: null, noise: null, muted: store.get('muted', false),
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC(); this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.7; this.out.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 2, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = b;
  },
  setMuted(m) { this.muted = m; store.set('muted', m); if (this.out) this.out.gain.value = m ? 0 : 0.7; },
  tone(f, t, dur, type = 'sine', g = 0.2, f2) {
    const c = this.ctx; if (!c) return; const o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(a); a.connect(this.out); o.start(t); o.stop(t + dur + 0.05);
  },
  hiss(t, dur, freq, g, type = 'bandpass', q = 1, f2) {
    const c = this.ctx; if (!c) return; const n = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    n.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + Math.min(0.02, dur / 3)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(a); a.connect(this.out); n.start(t, Math.random()); n.stop(t + dur + 0.05);
  },
  now() { this.init(); return this.ctx ? this.ctx.currentTime + 0.01 : 0; },
  swing() { const t = this.now(); if (!this.ctx) return; this.hiss(t, 0.16, 600, 0.25, 'bandpass', 1.2, 3000); this.tone(1800, t + 0.15, 0.05, 'triangle', 0.12); this.hiss(t + 0.15, 0.03, 4000, 0.2, 'highpass'); },
  answer(a) {
    const t = this.now() + 0.25; if (!this.ctx) return;
    if (a === 'y') { this.tone(660, t, 0.14, 'sine', 0.18); this.tone(990, t + 0.1, 0.22, 'sine', 0.16); }
    else if (a === 'n') { this.tone(300, t, 0.16, 'triangle', 0.2); this.tone(220, t + 0.12, 0.26, 'triangle', 0.18); }
    else { this.tone(520, t, 0.12, 'sine', 0.15); this.tone(440, t + 0.1, 0.12, 'sine', 0.14); this.tone(520, t + 0.2, 0.18, 'sine', 0.12); }
  },
  roll(t, dur) { this.hiss(t, dur, 900, 0.09, 'lowpass', 0.7, 300); },
  lipOut() { const t = this.now(); if (!this.ctx) return; this.roll(t, 0.7); this.tone(2400, t + 0.68, 0.18, 'triangle', 0.1); this.tone(2900, t + 0.7, 0.15, 'triangle', 0.06); this.tone(380, t + 0.95, 0.35, 'sine', 0.14, 240); },
  cup(applause) {
    const t = this.now(); if (!this.ctx) return; this.roll(t, 0.75);
    this.tone(150, t + 0.74, 0.12, 'sine', 0.5, 90); this.hiss(t + 0.74, 0.04, 2200, 0.25);
    for (let i = 0; i < 4; i++) this.hiss(t + 0.82 + i * (0.06 - i * 0.008), 0.025, 2600 + i * 300, 0.16 - i * 0.03);
    if (applause) this.clap(t + 1.0, applause);
  },
  clap(t, n) { // n: 1 polite, 2 good, 3 roaring
    const count = [0, 14, 40, 90][n], len = [0, 1.0, 1.8, 2.8][n];
    for (let i = 0; i < count; i++) { const at = t + Math.random() * len * (0.4 + 0.6 * Math.random()); this.hiss(at, 0.03 + Math.random() * 0.03, 1200 + Math.random() * 1800, 0.05 + Math.random() * 0.06, 'bandpass', 1.5); }
    if (n === 3) { this.hiss(t, 2.4, 700, 0.05, 'bandpass', 0.6); this.tone(523, t + 0.1, 0.25, 'triangle', 0.08); this.tone(659, t + 0.25, 0.25, 'triangle', 0.08); this.tone(784, t + 0.4, 0.5, 'triangle', 0.09); }
  },
  rustle() { const t = this.now(); if (!this.ctx) return; for (let i = 0; i < 5; i++) this.hiss(t + i * 0.06 + Math.random() * 0.03, 0.06, 5000 + Math.random() * 2000, 0.08, 'highpass'); },
  chime() { const t = this.now(); if (!this.ctx) return; this.tone(1320, t, 0.3, 'sine', 0.06); this.tone(1760, t + 0.08, 0.35, 'sine', 0.05); },
  thunk() { const t = this.now(); if (!this.ctx) return; this.tone(200, t, 0.18, 'sine', 0.3, 120); },
};

// ---------------------------------------------------------------- helpers
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function pickHoles(n, seed) {
  const r = rng(seed), idx = THINGS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  // avoid the same kind of thing twice in a row where possible
  const out = [];
  while (out.length < n && idx.length) {
    const last = out.length ? THINGS[out[out.length - 1]].cat : null;
    let k = idx.findIndex((i) => THINGS[i].cat !== last); if (k < 0) k = 0;
    out.push(idx.splice(k, 1)[0]);
  }
  return out;
}
const norm = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(a|an|the|some) /, '');
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const thingNames = (x) => [x.name, ...x.alias].map(norm);
// which thing (if any) a typed guess means
function matchThing(text) {
  const g = norm(text); if (!g) return null;
  const variants = [g, g.replace(/s$/, ''), g.replace(/es$/, '')];
  for (const x of THINGS) for (const n of thingNames(x)) if (variants.includes(n) || variants.includes(n.replace(/s$/, ''))) return x;
  let best = null, bd = 9;
  for (const x of THINGS) for (const n of thingNames(x)) {
    if (n.length < 4) continue; const tol = n.length >= 9 ? 2 : 1, d = lev(g, n);
    if (d <= tol && d < bd) { bd = d; best = x; }
  }
  return best;
}
// rank questions for typed text
const STOP = new Set('is it a an the does do can you of or in on usually have has be your its it\'s that this are there they would any some something thing used use for to with by at be'.split(' '));
const qWords = Q.map((q) => new Set(q.kw.split(/[^a-z0-9]+/).filter(Boolean)));
function rankQuestions(text) {
  const all = norm(text).split(' ').filter(Boolean), toks = all.filter((w) => !STOP.has(w)), small = all.filter((w) => STOP.has(w));
  if (!toks.length) return [];
  const out = [];
  Q.forEach((q, i) => {
    const words = qWords[i]; let s = 0;
    for (const t of small) if (words.has(t)) s += 0.2; // "you eat" leans toward "Can you eat…"
    for (const t of toks) {
      if (words.has(t)) s += 2;
      else if (t.length >= 3 && [...words].some((w) => (w.length >= 3 && (w.startsWith(t) || t.startsWith(w))) || (t.length >= 5 && lev(t, w) <= 1))) s += 1;
    }
    if (s >= 1) out.push({ q, s: s - q.text.length / 1000 });
  });
  return out.sort((a, b) => b.s - a.s);
}
function label(strokes, par = PAR) {
  if (strokes === 1) return 'Hole in one!';
  const d = strokes - par;
  return d <= -4 ? 'Condor!' : d === -3 ? 'Albatross!' : d === -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : d === 2 ? 'Double bogey' : d === 3 ? 'Triple bogey' : '+' + d;
}
const toPar = (n) => (n === 0 ? 'E' : n > 0 ? '+' + n : String(n));
const tpClass = (n) => (n < 0 ? 'under' : n > 0 ? 'over' : 'even');
const article = (x) => (/^(a|e|i|o|u)/.test(x.name) && !/^(u[^n]|one)/.test(x.name) ? 'an ' : 'a ') + x.name;
const nice = (x) => (['french fries', 'grapes', 'pancakes', 'spaghetti', 'popcorn', 'cereal', 'milk', 'coffee', 'orange juice', 'soda', 'grass', 'bread', 'cheese', 'chocolate', 'corn', 'broccoli', 'ice cream', 'pants', 'glasses', 'scissors', 'soap'].includes(x.name) ? x.name : ['sun', 'moon'].includes(x.name) ? 'the ' + x.name : article(x));

// ---------------------------------------------------------------- state
const me = { name: store.get('name', ''), color: store.get('color', COLORS[0]) };
let S = null;            // the round being played
let net = null;          // ForeNet when in a room
let room = null;         // { host: bool, code, players: Map(id -> rec), holesN, started }
let group = 'g';

function show(id) { for (const s of ['home', 'lobby', 'game', 'final']) $(s).classList.toggle('hide', s !== id); window.scrollTo(0, 0); }
function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.remove('hide'); t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => { t.style.opacity = 0; setTimeout(() => t.classList.add('hide'), 300); }, ms); }

// ---------------------------------------------------------------- home
function buildHome() {
  $('name').value = me.name;
  $('balls').innerHTML = COLORS.map((c) => `<button class="ball ${c === me.color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="Ball colour"></button>`).join('');
  $('balls').onclick = (e) => { const b = e.target.closest('.ball'); if (!b) return; me.color = b.dataset.c; store.set('color', me.color); for (const x of $('balls').children) x.classList.toggle('on', x === b); Sfx.thunk(); };
  $('name').oninput = () => { me.name = $('name').value.trim().slice(0, 16); store.set('name', me.name); };
  $('bSolo').onclick = () => { Sfx.init(); startRound(pickHoles(9, (Math.random() * 2 ** 31) | 0), 'solo'); };
  $('bDaily').onclick = () => { Sfx.init(); const d = new Date(); const seed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); startRound(pickHoles(9, seed * 7919), 'daily'); };
  $('bHost').onclick = hostRoom;
  $('bJoin').onclick = () => joinRoom($('code').value);
  $('code').onkeydown = (e) => { if (e.key === 'Enter') joinRoom($('code').value); };
  const q = new URLSearchParams(location.search).get('room');
  if (q) { $('code').value = q.toUpperCase().slice(0, 5); $('homeErr').textContent = ''; (me.name ? $('bJoin') : $('name')).focus(); }
  $('mute').textContent = Sfx.muted ? '🔇' : '🔊';
  $('mute').onclick = () => { Sfx.init(); Sfx.setMuted(!Sfx.muted); $('mute').textContent = Sfx.muted ? '🔇' : '🔊'; };
}
const myName = () => me.name || 'Golfer';

// ---------------------------------------------------------------- the round
function startRound(holes, mode) {
  S = { mode, holes, h: 0, scores: [], log: [], done: false };
  $('boardPanel').classList.toggle('hide', !room);
  $('bQuit').textContent = room ? 'Leave room' : 'Quit round';
  buildTabs(); show('game'); startHole();
}
function startHole() {
  const x = THINGS[S.holes[S.h]];
  Object.assign(S, { target: x, strokes: 0, used: new Set(), hints: 0, cands: THINGS.slice(), over: false });
  $('gHole').textContent = `Hole ${S.h + 1}`; $('gPar').textContent = `Par ${PAR} · ${S.holes.length} holes`;
  $('answer').innerHTML = ''; $('qInput').value = ''; $('gInput').value = '';
  $('bHint').disabled = false; $('bHint').textContent = 'Caddie tip (+2)';
  const b = $('gball'); b.classList.remove('sunk'); b.style.background = me.color;
  updateHole(); renderQuestions(); renderBook(); renderCard(); report();
  setTimeout(() => $('qInput').focus({ preventScroll: true }), 50);
}
function stroke(n = 1) { S.strokes += n; updateHole(); report(); }
function updateHole() {
  $('gStrokes').textContent = S.strokes;
  const c = S.cands.length, yds = c <= 1 ? 0 : Math.round(YDS * Math.log(c) / Math.log(THINGS.length));
  $('yds').innerHTML = S.over ? 'In the cup' : c <= 1 ? '<b>Tap-in</b> range' : `<b>${yds}</b> yds to the pin`;
  if (!S.over) placeBall(1 - yds / YDS);
}
function placeBall(p) { // p: 0 on the tee, 1 beside the cup
  const course = $('course'), w = course.clientWidth, h = course.clientHeight, b = $('gball');
  const x0 = w * 0.05, x1 = w * 0.94 - 66 - 22, y0 = h * 0.7 - 4, y1 = h * 0.52 + 14;
  const e = Math.min(1, Math.max(0, p));
  b.style.left = (x0 + (x1 - x0) * e) + 'px'; b.style.top = (y0 + (y1 - y0) * e - Math.sin(e * Math.PI) * 10) + 'px';
}
function sinkBall() {
  const course = $('course'), w = course.clientWidth, h = course.clientHeight, b = $('gball');
  b.style.left = (w * 0.94 - 66 - 7 + 8 - 7) + 'px'; b.style.top = (h * 0.52 + 18 - 3) + 'px';
  setTimeout(() => b.classList.add('sunk'), 750);
}
function keep(a, fx) { return a === 's' ? fx !== 'n' : fx === a || fx === 's'; }

function ask(q) {
  if (!S || S.over) return;
  Sfx.init();
  if (S.used.has(q.id)) { // already asked: free reminder
    const prev = S.log.find((l) => l.hole === S.h && l.qid === q.id);
    showAnswer(q.text, prev ? prev.a : q.f(S.target), true); return;
  }
  const a = q.f(S.target);
  S.used.add(q.id); S.log.push({ hole: S.h, kind: 'q', qid: q.id, text: q.text, a });
  S.cands = S.cands.filter((x) => keep(a, q.f(x)));
  Sfx.swing(); Sfx.answer(a);
  showAnswer(q.text, a); stroke(); renderQuestions(); renderBook();
  if (S.strokes >= MAXS) endHole('max');
}
function showAnswer(text, a, again) {
  $('answer').innerHTML = `<span>${esc(text)}</span><span class="chip ${a} pop">${ANS[a]}</span>${again ? '<small style="color:var(--muted)">(already asked, free)</small>' : ''}`;
}
function guess(text) {
  if (!S || S.over) return; text = String(text || '').trim(); if (!text) return;
  Sfx.init();
  const m = matchThing(text), right = m === S.target;
  S.log.push({ hole: S.h, kind: 'g', text: m ? m.name : text, a: right ? 'y' : 'n' });
  $('gInput').value = '';
  stroke();
  if (right) { renderBook(); endHole('holed'); return; }
  if (m) S.cands = S.cands.filter((x) => x !== m);
  Sfx.lipOut();
  $('answer').innerHTML = `<span>Is it ${esc(m ? nice(m) : text)}?</span><span class="chip n pop">No</span>`;
  const g = $('gInput'); g.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 });
  renderBook(); updateHole();
  if (S.strokes >= MAXS) endHole('max');
}
function hint() {
  if (!S || S.over || S.hints >= 3) return;
  const x = S.target; let text;
  if (S.hints === 0) { text = `It's ${CAT[x.cat].says}.`; S.cands = S.cands.filter((y) => y.cat === x.cat); }
  else if (S.hints === 1) { text = `It starts with “${x.name[0].toUpperCase()}”.`; S.cands = S.cands.filter((y) => y.name[0] === x.name[0]); }
  else { const n = x.name.replace(/[^a-z]/gi, '').length; text = `It has ${n} letters${/ /.test(x.name) ? ' (two words)' : ''}.`; S.cands = S.cands.filter((y) => y.name.replace(/[^a-z]/gi, '').length === n && / /.test(y.name) === / /.test(x.name)); }
  S.hints++; S.log.push({ hole: S.h, kind: 'h', text, a: 'c' });
  Sfx.rustle(); $('answer').innerHTML = `<span class="chip c pop">Caddie</span><span>${esc(text)}</span>`;
  $('bHint').disabled = S.hints >= 3; if (S.hints >= 3) $('bHint').textContent = 'No more tips';
  stroke(2); renderBook();
  if (S.strokes >= MAXS) endHole('max');
}
function pickUp() {
  if (!S || S.over) return;
  S.strokes = Math.min(MAXS, Math.max(S.strokes + 3, PAR + 5));
  S.log.push({ hole: S.h, kind: 'h', text: 'Picked up', a: 'g' });
  endHole('pickup');
}
function endHole(how) {
  S.over = true; const n = S.strokes, x = S.target;
  S.scores[S.h] = n; renderCard(); renderBook(); updateHole(); report();
  let lab = label(n);
  if (how === 'holed') { sinkBall(); const d = n - PAR; Sfx.cup(n === 1 || d <= -3 ? 3 : d <= -1 ? 2 : d === 0 ? 1 : 0); }
  else { lab = how === 'max' ? 'Out of strokes' : 'Picked up'; Sfx.thunk(); }
  setTimeout(() => {
    $('rLab').textContent = lab; $('rLab').style.color = n < PAR ? 'var(--flag)' : n === PAR ? 'var(--green)' : '#2a4b7a';
    $('rThing').textContent = nice(x);
    $('rSub').textContent = `${n} stroke${n === 1 ? '' : 's'} · par ${PAR}` + (S.h + 1 < S.holes.length ? '' : ' · last hole');
    $('bNext').textContent = S.h + 1 < S.holes.length ? `Hole ${S.h + 2}` : 'See results';
    $('result').classList.remove('hide'); $('bNext').focus();
  }, how === 'holed' ? 1300 : 400);
}
function nextHole() {
  $('result').classList.add('hide');
  if (S.h + 1 < S.holes.length) { S.h++; startHole(); }
  else { S.done = true; report(); showFinal(); }
}

// ---------------------------------------------------------------- question picker
function buildTabs() {
  $('tabs').innerHTML = GROUPS.map(([g, n]) => `<button data-g="${g}" class="${g === group ? 'on' : ''}">${n}</button>`).join('');
  $('tabs').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; group = b.dataset.g; $('qInput').value = ''; for (const x of $('tabs').children) x.classList.toggle('on', x === b); renderQuestions(); };
}
let ranked = [];
function renderQuestions() {
  const text = $('qInput').value.trim();
  let list;
  if (text) { ranked = rankQuestions(text); list = ranked.slice(0, 12).map((r) => r.q); }
  else { ranked = []; list = Q.filter((q) => q.g === group); }
  $('tabs').style.opacity = text ? 0.5 : 1;
  if (!list.length) { $('qlist').innerHTML = `<div style="color:var(--muted);font-weight:700;padding:6px">No question like that. ${matchThing(stripAsk(text)) ? 'Press Enter to guess it.' : 'Try other words, or pick from the tabs.'}</div>`; return; }
  $('qlist').innerHTML = list.map((q, i) => `<button data-id="${q.id}" class="${S && S.used.has(q.id) ? 'used' : ''} ${text && i === 0 ? 'best' : ''}">${esc(q.text)}</button>`).join('');
}
// words that are a question on their own ("is it orange?" asks about the colour, not the fruit)
const QWORD = new Set('red orange yellow green blue purple pink white black brown gray grey fish bird plant tool toy animal fruit vegetable drink vehicle furniture bug insect mammal reptile pet'.split(' '));
const stripAsk = (t) => norm(t).replace(/^(is it|its|it is|is this|is that|could it be|maybe)\s+/, '').replace(/^(a|an|the|some)\s+/, '');
function submitTyped() {
  const text = $('qInput').value.trim(); if (!text) return;
  const top = ranked[0], thing = matchThing(stripAsk(text));
  // "is it a pizza?" with no strong question match is a guess
  const exact = thing && thingNames(thing).includes(stripAsk(text)) && !QWORD.has(stripAsk(text));
  if (thing && (exact || !top || top.s < 2)) { $('qInput').value = ''; renderQuestions(); guess(stripAsk(text)); return; }
  if (top && top.s >= 1) { $('qInput').value = ''; renderQuestions(); ask(top.q); return; }
  $('answer').innerHTML = `<span style="color:var(--muted)">I can only answer the questions in the list. Try different words.</span>`;
}

// ---------------------------------------------------------------- yardage book
function renderBook() {
  if (!S) return;
  const groups = [];
  for (let h = S.h; h >= 0; h--) {
    const rows = S.log.filter((l) => l.hole === h);
    if (h < S.h || S.over) rows.push({ kind: 'r', text: `Answer: ${THINGS[S.holes[h]].name}`, a: 'g' });
    groups.push({ h, rows });
  }
  let html = '';
  for (const { h, rows } of groups) {
    const sc = S.scores[h];
    html += `<div class="${h < S.h ? 'old' : ''}"><div class="hhead"><span>Hole ${h + 1}</span><span>${sc != null ? sc + ' strokes' : 'playing'}</span></div>`;
    if (!rows.length) html += `<div class="empty">Nothing asked yet. Start broad: “Is it an animal?”</div>`;
    let n = 0;
    for (const r of rows) {
      const num = r.kind === 'q' || r.kind === 'g' ? ++n : '';
      const q = r.kind === 'g' ? `Is it ${esc(r.text)}?` : esc(r.text);
      const chip = r.kind === 'q' || r.kind === 'g' ? `<span class="chip ${r.a}">${ANS[r.a]}</span>` : r.kind === 'h' ? `<span class="chip ${r.a}">${r.a === 'c' ? '+2' : 'Pick up'}</span>` : '';
      html += `<div class="row"><span class="n">${num}</span><span class="q">${r.kind === 'g' ? '<b>Guess:</b> ' : r.kind === 'r' ? '' : ''}${q}</span>${chip}</div>`;
    }
    html += '</div>';
  }
  $('book').innerHTML = html;
}

// ---------------------------------------------------------------- scorecard
function cell(n) { if (n == null) return ''; const d = n - PAR; return d < 0 ? `<span class="ring">${n}</span>` : d > 0 ? `<span class="sq">${n}</span>` : String(n); }
function cardTable(holes, rows, curHole) {
  const chunks = []; for (let i = 0; i < holes; i += 9) chunks.push([i, Math.min(holes, i + 9)]);
  return chunks.map(([a, b], ci) => {
    const idx = []; for (let i = a; i < b; i++) idx.push(i);
    const last = ci === chunks.length - 1;
    const sum = (arr) => arr.reduce((s, v) => s + (v || 0), 0);
    let h = `<table class="sc"><tr><th style="text-align:left;padding-left:8px">Hole</th>${idx.map((i) => `<th>${i + 1}</th>`).join('')}<th>${chunks.length > 1 ? (ci ? 'In' : 'Out') : 'Tot'}</th>${last && chunks.length > 1 ? '<th>Tot</th>' : ''}</tr>`;
    h += `<tr><td class="lbl">Par</td>${idx.map(() => `<td>${PAR}</td>`).join('')}<td>${PAR * idx.length}</td>${last && chunks.length > 1 ? `<td>${PAR * holes}</td>` : ''}</tr>`;
    for (const r of rows) {
      const part = idx.map((i) => r.scores[i]);
      h += `<tr><td class="lbl" title="${esc(r.name)}"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${r.color};box-shadow:0 0 0 1px #0003;margin-right:4px"></span>${esc(r.name.slice(0, 8))}</td>${idx.map((i) => `<td class="${i === curHole && r.me ? 'cur' : ''}">${cell(r.scores[i])}</td>`).join('')}<td><b>${sum(part) || ''}</b></td>${last && chunks.length > 1 ? `<td><b>${sum(r.scores) || ''}</b></td>` : ''}</tr>`;
    }
    return h + '</table>';
  }).join('<div style="height:8px"></div>');
}
function renderCard() { if (!S) return; $('card').innerHTML = cardTable(S.holes.length, [{ name: myName(), color: me.color, scores: S.scores, me: true }], S.h); }

// ---------------------------------------------------------------- results
function standings() {
  const list = room ? [...room.players.values()] : [{ id: 'me', name: myName(), color: me.color, scores: S.scores, cur: 0, hole: S.h, done: S.done }];
  return list.map((p) => {
    const played = p.scores.filter((v) => v != null).length, total = p.scores.reduce((s, v) => s + (v || 0), 0);
    return { ...p, played, total, tp: total - PAR * played };
  }).sort((a, b) => (b.done - a.done) || (a.done && b.done ? a.total - b.total || (a.order || 0) - (b.order || 0) : a.tp - b.tp || b.played - a.played));
}
function renderBoard() {
  if (!room || !S) return;
  const n = S.holes.length, st = standings();
  $('board').innerHTML = st.map((p, i) => `<li><span class="pos">${i + 1}</span><span class="ball" style="width:16px;height:16px;border-width:0;background:${p.color}"></span>
    <span class="nm">${esc(p.name)}${p.id === (net && net.id) ? ' (you)' : ''}<div class="dots">${Array.from({ length: n }, (_, k) => `<i class="${p.scores[k] != null ? 'd' : k === p.hole && !p.done ? 'c' : ''}"></i>`).join('')}</div></span>
    <span class="prog">${p.done ? (p.order ? ordinal(p.order) + ' in' : 'in') : p.scores[p.hole] != null || (!p.cur && p.played) ? 'Thru ' + p.played : 'Hole ' + (p.hole + 1) + (p.cur ? ' · ' + p.cur : '')}</span>
    <span class="tp ${tpClass(p.tp)}">${p.played ? toPar(p.tp) : '–'}</span></li>`).join('');
}
const ordinal = (n) => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
function showFinal() {
  show('final');
  const st = standings(), total = S.scores.reduce((s, v) => s + v, 0), tp = total - PAR * S.holes.length;
  if (room) {
    const waiting = st.filter((p) => !p.done).length;
    $('fTitle').textContent = waiting ? 'You’re in the clubhouse' : (st[0].id === net.id ? 'You win!' : `${st[0].name} wins!`);
    $('fSub').textContent = `You shot ${total} (${toPar(tp)})` + (waiting ? ` · waiting for ${waiting} more` : '');
    $('fBoard').innerHTML = st.map((p, i) => `<li><span class="pos">${p.done ? i + 1 : '…'}</span><span class="ball" style="width:16px;height:16px;border-width:0;background:${p.color}"></span><span class="nm">${esc(p.name)}</span><span class="prog">${p.done ? p.total + ' strokes' : 'on hole ' + (p.hole + 1)}</span><span class="tp ${tpClass(p.tp)}">${p.played ? toPar(p.tp) : '–'}</span></li>`).join('');
    $('fCards').innerHTML = cardTable(S.holes.length, st.map((p) => ({ name: p.name, color: p.color, scores: p.scores })), -1);
    $('bAgain').textContent = room.host ? 'Play again' : 'Waiting for host';
    $('bAgain').disabled = !room.host; $('bHome').textContent = 'Leave room';
  } else {
    $('fTitle').textContent = tp < 0 ? 'Under par!' : tp === 0 ? 'Right on par' : 'Round complete';
    $('fSub').textContent = `${total} strokes (${toPar(tp)})` + (S.mode === 'daily' ? ' on today’s course' : '');
    $('fBoard').innerHTML = '';
    $('fCards').innerHTML = cardTable(S.holes.length, [{ name: myName(), color: me.color, scores: S.scores }], -1);
    $('bAgain').textContent = 'Play again'; $('bAgain').disabled = false; $('bHome').textContent = 'Home';
    if (S.mode === 'daily') { const k = 'daily_' + new Date().toDateString(), best = store.get(k, null); if (best == null || total < best) store.set(k, total); if (best != null) $('fSub').textContent += ` · best today ${Math.min(best, total)}`; }
    if (tp < 0) Sfx.clap(Sfx.now() + 0.2, 2);
  }
}

// ---------------------------------------------------------------- rooms
function progress() { return { hole: S ? S.h : 0, cur: S && !S.over ? S.strokes : 0, scores: S ? S.scores.slice() : [], done: S ? S.done : false }; }
function report() {
  if (!room || !S) return;
  if (room.host) { applyProg('host', progress()); broadcastBoard(); }
  else net.toHost({ type: 'prog', ...progress() });
  renderBoard();
}
function applyProg(id, m) {
  const p = room.players.get(id); if (!p) return;
  p.hole = m.hole | 0; p.cur = m.cur | 0; p.scores = Array.isArray(m.scores) ? m.scores.slice(0, 18).map((v) => (v == null ? null : Math.max(1, Math.min(MAXS, v | 0)))) : [];
  if (m.done && !p.done) { p.done = true; p.order = ++room.finished; }
}
function boardMsg() { return { type: 'board', players: [...room.players.values()] }; }
function broadcastBoard() { net.broadcast(boardMsg()); }
function lobbyMsg() { return { type: 'lobby', code: room.code, holesN: room.holesN, players: [...room.players.values()].map(({ id, name, color }) => ({ id, name, color })) }; }
function newRec(id, name, color) { return { id, name: String(name || 'Golfer').slice(0, 16), color: COLORS.includes(color) ? color : COLORS[0], scores: [], cur: 0, hole: 0, done: false, order: 0 }; }

function setupLobby() {
  show('lobby');
  $('lCode').textContent = room.code;
  const link = location.origin + location.pathname + '?room=' + room.code;
  $('lLink').value = link;
  $('bCopy').onclick = () => { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(() => toast('Invite link copied')).catch(() => { $('lLink').select(); document.execCommand('copy'); toast('Invite link copied'); }); };
  $('hostOpts').classList.toggle('hide', !room.host); $('lWait').classList.toggle('hide', room.host);
  for (const b of $('lHoles').children) b.classList.toggle('on', +b.dataset.n === room.holesN);
  $('lHoles').onclick = (e) => { const b = e.target.closest('button'); if (!b || !room.host) return; room.holesN = +b.dataset.n; for (const x of $('lHoles').children) x.classList.toggle('on', x === b); net.broadcast(lobbyMsg()); };
  renderLobby();
}
function renderLobby() {
  $('lPlayers').innerHTML = [...room.players.values()].map((p) => `<li><span class="ball" style="width:22px;height:22px;border-width:0;background:${p.color}"></span>${esc(p.name)}${p.id === net.id ? ' (you)' : ''}<span class="tag">${p.id === 'host' ? 'host' : ''}</span></li>`).join('');
  $('bStart').disabled = false;
}
async function hostRoom() {
  Sfx.init(); $('homeErr').textContent = 'Opening a room…';
  net = new window.ForeNet();
  try { const code = await net.host(); room = { host: true, code, players: new Map(), holesN: 9, started: false, finished: 0 }; }
  catch (e) { $('homeErr').textContent = e.message; net = null; return; }
  $('homeErr').textContent = '';
  room.players.set('host', newRec('host', myName(), me.color));
  net.on('hello', (m, from) => {
    if (room.started) { net.send(from, { type: 'nope', reason: 'That round has already teed off. Ask the host to start a new one.' }); return; }
    if (room.players.size >= 12) { net.send(from, { type: 'nope', reason: 'That room is full.' }); return; }
    room.players.set(from, newRec(from, m.name, m.color)); renderLobby(); net.broadcast(lobbyMsg()); Sfx.chime();
  });
  net.on('prog', (m, from) => { if (!room.started) return; const p = room.players.get(from); const before = p ? p.scores.filter((v) => v != null).length : 0; applyProg(from, m); if (p) noticeHole(p, before); broadcastBoard(); renderBoard(); if (S && S.done) showFinal(); });
  net.on('_leave', (m, from) => { const p = room.players.get(from); if (!p) return; room.players.delete(from); toast(`${p.name} left`); if (room.started) { broadcastBoard(); renderBoard(); if (S && S.done) showFinal(); } else { renderLobby(); net.broadcast(lobbyMsg()); } });
  $('bStart').onclick = () => {
    room.started = true; room.finished = 0;
    for (const p of room.players.values()) Object.assign(p, { scores: [], cur: 0, hole: 0, done: false, order: 0 });
    const holes = pickHoles(room.holesN, (Math.random() * 2 ** 31) | 0);
    net.broadcast({ type: 'start', holes }); startRound(holes, 'room'); renderBoard();
  };
  setupLobby();
}
async function joinRoom(code) {
  Sfx.init(); $('homeErr').textContent = 'Joining…';
  net = new window.ForeNet();
  try { await net.join(code); } catch (e) { $('homeErr').textContent = e.message; net = null; return; }
  $('homeErr').textContent = '';
  room = { host: false, code: net.code, players: new Map(), holesN: 9, started: false, finished: 0 };
  net.on('lobby', (m) => {
    room.holesN = m.holesN; room.players = new Map(m.players.map((p) => [p.id, newRec(p.id, p.name, p.color)]));
    room.started = false;
    if ($('lobby').classList.contains('hide')) { $('result').classList.add('hide'); setupLobby(); } else { setupLobby(); }
  });
  net.on('start', (m) => { room.started = true; startRound(m.holes.map((i) => i | 0).filter((i) => THINGS[i]), 'room'); });
  net.on('board', (m) => {
    const old = room.players; room.players = new Map(m.players.map((p) => [p.id, p]));
    for (const p of room.players.values()) { const o = old.get(p.id); if (o && p.id !== net.id) noticeHole(p, o.scores.filter((v) => v != null).length); }
    renderBoard(); if (S && S.done && !$('final').classList.contains('hide')) showFinal();
  });
  net.on('nope', (m) => { leaveRoom(); $('homeErr').textContent = m.reason; });
  net.on('_hostLeft', () => { if (!room) return; toast('The host left the room. You can finish your round.', 4000); room = null; net.close(); net = null; history.replaceState(null, '', location.pathname); $('boardPanel').classList.add('hide'); if (!$('lobby').classList.contains('hide')) { show('home'); $('homeErr').textContent = 'The host closed the room.'; } });
  net.toHost({ type: 'hello', name: myName(), color: me.color });
}
function noticeHole(p, before) {
  const now = p.scores.filter((v) => v != null).length;
  if (now > before && p.id !== (net && net.id)) { const n = p.scores[now - 1]; toast(`${p.name}: ${label(n)} on ${now}`); Sfx.chime(); }
}
function leaveRoom() { if (net) net.close(); net = null; room = null; history.replaceState(null, '', location.pathname); }

// ---------------------------------------------------------------- wiring
function wire() {
  $('qlist').onclick = (e) => { const b = e.target.closest('button[data-id]'); if (!b) return; const q = Q.find((x) => x.id === b.dataset.id); $('qInput').value = ''; ask(q); renderQuestions(); };
  $('qInput').oninput = renderQuestions;
  $('qInput').onkeydown = (e) => { if (e.key === 'Enter') submitTyped(); };
  $('bAsk').onclick = submitTyped;
  $('gInput').onkeydown = (e) => { if (e.key === 'Enter') guess($('gInput').value); };
  $('bGuess').onclick = () => guess($('gInput').value);
  $('bHint').onclick = hint;
  $('bPick').onclick = () => { if (S && !S.over && confirm('Pick up and take ' + Math.min(MAXS, Math.max(S.strokes + 3, PAR + 5)) + ' on this hole?')) pickUp(); };
  $('bNext').onclick = nextHole;
  $('bQuit').onclick = () => { if (!confirm(room ? 'Leave the room?' : 'Quit this round?')) return; leaveRoom(); S = null; show('home'); };
  $('bAgain').onclick = () => {
    if (room) { if (!room.host) return; room.started = false; for (const p of room.players.values()) Object.assign(p, { scores: [], done: false, order: 0, hole: 0, cur: 0 }); net.broadcast(lobbyMsg()); setupLobby(); return; }
    if (S.mode === 'daily') $('bDaily').click(); else $('bSolo').click();
  };
  $('bHome').onclick = () => { leaveRoom(); S = null; show('home'); };
  $('bLeave').onclick = () => { leaveRoom(); show('home'); };
  window.addEventListener('resize', () => { if (S && !S.over) updateHole(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !$('result').classList.contains('hide') && document.activeElement !== $('bNext')) nextHole(); });
}

buildHome(); wire();
window.__fore = { get S() { return S; }, get room() { return room; }, THINGS, Q, matchThing, rankQuestions };
})();
