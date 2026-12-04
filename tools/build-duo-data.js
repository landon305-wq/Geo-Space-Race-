// Builds clue-duo-data.js for Clue Duo:
//  * trivia: Space Race's "Name a ..." questions (MULTI), for tiebreaks
//  * famous: well-known countries used as secret places
//  * know: what bots know about each place (words from Space Race's clue banks, capitals, big cities, neighbors, groups)
// Run from the repo root:  node tools/build-duo-data.js
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'); process.chdir(root);
const src = fs.readFileSync('space-race.js', 'utf8');
function grab(startToken) {
  const i = src.indexOf(startToken); if (i < 0) throw new Error('missing ' + startToken);
  let j = src.indexOf('=', i) + 1; while (/\s/.test(src[j])) j++;
  const open = src[j], close = open === '{' ? '}' : ']'; let depth = 0, k = j, inStr = null;
  for (; k < src.length; k++) { const ch = src[k];
    if (inStr) { if (ch === '\\') { k++; continue; } if (ch === inStr) inStr = null; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { inStr = ch; continue; }
    if (ch === open) depth++; else if (ch === close && --depth === 0) break; }
  return eval('(' + src.slice(j, k + 1) + ')');
}
const CLUES = grab('const CLUES = {'), MULTI = grab('const MULTI = [');
global.window = {}; require(path.join(root, 'space-race-answers.js')); require(path.join(root, 'space-race-extra.js'));
const A = window.SRAnswers, X = window.SR_EXTRA;

// ---------- borders from the map files ----------
function rings(geom) { if (!geom) return []; const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : []; return polys.map(p => p[0]); }
function neighbors(file, tol, filter) {
  const g = JSON.parse(fs.readFileSync(file, 'utf8'));
  const feats = g.features.filter(f => f.properties && f.properties.name && !f.properties.neutral && f.geometry && (!filter || filter(f)));
  const cell = tol, grid = new Map(), names = feats.map(f => f.properties.name), key = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);
  feats.forEach((f, fi) => rings(f.geometry).forEach(r => { for (let i = 0; i < r.length; i++) { const [x, y] = r[i], k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([fi, x, y]); }
    for (let i = 1; i < r.length; i++) { const [x1, y1] = r[i - 1], [x2, y2] = r[i], n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / cell); for (let s = 1; s < n; s++) { const x = x1 + (x2 - x1) * s / n, y = y1 + (y2 - y1) * s / n, k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([fi, x, y]); } } }));
  const adj = names.map(() => new Map());
  for (const [k, pts] of grid) { const [cx, cy] = k.split(',').map(Number);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const other = grid.get((cx + dx) + ',' + (cy + dy)); if (!other) continue;
      for (const a of pts) for (const b of other) { if (a[0] !== b[0] && Math.hypot(a[1] - b[1], a[2] - b[2]) <= tol) adj[a[0]].set(b[0], (adj[a[0]].get(b[0]) || 0) + 1); } } }
  const out = {}; names.forEach((n, i) => { out[n] = [...adj[i].entries()].filter(([, c]) => c >= 3).map(([j]) => names[j]).sort(); }); return out;
}
const K = (p, map) => (map === 'world' && p === 'Georgia') ? 'Georgia (country)' : p;   // the state and the country share a name
const usAdj = neighbors('us-states.geojson', 0.02, f => !['Puerto Rico', 'District of Columbia'].includes(f.properties.name)), wAdj = neighbors('world-countries.geojson', 0.06);
const adj = {}; Object.entries(usAdj).forEach(([p, ns]) => { adj[p] = ns; }); Object.entries(wAdj).forEach(([p, ns]) => { adj[K(p, 'world')] = ns; });
[['France', 'Brazil'], ['Spain', 'Morocco'], ['United Kingdom', 'Ireland'], ['Russia', 'Poland'], ['Russia', 'Lithuania'], ['Italy', 'San Marino'], ['France', 'Monaco'], ['France', 'Andorra'], ['Spain', 'Andorra'], ['Malaysia', 'Singapore'], ['Gambia', 'Senegal'], ['Lesotho', 'South Africa']]
  .forEach(([a, b]) => { a = K(a, 'world'); adj[a] = adj[a] || []; adj[b] = adj[b] || []; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); });

const STATES = A.STATES.filter(s => s !== 'Puerto Rico' && s !== 'District of Columbia');
const HAND0 = require('./duo-know.js');
const famous = [...new Set([...MULTI.filter(m => m.map === 'world').flatMap(m => m.common), ...HAND0.main])].filter(c => A.COUNTRIES.includes(c)).sort();
const PLACES = new Set([...STATES, ...famous.map(c => K(c, 'world'))]);
const isState = p => STATES.includes(p);

// ---------- words ----------
const STOP = new Set(('a an the and or of in on at to for from by with into onto over under is are was were be been being has have had do does did this that these those which what who whom whose where when why how it its it\'s ' +
  'name state states country countries nation nations city cities capital home known famous called named one two first second largest biggest smallest most also than then there here their them they his her he she ' +
  'not no yes can could would should will may might must about after before during while since until each every some many much more less other another such only just very same own both all any ' +
  'located found born based where\'s team teams famous today now part people person place places made make makes used use uses world us u s new old year years century').split(/\s+/));
const clean = h => String(h).replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
const toks = s => clean(s).normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^A-Za-z0-9']+/).filter(Boolean);
const nameToks = p => new Set(A.norm(p.replace(' (country)', '')).split(/[^a-z0-9]+/).filter(t => t.length >= 3));
const know = {};   // place -> Map(word -> weight)
const add = (p, word, w, map) => {
  p = K(p, map); if (!PLACES.has(p)) return;
  const k = A.norm(word).replace(/[^a-z0-9]/g, ''); if (k.length < 3 || STOP.has(k) || /^\d{1,2}$/.test(k)) return;
  if ([...nameToks(p)].some(t => k.includes(t) || (t.length >= 5 && t.startsWith(k)))) return;
  const m = know[p] || (know[p] = new Map()); m.set(k, Math.max(m.get(k) || 0, w));
};
const addText = (p, text, w, map) => toks(text).forEach(t => add(p, t, /^[A-Z]/.test(t) ? w : w * 0.5, map));
// clue banks: proper nouns weigh most
const grpMap = g => /^us/.test(g) ? 'us' : 'world';
Object.entries(CLUES).forEach(([g, list]) => list.forEach(([q, ans]) => { if (typeof ans === 'string') addText(ans, q, 3, grpMap(g)); }));
// capitals, biggest cities, city questions
Object.entries(A.US_CAPITALS).forEach(([s, c]) => addText(s, c, 4, 'us'));
Object.entries(A.WORLD_CAPITALS).forEach(([s, c]) => addText(s, c, 4, 'world'));
Object.entries(X.usBig).forEach(([s, c]) => addText(s, c, 3.5, 'us')); Object.entries(X.wBig).forEach(([s, c]) => addText(s, c, 3.5, 'world'));
X.cityTop.forEach(([mp, p, , cities]) => cities.forEach(c => addText(p, c, 2.5, mp)));
X.cityClue.forEach(([mp, p, q, cities]) => { addText(p, q, 2, mp); cities.forEach(c => addText(p, c, 2.5, mp)); });
// neighbors
Object.entries(usAdj).forEach(([p, ns]) => ns.forEach(n => addText(p, n, 2, 'us'))); Object.entries(wAdj).forEach(([p, ns]) => ns.forEach(n => addText(p, n, 2, 'world')));
// groups ("uses the euro", "in South America")
MULTI.forEach(m => m.all.forEach(p => addText(p, m.ask, 1.2, m.map)));
X.elim.forEach(([mp, q, all]) => { if (all.length <= 25) all.forEach(p => addText(p, q, 1, mp)); });
// ---------- words a bot may say as a clue: clean, standalone words (no "Des", "Paz", years...) ----------
const GENERIC = new Set('lone land rising keep john mission space harbor harbour airlines nelson restoration center jima rapids mount mountain lake river tower state city national park grand north south east west new san santa saint fort great little big golden royal empire united republic kingdom island islands bay canyon falls peace memorial museum palace square bridge street hall center centre stadium university company corporation air line house old the of and las los la le el de del des port cape sea ocean gulf valley desert forest coast beach temple church cathedral castle wall gate statue building international world capital'.split(' '));
const give = {};
const addGive = (p, word, tier2, map) => { p = K(p, map); if (!PLACES.has(p)) return; const k = A.norm(word).replace(/[^a-z]/g, ''); if (k.length < 4 || STOP.has(k) || GENERIC.has(k)) return;
  if ([...nameToks(p)].some(t => k.includes(t) || t.includes(k))) return; { const w = word.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); const S = (give[p] = give[p] || new Map()); if (!S.has(w) || (!tier2 && S.get(w) === 2)) S.set(w, tier2 ? 2 : 1); } };
const phrases = text => {   // capitalized runs ("Mount Fuji", "Eiffel Tower", "Alamo") from clue text
  const words = clean(text).normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).map(w => w.replace(/^[^A-Za-z]+|[^A-Za-z']+$/g, '')).filter(Boolean);
  const out = []; let run = [];
  words.forEach((w, i) => { const cap = /^[A-Z][a-z]/.test(w) && !STOP.has(w.toLowerCase()); if (cap) run.push(w); else { if (run.length) out.push(run); run = []; } });
  if (run.length) out.push(run); return out; };
const PLACEY = /^(san|santa|st|fort|el|la|las|los|new|port|saint|corpus|des|baton|salt|little|palm|grand)$/i;
const fromPhrase = (p, run, map) => { if (run.length === 1) { addGive(p, run[0], false, map); return; }
  if (run.some(w => PLACEY.test(w))) return;                       // "San Antonio", "El Paso", "Fort Worth": city names, not one-word clues
  const best = run.find(w => w.length >= 4 && !GENERIC.has(w.toLowerCase())); if (best) addGive(p, best, true, map); };
Object.entries(CLUES).forEach(([grp, list]) => list.forEach(([q, ans]) => { if (typeof ans !== 'string') return; const mp = grpMap(grp); phrases(q).forEach(r => fromPhrase(ans, r, mp));
  if (/Food|Animal|Nick|Company/.test(grp)) clean(q).split(/[^A-Za-z]+/).filter(w => /^[a-z]{5,}$/.test(w) && !STOP.has(w)).forEach(w => addGive(ans, w, false, mp)); }));
const single = c => !/\s/.test(c.trim());
[[A.US_CAPITALS, 'us'], [A.WORLD_CAPITALS, 'world'], [X.usBig, 'us'], [X.wBig, 'world']].forEach(([o, mp]) => Object.entries(o).forEach(([p, c]) => { if (single(c)) addGive(p, c, false, mp); }));
X.cityTop.forEach(([mp, p, , cities]) => cities.filter(single).forEach(c => addGive(p, c, false, mp)));
X.cityClue.forEach(([mp, p, q, cities]) => { cities.filter(single).forEach(c => addGive(p, c, false, mp)); phrases(q).forEach(r => fromPhrase(p, r, mp)); });
Object.entries(usAdj).forEach(([p, ns]) => ns.filter(single).forEach(n => addGive(p, n, false, 'us'))); Object.entries(wAdj).forEach(([p, ns]) => ns.filter(single).forEach(n => addGive(p, n, false, 'world')));
MULTI.forEach(m => { const b = (m.ask.match(/<b>([^<]+)<\/b>/) || [])[1]; if (b && single(b.replace(/[^\w\s'-]/g, '').trim())) m.all.forEach(p => addGive(p, b.replace(/[^\w'-]/g, ''), false, m.map)); });


// ---------- hand-written associations (tools/duo-know.js): the most important knowledge ----------
const HAND = require('./duo-know.js');
const handWords = {};
[['us', HAND.us], ['world', HAND.world]].forEach(([mp, o]) => Object.entries(o).forEach(([p, str]) => {
  const words = str.split(/\s+/).map(w => w.replace(/[^A-Za-z0-9'À-ſ]/g, '')).filter(w => w.length >= 3);
  words.forEach((w, i) => { const fame = 1 - i / Math.max(20, words.length); add(p, w, (/^[A-Z]/.test(w) ? 4.6 : 4) + 2.2 * fame, mp); });   // knowledge for guessing (earlier = more famous)
  // clue words: each word, minus weak fragments of longer names ("Coca", "Home", "fil")
  const k = K(p, mp); if (!PLACES.has(k)) return;
  const WEAK = /^(the|and|with|from|for|of|de|del|la|le|el|san|des|mex|tex|coca|cola|home|old|big|sweet|lone|fat|new|north|south|east|west|saint|st|deep|real|united|great|white|red|blue|black|green|golden|grand|mount|lake|chick|fil|gone|wind|dish|bus|civil|rights|everything|world|day|the|man|king|queen|city|land|house|good|first|last|top|long|high|low|bay|cup|club|cool|hot|three|ten|thousand|middle|ice|cream|fall|two|one|four|five|six|wide|open)$/i;
  words.forEach(w => { if (w.length >= 4 && !WEAK.test(w) && !GENERIC.has(w.toLowerCase())) (handWords[k] = handWords[k] || []).push(w); });
}));
Object.entries(handWords).forEach(([k, ws]) => { const S = (give[k] = give[k] || new Map()); ws.forEach((w, i) => S.set(w, i < 12 ? 0 : 1)); });   // tier 0 = a famous association
const main = HAND.main.filter(c => A.COUNTRIES.includes(c));
const giveOut = {}; PLACES.forEach(p => { giveOut[p] = [...(give[p] || new Map()).entries()].sort((a, b) => a[1] - b[1]).map(([w, t]) => (t === 2 ? '~' : t === 0 ? '*' : '') + w).join(' '); });

const out = {};
PLACES.forEach(p => { const m = know[p] || new Map(); out[p] = [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 160).map(([k, w]) => k + ':' + Math.round(w * 2)).join(' '); });

// ---------- Taboo card: capitals + major cities are off limits as clues ----------
const EXTRA = require('./duo-cities.js');
const taboo = {};
const addTaboo = (p, c, map) => { p = K(p, map); if (!PLACES.has(p) || !c) return; (taboo[p] = taboo[p] || new Set()).add(c.normalize('NFD').replace(/[̀-ͯ]/g, '').trim()); };
[[A.US_CAPITALS, 'us'], [A.WORLD_CAPITALS, 'world'], [X.usBig, 'us'], [X.wBig, 'world']].forEach(([o, mp]) => Object.entries(o).forEach(([p, c]) => addTaboo(p, c, mp)));
X.cityTop.forEach(([mp, p, , cities]) => cities.forEach(c => addTaboo(p, c, mp)));
X.cityClue.forEach(([mp, p, q, cities]) => { if (/city|capital|town/i.test(q)) cities.forEach(c => addTaboo(p, c, mp)); });
Object.entries(CLUES).forEach(([g, list]) => { if (/City/.test(g)) list.forEach(([q, ans]) => { if (typeof ans === 'string' && !/[?<]/.test(q) && q.split(' ').length <= 4) addTaboo(ans, q.replace(/^the /i, ''), grpMap(g)); }); });
Object.entries(EXTRA.us).forEach(([p, s]) => s.split('|').forEach(c => addTaboo(p, c, 'us')));
Object.entries(EXTRA.world).forEach(([p, s]) => s.split('|').forEach(c => addTaboo(p, c, 'world')));
const tabooOut = {}; PLACES.forEach(p => { tabooOut[p] = [...(taboo[p] || [])].filter(c => A.norm(c) !== A.norm(p.replace(' (country)', ''))).join('|'); });
const endonyms = EXTRA.endonyms;
const groups = {}; MULTI.forEach(m => { groups[m.id] = m.all.map(c => K(c, m.map)); });

const trivia = MULTI.filter(m => m.all.length >= 6 && m.common && m.common.length).map(m => ({ id: m.id, map: m.map, ask: m.ask, all: m.all, common: m.common }));
const adjOut = {}; PLACES.forEach(p => { adjOut[p] = (adj[p] || []).slice(); });
const js = '// generated by tools/build-duo-data.js (do not edit by hand)\nwindow.DUO_DATA = ' + JSON.stringify({ trivia, famous, main, know: out, give: giveOut, adj: adjOut, taboo: tabooOut, endonyms, groups }) + ';\n';
fs.writeFileSync('clue-duo-data.js', js);
console.log(trivia.length, 'trivia,', famous.length, 'famous,', PLACES.size, 'places,', Math.round(js.length / 1024), 'KB');
['Georgia', 'Texas', 'Japan', 'Vermont'].forEach(p => console.log(p, '→', giveOut[p], '\n   TABOO:', tabooOut[p]));
console.log('few give words:', [...PLACES].filter(p => giveOut[p].split(' ').filter(Boolean).length < 4).map(p => p + '(' + giveOut[p] + ')').join(', '));
console.log('thin:', [...PLACES].filter(p => out[p].split(' ').length < 15).map(p => p + '(' + out[p].split(' ').filter(Boolean).length + ')').join(', '));
