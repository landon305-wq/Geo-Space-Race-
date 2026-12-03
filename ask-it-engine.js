// ==========================================
// GEO-SPACERACE · REVERSE TRIVIA ENGINE
// You get the answer (a state or country) and write a question for it.
// The engine reads your question, finds every fact it knows about inside it
// (capitals, cities, landmarks, nicknames, neighbors, teams, people, history…),
// forgives spelling, and checks that those facts point to your place — and ONLY your place.
// ==========================================
window.AskEngine = (function () {
    const A = window.SRAnswers, F = window.ASK_FACTS, X = window.SR_EXTRA || {};
    const STATES = A.STATES.slice(), COUNTRIES = A.COUNTRIES.slice();
    const STOP = new Set(('the a an of in on at to for and or is are was were be been being which what who where whose whom how why name this that these those it its ' +
        'country countries state states nation nations place places one home famous known called does do did has have had with by from as most many some ' +
        'there their they you your i me my we our us can could would will should located find found also very its its into than then about any all ' +
        'present day today click least officially designated contains containing territory district list per according one two another other kind type ' +
        'live lives living people person thing things got get gets go goes part named called call calls famous famously big biggest large largest ' +
        'know known think city cities capital capitals see visit visited').split(' '));
    // "capital", "city" and "biggest" are kept as RELATION words below so we can tell what kind of fact a word is about
    const BORDER_WORDS = /\b(bo[ua]?rd[ea]?rs?|bo[ua]?rd[ea]?ring|bordered|neighbou?rs?|neighbou?ring|nabors?|next to|touch|touches|touching|adjacent|beside|shares? a border|surrounds?|surrounded)\b/;
    const norm = s => A.norm(String(s || '').replace(/<[^>]+>/g, ' ').replace(/\([^)]*\.(com|org|gov|net)[^)]*\)/gi, ' '));
    const toks = s => norm(s).split(' ').filter(Boolean);
    const content = s => toks(s).filter(t => !STOP.has(t) && !/^\d{1,3}$/.test(t)).map(t => t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t);
    function dist(a, b, max) {   // small Damerau-Levenshtein with early exit
        if (Math.abs(a.length - b.length) > max) return max + 1;
        let p2 = null, p = Array.from({ length: b.length + 1 }, (_, j) => j);
        for (let i = 1; i <= a.length; i++) { const c = [i]; let rowMin = i;
            for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
                if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
                c.push(v); if (v < rowMin) rowMin = v; }
            if (rowMin > max) return max + 1; p2 = p; p = c; }
        return p[b.length];
    }
    const tol = n => n <= 4 ? 0 : n <= 7 ? 1 : n <= 11 ? 2 : 3;
    const tokEq = (q, f) => q === f || (f.length >= 5 && q.length >= 4 && q[0] === f[0] && dist(q, f, tol(f.length)) <= tol(f.length)) || (f.length >= 7 && q.length >= 5 && f.startsWith(q));

    // ---------- build the fact list ----------
    // fact = { key: tokens that must appear, ctx: optional extra tokens, rel: 'border'|null, ans: Set, map: 'us'|'world', cat, label, ask }
    const facts = [];
    const GENERIC = new Set('border coast coastline ocean sea river lake mountain island north south east west largest smallest population area flag color colour language official word letter start end number half most more less only also'.split(' '));
    let LVL = 2, SRC = '';
    const add = (map, keyText, ans, cat, label, ask, rel, ctxText) => {
        const key = content(keyText); if (!key.length || key.every(k => GENERIC.has(k))) return;
        const list = (Array.isArray(ans) ? ans : [ans]).filter(Boolean);
        if (!list.length) return;
        facts.push({ map, key, ctx: ctxText ? content(ctxText).filter(t => !key.includes(t)) : [], rel: rel || null, ans: new Set(list), cat, label: label || keyText.replace(/<[^>]+>/g, ''), ask, lvl: LVL, src: SRC });
    };
    const bold = s => { const m = String(s).match(/<b>(.*?)<\/b>/i); return m ? m[1] : null; };
    const CAT = { usNick: ['us', '🏷️ nickname', k => `Which state is nicknamed ${k}?`], usCity: ['us', '🏙️ city', k => `Which state is ${k} in?`], usLandmark: ['us', '🗽 landmark', k => `Which state is home to ${k}?`],
        wLandmark: ['world', '🗽 landmark', k => `Which country is home to ${k}?`], wCity: ['world', '🏙️ city', k => `Which country is ${k} in?`], usFood: ['us', '🍔 food', k => `Which state is famous for ${k}?`],
        usTeam: ['us', '🏈 sports team', k => `Which state do the ${k} play in?`], wFood: ['world', '🍜 food', k => `Which country is famous for ${k}?`], wClub: ['world', '⚽ soccer club', k => `Which country is ${k} from?`],
        wAnimal: ['world', '🦘 animal', k => `Which country is home to wild ${k}?`], wCompany: ['world', '🏭 company', k => `Which country does ${k} come from?`], wPeople: ['world', '⭐ famous person', k => `Which country is ${k} from?`],
        usCompany: ['us', '🏭 company', k => `Which state is ${k} based in?`], usPeople: ['us', '⭐ famous person', k => `In which state was ${k} born?`] };
    const SENT = { wWW2: ['world', '🎖️ history'], usWW2: ['us', '🎖️ history'], wEasy: ['world', '💡 fact'], usEasy: ['us', '💡 fact'], wHist: ['world', '📜 history'], wLit: ['world', '📚 books'], usHist: ['us', '📜 history'], usLit: ['us', '📚 books'], wOly: ['world', '🏅 Olympics'] };
    Object.entries(F.clues).forEach(([type, list]) => {
        if (CAT[type]) { const [map, cat, ask] = CAT[type]; SRC = 'clue'; list.forEach(([k, a, l]) => { LVL = l || 2; add(map, k, a, cat, k.replace(/^the /i, ''), ask(k)); }); }
        else if (SENT[type]) { const [map, cat] = SENT[type]; SRC = 'sent'; list.forEach(([q, a, l]) => { LVL = l || 2; const b = bold(q); add(map, b || q, a, cat, (b || q).replace(/<[^>]+>/g, ''), q.replace(/<[^>]+>/g, ''), null, q); }); }
    });
    F.multi.forEach(m => { const b = bold(m.ask); if (!b) return; SRC = 'multi'; LVL = m.lvl || 2; const border = /border/i.test(m.ask); const ask = m.ask.replace(/<[^>]+>/g, '').replace(/^Name (a|an|one of the) /i, 'a ').replace(/ [💶💵🏝️🏅🌊⛰️🗻🏔️🌋🦅]+$/u, '');
        add(m.map, b, m.all, border ? '🧭 neighbor' : '🌐 group', ask, null, border ? 'border' : null, border ? null : m.ask); });
    SRC = 'capital'; LVL = 1;
    Object.entries(A.US_CAPITALS).forEach(([st, cap]) => add('us', cap, st, '🏛️ capital', `capital: ${cap}`, `Which state's capital is ${cap}?`));
    Object.entries(A.WORLD_CAPITALS).forEach(([c, cap]) => cap.split(' / ').forEach(cp => add('world', cp, c, '🏛️ capital', `capital: ${cp}`, `Which country's capital is ${cp}?`)));
    SRC = 'biggest'; LVL = 1;
    Object.entries(X.usBig || {}).forEach(([st, city]) => add('us', city, st, '🏙️ biggest city', `biggest city: ${city}`, `Which state's biggest city is ${city}?`));
    Object.entries(X.wBig || {}).forEach(([c, city]) => add('world', city, c, '🏙️ biggest city', `biggest city: ${city}`, `Which country's biggest city is ${city}?`));
    SRC = 'city'; LVL = 2;
    (X.cityTop || []).forEach(([map, place, , cities]) => cities.forEach(ct => add(map, ct, place, '🏙️ city', ct, `Which ${map === 'us' ? 'state' : 'country'} is ${ct} in?`)));
    (X.cityClue || []).forEach(([map, place, q, cities, lv, tag]) => { SRC = 'landmark'; LVL = lv || 2; const b = bold(q); if (b) add(map, b, place, '🗽 ' + String(tag || 'landmark').toLowerCase(), b, `Which ${map === 'us' ? 'state' : 'country'} is home to ${b}?`); (cities || []).forEach(ct => add(map, ct, place, '🏙️ city', ct, `Which ${map === 'us' ? 'state' : 'country'} is ${ct} in?`)); });
    (X.elim || []).forEach(([map, q, ans, lv, cat]) => { SRC = 'elim'; LVL = lv || 2; const b = bold(q); add(map === 'us' ? 'us' : 'world', b || q, ans, '❓ ' + String(cat || 'trivia').toLowerCase(), (b || q).replace(/<[^>]+>/g, '').replace(/^Name (a|an|one|any) /i, 'a ').replace(/\?$/, ''), q.replace(/<[^>]+>/g, ''), null, b ? q : null); });
    SRC = 'adj'; LVL = 2;
    // Washington, D.C. isn't a state, but people ask about its neighbors
    add('us', 'DC', ['Maryland', 'Virginia'], '🧭 neighbor', 'borders Washington, D.C.', 'Which state borders Washington, D.C.?', 'border');
    add('us', 'District of Columbia', ['Maryland', 'Virginia'], '🧭 neighbor', 'borders Washington, D.C.', 'Which state borders Washington, D.C.?', 'border');
    add('us', 'Washington DC', ['Maryland', 'Virginia'], '🧭 neighbor', 'borders Washington, D.C.', 'Which state borders Washington, D.C.?', 'border');
    Object.entries(F.usAdj).forEach(([p, ns]) => ns.length && add('us', p, ns, '🧭 neighbor', `borders ${p}`, `Which state borders ${p}?`, 'border'));
    Object.entries(F.wAdj).forEach(([p, ns]) => ns.length && add('world', p, ns, '🧭 neighbor', `borders ${p}`, `Which country borders ${p}?`, 'border'));
    // how rare each word is across all facts (the rarest word of a key must always be present)
    const df = {}; facts.forEach(f => new Set(f.key).forEach(t => { df[t] = (df[t] || 0) + 1; }));
    facts.forEach(f => { f.rare = f.key.slice().sort((a, b) => (df[a] || 0) - (df[b] || 0))[0]; f.size = f.ans.size; });
    const placeToks = {}; STATES.concat(COUNTRIES).forEach(p => { placeToks[p] = content(p); });

    // ---------- reading a question ----------
    function findIn(q, key) { // how many key tokens appear in the question (fuzzy), and whether the rarest one did
        let hits = 0; const used = new Set();
        for (const k of key) { const i = q.findIndex((t, ix) => !used.has(ix) && tokEq(t, k)); if (i >= 0) { hits++; used.add(i); } }
        return hits;
    }
    function keyMatches(q, f) {
        const n = f.key.length, hits = findIn(q, f.key);
        if (n <= 2) return hits === n;
        if (hits < Math.ceil(n * 0.67)) return false;
        return q.some(t => tokEq(t, f.rare));
    }
    function giveaway(qRaw, target) {
        const q = ' ' + norm(qRaw) + ' ', t = norm(target);
        if (q.includes(' ' + t + ' ')) return true;
        const qt = toks(qRaw), tt = toks(target).filter(x => !STOP.has(x));
        if (tt.length && tt.every(x => qt.some(y => tokEq(y, x))) && tt.join('').length >= 5) return true;
        const m = A.match(qRaw, STATES.includes(target) ? 'states' : 'countries');
        return m === target && qt.length <= 3;
    }
    function judge(question, target, map) {
        const qRaw = String(question || '').trim();
        if (content(qRaw).length < 1) return { kind: 'empty' };
        if (giveaway(qRaw, target)) return { kind: 'giveaway' };
        const q = content(qRaw), hasBorder = BORDER_WORDS.test(norm(qRaw));
        const pool = map === 'us' ? STATES : COUNTRIES;
        let matched = facts.filter(f => f.map === map && (!f.rel || hasBorder) && keyMatches(q, f)
            && !(f.key.every(k => (placeToks[target] || []).some(p => tokEq(k, p)))));   // a fact keyed by the target's own name doesn't count
        // a border fact needs its place name; a plain mention of that same place (e.g. "Mexico") without "border" is not a fact
        // prefer the most specific reading of overlapping words: drop facts whose key is inside a longer matched key
        matched = matched.filter(f => !matched.some(g => g !== f && g.key.length > f.key.length && f.key.every(k => g.key.includes(k))));
        const seen = new Set(); matched = matched.filter(f => { const k = f.label.toLowerCase() + '|' + f.ans.has(target); if (seen.has(k)) return false; seen.add(k); return true; });
        const good = matched.filter(f => f.ans.has(target)), bad = matched.filter(f => !f.ans.has(target));
        if (!good.length) {
            if (!bad.length) return { kind: 'unknown' };
            const tally = {}; bad.forEach(f => f.ans.forEach(a => { if (pool.includes(a)) tally[a] = (tally[a] || 0) + 1 / f.size; }));
            const fits = Object.entries(tally).sort((a, b) => b[1] - a[1]).map(e => e[0]);
            const sorted = bad.slice().sort((a, b) => a.size - b.size);
            return { kind: 'elsewhere', guess: fits[0], fits: fits.slice(0, 4), more: Math.max(0, fits.length - 4), bad: sorted.slice(0, 3) };
        }
        let cands = new Set(pool); good.forEach(f => { cands = new Set([...cands].filter(a => f.ans.has(a))); });
        const strong = good.slice().sort((a, b) => a.size - b.size);
        // keep the facts that actually did the narrowing (for showing the player)
        const used = []; let c2 = new Set(pool); for (const f of strong) { const next = new Set([...c2].filter(a => f.ans.has(a))); if (next.size < c2.size) { used.push(f); c2 = next; } if (c2.size === 1) break; }
        if (cands.size > 1) return { kind: 'vague', others: [...cands].filter(a => a !== target), used };
        const easy = used.every(f => /capital|biggest city/.test(f.cat));
        const combo = used.length >= 2 && used.every(f => f.size > 1);
        const pts = combo ? 150 : easy ? 70 : 100;
        return { kind: 'right', used, pts, combo, easy, wrongBits: bad.filter(f => f.size <= 2).slice(0, 2) };
    }
    // ---------- UNKRILLION-STYLE GRADING: does the answer fit the prompt, and how rare is the prompt? ----------
    const NEG = /\b(other than|besides|apart from|aside from|except(?: for)?|excluding|not counting|but not|that isn't|that is not|isn't|not)\s+((?:[a-z.']+\s?){1,4})/g;
    function excluded(qRaw, pool) {
        const out = new Set(), n = ' ' + norm(qRaw) + ' ';
        let m; NEG.lastIndex = 0;
        while ((m = NEG.exec(n))) { const after = m[2]; pool.forEach(p => { const k = norm(p); if ((' ' + after + ' ').startsWith(' ' + k + ' ') || (' ' + after).startsWith(' ' + k)) out.add(p); }); }
        return out;
    }
    // how obvious a fact is: 10 = everyone says it, 30 = solid, 60 = rare, 85 = deep cut
    function prior(f) {
        if (f.src === 'capital' || f.src === 'biggest') return 10;
        if (f.src === 'clue') return f.lvl <= 1 ? 10 : f.lvl === 2 ? 30 : 60;
        if (f.src === 'sent') return f.lvl <= 1 ? 30 : f.lvl === 2 ? 60 : 85;
        if (f.src === 'landmark') return f.lvl <= 1 ? 10 : f.lvl === 2 ? 30 : 60;
        if (f.src === 'multi') return f.lvl >= 3 ? 60 : 30;
        if (f.src === 'elim') return f.size >= 8 ? 30 : f.lvl >= 2 ? 60 : 30;
        if (f.src === 'adj') return 30;
        if (f.src === 'city') return 30;
        return 30;
    }
    const STEP = [10, 30, 60, 85, 100];
    const bump = v => STEP[Math.min(STEP.length - 1, STEP.indexOf(v) + 1)];
    function why(f, T) { return whyRaw(f, T).replace(/\.\.$/, '.'); }
    function whyRaw(f, T) {
        const L = f.label.replace(/^(capital|biggest city): /, '');
        if (f.src === 'capital') return `${L} is the capital of ${T}.`;
        if (f.src === 'biggest') return `${L} is the biggest city in ${T}.`;
        if (/city/.test(f.cat)) return `${L} is in ${T}.`;
        if (/nickname/.test(f.cat)) return `${T} is nicknamed the ${L}.`;
        if (/landmark/.test(f.cat)) return `${L} is in ${T}.`;
        if (/food/.test(f.cat)) return `${T} is famous for ${L}.`;
        if (/sports team/.test(f.cat)) return `The ${L} play in ${T}.`;
        if (/company/.test(f.cat)) return `${L} comes from ${T}.`;
        if (/famous person/.test(f.cat)) return `${L} ${f.map === 'us' ? 'was born in' : 'is from'} ${T}.`;
        if (/animal/.test(f.cat)) return `${T} is home to ${L}.`;
        if (/soccer/.test(f.cat)) return `${L} is a club from ${T}.`;
        if (f.rel === 'border') return /^a /.test(L) ? `${T} is ${L}.` : `${T} ${L}.`;
        if (/^a |^an /.test(L)) return `${T} is ${L}.`;
        if (f.ask) return `${T} is the answer to “${f.ask.replace(/<[^>]+>/g, '')}”`;
        return `${T} fits “${L}”.`;
    }
    function assess(prompt, target, map) {
        const qRaw = String(prompt || '').trim();
        if (content(qRaw).length < 1) return { kind: 'empty' };
        if (giveaway(qRaw, target)) return { kind: 'giveaway' };
        const pool = map === 'us' ? STATES.filter(p => p !== 'Puerto Rico' && p !== 'District of Columbia') : COUNTRIES;
        const ex = excluded(qRaw, pool);
        if (ex.has(target)) return { kind: 'nofit', why: `You ruled out ${target} yourself!` };
        const q = content(qRaw), nq = norm(qRaw);
        const hasBorder = BORDER_WORDS.test(nq) || toks(qRaw).some(t => tokEq(t, 'borders') || tokEq(t, 'border'));
        let matched = facts.filter(f => f.map === map && (!f.rel || hasBorder) && keyMatches(q, f)
            && !(f.key.every(k => (placeToks[target] || []).some(p => tokEq(k, p)))) && !(f.key.every(k => [...ex].some(x => (placeToks[x] || []).includes(k)))));
        const core = f => f.key.filter(t => !/^(bo[ua]?rd|neighbo)/.test(t));
        matched = matched.filter(f => !matched.some(g => g !== f && core(g).length > core(f).length && core(f).every(k => g.key.includes(k))));
        const seen = new Set(); matched = matched.filter(f => { const k = f.label.toLowerCase() + '|' + f.ans.has(target); if (seen.has(k)) return false; seen.add(k); return true; });
        const good = matched.filter(f => f.ans.has(target)), bad = matched.filter(f => !f.ans.has(target));
        if (!good.length) {
            const sure = bad.filter(f => f.size <= 4 && !f.ctx.length);
            if (sure.length) { const fits = [...new Set(sure.flatMap(f => [...f.ans]))].filter(p => pool.includes(p)).slice(0, 4); return { kind: 'nofit', fits, bad: sure.slice(0, 2), why: why(sure[0], fits[0] || '') }; }
            return { kind: 'unknown', bad };
        }
        // the same words can be several facts ("Austin" = a capital AND a city): count the most obvious reading
        const byKey = {}; good.forEach(f => { const k = f.key.filter(t => !/^(bo[ua]?rd|neighbo)/.test(t)).sort().join(' '), p = prior(f); if (!byKey[k] || p < byKey[k].p) byKey[k] = { f, p }; });
        const ranked = Object.values(byKey).sort((a, b) => b.p - a.p);
        let pts = ranked[0].p;
        const distinct = ranked.filter((r, i, arr) => arr.findIndex(o => o.f.cat === r.f.cat && o.f.label === r.f.label) === i);
        if (distinct.length >= 2 && distinct[1].p >= 30) pts = bump(pts);
        // narrowing it down with several clues is a sign of a sharp prompt
        let cands = new Set(pool); good.forEach(f => { cands = new Set([...cands].filter(a => f.ans.has(a))); }); ex.forEach(x => cands.delete(x));
        if (cands.size === 1 && good.every(f => f.size > 1) && good.length >= 1 && pts < 60) pts = bump(pts);
        const sig = ranked.map(r => r.f.cat + ':' + r.f.label).sort().slice(0, 3).join(' + ').toLowerCase();
        return { kind: 'fits', pts, facts: ranked.map(r => r.f), sig, why: why(ranked[0].f, target), unique: cands.size === 1 };
    }
    // a few example questions for a place (unique facts first, capitals last)
    function examples(target, map, n = 3, seed = 1) {
        const mine = facts.filter(f => f.map === map && f.ans.has(target) && f.ask);
        const uniq = mine.filter(f => f.size === 1 && !/capital|biggest/.test(f.cat));
        const rest = mine.filter(f => f.size === 1 && /capital|biggest/.test(f.cat));
        let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
        const pick = uniq.slice().sort(() => rnd() - 0.5).concat(rest);
        const seen = new Set(), out = []; for (const f of pick) { if (seen.has(f.ask)) continue; seen.add(f.ask); out.push(f); if (out.length >= n) break; }
        if (out.length < n) { const nb = mine.filter(f => f.rel === 'border').slice(0, n - out.length); out.push(...nb); }
        return out;
    }
    const factCount = (target, map) => facts.filter(f => f.map === map && f.ans.has(target)).length;

    // ---------- ONLINE CHECK: when the fact bank doesn't know a clue, ask Wikipedia ----------
    // We search Wikipedia for the question's key words, read the intro of the top articles, and count which
    // states / countries they talk about. If the answer is clearly the one they point to, the question counts.
    const DEMONYMS = { 'United States': 'American', Canada: 'Canadian', Mexico: 'Mexican', 'United Kingdom': 'British|English|Scottish|Welsh|Britain|England|Scotland|Wales', Ireland: 'Irish', France: 'French', Germany: 'German',
        Italy: 'Italian', Spain: 'Spanish', Portugal: 'Portuguese', Netherlands: 'Dutch|Holland', Belgium: 'Belgian', Switzerland: 'Swiss', Austria: 'Austrian', Sweden: 'Swedish', Norway: 'Norwegian', Denmark: 'Danish',
        Finland: 'Finnish', Iceland: 'Icelandic', Poland: 'Polish', Czechia: 'Czech', Slovakia: 'Slovak', Hungary: 'Hungarian', Romania: 'Romanian', Bulgaria: 'Bulgarian', Greece: 'Greek', Turkey: 'Turkish', Russia: 'Russian|Soviet',
        Ukraine: 'Ukrainian', China: 'Chinese', Japan: 'Japanese', 'South Korea': 'South Korean|Korean', 'North Korea': 'North Korean', India: 'Indian', Pakistan: 'Pakistani', Indonesia: 'Indonesian', Thailand: 'Thai', Vietnam: 'Vietnamese',
        Philippines: 'Filipino|Philippine', Malaysia: 'Malaysian', Australia: 'Australian', 'New Zealand': 'New Zealander|Kiwi', Brazil: 'Brazilian', Argentina: 'Argentine|Argentinian', Chile: 'Chilean', Peru: 'Peruvian', Colombia: 'Colombian',
        Venezuela: 'Venezuelan', Cuba: 'Cuban', Jamaica: 'Jamaican', Egypt: 'Egyptian', Morocco: 'Moroccan', Nigeria: 'Nigerian', Kenya: 'Kenyan', Ethiopia: 'Ethiopian', 'South Africa': 'South African', Israel: 'Israeli', Iran: 'Iranian|Persian',
        Iraq: 'Iraqi', 'Saudi Arabia': 'Saudi', Afghanistan: 'Afghan', Nepal: 'Nepalese|Nepali', Mongolia: 'Mongolian', Croatia: 'Croatian', Serbia: 'Serbian', Ghana: 'Ghanaian', Tanzania: 'Tanzanian', Uganda: 'Ugandan',
        Senegal: 'Senegalese', Algeria: 'Algerian', Tunisia: 'Tunisian', Lebanon: 'Lebanese', Syria: 'Syrian', Jordan: 'Jordanian', Qatar: 'Qatari', 'United Arab Emirates': 'Emirati|UAE|Dubai', Bolivia: 'Bolivian', Ecuador: 'Ecuadorian',
        Uruguay: 'Uruguayan', Paraguay: 'Paraguayan', Haiti: 'Haitian', Bangladesh: 'Bangladeshi', 'Sri Lanka': 'Sri Lankan', Myanmar: 'Burmese|Burma', Cambodia: 'Cambodian|Khmer', Laos: 'Laotian|Lao', Singapore: 'Singaporean',
        Taiwan: 'Taiwanese', Kazakhstan: 'Kazakh', Uzbekistan: 'Uzbek', Georgia: 'Georgian', Armenia: 'Armenian', Azerbaijan: 'Azerbaijani', Belarus: 'Belarusian', Lithuania: 'Lithuanian', Latvia: 'Latvian', Estonia: 'Estonian',
        Slovenia: 'Slovenian|Slovene', Bosnia: 'Bosnian', Albania: 'Albanian', 'North Macedonia': 'Macedonian', Montenegro: 'Montenegrin', Cyprus: 'Cypriot', Malta: 'Maltese', Luxembourg: 'Luxembourgish', Libya: 'Libyan', Sudan: 'Sudanese',
        Somalia: 'Somali', Zimbabwe: 'Zimbabwean', Zambia: 'Zambian', Angola: 'Angolan', Mozambique: 'Mozambican', Madagascar: 'Malagasy', Cameroon: 'Cameroonian', 'Costa Rica': 'Costa Rican', Panama: 'Panamanian', Guatemala: 'Guatemalan',
        Honduras: 'Honduran', Nicaragua: 'Nicaraguan', 'El Salvador': 'Salvadoran', 'Dominican Republic': 'Dominican', Fiji: 'Fijian', 'Papua New Guinea': 'Papua New Guinean', Yemen: 'Yemeni', Oman: 'Omani', Kuwait: 'Kuwaiti', Bahrain: 'Bahraini' };
    const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const placeRe = {};
    function mentionRe(place, map) {
        const k = map + ':' + place; if (placeRe[k]) return placeRe[k];
        const names = [place]; if (map === 'world' && DEMONYMS[place]) names.push(...DEMONYMS[place].split('|'));
        const deacc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
        let alt = names.map(n => reEsc(deacc(n))).join('|');
        let pre = '';
        if (map === 'us' && place === 'Virginia') pre = '(?<!West )';
        if (map === 'us' && place === 'Washington') pre = '(?<!George )(?<!Booker T\\. )';
        if (map === 'world' && place === 'Georgia') pre = '(?<!Atlanta, )';
        if (map === 'us' && place === 'Kansas') alt = 'Kansas(?! City, Missouri)';
        return (placeRe[k] = new RegExp(pre + '\\b(?:' + alt + ')\\b' + (place === 'Washington' ? '(?!,? D\\.?C)' : '') + (place === 'New York' ? '' : ''), 'g'));
    }
    const webCache = {};
    async function webCheck(question, target, map, timeoutMs = 7000) {
        const words = toks(question).filter(t => !STOP.has(t) && !/^(capital|city|biggest|famous|state|country|invent|invented|invents|inventor|make|makes|made|making|headquarter|headquarters|headquartered|based|born|come|comes|came|play|plays|played|playing|start|started|first|world|worlds|well|most|best|top|use|used|uses|eat|eaten|ate|create|created|creates|found|founded|built|build|happen|happened|held|hold)$/.test(t));
        const own = new Set((placeToks[target] || []));
        const kw = words.filter(t => !own.has(t));
        if (!kw.length || kw.join('').length < 4) return { kind: 'unknown', web: true, reason: 'few-words' };
        const query = kw.join(' ');
        const key = map + '|' + query + '|' + target;
        if (webCache[key]) return webCache[key];
        const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrlimit=5&gsrnamespace=0'
            + '&prop=extracts&exintro=1&explaintext=1&exlimit=5&exchars=1200&gsrsearch=' + encodeURIComponent(query);
        let pages;
        try {
            const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = ctl ? setTimeout(() => ctl.abort(), timeoutMs) : null;
            const res = await fetch(url, ctl ? { signal: ctl.signal } : undefined); if (timer) clearTimeout(timer);
            const data = await res.json(); pages = ((data.query && data.query.pages) || []).sort((a, b) => a.index - b.index);
        } catch (e) { return { kind: 'offline', web: true }; }
        if (!pages.length) return (webCache[key] = { kind: 'unknown', web: true, query });
        const pool = map === 'us' ? STATES.filter(p => p !== 'Puerto Rico' && p !== 'District of Columbia') : COUNTRIES;
        const W = [3, 2, 1.5, 1, 0.8], score = {}, firstPage = {};
        pages.forEach((pg, r) => {
            if (pool.includes(pg.title)) return;   // an article that IS a state/country page says nothing about the clue
            const text = (pg.title + '. ' + (pg.extract || '')).normalize('NFD').replace(/[̀-ͯ]/g, '');
            pool.forEach(pl => { const re = mentionRe(pl, map); re.lastIndex = 0; const m = text.match(re); if (!m) return;
                const pos = text.search(re); const w = W[r] || 0.5;
                score[pl] = (score[pl] || 0) + w * (pos < 260 ? 2 : 1) + 0.3 * w * Math.min(2, m.length - 1);
                if (!firstPage[pl]) firstPage[pl] = pg.title; });
        });
        const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]);
        const t = score[target] || 0, top = ranked.length ? ranked[0][1] : 0, second = ranked.length > 1 ? (ranked[0][0] === target ? ranked[1][1] : ranked[0][1]) : 0;
        let out;
        if (t >= 3 && t >= top && t >= 1.6 * second) out = { kind: 'right', web: true, page: firstPage[target], query, pts: 90 };
        else if (t > 0 && t >= 0.6 * top) out = { kind: 'vague', web: true, others: ranked.filter(([p, v]) => p !== target && v >= 0.6 * t).map(e => e[0]).slice(0, 5), page: firstPage[target], query, used: [] };
        else if (top > 0) out = { kind: 'elsewhere', web: true, guess: ranked[0][0], fits: ranked.slice(0, 3).map(e => e[0]), more: 0, bad: [], page: firstPage[ranked[0][0]], query };
        else out = { kind: 'unknown', web: true, query };
        if (out.kind === 'vague' && !out.others.length) out = { kind: 'right', web: true, page: firstPage[target], query, pts: 90 };
        return (webCache[key] = out);
    }
    // ---------- VERIFY: does Wikipedia back up this clue about THIS place? ----------
    // Reads the answer's own article (and the top search results for the clue + the answer) and looks for one spot
    // where the clue's key words show up together. It only ever says "fits" or "couldn't check", never "wrong".
    const PAGE = { us: { Georgia: 'Georgia (U.S. state)', Washington: 'Washington (state)', 'New York': 'New York (state)' },
        world: { Georgia: 'Georgia (country)', Micronesia: 'Federated States of Micronesia', Palestine: 'State of Palestine', Gambia: 'The Gambia', Bahamas: 'The Bahamas', 'Timor-Leste': 'East Timor',
            "Côte d'Ivoire": 'Ivory Coast', 'Republic of the Congo': 'Republic of the Congo', 'Democratic Republic of the Congo': 'Democratic Republic of the Congo', Ireland: 'Republic of Ireland' } };
    const FILLER = /^(capital|city|biggest|famous|state|country|nation|known|home|located|place|also|first|world|worlds|well|best|top|thing|things|kind|type|really|lot|lots|many|much|some|only|between|near|around|has|have|had|got|its|it's|alot|called|named|where|when|whose|which|what|who|one|ones|did|does|do|was|were|been|being|very|more|less|most|least|other|another|there|here|their|them|they|people|person|used|use|uses|made|make|makes|come|comes|came|from|this|that|these|those|name|answer|question)$/;
    const wikiCache = {};
    async function wikiJSON(params, ms) {
        const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&' + params;
        const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null, tm = ctl ? setTimeout(() => ctl.abort(), ms) : null;
        try { const r = await fetch(url, ctl ? { signal: ctl.signal } : undefined); return await r.json(); } finally { if (tm) clearTimeout(tm); }
    }
    const stemEq = (t, w) => tokEq(t, w) || (w.length >= 5 && t.length >= 4 && (t.startsWith(w.slice(0, Math.max(4, w.length - 3))) || w.startsWith(t.slice(0, Math.max(4, t.length - 3)))) && t[0] === w[0]);
    async function verify(text, target, map, ms = 8000) {
        const own = new Set(placeToks[target] || []);
        let words = toks(text).filter(t => !STOP.has(t) && !FILLER.test(t) && !own.has(t) && (t.length >= 3 || /^\d+$/.test(t)));
        words = [...new Set(words)];
        if (!words.length) return { kind: 'unknown', reason: 'no-words' };
        const key = map + '|' + target + '|' + words.join(' ');
        if (wikiCache[key]) return wikiCache[key];
        const title = (PAGE[map] && PAGE[map][target]) || target;
        const searchName = map === 'us' ? target + (target === 'Washington' || target === 'New York' || target === 'Georgia' ? ' state' : '') : target;
        let main = null, hits = [];
        try {
            const [a, b] = await Promise.all([
                wikiJSON('prop=extracts&explaintext=1&exsectionformat=plain&titles=' + encodeURIComponent(title), ms).catch(() => null),
                wikiJSON('generator=search&gsrnamespace=0&gsrlimit=6&prop=extracts&exintro=1&explaintext=1&exlimit=6&gsrsearch=' + encodeURIComponent(words.join(' ') + ' ' + searchName), ms).catch(() => null)]);
            if (!a && !b) return { kind: 'offline' };
            main = a && a.query && a.query.pages && a.query.pages[0] && a.query.pages[0].extract ? a.query.pages[0] : null;
            hits = ((b && b.query && b.query.pages) || []).filter(p => p.extract).sort((x, y) => x.index - y.index);
        } catch (e) { return { kind: 'offline' }; }
        const re = mentionRe(target, map);
        const need = words.length <= 2 ? words.length : words.length <= 4 ? words.length - 1 : Math.ceil(words.length * 0.7);
        const rarest = words.slice().sort((x, y) => (df[x] || 0) - (df[y] || 0) || y.length - x.length)[0];
        function scan(pageText, isMain, pageTitle) {
            const clean = pageText.normalize('NFD').replace(/[̀-ͯ]/g, '');
            const sents = clean.split(/(?<=[.!?])\s+|\n+/).filter(s => s.trim().length > 3);
            const stoks = sents.map(s => toks(s));
            const titleMentions = (() => { re.lastIndex = 0; return re.test(pageTitle.normalize('NFD').replace(/[̀-ͯ]/g, '')); })();
            let best = null, pos = 0;
            for (let i = 0; i < sents.length; i++) {
                const win = stoks[i].concat(stoks[i + 1] || []), got = words.filter(w => win.some(t => stemEq(t, w)));
                if (got.length >= need && (words.length < 3 || got.includes(rarest) || got.length === words.length)) {
                    let tied = isMain || titleMentions;
                    if (!tied) { const span = sents.slice(Math.max(0, i - 1), i + 2).join(' '); re.lastIndex = 0; tied = re.test(span); }
                    if (tied && (!best || got.length > best.got)) {
                        const c1 = words.filter(w => stoks[i].some(t => stemEq(t, w))).length, c2 = stoks[i + 1] ? words.filter(w => stoks[i + 1].some(t => stemEq(t, w))).length : -1;
                        const sent = (c2 > c1 ? sents[i + 1] : c2 === c1 && c1 < got.length ? sents[i] + ' ' + sents[i + 1] : sents[i]).trim();
                        best = { got: got.length, sent, at: pos / Math.max(1, clean.length), i };
                    }
                    if (best && best.got === words.length) break;
                }
                pos += sents[i].length + 1;
            }
            return best;
        }
        let out = { kind: 'unknown', words };
        if (main) { const b = scan(main.extract, true, main.title);
            if (b) { const lead = b.i < 8 || b.at < 0.06; out = { kind: 'fits', where: 'main', page: main.title, sent: b.sent, lead, pts: lead ? 30 : words.length >= 2 ? 60 : 30 }; } }
        if (out.kind !== 'fits') for (const h of hits) {
            if (main && h.title === main.title) continue;
            const b = scan(h.title + '. ' + h.extract, false, h.title);
            if (b) { out = { kind: 'fits', where: 'other', page: h.title, sent: b.sent, pts: words.length >= 2 ? 85 : 60 }; break; }
        }
        if (out.kind !== 'fits') {   // the fact may be further down a related article: read the best two in full
            const rel = hits.filter(h => !(main && h.title === main.title) && words.some(w => toks(h.title).some(t => stemEq(t, w)))).slice(0, 2);
            for (const h of rel) {
                let full = null; try { const d = await wikiJSON('prop=extracts&explaintext=1&exsectionformat=plain&titles=' + encodeURIComponent(h.title), ms); full = d && d.query && d.query.pages && d.query.pages[0]; } catch (e) {}
                const b = full && full.extract && scan(full.title + '. ' + full.extract, false, full.title);
                if (b) { out = { kind: 'fits', where: 'other', page: full.title, sent: b.sent, pts: words.length >= 2 ? 85 : 60 }; break; }
            }
        }
        if (out.kind === 'fits') { const s = out.sent.replace(/\s+/g, ' '), w = s.split(' ');
            let k = w.findIndex(x => words.some(q => stemEq(toks(x)[0] || '', q))); if (k < 0) k = 0;
            const a0 = Math.max(0, Math.min(k - 6, w.length - 24)); out.snip = (a0 > 0 ? '…' : '') + w.slice(a0, a0 + 24).join(' ') + (a0 + 24 < w.length ? '…' : ''); out.sig = 'wiki:' + out.page.toLowerCase() + ':' + words.slice().sort().join(' '); }
        return (wikiCache[key] = out);
    }
    return { judge, assess, webCheck, verify, examples, factCount, facts, STATES, COUNTRIES, norm, prior, content };
})();
