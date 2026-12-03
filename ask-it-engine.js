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
    const BORDER_WORDS = /\b(border|borders|bordering|bordered|neighbou?rs?|neighbou?ring|next to|touch|touches|touching|adjacent|beside|shares? a border|surrounds?|surrounded)\b/;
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
    const tol = n => n <= 3 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : 3;
    const tokEq = (q, f) => q === f || (f.length >= 4 && q.length >= 3 && dist(q, f, tol(f.length)) <= tol(f.length)) || (f.length >= 6 && q.length >= 5 && f.startsWith(q));

    // ---------- build the fact list ----------
    // fact = { key: tokens that must appear, ctx: optional extra tokens, rel: 'border'|null, ans: Set, map: 'us'|'world', cat, label, ask }
    const facts = [];
    const add = (map, keyText, ans, cat, label, ask, rel, ctxText) => {
        const key = content(keyText); if (!key.length) return;
        const list = (Array.isArray(ans) ? ans : [ans]).filter(Boolean);
        if (!list.length) return;
        facts.push({ map, key, ctx: ctxText ? content(ctxText).filter(t => !key.includes(t)) : [], rel: rel || null, ans: new Set(list), cat, label: label || keyText.replace(/<[^>]+>/g, ''), ask });
    };
    const bold = s => { const m = String(s).match(/<b>(.*?)<\/b>/i); return m ? m[1] : null; };
    const CAT = { usNick: ['us', '🏷️ nickname', k => `Which state is nicknamed ${k}?`], usCity: ['us', '🏙️ city', k => `Which state is ${k} in?`], usLandmark: ['us', '🗽 landmark', k => `Which state is home to ${k}?`],
        wLandmark: ['world', '🗽 landmark', k => `Which country is home to ${k}?`], wCity: ['world', '🏙️ city', k => `Which country is ${k} in?`], usFood: ['us', '🍔 food', k => `Which state is famous for ${k}?`],
        usTeam: ['us', '🏈 sports team', k => `Which state do the ${k} play in?`], wFood: ['world', '🍜 food', k => `Which country is famous for ${k}?`], wClub: ['world', '⚽ soccer club', k => `Which country is ${k} from?`],
        wAnimal: ['world', '🦘 animal', k => `Which country is home to wild ${k}?`], wCompany: ['world', '🏭 company', k => `Which country does ${k} come from?`], wPeople: ['world', '⭐ famous person', k => `Which country is ${k} from?`],
        usCompany: ['us', '🏭 company', k => `Which state is ${k} based in?`], usPeople: ['us', '⭐ famous person', k => `In which state was ${k} born?`] };
    const SENT = { wWW2: ['world', '🎖️ history'], usWW2: ['us', '🎖️ history'], wEasy: ['world', '💡 fact'], usEasy: ['us', '💡 fact'], wHist: ['world', '📜 history'], wLit: ['world', '📚 books'], usHist: ['us', '📜 history'], usLit: ['us', '📚 books'], wOly: ['world', '🏅 Olympics'] };
    Object.entries(F.clues).forEach(([type, list]) => {
        if (CAT[type]) { const [map, cat, ask] = CAT[type]; list.forEach(([k, a]) => add(map, k, a, cat, k.replace(/^the /i, ''), ask(k))); }
        else if (SENT[type]) { const [map, cat] = SENT[type]; list.forEach(([q, a]) => { const b = bold(q); add(map, b || q, a, cat, (b || q).replace(/<[^>]+>/g, ''), q.replace(/<[^>]+>/g, ''), null, q); }); }
    });
    F.multi.forEach(m => { const b = bold(m.ask); if (!b) return; const border = /border/i.test(m.ask); const ask = m.ask.replace(/<[^>]+>/g, '').replace(/^Name (a|an|one of the) /i, 'a ').replace(/ [💶💵🏝️🏅🌊⛰️🗻🏔️🌋🦅]+$/u, '');
        add(m.map, b, m.all, border ? '🧭 neighbor' : '🌐 group', ask, null, border ? 'border' : null, border ? null : m.ask); });
    Object.entries(A.US_CAPITALS).forEach(([st, cap]) => add('us', cap, st, '🏛️ capital', `capital: ${cap}`, `Which state's capital is ${cap}?`));
    Object.entries(A.WORLD_CAPITALS).forEach(([c, cap]) => cap.split(' / ').forEach(cp => add('world', cp, c, '🏛️ capital', `capital: ${cp}`, `Which country's capital is ${cp}?`)));
    Object.entries(X.usBig || {}).forEach(([st, city]) => add('us', city, st, '🏙️ biggest city', `biggest city: ${city}`, `Which state's biggest city is ${city}?`));
    Object.entries(X.wBig || {}).forEach(([c, city]) => add('world', city, c, '🏙️ biggest city', `biggest city: ${city}`, `Which country's biggest city is ${city}?`));
    (X.cityTop || []).forEach(([map, place, , cities]) => cities.forEach(ct => add(map, ct, place, '🏙️ city', ct, `Which ${map === 'us' ? 'state' : 'country'} is ${ct} in?`)));
    (X.cityClue || []).forEach(([map, place, q, cities, , tag]) => { const b = bold(q); if (b) add(map, b, place, '🗽 ' + String(tag || 'landmark').toLowerCase(), b, `Which ${map === 'us' ? 'state' : 'country'} is home to ${b}?`); (cities || []).forEach(ct => add(map, ct, place, '🏙️ city', ct, `Which ${map === 'us' ? 'state' : 'country'} is ${ct} in?`)); });
    (X.elim || []).forEach(([map, q, ans, , cat]) => { const b = bold(q); add(map === 'us' ? 'us' : 'world', b || q, ans, '❓ ' + String(cat || 'trivia').toLowerCase(), (b || q).replace(/<[^>]+>/g, '').replace(/^Name (a|an|one|any) /i, 'a ').replace(/\?$/, ''), q.replace(/<[^>]+>/g, ''), null, b ? q : null); });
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
    return { judge, webCheck, examples, factCount, facts, STATES, COUNTRIES, norm };
})();
