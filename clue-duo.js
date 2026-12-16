// GEO-SPACERACE · CLUE DUO (2v2)
// One teammate sees a secret state/country and gives one-word clues; the other guesses (one guess per word).
// Fewest words wins the round. Ties go to a trivia question where the rarest answers win.
//
// Online: Supabase Realtime (presence = who's here, broadcast = game events). The first player in the room is the host
// and runs the clock, the rounds and the scoring.
// Anti-cheat:
//  * The secret is picked by the Red clue giver's browser, encrypted (ECDH + AES-GCM) for the Blue clue giver only,
//    and announced as a SHA-256 commitment. Guessers' browsers never receive it until the reveal.
//  * Clue words are checked before sending (no name words, spellings, nicknames, nationalities, postal codes) and checked
//    again by the host at the reveal, along with the "correct" guess. A team that broke the rules loses the round.
//  * Tiebreak answers are sent as hashes first and revealed together, so nobody can copy.
(function () {
    'use strict';
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const A = window.SRAnswers, D = window.DUO_DATA;
    const SUPABASE_URL = 'https://ccjlpsapefnnikbschpj.supabase.co', SUPABASE_KEY = 'sb_publishable_q1GbjeHYP7X3Z3DTz4Eftg_0L2toKwO';
    const NAME_KEY = 'astro_geo_player_callsign';
    const ME = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now());
    const WORD_SECS = 30, GUESS_SECS = 25, TB_SECS = 20, MAX_WORDS = 10, ROOM_MAX = 4, BOT_WAIT_MS = 20000, CLUE_MAX = 12;
    // teams of two. Online matches are always Red vs Blue; private rooms can have 2, 3 or 4 teams
    const TEAM_KEYS = ['red', 'blue', 'green', 'gold'];
    const TEAM_INFO = { red: { name: 'Red', icon: '🔴', color: '#fb7185' }, blue: { name: 'Blue', icon: '🔵', color: '#60a5fa' }, green: { name: 'Green', icon: '🟢', color: '#4ade80' }, gold: { name: 'Gold', icon: '🟡', color: '#fbbf24' } };
    const tLabel = t => `${TEAM_INFO[t].icon} ${TEAM_INFO[t].name.toUpperCase()}`, tName = t => `${TEAM_INFO[t].icon} ${TEAM_INFO[t].name}`;
    const BOT_NAMES = ['Nova', 'Orbit', 'Comet', 'Pixel', 'Atlas', 'Luna', 'Rover', 'Quasar', 'Echo', 'Zephyr', 'Sputnik', 'Vega', 'Cosmo', 'Nebula', 'Stella', 'Juno', 'Apollo', 'Kepler', 'Astra', 'Rocket'];
    const AV = window.DuoAvatar;
    let myAv = AV.load();
    const avOf = p => p ? (p.bot ? AV.forBot(p.name) : (p.av || '')) : '';   // bots always look the same; Sputnik is a potato
    const BOT_SKILL = { easy: 0.3, normal: 0.62, hard: 0.9 };
    const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const now = () => Date.now();

    // ---------- places ----------
    const STATES = A.STATES.filter(s => s !== 'Puerto Rico' && s !== 'District of Columbia');
    const COUNTRIES = (D.main || D.famous).filter(c => A.COUNTRIES.includes(c));   // only countries most people know
    const poolOf = kind => kind === 'us' ? 'states' : 'countries';
    const DEMONYMS = { 'United States': 'American|Yankee', Canada: 'Canadian', Mexico: 'Mexican', 'United Kingdom': 'British|English|Scottish|Welsh|Brit|Briton', Ireland: 'Irish', France: 'French', Germany: 'German|Deutsch|Deutschland', Italy: 'Italian|Italia',
        Spain: 'Spanish|Espana|Spaniard', Portugal: 'Portuguese', Netherlands: 'Dutch|Holland|Nederland', Belgium: 'Belgian', Switzerland: 'Swiss', Austria: 'Austrian', Sweden: 'Swedish|Swede', Norway: 'Norwegian', Denmark: 'Danish|Dane',
        Finland: 'Finnish|Finn', Iceland: 'Icelandic', Poland: 'Polish|Pole', Czechia: 'Czech', Slovakia: 'Slovak', Hungary: 'Hungarian', Romania: 'Romanian', Bulgaria: 'Bulgarian', Greece: 'Greek|Hellas', Turkey: 'Turkish|Turk|Turkiye',
        Russia: 'Russian|Rus', Ukraine: 'Ukrainian', China: 'Chinese', Japan: 'Japanese|Nippon', 'South Korea': 'Korean|Korea', 'North Korea': 'Korean|Korea', India: 'Indian', Pakistan: 'Pakistani', Indonesia: 'Indonesian', Thailand: 'Thai',
        Vietnam: 'Vietnamese', Philippines: 'Filipino|Philippine|Pinoy', Malaysia: 'Malaysian', Australia: 'Australian|Aussie', 'New Zealand': 'Kiwi', Brazil: 'Brazilian|Brasil', Argentina: 'Argentine|Argentinian',
        Chile: 'Chilean', Peru: 'Peruvian', Colombia: 'Colombian', Venezuela: 'Venezuelan', Cuba: 'Cuban', Jamaica: 'Jamaican', Egypt: 'Egyptian', Morocco: 'Moroccan', Nigeria: 'Nigerian', Kenya: 'Kenyan', Ethiopia: 'Ethiopian',
        'South Africa': 'African', Israel: 'Israeli', Iran: 'Iranian|Persian|Persia', Iraq: 'Iraqi', 'Saudi Arabia': 'Saudi|Arabian', Afghanistan: 'Afghan', Nepal: 'Nepalese|Nepali', Mongolia: 'Mongolian|Mongol', Croatia: 'Croatian|Croat',
        Serbia: 'Serbian|Serb', Ghana: 'Ghanaian', Tanzania: 'Tanzanian', Uganda: 'Ugandan', Senegal: 'Senegalese', Algeria: 'Algerian', Tunisia: 'Tunisian', Lebanon: 'Lebanese', Syria: 'Syrian', Jordan: 'Jordanian', Qatar: 'Qatari',
        'United Arab Emirates': 'Emirati|Emirates', Bolivia: 'Bolivian', Ecuador: 'Ecuadorian', Uruguay: 'Uruguayan', Paraguay: 'Paraguayan', Haiti: 'Haitian', Bangladesh: 'Bangladeshi', 'Sri Lanka': 'Lankan', Myanmar: 'Burmese',
        Cambodia: 'Cambodian', Laos: 'Laotian', Singapore: 'Singaporean', Taiwan: 'Taiwanese', Kazakhstan: 'Kazakh', Uzbekistan: 'Uzbek', Georgia: 'Georgian', Armenia: 'Armenian', Azerbaijan: 'Azerbaijani|Azeri', Belarus: 'Belarusian',
        Lithuania: 'Lithuanian', Latvia: 'Latvian', Estonia: 'Estonian', Slovenia: 'Slovenian|Slovene', 'Bosnia and Herzegovina': 'Bosnian', Albania: 'Albanian', 'North Macedonia': 'Macedonian', Montenegro: 'Montenegrin', Cyprus: 'Cypriot',
        Malta: 'Maltese', Luxembourg: 'Luxembourgish', Libya: 'Libyan', Sudan: 'Sudanese', Somalia: 'Somali', Zimbabwe: 'Zimbabwean', Zambia: 'Zambian', Angola: 'Angolan', Mozambique: 'Mozambican', Madagascar: 'Malagasy',
        Cameroon: 'Cameroonian', 'Costa Rica': 'Rican', Panama: 'Panamanian', Guatemala: 'Guatemalan', Honduras: 'Honduran', Nicaragua: 'Nicaraguan', 'El Salvador': 'Salvadoran', 'Dominican Republic': 'Dominican', Fiji: 'Fijian',
        Yemen: 'Yemeni', Oman: 'Omani', Kuwait: 'Kuwaiti', Bahrain: 'Bahraini', 'Puerto Rico': 'Rican', Bahamas: 'Bahamian', Barbados: 'Barbadian|Bajan', Rwanda: 'Rwandan', Namibia: 'Namibian', Botswana: 'Botswanan|Motswana',
        Mali: 'Malian', Niger: 'Nigerien', Chad: 'Chadian', Liberia: 'Liberian', Guinea: 'Guinean', Benin: 'Beninese', Togo: 'Togolese', Gabon: 'Gabonese', Malawi: 'Malawian', Eritrea: 'Eritrean', Djibouti: 'Djiboutian',
        Bhutan: 'Bhutanese', Maldives: 'Maldivian', Brunei: 'Bruneian', 'Papua New Guinea': 'Guinean', Samoa: 'Samoan', Tonga: 'Tongan', Monaco: 'Monegasque', Liechtenstein: 'Liechtensteiner', Andorra: 'Andorran',
        'San Marino': 'Sammarinese', Moldova: 'Moldovan', Kyrgyzstan: 'Kyrgyz', Tajikistan: 'Tajik', Turkmenistan: 'Turkmen', Suriname: 'Surinamese', Guyana: 'Guyanese', Belize: 'Belizean', Trinidad: 'Trinidadian', Mauritius: 'Mauritian' };
    const STATE_DEMONYMS = { Texas: 'Texan|Tex', California: 'Californian|Cali', Florida: 'Floridian', 'New York': 'Yorker|NYC', Alaska: 'Alaskan', Hawaii: 'Hawaiian', Ohio: 'Ohioan', Kansas: 'Kansan', Arizona: 'Arizonan',
        Oregon: 'Oregonian', Utah: 'Utahn', Idaho: 'Idahoan', Iowa: 'Iowan', Nevada: 'Nevadan', Montana: 'Montanan', Georgia: 'Georgian', Virginia: 'Virginian', Carolina: 'Carolinian', Michigan: 'Michigander', Indiana: 'Hoosier|Indianan',
        Tennessee: 'Tennessean', Kentucky: 'Kentuckian', Louisiana: 'Louisianan|Louisianian', Mississippi: 'Mississippian', Alabama: 'Alabamian|Alabaman|Bama', Oklahoma: 'Oklahoman|Okie', Nebraska: 'Nebraskan', Minnesota: 'Minnesotan',
        Wisconsin: 'Wisconsinite', Illinois: 'Illinoisan', Missouri: 'Missourian', Arkansas: 'Arkansan', Colorado: 'Coloradan', Wyoming: 'Wyomingite', Vermont: 'Vermonter', Maine: 'Mainer', Massachusetts: 'Bay|Masshole',
        Connecticut: 'Nutmegger', Pennsylvania: 'Pennsylvanian|Penn', Maryland: 'Marylander', Delaware: 'Delawarean', 'New Jersey': 'Jersey', 'Rhode Island': 'Rhode', 'New Hampshire': 'Hampshire', Washington: 'Washingtonian',
        'New Mexico': 'Mexican', 'West Virginia': 'Virginian', 'North Dakota': 'Dakotan', 'South Dakota': 'Dakotan' };

    // ---------- the clue-word rules ----------
    const norm = s => A.norm(s).replace(/[^a-z0-9]/g, '');
    function lev(a, b) { if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n; let p = Array.from({ length: n + 1 }, (_, j) => j);
        for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[n]; }
    const SKIP_TOK = new Set(['the', 'and', 'of', 'de', 'la', 'le', 'st', 'saint', 'republic', 'islands', 'island', 'united', 'state', 'states', 'city']);
    const bannedCache = new Map();
    function bannedFor(answer, kind) {
        const ck = kind + '|' + answer; if (bannedCache.has(ck)) return bannedCache.get(ck);
        const out = bannedFor0(answer, kind); bannedCache.set(ck, out); return out;
    }
    function bannedFor0(answer, kind) {
        const keys = A.keysOf(answer, poolOf(kind)).concat([answer]);
        const dem = (kind === 'us' ? STATE_DEMONYMS : DEMONYMS)[answer]; if (dem) keys.push(...dem.split('|'));
        if (kind === 'world' && D.endonyms && D.endonyms[answer]) keys.push(...D.endonyms[answer].split('|'));   // its name in other languages
        if (kind === 'us') { Object.keys(STATE_DEMONYMS).forEach(k => { if (answer.includes(k) && k !== answer) keys.push(...STATE_DEMONYMS[k].split('|')); }); }
        const whole = new Set(), toks = new Set();
        keys.forEach(k => { const n = norm(k); if (n) whole.add(n); A.norm(k).split(/[^a-z0-9]+/).forEach(t => { if (t && (t.length >= 3 || keys.length) && !SKIP_TOK.has(t)) toks.add(t); }); });
        // words of the name that are generic ("saint", "republic", "united") are still banned when the name is just that plus one word
        A.norm(answer).split(/[^a-z0-9]+/).forEach(t => { if (t.length >= 3) toks.add(t); });
        return { whole: [...whole], toks: [...toks].filter(t => t.length >= 2) };
    }
    // returns null if the word is OK, otherwise the reason
    function clueProblem(raw, answer, kind, prev) {
        const w = String(raw || '').trim();
        if (!w) return 'Type a clue word.';
        if (/\s/.test(w)) return 'One word only! No spaces.';
        if (/[\u200B-\u200F\u2060\uFEFF\u00AD]/.test(w)) return 'Hidden characters aren\'t allowed.';
        if (/[-‐‑–—_.\/]/.test(w)) return 'One word only: no hyphens, dots or joined-up words.';
        if (!/^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u017F0-9'’]+$/.test(w)) return 'Use normal letters only: one plain English word.';
        const n = norm(w);
        if (n.length < 2) return 'That word is too short.';
        if (w.length > CLUE_MAX) return `Clues can be ${CLUE_MAX} letters at most.`;
        if (n.length > 24) return 'That word is too long.';
        if ((prev || []).some(p => norm(p) === n)) return 'You already used that word.';
        const B = bannedFor(answer, kind), sk = A.soundKey(n);
        // capital letters hiding a hint inside a word ("delmarVA", "bigTEXan")
        const caps = (w.slice(1).match(/[A-Z]{2,}/g) || []).map(c => c.toLowerCase());
        if (caps.some(c => B.whole.includes(c) || B.toks.some(t => t === c || (c.length >= 3 && t.startsWith(c))))) return `🚫 "${w}" hides part of the answer in capital letters.`;
        // disguised spellings: numbers for letters (T3xas), stretched letters (Texxxas), backwards (saxet), scrambled
        const leet = norm(w.toLowerCase().replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4@]/g, 'a').replace(/[5$]/g, 's').replace(/7/g, 't').replace(/8/g, 'b').replace(/9/g, 'g'));
        const squash = x => x.replace(/(.)\1+/g, '$1'), rev = x => [...x].reverse().join(''), sorted = x => [...x].sort().join('');
        const disguises = [...new Set([leet, squash(n), squash(leet), rev(n), rev(leet)])].filter(v => v && v !== n);
        for (const v of disguises) for (const b of [...B.whole, ...B.toks]) {
            if (b.length < 3) continue;
            if (v === b || squash(v) === squash(b) || (b.length >= 4 && v.includes(b)) || (b.length >= 6 && lev(v, b) <= 1)) return `🚫 "${w}" is the name in disguise.`;
        }
        for (const b of B.toks) if (b.length >= 5 && n.length === b.length && sorted(n) === sorted(b)) return `🚫 "${w}" is the name scrambled.`;
        for (const b of B.whole) { if (n === b) return n === norm(answer) ? `🚫 That's the answer! Describe it without naming it.` : `🚫 "${w}" is another name for it (or comes from its name).`; }
        for (const b of B.toks) {
            if (n === b) return `🚫 "${w}" is part of the name. Pick a different word.`;
            if (b.length >= 4 && n.includes(b)) return `🚫 "${w}" contains part of the name.`;
            if (n.length >= 4 && b.length >= 5 && b.startsWith(n)) return `🚫 "${w}" is the start of the name.`;
            const tol = b.length >= 8 ? 2 : b.length >= 5 ? 1 : 0;
            if (tol && n[0] === b[0] && Math.abs(n.length - b.length) <= tol && lev(n, b) <= tol) return `🚫 "${w}" is too close to the name.`;   // a misspelling starts the same way ("Mexican" isn't "American")
            if (b.length >= 4 && n.length >= 4 && sk && sk === A.soundKey(b)) return `🚫 "${w}" sounds like the name.`;
        }
        for (const b of B.whole) { if (b.length >= 5 && n.includes(b)) return `🚫 "${w}" contains the name.`; }
        return tabooProblem(n, w, answer, kind);
    }
    const placeKey = (place, kind) => (kind === 'world' && place === 'Georgia') ? 'Georgia (country)' : place;   // the state and the country share a name
    // Taboo card: the capital and major cities are off limits (too easy)
    const tabooOf = (answer, kind) => (D.taboo[placeKey(answer, kind)] || '').split('|').filter(Boolean);
    const GENERIC_CITY = new Set(['san', 'santa', 'saint', 'st', 'fort', 'el', 'la', 'las', 'los', 'new', 'port', 'city', 'the', 'del', 'de', 'des', 'du', 'al', 'beach', 'bay', 'falls', 'springs', 'park', 'lake', 'island', 'town', 'north', 'south', 'east', 'west', 'grand', 'great', 'little', 'big', 'palm', 'cape', 'hot', 'rock', 'salt', 'green', 'twin', 'mount', 'rapids']);
    function tabooProblem(n, w, answer, kind) {
        for (const c of tabooOf(answer, kind)) {
            const whole = norm(c), parts = A.norm(c).split(/[^a-z]+/).filter(t => t.length >= 3 && !GENERIC_CITY.has(t));
            if (n === whole || parts.includes(n) || (n.length >= 6 && parts.some(t => t.length >= 6 && lev(n, t) <= 1)) || (whole.length >= 6 && n.length >= 6 && lev(n, whole) <= 1))
                return `🚫 "${w}" is a city in ${answer}. Capitals and cities are off limits!`;
        }
        return null;
    }
    const plainCase = w => { const s2 = String(w || '').toLowerCase(); return s2.charAt(0).toUpperCase() + s2.slice(1); };
    const isRight = (guess, answer, kind) => !!guess && A.match(guess, poolOf(kind)) === answer;

    // ---------- "did you mean…?" spelling check ----------
    // Dictionary: the 30,000 most common English words (clue-duo-words.js) plus every word the game itself knows
    // (the bots' clue banks, place names, cities, nationalities). Distance is Damerau-Levenshtein, so swapped
    // letters ("Norht") count as one slip. Among the closest words, the most common one wins.
    const Spell = (function () {
        let dict = null, byLen = null;
        function add(w, r) { w = String(w || '').toLowerCase(); if (/^[a-z]{2,24}$/.test(w) && !dict.has(w)) dict.set(w, r); }
        function build() {
            if (dict) return; dict = new Map();
            (window.DUO_WORDS || '').split(' ').forEach((w, i) => add(w, i));
            Object.values(D.know || {}).forEach(str => str.split(' ').forEach(e => add(e.slice(0, e.lastIndexOf(':')), 15000)));
            Object.values(D.give || {}).forEach(str => str.split(' ').forEach(e => add(e.replace(/^[~*]/, ''), 15000)));
            const words = x => A.norm(x).split(/[^a-z]+/);
            [...STATES, ...COUNTRIES].forEach(p => words(p).forEach(w => add(w, 12000)));
            Object.values(D.taboo || {}).forEach(str => str.split('|').forEach(c => words(c).forEach(w => add(w, 20000))));
            Object.values(DEMONYMS).concat(Object.values(STATE_DEMONYMS)).forEach(str => str.split('|').forEach(w => add(w, 12000)));
            byLen = []; dict.forEach((r, w) => { (byLen[w.length] = byLen[w.length] || []).push([w, r]); });
        }
        function dist(a, b, max) {   // optimal string alignment distance, gives up early past max
            const m = a.length, n = b.length; if (Math.abs(m - n) > max) return max + 1;
            let pp = null, p = Array.from({ length: n + 1 }, (_, j) => j);
            for (let i = 1; i <= m; i++) { const c = [i]; let lo = i;
                for (let j = 1; j <= n; j++) { const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                    let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + cost);
                    if (pp && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
                    c[j] = v; if (v < lo) lo = v; }
                if (lo > max) return max + 1; pp = p; p = c; }
            return p[n];
        }
        const keepCase = (raw, w) => raw[0] === raw[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w;
        // a clue word: null if it's spelled fine (or we have no good idea), otherwise the word they probably meant
        function word(raw) {
            const w = String(raw || '').toLowerCase();
            if (!/^[a-z]{3,24}$/.test(w)) return null;
            build(); if (dict.has(w)) return null;
            // plurals and other endings of a known word are fine ("fjords", "tacos", "skiing", "cities")
            const stems = [w.replace(/'?s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/ers?$/, ''), w.replace(/ly$/, '')];
            if (stems.some(x => x !== w && x.length >= 3 && dict.has(x))) return null;
            const max = w.length <= 4 ? 1 : 2;
            let best = null, bestS = Infinity;
            for (let L = w.length - max; L <= w.length + max; L++) (byLen[L] || []).forEach(([k, r]) => {
                const d = dist(w, k, max); if (d > max) return;
                if (d === 2 && r > 12000) return;                       // two slips away from a rare word is just a guess
                const sc = d * 100000 + r + (k[0] !== w[0] ? 30000 : 0);  // fewest slips, then most common, same first letter preferred
                if (sc < bestS) { bestS = sc; best = k; }
            });
            return best ? keepCase(raw, best) : null;
        }
        // a guess that isn't a place we know: the closest state or country name
        function place(raw, kind) {
            const w = A.norm(raw).replace(/[^a-z]/g, ''); if (w.length < 3) return null;
            const max = w.length <= 5 ? 1 : w.length <= 9 ? 2 : 3;
            let best = null, bestD = max + 1;
            (kind === 'us' ? STATES : COUNTRIES).forEach(p => { const d = dist(w, A.norm(p).replace(/[^a-z]/g, ''), max); if (d < bestD) { bestD = d; best = p; } });
            return best;
        }
        // is this an everyday word? (rank in the common-words list, or the game's own vocabulary)
        function rank(raw) { build(); const w = String(raw || '').toLowerCase(); return dict.has(w) ? dict.get(w) : Infinity; }
        return { word, place, rank };
    })();

    // ---------- what bots learn from real games (shared, grows as people play) ----------
    // After each round, the clue words people gave and the place they were describing are saved to the
    // duo_memory table. Bots read it two ways: a guesser asks "when people said this word, what place was it?",
    // and a clue giver asks "which words did people use to get this place?". Words that led to a correct guess count most.
    const Memory = (function () {
        const byWord = new Map(), byAnswer = new Map();
        async function lookup(w, kind) {
            const k = kind + '|' + norm(w); if (!norm(w) || byWord.has(k)) return;
            byWord.set(k, null);
            let res = {};
            try {
                if (sb) { await authReady; const { data } = await sb.from('duo_memory').select('answer,w').eq('kind', kind).eq('word', norm(w)).limit(400);
                    const sum = {}; (data || []).forEach(r => { sum[r.answer] = (sum[r.answer] || 0) + (+r.w || 0); });
                    const vals = Object.values(sum), top = Math.max(0, ...vals), all = vals.reduce((a, b) => a + b, 0);
                    // trust grows with the number of games: 1 game = a hunch, 5+ games = sure
                    if (top) Object.entries(sum).forEach(([p, v]) => { res[p] = (v / top) * Math.min(1, all / 5) * (top / all * 0.6 + 0.4); }); }
            } catch (e) {}
            byWord.set(k, res);
        }
        const get = (w, kind) => byWord.get(kind + '|' + norm(w)) || null;
        async function loadAnswer(answer, kind) {
            const k = kind + '|' + answer; if (byAnswer.has(k)) return; byAnswer.set(k, []);
            try {
                if (!sb) return; await authReady;
                const { data } = await sb.from('duo_memory').select('word,w').eq('kind', kind).eq('answer', answer).limit(600);
                const sum = {}; (data || []).forEach(r => { sum[r.word] = (sum[r.word] || 0) + (+r.w || 0); });
                byAnswer.set(k, Object.entries(sum).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([wd, v]) => [wd.charAt(0).toUpperCase() + wd.slice(1), v]));
            } catch (e) {}
        }
        const wordsFor = (answer, kind) => byAnswer.get(kind + '|' + answer) || [];
        // only real people's clues are saved (bots repeating themselves would teach nothing)
        async function record(kind, answer, words, solved) {
            if (!sb || !answer || !words.length) return;
            try {
                await authReady;
                const rows = words.map((w, i) => ({ kind, answer, word: norm(w), w: solved ? (i === words.length - 1 ? 1 : 0.6) : 0.2 })).filter(r => r.word.length >= 2 && r.word.length <= 24);
                if (rows.length) await sb.from('duo_memory').insert(rows);
            } catch (e) {}
        }
        return { lookup, get, loadAnswer, wordsFor, record };
    })();

    // ---------- what bots can "look up": Wikipedia ----------
    // Like a person who knows a lot of trivia, a bot can connect a niche clue ("Serengeti", "Goulash") to a place.
    // It searches Wikipedia for the clue (and for all the clues together), reads the opening paragraph of the top
    // results, and counts which states or countries (or their cities and nationalities) those pages talk about,
    // weighting the best-matching pages most. Results are cached, so each word is looked up once.
    const Web = (function () {
        const cache = new Map(), idx = {};
        const esc2 = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        function index(kind) {
            if (idx[kind]) return idx[kind];
            const terms = [], places = kind === 'us' ? STATES : COUNTRIES, dem = kind === 'us' ? STATE_DEMONYMS : DEMONYMS;
            places.forEach(p => {
                terms.push([p, p, 1]);
                (dem[p] || '').split('|').filter(d => d.length >= 4).forEach(d => terms.push([d, p, 0.8]));
                (D.taboo[placeKey(p, kind)] || '').split('|').filter(c => c.length >= 5).forEach(c => terms.push([c, p, 0.5]));
            });
            terms.sort((a, b) => b[0].length - a[0].length);
            const map = new Map(); terms.forEach(t => { const k = t[0].toLowerCase(); if (!map.has(k)) map.set(k, t); });
            return (idx[kind] = { re: new RegExp('\\b(' + [...map.keys()].map(esc2).join('|') + ')\\b', 'gi'), map });
        }
        function lookup(q, kind) {
            const key = kind + '|' + q.toLowerCase();
            if (cache.has(key)) return cache.get(key).p;
            const rec = { done: false, sc: null };
            rec.p = (async () => {
                try {
                    const u = 'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=0&gsrlimit=8&prop=extracts&exintro=1&explaintext=1&exlimit=8&gsrsearch=' + encodeURIComponent(q + (kind === 'us' ? ' state' : ''));
                    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
                    const j = await (await fetch(u, { signal: ctl.signal })).json(); clearTimeout(to);
                    const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index), { re, map } = index(kind), sc = {};
                    pages.forEach((pg, i) => {
                        const w = 1 / (1 + i * 0.6), txt = pg.title + ' . ' + String(pg.extract || '').slice(0, 1500), seen = {};
                        let m; re.lastIndex = 0;
                        while ((m = re.exec(txt))) { const t = map.get(m[1].toLowerCase()); if (t) seen[t[1]] = (seen[t[1]] || 0) + t[2]; }
                        Object.entries(seen).forEach(([p, c]) => { sc[p] = (sc[p] || 0) + w * Math.min(3, c); });
                    });
                    // a word that points everywhere ("food", "north") tells you little: scale by how much the top place stands out
                    const vals = Object.values(sc), top = Math.max(0, ...vals), sum = vals.reduce((a, b) => a + b, 0);
                    const sharp = top ? Math.min(1, top / sum + 0.25) * Math.min(1, top / 2.5) : 0;
                    rec.sc = {}; Object.entries(sc).forEach(([p, v]) => { rec.sc[p] = (v / top) * sharp; });
                } catch (e) { rec.sc = {}; }
                rec.done = true; return rec.sc;
            })();
            cache.set(key, rec); return rec.p;
        }
        const get = (q, kind) => { const r = cache.get(kind + '|' + q.toLowerCase()); return r && r.done ? r.sc : null; };
        return { lookup, get };
    })();

    // ---------- crypto helpers ----------
    const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
    const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
    const rand = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
    const salt = () => b64(crypto.getRandomValues(new Uint8Array(12)));
    async function sha(s) { return b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
    let myKeys = null, myPub = null;
    const keysReady = (async () => { try { myKeys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']); myPub = await crypto.subtle.exportKey('jwk', myKeys.publicKey); } catch (e) { console.warn('[ClueDuo] keys', e); } })();
    async function sharedKey(pubJwk) {
        const pub = await crypto.subtle.importKey('jwk', pubJwk, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
        return crypto.subtle.deriveKey({ name: 'ECDH', public: pub }, myKeys.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }
    async function seal(pubJwk, obj) { const k = await sharedKey(pubJwk), iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(obj)))) }; }
    const aesCache = {};
    const newKey = () => b64(crypto.getRandomValues(new Uint8Array(32)));
    const aes = k => aesCache[k] || (aesCache[k] = crypto.subtle.importKey('raw', unb64(k), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']));
    async function lock(k, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64(iv), ct: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(k), new TextEncoder().encode(JSON.stringify(obj)))) }; }
    async function unlock(k, box) { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, await aes(k), unb64(box.ct)))); }
    async function open(pubJwk, box) { const k = await sharedKey(pubJwk); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, k, unb64(box.ct)))); }

    // ---------- sound + sky ----------
    let ac = null, muted = localStorage.getItem('geo_duo_mute') === '1';
    function tone(f, d, type = 'triangle', v = 0.1, delay = 0) { if (muted) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.02); } catch (e) {} }
    const SND = { word: () => { tone(660, 0.08); tone(880, 0.1, 'triangle', 0.08, 0.07); }, right: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.15, 'triangle', 0.12, i * 0.08)), wrong: () => tone(180, 0.25, 'sawtooth', 0.06),
        bad: () => tone(240, 0.15, 'square', 0.05), tick: () => tone(1200, 0.03, 'square', 0.03), win: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'triangle', 0.12, i * 0.09)), click: () => tone(700, 0.04, 'square', 0.04) };
    const paintSound = () => { $('soundBtn').textContent = muted ? '🔇' : '🔊'; };
    paintSound(); $('soundBtn').onclick = () => { muted = !muted; localStorage.setItem('geo_duo_mute', muted ? '1' : '0'); paintSound(); };
    (function sky() { const c = $('sky'), x = c.getContext('2d'); const st = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2 }));
        const fit = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; }; addEventListener('resize', fit); fit();
        (function loop(t) { const g = x.createRadialGradient(c.width / 2, 0, 0, c.width / 2, 0, c.height); g.addColorStop(0, '#1a1036'); g.addColorStop(1, '#030712'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
            st.forEach(s => { x.globalAlpha = 0.45 + 0.45 * Math.sin(t / 800 + s.x * 40); x.fillStyle = '#fff'; x.beginPath(); x.arc(s.x * c.width, s.y * c.height, s.r * devicePixelRatio, 0, 7); x.fill(); });
            x.globalAlpha = 1; requestAnimationFrame(loop); })(0); })();

    // ---------- the secret place's outline (clue givers only) ----------
    const geo = {};
    async function drawShape(name, kind) {
        const c = $('shape'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
        try { if (!geo[kind]) { const r = await fetch(kind === 'us' ? 'us-states.geojson' : 'world-countries.geojson?v=7'); const g = await r.json(); geo[kind] = {}; g.features.forEach(f => { if (f.properties && f.properties.name) geo[kind][f.properties.name] = f; }); } } catch (e) { return; }
        const f = geo[kind][name]; if (!f || !f.geometry) return;
        let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(p => p[0]) : [];
        if (name === 'Alaska') polys = polys.filter(r => r.every(p => p[0] < 0));
        const area = r => { let a = 0; for (let i = 1; i < r.length; i++) a += r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1]; return Math.abs(a / 2); };
        const big = Math.max(...polys.map(area)); polys = polys.filter(r => area(r) >= big * 0.04); if (!polys.length) return;
        let a = 1e9, b = -1e9, cc = 1e9, d = -1e9; polys.forEach(r => r.forEach(([lo, la]) => { a = Math.min(a, lo); b = Math.max(b, lo); cc = Math.min(cc, la); d = Math.max(d, la); }));
        const k = Math.cos((cc + d) / 2 * Math.PI / 180), w = (b - a) * k || 1, h = (d - cc) || 1, s = Math.min((c.width - 16) / w, (c.height - 16) / h), ox = (c.width - w * s) / 2, oy = (c.height - h * s) / 2;
        x.fillStyle = '#fde047'; x.strokeStyle = '#fef9c3'; x.lineWidth = 1.5; x.shadowColor = '#fde047'; x.shadowBlur = 12;
        polys.forEach(r => { x.beginPath(); r.forEach(([lo, la], i) => { const px = ox + (lo - a) * k * s, py = oy + (d - la) * s; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.closePath(); x.fill(); x.stroke(); });
    }

    // ---------- Supabase ----------
    let sb = null, authReady = Promise.resolve();
    try { if (window.supabase) { sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'sb-spacerace-auth' } });
        authReady = (async () => { try { const { data: { session } } = await sb.auth.getSession(); if (!session) await sb.auth.signInAnonymously(); } catch (e) {} })(); } } catch (e) { console.warn('[ClueDuo] supabase', e); }

    // ---------- screens ----------
    const SCREENS = ['menu', 'lobby', 'game', 'result', 'trivia', 'final'];
    function show(id) { SCREENS.forEach(s => $(s).classList.toggle('active', s === id)); window.scrollTo(0, 0); }
    function myName() { const v = $('nameIn').value.trim().slice(0, 18); if (v) { try { localStorage.setItem(NAME_KEY, v); } catch (e) {} } return v || 'Player-' + ME.slice(0, 4).toUpperCase(); }
    try { $('nameIn').value = localStorage.getItem(NAME_KEY) || ''; } catch (e) {}

    // ---------- what kind of online match you want ----------
    const Prefs = {
        get() { let p = {}; try { p = JSON.parse(localStorage.getItem('geo_duo_prefs')) || {}; } catch (e) {} return { places: ['us', 'world', 'mix'].includes(p.places) ? p.places : 'mix', target: p.target === 5 ? 5 : 3, bots: ['easy', 'normal', 'hard'].includes(p.bots) ? p.bots : 'normal' }; },
        set(k, v) { const p = this.get(); p[k] = v; try { localStorage.setItem('geo_duo_prefs', JSON.stringify(p)); } catch (e) {} this.render(); },
        render() { const p = this.get(); document.querySelectorAll('[data-pref]').forEach(b => { const [k, v] = b.dataset.pref.split(':'); b.classList.toggle('on', String(p[k]) === v); }); }
    };
    Prefs.render();
    // 🎨 your character
    function paintMyAv() { $('myAv').innerHTML = AV.svg(myAv, 74); }
    function toggleAvEditor(open) {
        const ed = $('avEditor'), show = open == null ? ed.classList.contains('hidden') : open;
        ed.classList.toggle('hidden', !show);
        if (show) AV.editor(ed, myAv, (a, done) => { myAv = a; paintMyAv(); if (Room.ch) Room.track(); if (done) toggleAvEditor(false); });
        $('avEditBtn').textContent = show ? '✓ Done' : '✏️ Edit character';
        if (show) toggleStats(false);
    }
    // the shop can change what you wear, so repaint when it does
    if (window.GeoShop) GeoShop.onChange(() => { const now = AV.load(); if (AV.encode(now) === AV.encode(myAv)) return; myAv = now; paintMyAv(); if (Room.ch) Room.track(); if (!$('avEditor').classList.contains('hidden')) toggleAvEditor(true); });

    // 📊 your Clue Duo stats (saved on this device)
    const Stats = {
        KEY: 'geo_duo_stats',
        get() { let s = {}; try { s = JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (e) {} return Object.assign({ games: 0, wins: 0, losses: 0, draws: 0, roundsWon: 0, roundsLost: 0, solved: 0, words: 0, best: 0, clues: 0, rightGuesses: 0, tbPlayed: 0, tbWon: 0, streak: 0, bestStreak: 0, cash: 0, done: [] }, s); },
        set(s) { try { localStorage.setItem(this.KEY, JSON.stringify(s)); } catch (e) {} },
        // each round, tiebreak and game is counted once, even if a message arrives twice
        once(key, f) { const s = this.get(); if (s.done.includes(key)) return null; s.done.push(key); if (s.done.length > 60) s.done = s.done.slice(-60); f(s); this.set(s); return s; }
    };
    function toggleStats(open) {
        const box = $('statsBox'), show = open == null ? box.classList.contains('hidden') : open;
        box.classList.toggle('hidden', !show);
        if (!show) return;
        toggleAvEditor(false);
        const s = Stats.get(), pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';
        const tiles = [[s.games, 'games'], [s.wins, 'wins'], [s.losses, 'losses'], [s.draws, 'draws'], [pct(s.wins, s.games), 'win rate'], [s.streak, 'win streak 🔥'], [s.bestStreak, 'best streak'],
            [s.roundsWon, 'rounds won'], [s.roundsLost, 'rounds lost'], [s.solved, 'places solved'], [s.solved ? (s.words / s.solved).toFixed(1) : '—', 'avg words to solve'], [s.best || '—', 'fewest words'],
            [s.clues, 'clue words given'], [s.rightGuesses, 'right guesses'], [s.tbPlayed ? `${s.tbWon}/${s.tbPlayed}` : '—', 'tiebreaks won'], ['$' + s.cash.toLocaleString('en-US'), 'cash earned']];
        box.innerHTML = `<div class="lbl">📊 YOUR CLUE DUO STATS</div><div class="stats-grid">${tiles.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`
            + `<p class="small muted">Saved on this device. Win $200, tie $100, lose $60, plus $20 for each round your team wins. Spend it in the 🛍️ Shop.</p>`;
    }
    $('statsBtn').onclick = () => { SND.click(); toggleStats(); };
    function statRound(p) {
        if (!G || !p.teams) return;
        const t = myTeam(), T = p.teams[t] || {}, giver = amGiver(), guesser = amGuesser();
        Stats.once(`${G.gid}|r${p.r}`, s => {
            if (p.winner === t) s.roundsWon++; else if (p.winner !== 'tie') s.roundsLost++;
            if (T.solved) { s.solved++; s.words += T.n || 0; if (T.n && (!s.best || T.n < s.best)) s.best = T.n; if (guesser) s.rightGuesses++; }
            if (giver) s.clues += (T.words || []).filter(w => !w.pass).length || T.n || 0;
        });
    }
    function statTB(p) {
        if (!G) return;
        const t = myTeam();
        Stats.once(`${G.gid}|tb${p.r}.${p.k}`, s => { s.tbPlayed++; if (p.winner === t) s.tbWon++; if (!p.sudden && p.winner !== 'tie') { if (p.winner === t) s.roundsWon++; else s.roundsLost++; } });
    }
    // returns the cash you earned for this game (0 if it was already counted)
    function statFinal(w) {
        const t = myTeam(), sc = G.score[t] || 0, pay = (w === t ? 200 : w ? 60 : 100) + 20 * sc;
        const s = Stats.once(`${G.gid}|final`, s => {
            s.games++;
            if (w === t) { s.wins++; s.streak++; s.bestStreak = Math.max(s.bestStreak, s.streak); } else if (w) { s.losses++; s.streak = 0; } else s.draws++;
            s.cash += pay;
        });
        if (!s) return 0;
        if (window.GeoShop) GeoShop.earn(pay);
        return pay;
    }
    paintMyAv();
    $('myAv').onclick = () => { SND.click(); toggleAvEditor(); };
    $('avEditBtn').onclick = () => { SND.click(); toggleAvEditor(); };
    document.querySelectorAll('[data-pref]').forEach(b => b.onclick = () => { const [k, v] = b.dataset.pref.split(':'); Prefs.set(k, k === 'target' ? +v : v); SND.click(); });

    // ---------- background music: the site-wide shuffled player (site-music.js) ----------
    const Music = (function () {
        const SM = () => window.SiteMusic;
        const paint = () => { const b = $('musicBtn'), on = SM() ? SM().isOn() : false; if (b) { b.classList.toggle('off', !on); b.title = on ? 'Music on (click to mute)' : 'Music off (click to play)'; } };
        if (SM()) SM().onChange(paint);
        paint();
        return { toggle() { if (SM()) SM().toggle(); paint(); }, mode() {} };
    })();
    $('musicBtn').onclick = e => { e.stopPropagation(); Music.toggle(); };

    // ======================================================================
    // ROOM
    // ======================================================================
    const Room = {
        code: null, quick: false, ch: null, players: [], hostId: null, joinedAt: 0, name: '', team: null, lobbyCh: null, quickCreated: 0, autoT: 0,
        settings: { target: 3, places: 'mix' }, inGame: false, note: '', finished: false,
        get isHost() { return this.hostId === ME; },
        teamKeys() { return TEAM_KEYS.slice(0, this.quick ? 2 : Math.min(4, Math.max(2, +this.settings.teams || 2))); },
        max() { return this.teamKeys().length * 2; },
        newCode() { let c = ''; for (let i = 0; i < 4; i++) c += CODE_LETTERS[rand(CODE_LETTERS.length)]; return c; },
        async open(code, opts = {}) {
            if (!sb) { alert('Online play needs an internet connection. Please try again.'); return false; }
            await this.leave(true); await keysReady; await authReady;
            Object.assign(this, { code: code.toUpperCase(), quick: !!opts.quick, joinedAt: now(), players: [], hostId: opts.create ? ME : null, creator: !!opts.create, openedAt: performance.now(), name: myName(), team: null, inGame: false, note: '', finished: false, settings: { target: 3, places: 'mix', botLevel: 'normal', ...(opts.settings || {}) } });
            G = null; R = null; TB = null;
            show('lobby'); this.render();
            try { history.replaceState(null, '', this.quick ? 'clue-duo.html' : 'clue-duo.html?room=' + this.code); } catch (e) {}
            const ch = sb.channel('duo-room-' + this.code, { config: { broadcast: { self: false }, presence: { key: ME } } });
            this.ch = ch;
            ch.on('presence', { event: 'sync' }, () => this.onPresence());
            EVENTS.forEach(ev => ch.on('broadcast', { event: ev }, ({ payload }) => handle(ev, payload)));
            if (!this.creator) setTimeout(() => { if (this.ch === ch) this.track(); }, RoomHost.SETTLE_MS + 200);   // now I can vote
            ch.subscribe(st => { if (st === 'SUBSCRIBED') this.track(); else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') $('lobbyStatus').textContent = 'Connection problem. Trying again…'; });
            return true;
        },
        track() { if (!this.ch) return; const meta = { name: this.name, av: AV.encode(myAv), joinedAt: this.joinedAt, host: RoomHost.vote(this, ME), team: this.team, pub: myPub, inGame: !!(G && !G.over) };
            if (this.isHost) { meta.settings = this.settings; meta.quick = this.quick; meta.created = this.quickCreated; }
            return this.ch.track(meta); },
        onPresence() {
            if (!this.ch) return;
            const st = this.ch.presenceState();
            // the host stays host when others join (room-host.js); the list is host first, then join order
            const { list, hostId } = RoomHost.arrange(Object.entries(st).map(([id, m]) => ({ id, ...(m[m.length - 1] || {}) })));
            const wasHost = this.isHost;
            this.players = list; this.hostId = hostId || ME;
            const mine = st[ME] && st[ME][st[ME].length - 1];
            if (mine && mine.host !== RoomHost.vote(this, ME) && !(this.isHost && !wasHost)) this.track();   // tell the room who I follow
            const host = list[0];
            if (host && host.id !== ME && host.settings) { this.settings = host.settings; if (host.quick) this.quick = true; if (host.created) this.quickCreated = host.created; }
            if (this.isHost && !wasHost) this.track();
            if (this.isHost && !this.quick && !(G && !G.over)) {   // a friend arrived: a bot gives up its seat
                const MAX = this.max(); let bots = [...(this.settings.bots || [])]; while (bots.length && Math.min(list.length, MAX) + bots.length > MAX) bots.pop();
                if (bots.length !== (this.settings.bots || []).length) { this.settings = { ...this.settings, bots }; this.track(); }
            }
            if (list.findIndex(p => p.id === ME) >= this.max() && !(G && G.roster.includes(ME))) { const c = this.code, mx = this.max(); this.leave().then(() => { if (this.quickPending) quickMatch(); else alert(`Room ${c} is full (${mx} players).`); }); return; }
            // someone in the game left
            if (G && !G.over) { const here = new Set(list.map(p => p.id)); const gone = G.roster.filter(id => !isBot(id) && !here.has(id));
                if (gone.length && this.isHost) send('abort', { gid: G.gid, why: `${G.names[gone[0]] || 'A player'} left the game.` }); }
            if (this.quick) this.quickTick();
            if (!this.quick && list.some(p => p.id === ME) && (!this.team || !this.teamKeys().includes(this.team))) { const L = this.lineup(); const t = Object.keys(L).find(k => L[k].some(p => p.id === ME)) || null; if (t && t !== this.team) { this.team = t; this.track(); } }
            this.render();
        },
        lineup() {   // who's on which team: bots keep their seat, then players by join order (and each player's pick)
            const keys = this.teamKeys(), L = {}; keys.forEach(k => { L[k] = []; });
            const bots = (this.settings.bots || []).map(b => ({ ...b, bot: true }));
            bots.forEach(b => { if (L[b.team] && L[b.team].length < 2) L[b.team].push(b); });
            const seated = () => keys.reduce((a, k) => a + L[k].length, 0);
            const ps = this.players.slice(0, this.max() - seated());
            ps.forEach(p => { if (L[p.team] && L[p.team].length < 2) L[p.team].push(p); });
            ps.forEach(p => { if (keys.some(k => L[k].includes(p))) return; const open = keys.filter(k => L[k].length < 2).sort((a, b) => L[a].length - L[b].length)[0]; if (open) L[open].push(p); });
            return L;
        },
        render() {
            if (!this.code) return;
            $('lobbyTitle').textContent = this.quick ? '⚡ ONLINE MATCH' : '🔒 PRIVATE ROOM';
            $('codeBox').classList.toggle('hidden', this.quick);
            $('roomCode').textContent = this.code;
            const L = this.lineup(), slot = p => p ? (p.bot && !this.quick ? `<div class="slot bot">${AV.svg(avOf(p), 30)}<span class="nm">${esc(p.name)} <small>🤖 ${esc(p.level || 'normal')}</small></span>${this.isHost && !this.quick ? `<button class="x mv" data-mvbot="${esc(p.id)}" title="Move to the other team">⇄</button><button class="x" data-unbot="${esc(p.id)}" title="Remove bot">✕</button>` : ''}</div>`
                : `<div class="slot${p.id === ME ? ' me' : ''}">${AV.svg(p.id === ME ? myAv : avOf(p), 30)}${p.id === this.hostId ? '👑 ' : ''}${esc(p.name || 'Player')}${p.id === ME ? ' (you)' : ''}</div>`) : '<div class="slot empty">waiting…</div>';
            const keys = Object.keys(L), box = document.querySelector('.teams');
            box.className = 'teams n' + keys.length;
            // only rebuild when something changed (this runs every second, and rebuilding would eat clicks)
            const p0 = a => AV.encode(a);
            const html = keys.map(t => `<div class="team ${t}"><div class="team-name">${tLabel(t)} TEAM</div><div class="slots">${slot(L[t][0])}${slot(L[t][1])}</div><button class="btn btn-ghost btn-sm pick" data-team="${t}"></button> <button class="btn btn-ghost btn-sm addbot" data-team="${t}">🤖 Add bot</button></div>`).join('');
            const sig = JSON.stringify([keys.map(t => L[t].map(p => [p.id, p.name, p.level, p.av, p.bot])), this.hostId, this.isHost, this.quick, p0(myAv)]);
            if (sig !== this._teamsSig || !box.firstChild) { box.innerHTML = html; this._teamsSig = sig; }
            document.querySelectorAll('.addbot').forEach(b => { b.classList.toggle('hidden', !this.isHost || this.quick); b.disabled = L[b.dataset.team].length >= 2; });
            document.querySelectorAll('[data-teams]').forEach(b => { b.classList.toggle('on', +b.dataset.teams === keys.length); b.disabled = !this.isHost || this.quick; });
            $('teamsRow').classList.toggle('hidden', this.quick);
            document.querySelectorAll('[data-botlvl]').forEach(b => { b.classList.toggle('on', b.dataset.botlvl === (this.settings.botLevel || 'normal')); b.disabled = !this.isHost || this.quick; });
            document.querySelectorAll('.pick').forEach(b => { const T = L[b.dataset.team], mine = T.some(p => p.id === ME), full = T.length >= 2, botSeat = T.some(p => p.bot);
                b.classList.toggle('hidden', this.quick); b.disabled = mine || (full && !botSeat);
                b.textContent = mine ? '✓ Your team' : full && botSeat ? `⇄ Swap with a bot` : full ? 'Team full' : `Join ${TEAM_INFO[b.dataset.team].name}`; });
            document.querySelectorAll('[data-target]').forEach(b => { b.classList.toggle('on', +b.dataset.target === this.settings.target); b.disabled = !this.isHost || this.quick; });
            document.querySelectorAll('[data-places]').forEach(b => { b.classList.toggle('on', b.dataset.places === this.settings.places); b.disabled = !this.isHost || this.quick; });
            const MAX = this.max(), nb = (this.settings.bots || []).length, nh = Math.min(MAX - nb, this.players.length), n = nh + nb, busy = this.players.some(p => p.inGame) && !(G && G.roster.includes(ME));
            let s;
            if (this.note) s = this.note;
            else if (busy) s = 'A game is in progress in this room. You can play the next one!';
            else if (this.quick) { const left = Math.max(0, Math.ceil((BOT_WAIT_MS - (now() - (this.quickCreated || this.joinedAt))) / 1000));
                s = n >= 4 ? '⚡ Match found! Starting…' : `🔎 Finding players… ${n} / 4`; }
            else if (n < MAX) s = `${n} / ${MAX} players. ${this.isHost ? 'Share the code with friends, or add 🤖 bots to fill the spots.' : 'Waiting for more players…'}`;
            else s = this.isHost ? 'Everyone is here. Press start!' : 'Waiting for the host to start…';
            $('lobbyStatus').textContent = s;
            $('startBtn').classList.toggle('hidden', !this.isHost || this.quick);
            $('startBtn').disabled = n < MAX || busy;
        },
        addBot(team) {
            if (!this.isHost) return; const L = this.lineup(); if (L[team].length >= 2) return;
            const taken = new Set((this.settings.bots || []).map(b => b.name)), name = BOT_NAMES.filter(n => !taken.has(n))[rand(BOT_NAMES.length - taken.size)] || 'Bot';
            this.settings = { ...this.settings, bots: [...(this.settings.bots || []), { id: 'bot:' + Math.random().toString(36).slice(2, 8), name, team, level: this.settings.botLevel || 'normal' }] };
            this.track(); this.render();
        },
        removeBot(id) { if (!this.isHost) return; this.settings = { ...this.settings, bots: (this.settings.bots || []).filter(b => b.id !== id) }; this.track(); this.render(); },
        fillBots() {   // quick match: fill every empty seat with a bot
            const L = this.lineup(), bots = [...(this.settings.bots || [])], taken = new Set(bots.map(b => b.name));
            Object.keys(L).forEach(t => { for (let i = L[t].length; i < 2; i++) { const pool = BOT_NAMES.filter(n => !taken.has(n)), name = pool[rand(pool.length)]; taken.add(name);
                bots.push({ id: 'bot:' + Math.random().toString(36).slice(2, 8), name, team: t, level: this.settings.botLevel || 'normal' }); } });
            this.settings = { ...this.settings, bots }; this.track();
        },
        pickTeam(t) {
            const L = this.lineup();
            if (L[t].some(p => p.id === ME)) return;
            if (L[t].length >= 2) {
                const bot = [...L[t]].reverse().find(p => p.bot);
                if (!bot) { this.note = 'That team is full.'; this.render(); return; }
                if (this.isHost) this.moveBot(bot.id, true); else send('teamReq', { team: t });   // the host swaps the bot over
            }
            this.team = t; this.note = ''; this.track(); this.render();
        },
        moveBot(id, force) {   // host: send a bot to the other team
            if (!this.isHost) return;
            const bots = (this.settings.bots || []).map(b => ({ ...b })), b = bots.find(x => x.id === id); if (!b) return;
            const keys = this.teamKeys(), L = this.lineup(), from = keys.indexOf(b.team);
            // the next team round the table with a free seat (or simply the next team, when a player is taking the bot's seat)
            let to = null; for (let i = 1; i < keys.length && !to; i++) { const k = keys[(from + i) % keys.length]; if (force || L[k].length < 2) to = k; }
            if (!to) { this.note = 'Every other team is full.'; this.render(); return; }
            b.team = to; this.settings = { ...this.settings, bots }; this.track(); this.render();
        },
        setSetting(k, v) { if (!this.isHost) return; this.settings = { ...this.settings, [k]: v };
            if (k === 'teams') { const keys = this.teamKeys(); this.settings.bots = (this.settings.bots || []).filter(b => keys.includes(b.team)); }   // fewer teams: their bots go home
            if (k === 'botLevel') this.settings.bots = (this.settings.bots || []).map(b => ({ ...b, level: v }));
            this.track(); this.render(); },
        async leave(silent) {
            clearTimeout(this.autoT); this.autoT = 0; this.quickPending = false;
            const lob = this.lobbyCh, ch = this.ch;
            this.lobbyCh = null; this.ch = null; this.code = null; this.players = []; this.finished = false; G = null; R = null; TB = null;
            if (!silent) { show('menu'); Music.mode('menu'); try { history.replaceState(null, '', 'clue-duo.html'); } catch (e) {} }
            // say goodbye to the server in the background (never wait on it: a slow connection used to freeze the Menu button)
            const bye = c => c && Promise.race([(async () => { try { await c.untrack(); } catch (e) {} try { sb.removeChannel(c); } catch (e) {} })(), new Promise(r => setTimeout(r, 1500))]);
            await Promise.all([bye(lob), bye(ch)]);
        },
        // quick match: the room's host advertises it in a shared lobby until 4 players are in, then starts
        quickTick() {
            if (!this.isHost || !this.quick || this.finished) return;   // a finished match never starts another one by itself
            const nb = (this.settings.bots || []).length, n = Math.min(ROOM_MAX, this.players.length + nb), busy = !!(G && !G.over);
            const waited = now() - (this.quickCreated || this.joinedAt);
            if (this.lobbyCh) this.lobbyCh.track({ room: this.code, open: n < ROOM_MAX && !busy && waited < BOT_WAIT_MS - 1500, count: n, created: this.quickCreated || this.joinedAt, places: this.settings.places, target: this.settings.target });
            if (!busy && n < ROOM_MAX && waited >= BOT_WAIT_MS && this.players.length >= 1) { this.fillBots(); return this.quickTick(); }
            if (n >= ROOM_MAX && !busy) { if (!this.autoT) this.autoT = setTimeout(() => { this.autoT = 0; if (Math.min(ROOM_MAX, this.players.length + (this.settings.bots || []).length) >= ROOM_MAX && !(G && !G.over)) hostStart(); else this.quickTick(); }, 2500); }
            else { clearTimeout(this.autoT); this.autoT = 0; }
        }
    };

    async function quickMatch() {
        if (!sb) { alert('Online play needs an internet connection. Please try again.'); return; }
        $('quickBtn').disabled = true;
        try {
            await authReady;
            const lobby = sb.channel('duo-quick-lobby', { config: { presence: { key: ME } } });
            const want = { ...Prefs.get(), target: 5, bots: 'normal' };   // online matches: always first to 5 with normal bots
            const openRooms = () => Object.values(lobby.presenceState()).map(m => m[m.length - 1]).filter(m => m && m.room && m.open && m.count < ROOM_MAX && (m.places || 'mix') === want.places && (m.target || 3) === want.target);
            const pickRoom = () => openRooms().sort((a, b) => b.count - a.count || a.created - b.created)[0] || null;
            const found = await new Promise(res => { let done = false; const fin = v => { if (!done) { done = true; res(v); } };
                lobby.on('presence', { event: 'sync' }, () => { const r = pickRoom(); if (r) fin(r); });
                lobby.subscribe(st => { if (st === 'SUBSCRIBED') setTimeout(() => fin(pickRoom()), 1500); }); setTimeout(() => fin(pickRoom()), 4000); });
            if (found) { sb.removeChannel(lobby); await Room.open(found.room, { quick: true }); Room.quickPending = true; }
            else { const code = 'Q' + Room.newCode().slice(1); await Room.open(code, { quick: true, create: true, settings: { places: want.places, target: want.target, botLevel: want.bots } }); Room.lobbyCh = lobby; Room.quickCreated = now(); Room.quickPending = true; Room.track(); Room.quickTick(); }
        } finally { $('quickBtn').disabled = false; }
    }

    // ======================================================================
    // GAME (state + events)
    // ======================================================================
    let G = null, R = null, TB = null;
    const EVENTS = ['teamReq', 'start', 'round', 'commit', 'tkey', 'tkeyReveal', 'giveup', 'word', 'guess', 'res', 'reveal', 'needReveal', 'verdict', 'tb', 'tbc', 'tbend', 'tbr', 'tbv', 'final', 'abort', 'lobby'];
    function send(ev, payload) { return sendAs(ME, ev, payload); }
    function sendAs(who, ev, payload) { payload = { ...payload, from: who }; try { Room.ch && Room.ch.send({ type: 'broadcast', event: ev, payload }); } catch (e) {} handle(ev, payload); }
    const teamOf = id => G && (G.order.find(t => G.teams[t].includes(id)) || null);
    const others = t => G.order.filter(x => x !== t);
    const allDone = () => G.order.every(t => R.teams[t].stage === 'done');
    const isBot = id => typeof id === 'string' && id.startsWith('bot:');
    const controls = id => id === ME || (isBot(id) && Room.isHost);      // the host's browser plays the bots
    const pubOf = id => { if (isBot(id)) { const h = Room.players.find(x => x.id === Room.hostId); return h ? h.pub : myPub; } const p = Room.players.find(x => x.id === id); return p && p.pub; };
    const newTeam = () => ({ words: [], guesses: [], oks: [], stage: 'wait', deadline: 0, solved: false, failed: false });

    // ---------- host ----------
    function hostStart() {
        if (!Room.isHost || (G && !G.over)) return;
        const L = Room.lineup(), keys = Object.keys(L); if (keys.some(t => L[t].length < 2)) return;
        const teams = {}, names = {}, all = keys.flatMap(t => L[t]); keys.forEach(t => { teams[t] = L[t].map(p => p.id); });
        const avatars = {}; all.forEach(p => { names[p.id] = p.bot && !Room.quick ? '🤖 ' + p.name : (p.name || 'Player'); avatars[p.id] = p.bot ? AV.encode(AV.forBot(p.name)) : (p.id === ME ? AV.encode(myAv) : (p.av || '')); });
        const bots = {}; all.filter(p => p.bot).forEach(p => { bots[p.id] = BOT_SKILL[p.level] || BOT_SKILL.normal; });
        const first = rand(2) ? 'us' : 'world';
        send('start', { gid: Room.code + ':' + now(), teams, names, avatars, bots, target: Room.settings.target || 3, places: Room.settings.places, first });
    }
    function hostRound(r) {
        if (!Room.isHost || !G) return;
        const kind = G.places === 'mix' ? ((r % 2) ? G.first : (G.first === 'us' ? 'world' : 'us')) : G.places;
        const givers = {}; G.order.forEach(t => { givers[t] = G.teams[t][(r - 1) % 2]; });
        send('round', { gid: G.gid, r, kind, givers, picker: givers[G.order[0]], used: G.used });
    }
    function hostVerdict() {
        if (!Room.isHost || !R || R.verdictSent || !R.answer || !R.revealed) return;
        const keysIn = G.order.every(t => R.keyIn && R.keyIn[t]);
        if (!keysIn && now() - (R.revealAt || now()) < 6000) { clearTimeout(R.vT); R.vT = setTimeout(hostVerdict, 1000); return; }
        R.verdictSent = true;
        const out = {};
        G.order.forEach(t => {
            const T = R.teams[t], flags = [];
            const prev = [];
            if (!(R.keyIn && R.keyIn[t]) || T.words.some(w => w.hidden || w.bad)) flags.push('didn\'t unlock its clues for checking');
            T.words.forEach(w => { if (w.pass || w.hidden) return; const p = clueProblem(w.w, R.answer, R.kind, prev); if (p) flags.push(`banned clue "${w.w}"`); prev.push(w.w); });
            const lastGuess = T.guesses[T.guesses.length - 1];
            if (T.solved && !isRight(lastGuess, R.answer, R.kind)) flags.push('marked a wrong guess as correct');
            const n = T.words.length;
            out[t] = { n, solved: T.solved && !flags.length, flags, count: flags.length ? 99 : T.solved ? n : MAX_WORDS + 1, words: T.words.map(w => w.hidden ? '(locked)' : w.pass ? '(no clue)' : w.w), guesses: T.guesses };
        });
        // fewest words wins; teams level on the fewest go to tiebreak trivia
        const best = Math.min(...G.order.map(t => out[t].count)), top = G.order.filter(t => out[t].count === best);
        const winner = top.length === 1 ? top[0] : 'tie';
        const score = { ...G.score }; if (winner !== 'tie') score[winner]++;
        send('verdict', { gid: G.gid, r: R.r, answer: R.answer, kind: R.kind, teams: out, winner, tied: winner === 'tie' ? top : null, score });
    }
    function hostAfterRound(winnerKnown) {
        if (!Room.isHost || !G) return;
        // first team to the target score wins; no fixed number of rounds
        if (Math.max(...G.order.map(t => G.score[t])) >= G.target) setTimeout(() => send('final', { gid: G.gid, score: G.score, log: G.log }), winnerKnown ? 6500 : 4000);
        else setTimeout(() => hostRound(G.r + 1), 7000);
    }
    function hostTB(r, k, sudden, tied) {
        if (!Room.isHost || !G) return;
        const kind = R ? R.kind : (G.places === 'us' ? 'us' : 'world');
        const pool = D.trivia.filter(q => q.map === kind && !G.usedQ.includes(q.id));
        const q = (pool.length ? pool : D.trivia)[rand((pool.length ? pool : D.trivia).length)];
        send('tb', { gid: G.gid, r, k, qid: q.id, sudden: !!sudden, tied: tied || G.order });
    }
    function hostTBScore() {
        if (!Room.isHost || !TB || TB.scored) return;
        TB.scored = true;
        const q = D.trivia.find(x => x.id === TB.qid), pool = q.map === 'us' ? 'states' : 'countries';
        const rows = G.roster.map(id => {
            const rv = TB.reveals[id], commit = TB.commits[id];
            let ans = '', match = null;
            if (rv && commit && rv.ok) { ans = rv.ans; match = A.match(ans, pool); if (match && !q.all.includes(match)) match = null; }
            return { id, team: teamOf(id), ans, match };
        });
        rows.forEach(r => { if (!r.match) { r.pts = 0; r.why = r.ans ? 'not on the list' : 'no answer'; return; }
            const same = rows.filter(o => o.match === r.match).length, common = q.common.includes(r.match);
            r.pts = (common ? 1 : 3) + (same === 1 ? 1 : 0); r.why = (common ? 'common' : 'rare') + (same === 1 ? ', nobody else said it' : ', someone else said it too'); });
        // everyone answers, but only the tied teams' totals count
        const tied = TB.tied, totals = {}; G.order.forEach(t => { totals[t] = rows.filter(r => r.team === t).reduce((a, r) => a + r.pts, 0); });
        const best = Math.max(...tied.map(t => totals[t])), top = tied.filter(t => totals[t] === best);
        const winner = top.length === 1 ? top[0] : 'tie';
        const score = { ...G.score }; if (winner !== 'tie') score[winner]++;
        send('tbv', { gid: G.gid, r: TB.r, k: TB.k, sudden: TB.sudden, rows, totals, tied, winner, score, qid: TB.qid });
    }

    // ---------- event handling (every player, host included) ----------
    async function handle(ev, p) {
        if (!p) return;
        if (ev === 'teamReq') {   // someone wants a seat that a bot is sitting in
            if (Room.isHost && !Room.quick && !(G && !G.over)) { const L = Room.lineup(); if (!L[p.team]) return; const bot = [...L[p.team]].reverse().find(x => x.bot); if (bot && L[p.team].length >= 2) Room.moveBot(bot.id, true); }
            return;
        }
        if (ev === 'start') {
            if (G && G.gid === p.gid) return;
            const order = TEAM_KEYS.filter(t => Array.isArray(p.teams && p.teams[t])), roster = order.flatMap(t => p.teams[t]);
            if (order.length < 2) return;
            if (!roster.includes(ME)) { Room.note = 'A game started without you. You can join the next one!'; Room.render(); return; }
            G = { gid: p.gid, teams: p.teams, order, names: p.names, avatars: p.avatars || {}, bots: p.bots || {}, target: p.target || 3, places: p.places, first: p.first, roster, score: Object.fromEntries(order.map(t => [t, 0])), log: [], used: [], usedQ: [], r: 0, over: false };
            R = null; TB = null; Room.note = ''; Room.track(); clearTimeout(Room.autoT); Room.autoT = 0;
            if (Room.lobbyCh) Room.quickTick();
            show('game'); renderGame(); Music.mode('game');
            if (Room.isHost) setTimeout(() => hostRound(1), 1200);
            return;
        }
        if (!G || p.gid !== G.gid) return;
        const from = p.from;
        switch (ev) {
            case 'round': {
                if (R && R.r === p.r) { if (controls(R.picker) && R.commitMsg) sendAs(R.picker, 'commit', R.commitMsg); return; }
                G.r = p.r; G.used = p.used || G.used;
                const guessers = {}, teams = {}; G.order.forEach(t => { guessers[t] = G.teams[t].find(x => x !== p.givers[t]); teams[t] = newTeam(); });
                R = { r: p.r, kind: p.kind, givers: p.givers, picker: p.picker, guessers, teams, hash: null, answer: null, startedAt: now() };
                TB = null; show('game'); renderGame();
                R.sched = {};
                if (controls(R.picker)) pickSecret();
                break;
            }
            case 'commit': {
                if (!R || R.r !== p.r || R.hash || from !== R.picker) return;
                R.hash = p.hash;
                // every other team's clue giver gets the secret in a box only they can open
                if (!controls(R.picker)) for (const t of G.order) if (controls(R.givers[t]) && p.boxes && p.boxes[t] && !R.answer) { try { const o = await open(pubOf(R.picker), p.boxes[t]); R.answer = o.answer; } catch (e) { console.warn('[ClueDuo] decrypt', e); } }
                R.tk = R.tk || {}; R.keyIn = {};
                for (const t of G.order) if (controls(R.givers[t])) {     // team chat is locked so the other team can't read it
                    const k = newKey(); R.tk[t] = k;
                    seal(pubOf(R.guessers[t]), { k }).then(box => sendAs(R.givers[t], 'tkey', { gid: G.gid, r: R.r, team: t, box })).catch(e => console.warn('[ClueDuo] tkey', e));
                }
                G.order.forEach(t => { const T = R.teams[t]; T.stage = 'word'; T.deadline = now() + WORD_SECS * 1000; });
                renderGame(); if (amGiver()) { drawShape(R.answer, R.kind); focusInput(); }
                break;
            }
            case 'tkey': {
                if (!R || R.r !== p.r || from !== R.givers[p.team] || !controls(R.guessers[p.team]) || (R.tk && R.tk[p.team])) return;
                try { const o = await open(pubOf(R.givers[p.team]), p.box); R.tk = R.tk || {}; R.tk[p.team] = o.k; await readTeam(p.team); } catch (e) { console.warn('[ClueDuo] team key', e); }
                break;
            }
            case 'tkeyReveal': {     // after the round, each team's key is shared so everyone can check the clues
                if (!R || R.r !== p.r || from !== R.givers[p.team] || !p.k) return;
                R.tk = R.tk || {}; if (!R.tk[p.team]) R.tk[p.team] = p.k;
                if (R.tk[p.team] !== p.k) return;
                await readTeam(p.team); R.keyIn = R.keyIn || {}; R.keyIn[p.team] = true; hostVerdict();
                break;
            }
            case 'word': {
                const T = R && R.r === p.r && R.teams[p.team]; if (!T || T.stage !== 'word' || p.i !== T.words.length || from !== R.givers[p.team]) return;
                T.words.push({ box: p.box, hidden: true, w: '', pass: false }); T.stage = 'guess'; T.deadline = now() + GUESS_SECS * 1000;
                talk(from);
                if (teamOf(ME) === p.team) { SND.word(); if (amGuesser()) focusInput(); }
                renderGame(); readTeam(p.team); break;
            }
            case 'guess': {
                const T = R && R.r === p.r && R.teams[p.team]; if (!T || T.stage !== 'guess' || p.i !== T.guesses.length || from !== R.guessers[p.team]) return;
                T.guesses.push(''); T.gbox = T.gbox || []; T.gbox[p.i] = p.box; T.stage = 'check';
                talk(from);
                renderGame(); await readTeam(p.team);
                if (controls(R.givers[p.team]) && R.r === p.r) { const ok = isRight(T.guesses[p.i], R.answer, R.kind); sendAs(R.givers[p.team], 'res', { gid: G.gid, r: R.r, team: p.team, i: p.i, ok }); }
                break;
            }
            case 'res': {
                const T = R && R.r === p.r && R.teams[p.team]; if (!T || T.stage === 'done') return;
                if (p.fail) { if (from !== Room.hostId) return; T.stage = 'done'; T.failed = true; if (p.beaten) T.beaten = true; else T.timedOut = true; }
                else { if (from !== R.givers[p.team] || p.i !== T.guesses.length - 1 || T.stage !== 'check') return;
                    T.oks[p.i] = !!p.ok;
                    if (p.ok) { T.stage = 'done'; T.solved = true; }
                    else if (T.words.length >= MAX_WORDS) { T.stage = 'done'; T.failed = true; }
                    else { T.stage = 'word'; T.deadline = now() + WORD_SECS * 1000; } }
                if (teamOf(ME) === p.team) { if (T.solved) SND.right(); else SND.wrong(); if (amGiver() && T.stage === 'word') focusInput(); }
                if (allDone()) R.doneAt = now();
                renderGame(); maybeReveal(); shareKeys(); break;
            }
            case 'giveup': {   // allowed once another team has already solved it
                const T = R && R.r === p.r && R.teams[p.team];
                if (!T || T.stage === 'done' || !G.teams[p.team].includes(from) || !others(p.team).some(t => R.teams[t].stage === 'done' && R.teams[t].solved)) return;
                T.stage = 'done'; T.failed = true; T.gaveUp = true;
                if (allDone()) R.doneAt = now();
                renderGame(); maybeReveal(); shareKeys(); break;
            }
            case 'needReveal': maybeReveal(true); shareKeys(true); break;
            case 'reveal': {
                if (!R || R.r !== p.r || R.revealed || from !== R.picker) return;
                const h = await sha(`${G.gid}|${R.r}|${p.answer}|${p.salt}`);
                if (h !== R.hash) { if (Room.isHost) send('abort', { gid: G.gid, why: 'The secret place didn\'t match what was locked in, so the game was stopped.' }); return; }
                R.answer = p.answer; R.revealed = true; R.revealAt = now(); hostVerdict(); break;
            }
            case 'verdict': {
                if (from !== Room.hostId || !R || R.r !== p.r) return;
                R.verdict = p; G.score = p.score; G.used.push(p.answer);
                if (p.winner !== 'tie') G.log.push({ r: p.r, answer: p.answer, winner: p.winner, how: `${p.teams[p.winner].n} word${p.teams[p.winner].n === 1 ? '' : 's'}` });
                renderVerdict(p); statRound(p);
                if (Room.isHost) G.order.forEach(t => { const T = p.teams[t]; if (T && !isBot(R.givers[t]) && !(T.flags || []).length) Memory.record(R.kind, p.answer, (T.words || []).filter(Boolean), !!T.solved); });
                if (Room.isHost) { if (p.winner === 'tie') setTimeout(() => hostTB(p.r, 1, false, p.tied), 5000); else hostAfterRound(true); }
                break;
            }
            case 'tb': {
                if (from !== Room.hostId) return;
                if (TB && TB.r === p.r && TB.k === p.k) return;
                G.usedQ.push(p.qid);
                TB = { r: p.r, k: p.k, qid: p.qid, sudden: p.sudden, tied: (p.tied || G.order).filter(t => G.order.includes(t)), deadline: now() + TB_SECS * 1000, commits: {}, reveals: {}, mine: null, ended: false, bot: {} };
                renderTB();
                if (Room.isHost) G.roster.filter(isBot).forEach(id => setTimeout(() => Bot.trivia(id, TB, p), 2500 + Math.random() * 9000));
                break;
            }
            case 'tbc': if (TB && TB.r === p.r && TB.k === p.k && !TB.ended && G.roster.includes(from)) TB.commits[from] = p.hash; break;
            case 'tbend': {
                if (!TB || TB.r !== p.r || TB.k !== p.k || from !== Room.hostId) return;
                TB.ended = true; $('tbIn').disabled = true; $('tbBtn').disabled = true; $('tbT').textContent = '✓';
                if (TB.mine) send('tbr', { gid: G.gid, r: TB.r, k: TB.k, ans: TB.mine.ans, salt: TB.mine.salt });
                if (Room.isHost) Object.entries(TB.bot).forEach(([id, b]) => sendAs(id, 'tbr', { gid: G.gid, r: TB.r, k: TB.k, ans: b.ans, salt: b.salt }));
                $('tbMsg').textContent = '⏳ Revealing answers…'; $('tbMsg').className = 'msg';
                if (Room.isHost) setTimeout(hostTBScore, 2500);
                break;
            }
            case 'tbr': {
                if (!TB || TB.r !== p.r || TB.k !== p.k) return;
                const c = TB.commits[from]; const ok = !!c && c === await sha(`${G.gid}|tb${TB.r}.${TB.k}|${from}|${p.ans}|${p.salt}`);
                TB.reveals[from] = { ans: String(p.ans || '').slice(0, 40), ok };
                if (Room.isHost && G.roster.every(id => TB.reveals[id] || !TB.commits[id])) hostTBScore();
                break;
            }
            case 'tbv': {
                if (from !== Room.hostId || !TB) return;
                G.score = p.score; renderTBResult(p); statTB(p);
                if (p.winner !== 'tie') { if (!p.sudden) G.log.push({ r: p.r, answer: R && R.verdict ? R.verdict.answer : '?', winner: p.winner, how: 'tiebreak' }); else G.log.push({ r: 'SD', answer: '—', winner: p.winner, how: 'sudden-death trivia' }); }
                if (Room.isHost) {
                    if (p.winner === 'tie' && p.k < 3) setTimeout(() => hostTB(p.r, p.k + 1, p.sudden, p.tied), 6000);
                    else if (p.sudden) setTimeout(() => send('final', { gid: G.gid, score: G.score, log: G.log }), 6000);
                    else { if (p.winner === 'tie') G.log.push({ r: p.r, answer: R && R.verdict ? R.verdict.answer : '?', winner: 'draw', how: 'still tied after 3 questions' }); hostAfterRound(true); }
                }
                break;
            }
            case 'final': { if (from !== Room.hostId) return; G.over = true; G.score = p.score; G.log = p.log || G.log; Room.finished = true; clearTimeout(Room.autoT); Room.autoT = 0; renderFinal(); Room.track(); if (Room.lobbyCh) { try { Room.lobbyCh.untrack(); } catch (e) {} } Music.mode('menu'); break; }
            case 'abort': { if (from !== Room.hostId) return; G = null; R = null; TB = null; Room.note = '⚠️ ' + (p.why || 'The game was stopped.'); Room.track(); show('lobby'); Room.render(); break; }
            case 'lobby': { if (from !== Room.hostId) return; Room.finished = false; G = null; R = null; TB = null; Room.note = ''; Room.track(); show('lobby'); Room.render(); break; }
        }
    }

    // the first team's clue giver picks the secret and locks it in
    async function pickSecret() {
        const deck = (R.kind === 'us' ? STATES : COUNTRIES).filter(x => !G.used.includes(x));
        const answer = deck[rand(deck.length)], s = salt(), r = R.r;
        R.answer = answer; R.salt = s;
        const hash = await sha(`${G.gid}|${r}|${answer}|${s}`);
        const boxes = {}, mine = teamOf(R.picker), need = G.order.filter(t => t !== mine);
        for (let i = 0; i < 20 && need.some(t => !boxes[t]); i++) {
            for (const t of need) if (!boxes[t]) { const pub = pubOf(R.givers[t]); if (pub) { try { boxes[t] = await seal(pub, { answer }); } catch (e) {} } }
            if (need.some(t => !boxes[t])) await new Promise(r => setTimeout(r, 300));
        }
        if (!R || R.r !== r) return;
        R.commitMsg = { gid: G.gid, r, hash, boxes };
        sendAs(R.picker, 'commit', R.commitMsg);
    }
    function maybeReveal(force) {
        if (!R || !controls(R.picker) || !R.answer || R.revealSent && !force) return;
        if (!allDone()) return;
        R.revealSent = true; sendAs(R.picker, 'reveal', { gid: G.gid, r: R.r, answer: R.answer, salt: R.salt });
    }
    function shareKeys(force) {   // round over: unlock our team's clues for everyone
        if (!R || (R.keysShared && !force) || !allDone()) return;
        R.keysShared = true;
        G.order.forEach(t => { if (controls(R.givers[t]) && R.tk && R.tk[t]) sendAs(R.givers[t], 'tkeyReveal', { gid: G.gid, r: R.r, team: t, k: R.tk[t] }); });
    }
    // read the clues/guesses of a team whose key we have
    async function readTeam(team) {
        if (!R || !R.tk || !R.tk[team]) return;
        const T = R.teams[team], k = R.tk[team]; let changed = false;
        for (const e of T.words) if (e.hidden && e.box) { try { const o = await unlock(k, e.box); e.pass = !!o.pass; e.w = o.pass ? '' : plainCase(String(o.w || '').slice(0, 30)); e.hidden = false; changed = true; } catch (err) { e.bad = true; } }
        for (let i = 0; i < T.guesses.length; i++) { const b = T.gbox && T.gbox[i]; if (b && !b.done) { try { const o = await unlock(k, b); T.guesses[i] = String(o.g || '').slice(0, 40); b.done = true; changed = true; } catch (err) { b.bad = true; } } }
        if (changed) renderGame();
    }

    setInterval(() => { if (Room.code && $('lobby').classList.contains('active')) { if (Room.quick) Room.quickTick(); Room.render(); } }, 1000);

    // ======================================================================
    // BOTS: what they know comes from the site's clue banks (DUO_DATA.know)
    // ======================================================================
    const Bot = (function () {
        const KNOW = {}, DF = {};
        Object.entries(D.know).forEach(([p, s]) => { const m = new Map(); s.split(' ').forEach(e => { const i = e.lastIndexOf(':'); if (i > 0) m.set(e.slice(0, i), +e.slice(i + 1) / 2); }); KNOW[p] = m; m.forEach((w, k) => { DF[k] = (DF[k] || 0) + 1; }); });
        const N = Object.keys(KNOW).length, idf = k => Math.log((N + 1) / ((DF[k] || 0) + 0.5));
        const GIVE = {}; Object.entries(D.give).forEach(([p, str]) => { GIVE[p] = str.split(' ').filter(Boolean).map((w, i) => ({ w: w.replace(/^[~*]/, ''), k: norm(w.replace(/^[~*]/, '')), tier: w[0] === '~' ? 2 : w[0] === '*' ? 0 : 1, rank: i })); });
        // every bot knows only part of the clue bank (Hard bots know more), so bot teammates don't read each other's minds
        const h01 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
        let mind = null;   // which bot is thinking right now
        const knows = (place, k, wt) => !mind || h01(mind.id + '|' + place + '|' + k) < Math.min(0.97, 0.05 + mind.skill * 0.45 + (0.22 + 0.32 * mind.skill) * Math.max(0, Math.min(1, (wt - 3) / 3.5)));   // Easy bots know less, even of the famous stuff   // famous facts are known more often
        const think = (id, fn) => { const prev = mind; mind = { id, skill: (G && G.bots[id]) || 0.75 }; try { return fn(); } finally { mind = prev; } };
        const deck = kind => kind === 'us' ? STATES : COUNTRIES;
        const KK = (place, kind) => (kind === 'world' && place === 'Georgia') ? 'Georgia (country)' : place;   // the state and the country share a name
        // plural and singular count as the same word ("forests" = "forest")
        const stem = w => w.length > 4 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 4 && /(ches|shes|sses|xes|oes)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
        // what an ordinary person thinks of first for common clue words (clue-duo-common.js), best match first
        const COMMON = { us: new Map(), world: new Map() };
        Object.entries(window.DUO_COMMON || {}).forEach(([kind, txt]) => txt.split('\n').forEach(line => {
            const i = line.indexOf(':'); if (i < 0) return;
            const places = line.slice(i + 1).split(',').map(x => x.trim()).filter(Boolean), m = new Map();
            places.forEach((pl, r) => { if (!m.has(pl)) m.set(pl, Math.max(0.3, 1 - r * 0.1)); });
            line.slice(0, i).split(',').map(x => stem(norm(x))).filter(Boolean).forEach(k => { if (!COMMON[kind].has(k)) COMMON[kind].set(k, m); });
        }));
        // what people think of first for each place ("tacos" for Mexico), from the same table: good opening clues
        const COMMON_FOR = { us: {}, world: {} };
        Object.keys(COMMON).forEach(kind => COMMON[kind].forEach((m, k) => m.forEach((v, pl) => { if (v >= 0.9) (COMMON_FOR[kind][pl] = COMMON_FOR[kind][pl] || []).push(k); })));
        function common(word, kind) {
            const w = stem(norm(word)); if (!w) return null;
            if (COMMON[kind].has(w)) return COMMON[kind].get(w);
            if (w.length >= 5) for (const [k, m] of COMMON[kind]) if (k.length >= 5 && Math.abs(k.length - w.length) <= 1 && lev(k, w) <= 1) return m;   // "Forrest" → forest
            return null;
        }
        function fit(word, place0, kind) {   // how strongly one clue word points to a place
            const place = KK(place0, kind), m = KNOW[place]; if (!m) return 0;
            const w = norm(word); if (!w) return 0;
            const c = common(word, kind);
            if (c) {   // everyday meaning first; the big clue bank only adds a little ("forest" is not Arizona)
                const r = c.get(place0) || c.get(place) || 0;
                const known = r && (r >= 0.8 || !mind || h01(mind.id + '|c|' + place + '|' + w) < 0.45 + 0.55 * mind.skill);
                return (known ? r * 40 : 0) + 0.08 * bankFit(w, place, m, word, kind);
            }
            return Math.max(bankFit(w, place, m, word, kind), stem(w) !== w ? bankFit(stem(w), place, m, word, kind) : 0);
        }
        function bankFit(w, place, m, word, kind) {
            if (m.has(w)) return knows(place, w, m.get(w)) ? m.get(w) * idf(w) : 0;
            let best = 0;
            if (w.length >= 4) m.forEach((wt, k) => { if (k.length < 4 || !knows(place, k, wt)) return; let s = 0;
                const ratio = Math.min(k.length, w.length) / Math.max(k.length, w.length);
                if ((k.startsWith(w) || w.startsWith(k)) && ratio >= 0.7) s = 0.75; else if (w.length >= 6 && k.length >= 6 && k.slice(0, 5) === w.slice(0, 5)) s = 0.6; else if (w.length >= 6 && Math.abs(k.length - w.length) <= 1 && lev(k, w) <= 1) s = 0.6;
                if (s) best = Math.max(best, s * wt * idf(k)); });
            const pl = A.match(word, kind === 'us' ? 'states' : 'countries') || A.match(word, kind === 'us' ? 'countries' : 'states');   // a neighbor's name
            if (pl && D.adj[place] && D.adj[place].includes(pl)) best = Math.max(best, 2 * idf(norm(pl)));
            return best;
        }
        // words that name a region or group ("Asia", "island", "euro", "Midwest") rule out every place outside it
        const G_ = D.groups, U = (...ids) => new Set(ids.flatMap(i => G_[i] || []));
        // some lists also count overseas territories (French Guiana, Ceuta…); a region word means the country itself is there
        const OUTSIDERS = ['France', 'Spain', 'United Kingdom', 'United States', 'Netherlands', 'Portugal', 'Denmark', 'Norway', 'Chile'];
        const R_ = (...ids) => { const st = U(...ids); OUTSIDERS.forEach(o => st.delete(o)); return st; };
        const SOUTH = new Set(['Delaware', 'Maryland', 'Virginia', 'West Virginia', 'Kentucky', 'Tennessee', 'North Carolina', 'South Carolina', 'Georgia', 'Florida', 'Alabama', 'Mississippi', 'Arkansas', 'Louisiana', 'Oklahoma', 'Texas']);
        const WEST = new Set(['Washington', 'Oregon', 'California', 'Nevada', 'Idaho', 'Montana', 'Wyoming', 'Utah', 'Colorado', 'Arizona', 'New Mexico', 'Alaska', 'Hawaii']);
        const COAST = new Set([...U('atlantic', 'pacific', 'gulf'), 'Alaska', 'Hawaii']);
        const CATS = {
            world: [[/^(asia|asian|orient|oriental)$/, (st => { st.delete('Egypt'); return st; })(R_('asia')), 'Asia'], [/^(europe|european)$/, U('europe'), 'Europe'], [/^(africa|african)$/, R_('africa'), 'Africa'], [/^(caribbean|antilles)$/, R_('caribbean'), 'Caribbean'],
                [/^(mideast|arab|arabia|arabian|persian)$/, R_('mideast', 'arabia'), 'Mideast'], [/^(arabic)$/, U('arabic'), 'Arabic'], [/^(southeast|indochina)$/, R_('seasia'), 'Southeast'], [/^(oceania|pacific|polynesia|polynesian|melanesia)$/, R_('oceania'), 'Oceania'],
                [/^(nordic|scandinavia|scandinavian|viking|vikings|fjord|fjords)$/, U('nordic'), 'Nordic'], [/^(island|islands|isle|archipelago|insular)$/, U('island'), 'island'], [/^(landlocked)$/, U('landlocked'), 'landlocked'],
                [/^(euro|euros|eurozone)$/, U('euro'), 'euro'], [/^(spanish|hispanic|espanol)$/, U('spanish'), 'Spanish'], [/^(french|francophone)$/, U('french'), 'French'], [/^(portuguese|lusophone)$/, U('portuguese'), 'Portuguese'], [/^(equator|equatorial)$/, U('equator'), 'equator'],
                [/^(stan)$/, U('stan'), null], [/^(soviet|ussr)$/, U('soviet'), 'Soviet'], [/^(mediterranean)$/, U('med'), 'Mediterranean'], [/^(baltic|baltics)$/, U('baltic', 'balticStates'), 'Baltic'], [/^(alps|alpine)$/, U('alps'), 'Alps'], [/^(himalaya|himalayas|himalayan|everest)$/, U('himalaya'), 'Himalayas'],
                [/^(sahara|saharan)$/, U('sahara'), 'Sahara'], [/^(nile)$/, U('nile'), 'Nile'], [/^(andes|andean)$/, U('andes'), 'Andes'], [/^(amazon|amazonian|rainforest)$/, U('amazon'), 'Amazon'], [/^(latin|latino|latinamerica|southamerica|southamerican)$/, R_('sa', 'camerica', 'spanish'), 'Latin'],
                [/^(eu)$/, U('eu'), 'EU'], [/^(nato)$/, U('nato'), 'NATO'], [/^(balkans|balkan)$/, U('balkan'), null], [/^(dollar|dollars)$/, U('dollar'), 'dollar'], [/^(monarchy|kingdom|king|queen)$/, null]],
            us: [[/^(midwest|midwestern|heartland)$/, U('midwest'), 'Midwest'], [/^(england|yankee)$/, U('newEngland'), 'Yankee'], [/^(pacific)$/, U('pacific'), 'Pacific'], [/^(gulf)$/, U('gulf'), 'Gulf'], [/^(atlantic|eastcoast|seaboard)$/, U('atlantic'), 'Atlantic'],
                [/^(lakes)$/, U('greatLakes'), 'Lakes'], [/^(rockies|rocky)$/, U('rockies'), 'Rockies'], [/^(plains|prairie|prairies)$/, U('plains'), 'Plains'], [/^(northwest)$/, U('pnw'), 'Northwest'], [/^(colony|colonies|colonial|thirteen)$/, U('colonies'), 'colonies'],
                [/^(appalachia|appalachian|appalachians)$/, U('appalachian'), 'Appalachia'], [/^(canada|canadian)$/, U('canadaBorder'), 'Canada'], [/^(mexico|mexican)$/, U('mexicoBorder'), 'Mexico'], [/^(south|southern|dixie|confederate|confederacy)$/, SOUTH, 'Southern'],
                [/^(west|western|frontier)$/, WEST, 'West'], [/^(desert|deserts|cactus)$/, new Set(['Arizona', 'Nevada', 'New Mexico', 'Utah', 'California']), 'desert'], [/^(coast|coastal|beach|beaches|ocean|surf|surfing)$/, COAST, 'coast'],
                [/^(island|islands|volcano|volcanoes|tropical|luau)$/, new Set(['Hawaii']), 'island'], [/^(arctic|tundra|glacier|glaciers|eskimo|igloo)$/, new Set(['Alaska']), 'Arctic']]
        };
        function groupOf(word, kind) { const w = norm(word); for (const [re, set] of CATS[kind]) if (set && re.test(w)) return set; return null; }
        // the places that come to mind first (a guesser with little to go on picks these)
        const TOP = ['China', 'Japan', 'India', 'Russia', 'France', 'Germany', 'Italy', 'Spain', 'United Kingdom', 'Mexico', 'Brazil', 'Canada', 'Australia', 'United States', 'Egypt', 'South Africa', 'Argentina', 'Greece', 'Turkey', 'South Korea',
            'Ireland', 'Netherlands', 'Sweden', 'Norway', 'Switzerland', 'Thailand', 'Vietnam', 'Israel', 'Saudi Arabia', 'Kenya', 'Nigeria', 'Peru', 'Chile', 'Colombia', 'Cuba', 'Jamaica', 'Portugal', 'Poland', 'Ukraine', 'Iran', 'Pakistan', 'Indonesia', 'Philippines', 'New Zealand',
            'California', 'Texas', 'Florida', 'New York', 'Hawaii', 'Alaska', 'Washington', 'Nevada', 'Arizona', 'Colorado', 'Illinois', 'Massachusetts', 'Georgia', 'Louisiana', 'Tennessee', 'Michigan', 'Ohio', 'Pennsylvania', 'Virginia', 'Oregon', 'Utah', 'New Jersey', 'North Carolina', 'Kentucky', 'Maine', 'Wisconsin', 'Minnesota'];
        const prior = p => { const i = TOP.indexOf(p); return i < 0 ? 0 : 1.2 * (1 - (i % 44) / 50); };
        const exact = (word, place, kind) => { const k = KK(place, kind), m = KNOW[k], w = norm(word); return m && m.has(w) && knows(k, w, m.get(w)) ? m.get(w) * idf(w) : 0; };
        // what this bot "remembers" from reading about the clues (Hard bots know more trivia than Easy ones)
        function webOne(w, kind, place) {
            if (!mind) return 0;
            const r = Web.get(w, kind);
            return r && r[place] && h01(mind.id + '|web|' + norm(w)) < 0.3 + 0.62 * mind.skill ? r[place] : 0;
        }
        function webJoint(words, kind, place) {
            if (!mind) return 0;
            const r = Web.get(words.join(' '), kind);
            return r && r[place] && h01(mind.id + '|webj|' + words.length) < 0.35 + 0.6 * mind.skill ? r[place] : 0;
        }
        // What a person knows about the rules: the clue giver can't say the answer's name, nickname, nationality,
        // other-language name or one of its banned cities. So if the clue is "USA", the answer is NOT the United States
        // (it's probably a neighbor). Any place the clue would be illegal for is ruled out.
        const illegalCache = new Map();
        const ruledOutBy = (w, p, kind) => { const k = kind + '|' + norm(w) + '|' + p; if (!illegalCache.has(k)) illegalCache.set(k, !!clueProblem(w, p, kind, [])); return illegalCache.get(k); };
        // a clue that names a place points at its neighbors ("USA" → Mexico, Canada)
        const CITY_OF = {}; Object.entries(D.taboo || {}).forEach(([place, str]) => str.split('|').forEach(c => { const k = norm(c); if (k.length >= 4 && !CITY_OF[k]) CITY_OF[k] = place.replace(' (country)', ''); }));
        function namedPlace(w, kind) {
            const n = norm(w), dem = kind === 'us' ? STATE_DEMONYMS : DEMONYMS;
            for (const [place, d] of Object.entries(dem)) if (d.split('|').some(x => norm(x) === n)) return place;
            if (CITY_OF[n]) return CITY_OF[n];                              // "Cancun" names Mexico, "Rome" names Italy
            return A.match(w, kind === 'us' ? 'states' : 'countries') || A.match(w, kind === 'us' ? 'countries' : 'states');
        }
        // remembered from real games (see Memory): how often people who heard this word were thinking of each place
        function memOne(w, kind, place) { const r = Memory.get(w, kind); return r && r[place] ? r[place] : 0; }
        // bots have personalities: bold ones answer fast and take chances, careful ones think longer, wild ones blurt
        const persona = id => { const h = h01('persona|' + ((G && G.names && G.names[id]) || id)); return h < 0.4 ? { name: 'bold', pace: 0.6, slip: 1.3 } : h < 0.8 ? { name: 'careful', pace: 1.4, slip: 0.55 } : { name: 'wild', pace: 0.9, slip: 1.8 }; };

        // How a person combines clues: each clue gives every place a 0–1 "fits" score, and the scores are combined
        // with diminishing returns, so a place that fits every clue (forest + syrup + Nascar = New Hampshire)
        // beats a place that fits just one of them very strongly.
        const LOGF = Math.log(1.08 / 0.08);
        const curve = q => 10 * (Math.log(0.08 + Math.max(0, Math.min(1, q))) - Math.log(0.08)) / LOGF;
        function ranking(words, kind, exclude) {
            const sets = words.map(w => groupOf(w, kind)).filter(Boolean);
            let places = deck(kind).filter(p => !exclude.includes(p));
            const legal = places.filter(p => !words.some(w => ruledOutBy(w, p, kind)));
            if (legal.length) places = legal;
            const total = new Map(places.map(p => [p, 0]));
            words.forEach(w => {
                if (groupOf(w, kind) && !common(w, kind)) { places.forEach(p => total.set(p, total.get(p) + Math.min(2, exact(w, p, kind)))); return; }   // "Asia": only filters (below)
                const named = namedPlace(w, kind);
                const f = places.map(p => fit(w, p, kind) + (named && named !== p && ((D.adj[KK(p, kind)] || []).includes(named) || (D.adj[named] || []).includes(p)) ? 30 : 0));
                const web = places.map(p => webOne(w, kind, p)), mem = places.map(p => memOne(w, kind, p));
                const W = Math.max(10, 0.9 * Math.max(...f));
                const g = f.map((v, i) => v + web[i] * W + mem[i] * W * 1.2), top = Math.max(...g);
                if (top <= 0) return;                                   // a clue that points nowhere tells you nothing
                const scale = Math.max(top, 8);                         // a faint hint stays faint
                places.forEach((p, i) => total.set(p, total.get(p) + curve(g[i] / scale)));
            });
            if (words.length >= 2) {   // reading about all the clues together
                places.forEach(p => total.set(p, total.get(p) + 6 * webJoint(words, kind, p)));
            }
            return places.map(p => {
                let s = total.get(p) + prior(KK(p, kind)) * (total.get(p) > 5 ? 0.15 : 1) + Math.random() * 0.01;   // fame only breaks ties when the clues say little
                if (sets.length) s = sets.every(st => st.has(p) || st.has(KK(p, kind))) ? s + 1.5 * sets.length : s * 0.03;   // "Asia" means it's in Asia: nothing else is worth guessing
                return { p, s };
            }).sort((a, b) => b.s - a.s);
        }
        // a human guesser: goes with the best fit, sometimes picks a close runner-up ("intelligent mistakes"), never a random far-off place
        function guess(words, kind, tried, skill) {
            const r = ranking(words, kind, tried);
            if (!r.length) return { p: '', conf: 0 };
            const top = r[0], near = r.slice(1, 4).filter(x => x.s >= top.s * (skill < 0.5 ? 0.35 : 0.6));
            const conf = Math.max(0, Math.min(1, (top.s - (r[1] ? r[1].s : 0)) / Math.max(1, top.s)));
            if (top.s < 0.4) return { p: r[rand(Math.min(r.length, 5))].p, conf: 0 };      // little to go on: a well-known place
            // unsure + less skilled = more likely to slip; under pressure (many clues already, wrong guesses piling up) people slip more
            const pressure = Math.min(0.15, Math.max(0, words.length - 3) * 0.03 + tried.length * 0.02);
            const slip = ((skill < 0.5 ? 0.3 : skill < 0.8 ? 0.12 : 0.03) + (1 - conf) * 0.2 + pressure) * (mind ? persona(mind.id).slip : 1);
            if (near.length && Math.random() < slip) return { p: near[rand(near.length)].p, conf };
            return { p: top.p, conf };
        }
        function clue(answer, kind, used, tried, skill) {
            const key = KK(answer, kind), m = KNOW[key] || new Map();
            const pool = (GIVE[key] || []).filter(c => knows(key, c.k, m.get(c.k) || 2));
            CATS[kind].forEach(([re, set, label]) => { if (label && set && (set.has(answer) || set.has(key))) pool.push({ w: label, k: norm(label), tier: 1.5 }); });   // "Asia", "landlocked", "Andes"…
            (D.adj[key] || []).filter(n => !/\s/.test(n)).forEach(n => pool.push({ w: n, k: norm(n), tier: 1.2 }));                          // a neighbor
            Memory.wordsFor(answer, kind).forEach(([w, n]) => pool.push({ w, k: norm(w), tier: n >= 2 ? 0 : 1, learned: n }));                // clues real players used to win this place
            (COMMON_FOR[kind][answer] || []).forEach(k => pool.push({ w: k.charAt(0).toUpperCase() + k.slice(1), k, tier: 0, learned: 3 }));     // what everybody thinks of first
            const seen = new Set(), cands = pool.filter(c => { if (seen.has(c.k) || /^\d+$/.test(c.k)) return false; seen.add(c.k); return !used.some(u => norm(u) === c.k) && !clueProblem(c.w, answer, kind, used); });
            if (!cands.length) return null;
            // pick the word that makes the answer stand out most (as this bot sees it), preferring clean one-word names
            const scored = cands.map(c => { const r = ranking(used.concat(c.w), kind, tried); const me = r.find(x => x.p === answer), top = r.find(x => x.p !== answer);
                // will my teammate know this? famous facts are a safer bet than obscure ones (theory of mind)
                const fam = c.learned ? Math.min(1, 0.5 + c.learned * 0.15) : Math.max(0.15, Math.min(1, ((m.get(c.k) || 3) - 3) / 3.5)), kn = CATS[kind].some(([re]) => re.test(c.k)) || (D.adj[key] || []).some(n => norm(n) === c.k) ? 1 : 0.35 + 0.65 * fam;
                // people use everyday words: an obscure one ("Itza") is a worse clue than a common one ("Tacos"), unless players have used it
                const rk = Spell.rank(c.k), natural = c.learned ? 1 : rk < 8000 ? 1 : rk < 20000 ? 0.85 : rk < 40000 ? 0.7 : 0.5;
                return { w: c.w, m: (((me ? me.s : 0) - (top ? top.s : 0)) * (c.tier === 2 ? 0.6 : c.tier === 0 ? 1.25 : 1) + (r[0] && r[0].p === answer ? 0.5 : 0)) * kn * natural }; }).sort((a, b) => b.m - a.m);
            let pool2 = scored;
            if (!used.length) { const famous = scored.filter(c => (cands.find(x => x.w === c.w) || {}).tier === 0 && c.m > 0); if (famous.length) pool2 = famous; }   // people open with the most famous thing
            if (skill < 0.5 && Math.random() < 0.4) { const broad = cands.filter(c => c.tier === 1.5 && !used.some(u => norm(u) === c.k)); if (broad.length) return broad[rand(broad.length)].w; }   // beginners often start broad ("Asia")
            const width = skill < 0.5 ? 8 : skill < 0.8 ? 4 : 2;                             // Easy bots often settle for a weaker clue
            const pick = Math.random() < skill ? pool2[0] : pool2[rand(Math.min(width, pool2.length))];
            return pick.w;
        }
        function drive(tm) {
            const T = R.teams[tm], giver = R.givers[tm], guesser = R.guessers[tm];
            if (!R.tk || !R.tk[tm] || T.words.some(x => x.hidden)) return;
            const act = (key, delay, fn) => { const k = tm + key; if (!R.sched[k]) R.sched[k] = now() + delay; else if (R.sched[k] > 0 && now() >= R.sched[k]) { R.sched[k] = -1; fn(); } };
            if (T.stage === 'word' && isBot(giver) && R.answer) Memory.loadAnswer(R.answer, R.kind);
            if (T.stage === 'word' && isBot(giver) && R.answer) act(':w' + T.words.length, ((T.words.length ? 4000 : 2500) + Math.random() * 4500) * persona(giver).pace, () => {
                if (T.stage !== 'word') return;
                const w = think(giver, () => clue(R.answer, R.kind, T.words.filter(x => !x.pass).map(x => x.w), T.guesses.filter(Boolean).map(g => A.match(g, poolOf(R.kind))).filter(Boolean), G.bots[giver] || 0.75));
                const i = T.words.length, r = R.r; lock(R.tk[tm], w ? { w: plainCase(w) } : { pass: true }).then(box => sendAs(giver, 'word', { gid: G.gid, r, team: tm, i, box }));
            });
            if (T.stage === 'guess' && isBot(guesser)) {
                // decide now, answer after a human-like pause: quick when sure, slower when unsure
                const key = tm + ':gd' + T.guesses.length;
                const words = T.words.filter(x => !x.pass).map(x => x.w);
                // first "think about" the clues: look them up (each clue and all of them together), for up to 4 seconds
                if (!R.sched[key]) { R.sched[key] = { look: now() }; const qs = words.slice(); if (words.length >= 2) qs.push(words.join(' ')); qs.forEach(q => Web.lookup(q, R.kind)); words.forEach(w => Memory.lookup(w, R.kind)); }
                const L = R.sched[key];
                if (L.look) {
                    const ready = words.every(w => Web.get(w, R.kind) && Memory.get(w, R.kind)) && (words.length < 2 || Web.get(words.join(' '), R.kind));
                    if (!ready && now() - L.look < 4000) return;
                    const tried = T.guesses.map(g => A.match(g, poolOf(R.kind))).filter(Boolean);
                    const d0 = think(guesser, () => guess(words, R.kind, tried, G.bots[guesser] || 0.75));
                    R.sched[key] = { g: d0.p, at: now() + (600 + (1 - d0.conf) * 5000 + Math.random() * 2000) * persona(guesser).pace };
                }
                const d = R.sched[key];
                if (d.at && now() >= d.at) { d.at = 0; const i = T.guesses.length, r = R.r; lock(R.tk[tm], { g: d.g }).then(box => sendAs(guesser, 'guess', { gid: G.gid, r, team: tm, i, box })); }
            }
        }
        async function trivia(id, tb, p) {
            if (!TB || TB !== tb || TB.ended) return;
            const q = D.trivia.find(x => x.id === p.qid), rare = q.all.filter(x => !q.common.includes(x)), skill = G.bots[id] || 0.75;
            const ans = (Math.random() < 0.35 + skill * 0.4 && rare.length) ? rare[rand(rare.length)] : q.common[rand(q.common.length)];
            const s = salt(); TB.bot[id] = { ans, salt: s };
            sendAs(id, 'tbc', { gid: G.gid, r: TB.r, k: TB.k, hash: await sha(`${G.gid}|tb${TB.r}.${TB.k}|${id}|${ans}|${s}`) });
        }
        return { drive, trivia, guess, clue, ranking, think, groupOf };
    })();

    // ---------- my actions ----------
    const myTeam = () => teamOf(ME);
    const amGiver = () => R && R.givers[myTeam()] === ME;
    const amGuesser = () => R && R.guessers[myTeam()] === ME;
    function focusInput() { setTimeout(() => { const i = $('playIn'); if (!i.disabled) i.focus(); }, 50); }
    function playMsg(t, cls) { $('playMsg').innerHTML = t; $('playMsg').className = 'msg ' + (cls || ''); }
    function submitPlay() {
        if (!R) return;
        const T = R.teams[myTeam()]; let v = $('playIn').value.trim();
        if (amGiver() && T.stage === 'word') {
            if (!R.answer) return;
            if (!checkSpelling(v, Spell.word(v))) return;
            v = $('playIn').value.trim();
            const prob = clueProblem(v, R.answer, R.kind, T.words.filter(w => !w.pass).map(w => w.w));
            if (prob) { SND.bad(); playMsg(esc(prob), 'bad'); shake(); return; }
            $('playIn').value = ''; playMsg('');
            const i = T.words.length, r = R.r, tm = myTeam();
            lock(R.tk[tm], { w: plainCase(v) }).then(box => send('word', { gid: G.gid, r, team: tm, i, box }));
        } else if (amGuesser() && T.stage === 'guess') {
            if (!v) return;
            if (!A.match(v, poolOf(R.kind)) && !checkSpelling(v, Spell.place(v, R.kind))) return;
            v = $('playIn').value.trim();
            if (!A.match(v, poolOf(R.kind))) { SND.bad(); playMsg(`🤔 "${esc(v)}" isn't a ${R.kind === 'us' ? 'U.S. state' : 'country'} I know. Check the spelling.`, 'bad'); shake(); return; }
            if (!R.tk || !R.tk[myTeam()]) { playMsg('Connecting to your teammate… try again in a second.', 'bad'); return; }
            $('playIn').value = ''; playMsg('');
            const i = T.guesses.length, r = R.r, tm = myTeam();
            lock(R.tk[tm], { g: v }).then(box => send('guess', { gid: G.gid, r, team: tm, i, box }));
        }
    }
    // "Did you mean north?" — Enter again uses the suggestion; the other button keeps what you typed
    let spell = null;
    function checkSpelling(v, sug) {
        if (spell && spell.from === v) { if (spell.keep) { spell = null; return true; } $('playIn').value = spell.to; spell = null; return true; }   // second Enter
        if (!sug || norm(sug) === norm(v)) { spell = null; return true; }
        spell = { from: v, to: sug };
        SND.click();
        playMsg(`🤔 Did you mean <b>${esc(sug)}</b>? Press <b>Enter</b> again to use it · <button type="button" class="chip spell-keep">keep "${esc(v)}"</button>`, 'warn');
        return false;
    }
    $('playMsg').addEventListener('click', e => { if (e.target.closest('.spell-keep') && spell) { spell.keep = true; submitPlay(); } });
    $('playIn').addEventListener('input', () => { if (spell) { spell = null; if ($('playMsg').classList.contains('warn')) playMsg(''); } });
    function shake() { const i = $('playIn'); i.classList.remove('shake'); void i.offsetWidth; i.classList.add('shake'); }
    async function submitTB() {
        if (!TB || TB.ended || TB.mine) return;
        const v = $('tbIn').value.trim(); if (!v) return;
        const q = D.trivia.find(x => x.id === TB.qid), m = A.match(v, q.map === 'us' ? 'states' : 'countries');
        if (!m) { SND.bad(); $('tbMsg').textContent = `🤔 "${v}" isn't a ${q.map === 'us' ? 'state' : 'country'} I know. Check the spelling.`; $('tbMsg').className = 'msg bad'; return; }
        const s = salt(); TB.mine = { ans: v, salt: s };
        $('tbIn').disabled = true; $('tbBtn').disabled = true; $('tbMsg').textContent = `🔒 Locked in: ${m}. Waiting for the others…`; $('tbMsg').className = 'msg ok'; SND.click();
        send('tbc', { gid: G.gid, r: TB.r, k: TB.k, hash: await sha(`${G.gid}|tb${TB.r}.${TB.k}|${ME}|${v}|${s}`) });
    }

    // ---------- clock ----------
    let lastSec = -1;
    setInterval(() => {
        if (!G || G.over) return;
        const t = now();
        if (R && $('game').classList.contains('active')) {
            const mine = R.teams[myTeam()];
            // my own timeouts
            if (mine && mine.stage === 'word' && amGiver() && t > mine.deadline && mine.passFor !== mine.words.length) { mine.passFor = mine.words.length; const i = mine.words.length, r = R.r, tm = myTeam(); lock(R.tk[tm], { pass: true }).then(box => send('word', { gid: G.gid, r, team: tm, i, box })); }
            if (mine && mine.stage === 'guess' && amGuesser() && t > mine.deadline && mine.blankSent !== mine.guesses.length) { mine.blankSent = mine.guesses.length; const i = mine.guesses.length, r = R.r, tm = myTeam(); if (R.tk && R.tk[tm]) lock(R.tk[tm], { g: '' }).then(box => send('guess', { gid: G.gid, r, team: tm, i, box })); }
            paintTimer();
        }
        // the host's browser plays the bots
        if (Room.isHost && R && R.hash && !R.verdict) G.order.forEach(tm => Bot.drive(tm));
        // the host keeps things moving if someone's connection drops
        if (Room.isHost && R) {
            if (!R.hash && t - R.startedAt > 4000 && !R.roundResent) { R.roundResent = true; Room.ch && Room.ch.send({ type: 'broadcast', event: 'round', payload: { gid: G.gid, r: R.r, kind: R.kind, givers: R.givers, picker: R.picker, used: G.used, from: ME } }); }
            if (!R.hash && t - R.startedAt > 15000 && !R.aborted) { R.aborted = true; send('abort', { gid: G.gid, why: 'The clue giver lost connection.' }); }
            G.order.forEach(tm => { const T = R.teams[tm];   // a team that can't win any more keeps playing unless it chooses Skip round
                if (T.stage !== 'done' && T.stage !== 'wait' && t > T.deadline + 10000 && !T.forced) { T.forced = true; send('res', { gid: G.gid, r: R.r, team: tm, fail: true }); } });
            if (R.doneAt && !R.revealed && t - R.doneAt > 5000 && !R.askedReveal) { R.askedReveal = true; send('needReveal', { gid: G.gid, r: R.r }); }
            if (R.doneAt && !R.revealed && t - R.doneAt > 15000 && !R.aborted) { R.aborted = true; send('abort', { gid: G.gid, why: 'The secret place couldn\'t be revealed (a player lost connection).' }); }
        }
        if (TB && !TB.ended) {
            const left = Math.max(0, Math.ceil((TB.deadline - t) / 1000)); $('tbT').textContent = left; $('tbRing').style.strokeDashoffset = String(157.1 * (1 - left / TB_SECS));
            if (Room.isHost && (t > TB.deadline || G.roster.every(id => TB.commits[id])) && !TB.endSent) { TB.endSent = true; send('tbend', { gid: G.gid, r: TB.r, k: TB.k }); }
        }
    }, 250);
    function paintTimer() {
        const T = R.teams[myTeam()]; if (!T) return;
        const active = T.stage === 'word' || T.stage === 'guess', total = (T.stage === 'word' ? WORD_SECS : GUESS_SECS);
        const left = active ? Math.max(0, Math.ceil((T.deadline - now()) / 1000)) : 0;
        $('tLbl').textContent = active ? left : '–';
        $('ring').style.strokeDashoffset = String(active ? 157.1 * (1 - left / total) : 157.1);
        $('ring').style.stroke = left <= 5 ? '#f87171' : '#38bdf8';
        const mineToAct = (T.stage === 'word' && amGiver()) || (T.stage === 'guess' && amGuesser());
        if (mineToAct && left <= 5 && left > 0 && left !== lastSec) SND.tick();
        lastSec = left;
    }

    // ---------- rendering ----------
    const nm = id => esc((G && G.names[id]) || 'Player');
    function renderScore() {
        const avs = t => `<span class="sb-av">${G.teams[t].map(id => AV.svg(G.avatars[id] || '', 26)).join('')}</span>`;
        const team = (t, right) => `<div class="sb${right ? ' right' : ''}" style="color:${TEAM_INFO[t].color}"><span>${right ? '' : avs(t)}${esc(G.teams[t].map(id => G.names[id]).join(' & '))}${right ? avs(t) : ''}</span><b>${G.score[t]}</b></div>`;
        const box = $('sbTeams');
        if (G.order.length === 2) { $('scorebar').className = 'scorebar'; box.innerHTML = ''; $('sbLeft').innerHTML = team(G.order[0]); $('sbRight').innerHTML = team(G.order[1], true); }
        else { $('scorebar').className = 'scorebar multi'; $('sbLeft').innerHTML = ''; $('sbRight').innerHTML = ''; box.innerHTML = G.order.map(t => team(t)).join(''); }
        $('roundLbl').textContent = `ROUND ${Math.max(1, G.r)} · FIRST TO ${G.target}`;
    }
    function renderGame() {
        if (!G) return; renderScore();
        if (!R) { $('roleLbl').textContent = 'GET READY…'; $('secretBox').classList.add('hidden'); $('guessHead').classList.add('hidden'); $('words').innerHTML = ''; return; }
        const tm = myTeam(), T = R.teams[tm], giver = amGiver(), kindWord = R.kind === 'us' ? 'state' : 'country';
        $('kindLbl').textContent = R.kind === 'us' ? '🗽 U.S. STATE' : '🌍 COUNTRY';
        const mate = G.teams[tm].find(x => x !== ME);
        $('roleLbl').innerHTML = AV.svg(G.avatars[mate] || '', 30) + ' ' + esc(giver ? `🗝️ YOU GIVE THE CLUES · ${G.names[mate]} GUESSES` : `🔎 YOU GUESS · ${G.names[mate]} GIVES THE CLUES`);
        $('secretBox').classList.toggle('hidden', !giver); $('guessHead').classList.toggle('hidden', giver);
        $('secretName').textContent = giver ? (R.answer || 'Locking in…') : '';
        const tb = giver && R.answer ? tabooOf(R.answer, R.kind) : [];
        $('tabooCard').classList.toggle('hidden', !tb.length);
        $('tabooCard').innerHTML = tb.length ? `<b>🚫 OFF LIMITS</b> its name, nicknames, ${R.kind === 'us' ? 'state abbreviation' : 'nationality, other-language names'} and these cities: ${tb.slice(0, 14).map(esc).join(' · ')}${tb.length > 14 ? ` · +${tb.length - 14} more` : ''}` : '';
        $('kindWord').textContent = 'clue';
        $('words').innerHTML = T.words.length ? T.words.map((w, i) => `<span class="word${w.pass ? ' pass' : ''}"><i>${i + 1}</i>${w.hidden ? '🔒' : w.pass ? 'no clue (time)' : esc(w.w)}</span>`).join('') : `<span class="small muted">${T.stage === 'wait' ? 'Locking in the secret place…' : giver ? 'Type your first clue word below.' : 'Waiting for the first clue…'}</span>`;
        const wrong = T.guesses.filter((g, i) => T.oks[i] === false);
        $('wrongLine').classList.toggle('hidden', !wrong.length); $('wrongs').innerHTML = wrong.map(g => `<span class="wrong">${esc(g || '(no guess)')}</span>`).join(' ');
        const inp = $('playIn'), btn = $('playBtn');
        const myTurn = (giver && T.stage === 'word') || (!giver && T.stage === 'guess');
        inp.disabled = !myTurn; btn.disabled = !myTurn; inp.maxLength = giver ? CLUE_MAX : 40;
        inp.placeholder = giver ? (T.stage === 'word' ? 'One clue word…' : T.stage === 'guess' ? `Waiting for ${G.names[mate]} to guess…` : '') : (T.stage === 'guess' ? `Guess the ${kindWord}…` : T.stage === 'word' ? `Waiting for ${G.names[mate]}'s ${T.words.length ? 'next' : 'first'} clue…` : '');
        btn.textContent = giver ? 'SEND' : 'GUESS';
        if (T.stage === 'done') { inp.placeholder = ''; playMsg(T.solved ? `✅ Got it in ${T.words.length} word${T.words.length === 1 ? '' : 's'}! Waiting for the other team…` : T.gaveUp ? '🏳️ Round skipped.' : T.beaten ? `🏁 The other team already got it in fewer words. On to the next one!` : `❌ Out of ${T.timedOut ? 'time' : 'clues'}. Waiting for the other team…`, T.solved ? 'ok' : 'bad'); }
        else if (spell && myTurn && $('playMsg').classList.contains('warn')) { /* keep the "did you mean…?" question up */ }
        else if (T.stage === 'check') playMsg('Checking…');
        else if (!giver && T.stage === 'guess') playMsg(`New clue! One guess per clue word.`, '');
        else if (giver && T.stage === 'word' && T.guesses.length && T.oks[T.guesses.length - 1] === false) playMsg(`❌ ${esc(G.names[mate])} guessed "${esc(T.guesses[T.guesses.length - 1] || 'nothing')}". Give another word (${MAX_WORDS - T.words.length} left).`, 'bad');
        else if ($('playMsg').classList.contains('bad') && myTurn) { /* keep the rule warning */ }
        else playMsg('');
        // Skip round once another team has it (you can't win the round any more)
        const solvedBy = others(tm).filter(t => R.teams[t].stage === 'done' && R.teams[t].solved).sort((a, b) => R.teams[a].words.length - R.teams[b].words.length)[0];
        $('giveUpBtn').classList.toggle('hidden', !(solvedBy && T.stage !== 'done'));
        if (solvedBy) $('giveUpBtn').textContent = `🏳️ SKIP ROUND (${TEAM_INFO[solvedBy].name} got it in ${R.teams[solvedBy].words.length})`;
        // how the other teams are doing (word counts only, never the words)
        $('oppLbl').textContent = others(tm).length > 1 ? 'OTHER TEAMS' : tName(others(tm)[0]) + ' · ' + G.teams[others(tm)[0]].map(id => G.names[id]).join(' & ');
        $('oppBar').className = 'opp-list';
        $('oppBar').innerHTML = others(tm).map(t => { const O = R.teams[t];
            return `<div class="opp-bar" style="--tc:${TEAM_INFO[t].color}">${others(tm).length > 1 ? `<span class="opp-nm">${TEAM_INFO[t].icon}</span>` : ''}${Array.from({ length: O.words.length }, () => '<i></i>').join('')}<em>${O.stage === 'done' ? (O.solved ? `✅ got it in ${O.words.length}` : '❌ didn\'t get it') : O.words.length ? `${O.words.length} word${O.words.length === 1 ? '' : 's'} so far` : 'thinking…'}</em></div>`; }).join('');
        if (T.stage !== 'done') paintTimer();
        renderCast();
    }

    // ---------- the cast: big characters beside the game, with speech bubbles ----------
    const talkUntil = {};
    function talk(id) {
        talkUntil[id] = now() + 1700;   // the mouth moves for 1.7 s (no voice sound)
        renderCast();
        setTimeout(renderCast, 1750);
    }
    function renderCast() {
        if (!G) return;
        // two teams: one on each side. More teams: your team on the left, everyone else on the right (smaller)
        const multi = G.order.length > 2, mine = myTeam() || G.order[0];
        const sides = multi ? [[mine], others(mine)] : [[G.order[0]], [G.order[1]]];
        ['castRed', 'castBlue'].forEach((el, side) => { const host = $(el); if (!host) return; host.classList.toggle('small', multi && side === 1); host.innerHTML = sides[side].map(t => castTeam(t, multi && side === 1)).join(''); });
    }
    function castTeam(t, small) {
        {
            const T = R && R.teams[t];
            // never show the other team's clues or guesses before the answer is revealed (that would give it away)
            const secret = R && t !== myTeam() && !R.revealed;
            return `<div class="cast-group" style="--tc:${TEAM_INFO[t].color}"><div class="cast-team">${tLabel(t)}</div><div class="cast-row">` + G.teams[t].map(id => {
                const giver = R && R.givers[t] === id, guesser = R && R.guessers[t] === id;
                let say = '', cls = '';
                if (T) {
                    if (giver) {
                        const w = T.words[T.words.length - 1];
                        if (T.stage === 'word') { say = '💭'; cls = 'think'; }
                        else if (w) say = secret || w.hidden ? `🔒 clue ${T.words.length}` : w.pass ? '…' : w.w;
                    } else if (guesser) {
                        const i = T.guesses.length - 1, g = T.guesses[i], ok = T.oks[i];
                        if (T.stage === 'guess') { say = '💭'; cls = 'think'; }
                        else if (i >= 0) { say = (secret ? '🔒' : g ? g : T.gbox && T.gbox[i] && !T.gbox[i].done ? '🔒 guess' : '(no guess)') + (ok === true ? ' ✅' : ok === false ? ' ❌' : ''); cls = ok === true ? 'ok' : ok === false ? 'bad' : ''; }
                    }
                    if (T.stage === 'done' && T.solved && guesser) { cls = 'ok'; }
                }
                const role = giver ? '🗝️ clues' : guesser ? '🔎 guesses' : '';
                return `<div class="cast-m${(talkUntil[id] || 0) > now() ? ' talking' : ''}${id === ME ? ' me' : ''}">`
                    + (say ? `<div class="bubble ${cls}">${esc(say)}</div>` : '<div class="bubble empty"></div>')
                    + AV.svg(G.avatars[id] || '', small ? 72 : 120, 'av cast-av')
                    + `<div class="cast-nm">${esc(G.names[id] || '?')}${id === ME ? ' <small>(you)</small>' : ''}</div>${role ? `<div class="cast-role">${role}</div>` : ''}</div>`;
            }).join('') + '</div></div>';
        }
    }
    function teamCard(t, v, win) {
        const T = v.teams[t];
        return `<h4>${TEAM_INFO[t].icon} ${G.teams[t].map(nm).join(' & ')}</h4>
            <div class="cnt">${T.flags.length ? '🚫' : T.solved ? `${T.n} word${T.n === 1 ? '' : 's'}` : '❌ missed'}</div>
            <div class="wl">${T.words.map((w, i) => `<b>${esc(w)}</b> → ${esc(T.guesses[i] || '…') || '(no guess)'}`).join('<br>') || '<span class="muted">no clues</span>'}</div>
            ${T.flags.length ? `<div class="flag">Broke the rules: ${esc(T.flags.join(', '))}</div>` : ''}`;
    }
    function renderVerdict(v) {
        show('result'); renderScore();
        $('resKicker').textContent = `ROUND ${v.r} · THE ${v.kind === 'us' ? 'STATE' : 'COUNTRY'} WAS`;
        $('resAnswer').textContent = v.answer;
        $('resTeams').className = 'res-teams n' + G.order.length;
        $('resTeams').innerHTML = G.order.map(t => `<div class="res-team${v.winner === t ? ' win' : ''}" style="--tc:${TEAM_INFO[t].color}">${teamCard(t, v)}</div>`).join('');
        const mine = v.winner === myTeam(), tied = (v.tied || G.order).filter(t => G.order.includes(t));
        $('resWinner').innerHTML = v.winner === 'tie' ? `⚖️ It's a tie${G.order.length > 2 ? ` between ${tied.map(tName).join(' and ')}` : ''}! Tiebreak trivia coming up…` : `${tLabel(v.winner)} wins the round${mine ? '! 🎉' : '.'}`;
        $('resNote').textContent = 'Score: ' + G.order.map(t => `${TEAM_INFO[t].name} ${v.score[t] || 0}`).join(', ');
        $('resNext').textContent = v.winner === 'tie' ? '' : Math.max(...G.order.map(t => v.score[t] || 0)) >= G.target ? 'Final results coming up…' : 'Next round in a few seconds…';
        if (v.winner === 'tie') SND.word(); else if (mine) SND.win(); else SND.wrong();
    }
    function renderTB() {
        const q = D.trivia.find(x => x.id === TB.qid);
        show('trivia');
        $('tbQ').innerHTML = (TB.sudden ? '⚡ SUDDEN DEATH · ' : TB.k > 1 ? `STILL TIED (#${TB.k}) · ` : '') + q.ask
            + (G.order.length > 2 ? `<div class="small muted">Tied: ${TB.tied.map(tName).join(' vs ')}. Everyone answers, but only their points count.</div>` : '');
        $('tbIn').value = ''; $('tbIn').disabled = false; $('tbBtn').disabled = false; $('tbRes').innerHTML = '';
        $('tbMsg').textContent = 'Everyone answers. Rare answers beat common ones!'; $('tbMsg').className = 'msg';
        setTimeout(() => $('tbIn').focus(), 60); SND.word();
    }
    function renderTBResult(v) {
        $('tbRes').innerHTML = v.rows.map(r => `<div class="tb-p" style="--tc:${TEAM_INFO[r.team] ? TEAM_INFO[r.team].color : '#94a3b8'}"><span class="pts">+${r.pts}</span><b>${nm(r.id)}</b>${r.match ? esc(r.match) : `<span class="muted">${esc(r.ans || 'no answer')}</span>`}<div class="small muted">${esc(r.why)}</div></div>`).join('');
        const mine = v.winner === myTeam();
        const tot = v.totals || {}, tied = (v.tied || G.order).filter(t => G.order.includes(t));
        $('tbMsg').innerHTML = tied.map(t => `${TEAM_INFO[t].icon} ${tot[t] || 0}`).join(' – ') + ' · ' + (v.winner === 'tie' ? (v.k < 3 ? 'Still tied! One more question…' : (v.sudden ? 'Still tied: it\'s a draw!' : 'Still tied: nobody wins this round.')) : `${tLabel(v.winner)} wins the ${v.sudden ? 'game' : 'round'}${mine ? '! 🎉' : '.'}`);
        $('tbMsg').className = 'msg ' + (v.winner === 'tie' ? '' : mine ? 'ok' : 'bad');
        if (mine) SND.win();
    }
    function renderFinal() {
        show('final');
        const s = G.score, best = Math.max(...G.order.map(t => s[t] || 0)), top = G.order.filter(t => (s[t] || 0) === best), w = top.length === 1 ? top[0] : null;
        $('finWinner').textContent = w ? `${tLabel(w)} WINS!` : '🤝 IT\'S A DRAW';
        $('finScore').innerHTML = G.order.map(t => `<span style="color:${TEAM_INFO[t].color}">${s[t] || 0}</span>`).join(' – ');
        $('finLog').innerHTML = G.log.map(l => `<li>${l.r === 'SD' ? 'Sudden death' : 'Round ' + l.r}: <b>${esc(l.answer)}</b> · ${l.winner === 'draw' || !TEAM_INFO[l.winner] ? 'draw' : tName(l.winner) + ' won'} (${esc(l.how)})</li>`).join('');
        $('finTeams').className = 'fin-teams n' + G.order.length;
        $('finTeams').innerHTML = G.order.map(t => `<div class="fin-team${w === t ? ' win' : ''}" style="--tc:${TEAM_INFO[t].color}">${G.teams[t].map(id => `<div class="who">${AV.svg(G.avatars[id] || '', 64)}<span style="color:${TEAM_INFO[t].color}">${nm(id)}</span></div>`).join('')}</div>`).join('');
        $('againBtn').textContent = Room.quick ? '⚡ FIND A NEW MATCH' : Room.isHost ? '🔁 BACK TO ROOM' : '🔁 BACK TO ROOM';
        if (w === myTeam()) SND.win();
        const pay = G._pay != null ? G._pay : (G._pay = statFinal(w));   // the screen can be drawn twice; pay once
        $('finCash').innerHTML = pay ? `💰 +$${pay} cash · you have ${window.GeoShop ? GeoShop.money(GeoShop.cash()) : ''} · <button type="button" class="geo-shop-go" data-geo-shop="char">🛍️ Open the shop</button>` : '';
    }

    // ---------- wiring ----------
    $('quickBtn').onclick = () => { SND.click(); quickMatch(); };
    $('createBtn').onclick = () => { SND.click(); Room.open(Room.newCode(), { create: true }); };
    $('joinBtn').onclick = () => { const c = $('codeIn').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { $('codeIn').focus(); return; } SND.click(); Room.open(c); };
    $('codeIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('joinBtn').click(); });
    $('leaveBtn').onclick = () => Room.leave();
    $('copyBtn').onclick = () => { const url = `${location.origin}${location.pathname}?room=${Room.code}`; (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => { $('copyBtn').textContent = '✅ Copied!'; setTimeout(() => $('copyBtn').textContent = '📋 Copy invite link', 1500); }, () => prompt('Copy this link:', url)); };
    document.querySelectorAll('[data-teams]').forEach(b => b.onclick = () => { SND.click(); Room.setSetting('teams', +b.dataset.teams); });
    document.querySelectorAll('[data-target]').forEach(b => b.onclick = () => Room.setSetting('target', +b.dataset.target));
    document.querySelectorAll('[data-places]').forEach(b => b.onclick = () => Room.setSetting('places', b.dataset.places));
    $('startBtn').onclick = () => { SND.click(); hostStart(); };

    document.querySelectorAll('[data-botlvl]').forEach(b => b.onclick = () => Room.setSetting('botLevel', b.dataset.botlvl));
    document.querySelector('.teams').addEventListener('click', e => { const pk = e.target.closest('.pick'); if (pk && !pk.disabled) { SND.click(); Room.pickTeam(pk.dataset.team); return; } const ab = e.target.closest('.addbot'); if (ab && !ab.disabled) { SND.click(); Room.addBot(ab.dataset.team); return; } const x = e.target.closest('[data-unbot]'); if (x) Room.removeBot(x.dataset.unbot); const m = e.target.closest('[data-mvbot]'); if (m) Room.moveBot(m.dataset.mvbot); });
    $('playBtn').onclick = submitPlay;
    $('giveUpBtn').onclick = () => { if (R && G) { SND.click(); send('giveup', { gid: G.gid, r: R.r, team: myTeam() }); } };
    $('playIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitPlay(); } });
    $('playIn').addEventListener('paste', e => { if (amGiver()) e.preventDefault(); });
    $('tbBtn').onclick = submitTB;
    $('tbIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submitTB(); } });
    $('againBtn').onclick = () => { if (Room.quick) { Room.leave(true).then(quickMatch); return; } if (Room.isHost) send('lobby', { gid: G ? G.gid : '' }); else { G = null; show('lobby'); Room.render(); } };
    $('menuBtn').onclick = () => Room.leave();
    const qp = new URLSearchParams(location.search).get('room');
    if (qp && /^[A-Za-z]{4}$/.test(qp)) { show('menu'); setTimeout(() => { if (!$('nameIn').value.trim()) { $('nameIn').focus(); $('nameIn').placeholder = 'Pick a name, then press Join'; $('codeIn').value = qp.toUpperCase(); } else Room.open(qp); }, 50); }

    window.ClueDuo = { Bot, Spell, Web, __send: send, __lock: lock, clueProblem, bannedFor, isRight, state: () => ({ G, R, TB, room: { code: Room.code, host: Room.hostId, players: Room.players.length } }), me: ME, submitPlay, submitTB };
})();
