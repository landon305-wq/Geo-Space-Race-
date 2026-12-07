/* =====================================================================
   SPACE RACE — Garage: cash, boosts, rockets, trails, shop & hangar
   Everything is saved on this device (localStorage).
   space-race.js calls SRGarage.* and hands over its drawRocket().
   ===================================================================== */
(function () {
    'use strict';

    const KEY = 'sr_garage_v1';
    const PAYOUT = [250, 200, 150, 100];          // 1st, 2nd, 3rd, 4th. Everyone else (and last place) gets 50
    const LAST_PAY = 50;
    const DAILY_BONUS = 100;                      // first race of each day
    const BOOST_PRICE = 200;
    const BOOST_PACK = { n: 5, price: 850 };
    const BOOSTS_PER_RACE = 3;

    // ---------- rockets ----------
    // body: gradient top→bottom · accent: fins/nose/stripe (null = your lane color) · shape: classic | sleek | heavy | shuttle
    // fx: glow | gold | rainbow | stars | chrome
    const SKINS = [
        { id: 'classic',   name: 'Classic',       shape: 'classic', body: ['#ffffff', '#cbd5e1', '#64748b'], accent: null, win: '#0ea5e9', price: 0, desc: 'The rocket that started it all.' },
        { id: 'midnight',  name: 'Midnight',      shape: 'classic', body: ['#334155', '#1e293b', '#0f172a'], accent: '#22d3ee', win: '#67e8f9', price: 500 },
        { id: 'firecracker', name: 'Firecracker', shape: 'classic', body: ['#fecaca', '#ef4444', '#991b1b'], accent: '#facc15', win: '#fde68a', price: 750 },
        { id: 'mintjet',   name: 'Mint Jet',      shape: 'sleek',   body: ['#f0fdf4', '#86efac', '#15803d'], accent: '#14b8a6', win: '#0f766e', price: 900 },
        { id: 'bubblegum', name: 'Bubblegum',     shape: 'heavy',   body: ['#fdf2f8', '#f9a8d4', '#db2777'], accent: '#a855f7', win: '#f0abfc', price: 1200 },
        { id: 'shuttle',   name: 'Space Shuttle', shape: 'shuttle', body: ['#ffffff', '#e2e8f0', '#94a3b8'], accent: '#1e293b', win: '#0f172a', price: 2000 },
        { id: 'stealth',   name: 'Stealth',       shape: 'sleek',   body: ['#3f3f46', '#18181b', '#09090b'], accent: '#ef4444', win: '#ef4444', fx: 'glow', price: 2500 },
        { id: 'nebula',    name: 'Nebula',        shape: 'heavy',   body: ['#c4b5fd', '#7c3aed', '#312e81'], accent: '#f472b6', win: '#fbcfe8', fx: 'stars', price: 4000 },
        { id: 'chrome',    name: 'Chrome Comet',  shape: 'sleek',   body: ['#ffffff', '#94a3b8', '#e2e8f0'], accent: '#38bdf8', win: '#0284c7', fx: 'chrome', price: 6000 },
        { id: 'golden',    name: 'Golden Eagle',  shape: 'classic', body: ['#fef9c3', '#facc15', '#a16207'], accent: '#b45309', win: '#fef3c7', fx: 'gold', price: 10000 },
        // ✨ animated shop rockets
        { id: 'candy',     name: 'Candy Cane',    anim: true, fx: 'candy',   shape: 'classic', body: ['#ffffff', '#f8fafc', '#e2e8f0'], accent: '#16a34a', win: '#bbf7d0', price: 3000 },
        { id: 'neon',      name: 'Neon Rider',    anim: true, fx: 'neon',    shape: 'sleek',   body: ['#1e1b4b', '#0f0a2e', '#020617'], accent: '#f0abfc', win: '#67e8f9', price: 4000 },
        { id: 'frostbite', name: 'Frostbite',     anim: true, fx: 'frost',   shape: 'sleek',   body: ['#f0f9ff', '#bae6fd', '#38bdf8'], accent: '#e0f2fe', win: '#0369a1', price: 5000 },
        { id: 'magma',     name: 'Magma Core',    anim: true, fx: 'magma',   shape: 'heavy',   body: ['#57534e', '#292524', '#0c0a09'], accent: '#ea580c', win: '#fdba74', price: 7500 },
        { id: 'hologram',  name: 'Hologram',      anim: true, fx: 'holo',    shape: 'classic', body: ['rgba(165,243,252,0.55)', 'rgba(34,211,238,0.35)', 'rgba(14,116,144,0.55)'], accent: 'rgba(103,232,249,0.8)', win: '#ecfeff', price: 9000 },
        { id: 'dragon',    name: 'Dragon',        anim: true, fx: 'dragon',  shape: 'sleek',   body: ['#86efac', '#16a34a', '#14532d'], accent: '#b91c1c', win: '#14532d', price: 12000 },
        { id: 'ufo',       name: 'Flying Saucer', anim: true, fx: 'ufo',     shape: 'saucer',  body: ['#f1f5f9', '#94a3b8', '#334155'], accent: '#64748b', win: '#38bdf8', price: 15000 },
        { id: 'reactor',   name: 'Pulse Reactor', anim: true, fx: 'reactor', shape: 'shuttle', body: ['#ecfdf5', '#6ee7b7', '#065f46'], accent: '#047857', win: '#a7f3d0', price: 20000 },
        // challenge rockets
        { id: 'rookie',    name: 'Rookie',        shape: 'classic', body: ['#ffedd5', '#fb923c', '#c2410c'], accent: '#1e3a8a', win: '#bfdbfe', challenge: 'races5' },
        { id: 'champion',  name: 'Champion',      shape: 'sleek',   body: ['#fee2e2', '#dc2626', '#7f1d1d'], accent: '#facc15', win: '#fde047', fx: 'glow', challenge: 'wins10' },
        { id: 'gemhunter', name: 'Gem Hunter',    shape: 'heavy',   body: ['#ccfbf1', '#2dd4bf', '#0f766e'], accent: '#a5f3fc', win: '#ecfeff', fx: 'glow', challenge: 'rare50' },
        { id: 'inferno',   name: 'Inferno',       shape: 'sleek',   body: ['#fef08a', '#f97316', '#7c2d12'], accent: '#dc2626', win: '#fde047', fx: 'glow', challenge: 'streak15' },
        { id: 'speedster', name: 'Speed Demon',   shape: 'sleek',   body: ['#ecfccb', '#84cc16', '#365314'], accent: '#111827', win: '#d9f99d', challenge: 'fast60' },
        { id: 'rainbow',   name: 'Rainbow Rider', shape: 'classic', body: ['#ffffff', '#e0e7ff', '#a5b4fc'], accent: '#f472b6', win: '#38bdf8', fx: 'rainbow', challenge: 'humanwins3' },
        { id: 'veteran',   name: 'Moon Veteran',  shape: 'heavy',   body: ['#f8fafc', '#94a3b8', '#334155'], accent: '#fbbf24', win: '#fde68a', fx: 'chrome', challenge: 'races100' },
        { id: 'lightspeed', name: 'Lightspeed',   shape: 'sleek',   body: ['#ffffff', '#a5f3fc', '#0e7490'], accent: '#22d3ee', win: '#ecfeff', fx: 'glow', challenge: 'fast1s' },
        { id: 'hotstreak', name: 'Hot Streak',    shape: 'sleek',   body: ['#fde68a', '#ef4444', '#7f1d1d'], accent: '#facc15', win: '#fff7ed', fx: 'glow', challenge: 'win5' },
        { id: 'juggernaut', name: 'Juggernaut',   shape: 'heavy',   body: ['#e5e7eb', '#4b5563', '#111827'], accent: '#dc2626', win: '#fca5a5', fx: 'chrome', challenge: 'win10' },
        { id: 'daily',     name: 'Daily Devotee', shape: 'shuttle', body: ['#e0f2fe', '#38bdf8', '#075985'], accent: '#facc15', win: '#0c4a6e', challenge: 'daily7' },
        // ★ LEGENDARY: the hardest challenges in the game
        { id: 'diamond',   name: 'Diamond Dynasty',    legend: true, fx: 'diamond',   shape: 'heavy',   body: ['#ffffff', '#a5f3fc', '#0891b2'], accent: '#67e8f9', win: '#ecfeff', challenge: 'rare1000' },
        { id: 'phoenix',   name: 'Phoenix',            legend: true, fx: 'phoenix',   shape: 'sleek',   body: ['#fef08a', '#f97316', '#991b1b'], accent: '#fbbf24', win: '#fef9c3', challenge: 'wins250' },
        { id: 'thunder',   name: 'Thunderbolt',        legend: true, fx: 'lightning', shape: 'sleek',   body: ['#475569', '#1e293b', '#020617'], accent: '#facc15', win: '#fde047', challenge: 'streak40' },
        { id: 'supernova', name: 'Supernova',          legend: true, fx: 'nova',      shape: 'classic', body: ['#ffffff', '#fde68a', '#f59e0b'], accent: '#fb923c', win: '#fff7ed', challenge: 'fast30' },
        { id: 'quasar',    name: 'Quasar',             legend: true, fx: 'quasar',    shape: 'sleek',   body: ['#ffffff', '#c4b5fd', '#312e81'], accent: '#22d3ee', win: '#f0f9ff', challenge: 'fast25' },
        { id: 'blackhole', name: 'Black Hole',         legend: true, fx: 'blackhole', shape: 'heavy',   body: ['#3b0764', '#0c0a1f', '#000000'], accent: '#a855f7', win: '#f0abfc', challenge: 'races1000' },
        { id: 'galaxy',    name: 'Galaxy Emperor',     legend: true, fx: 'galaxy',    shape: 'shuttle', body: ['#312e81', '#1e1b4b', '#0f172a'], accent: '#e879f9', win: '#f5d0fe', challenge: 'humanwins100' },
        { id: 'aurora',    name: 'Aurora',             legend: true, fx: 'aurora',    shape: 'sleek',   body: ['#ffffff', '#5eead4', '#7c3aed'], accent: '#5eead4', win: '#ecfeff', challenge: 'earn250k' },
        { id: 'prism',     name: 'Prism',              legend: true, fx: 'prism',     shape: 'sleek',   body: ['#ffffff', '#e0f2fe', '#94a3b8'], accent: '#f0abfc', win: '#ffffff', challenge: 'rareonly' },
        { id: 'titan',     name: 'Titan',              legend: true, fx: 'crown',     shape: 'heavy',   body: ['#fef3c7', '#d97706', '#451a03'], accent: '#fde047', win: '#fffbeb', challenge: 'win25' },
        { id: 'celestial', name: 'Celestial Guardian', legend: true, fx: 'shield',    shape: 'heavy',   body: ['#f8fafc', '#cbd5e1', '#64748b'], accent: '#22d3ee', win: '#67e8f9', challenge: 'daily100' },
        // ✦ MYTHIC: one rocket, for the greatest racers of all
        { id: 'infinity',  name: 'Infinity',           legend: true, mythic: true, fx: 'infinity', shape: 'sleek', body: ['#ffffff', '#c4b5fd', '#1e1b4b'], accent: '#f0abfc', win: '#ffffff', challenge: 'win50' },
    ];

    // ---------- exhaust trails ----------
    // flame: gradient stops for the flame · p: particle colors (young → old)
    const TRAILS = [
        { id: 'fire',    name: 'Rocket Fire', flame: ['#fff7ed', '#fde047', '#f97316', 'rgba(239,68,68,0)'], p: [[254, 240, 138], [251, 146, 60], [239, 68, 68]], price: 0 },
        { id: 'ice',     name: 'Ice Blast',   flame: ['#ffffff', '#a5f3fc', '#38bdf8', 'rgba(37,99,235,0)'],  p: [[236, 254, 255], [103, 232, 249], [59, 130, 246]], price: 400 },
        { id: 'toxic',   name: 'Toxic',       flame: ['#f7fee7', '#bef264', '#22c55e', 'rgba(21,128,61,0)'],  p: [[236, 252, 203], [163, 230, 53], [22, 163, 74]], price: 600 },
        { id: 'plasma',  name: 'Plasma',      flame: ['#fdf4ff', '#f0abfc', '#a855f7', 'rgba(109,40,217,0)'], p: [[250, 232, 255], [232, 121, 249], [147, 51, 234]], price: 800 },
        { id: 'gold',    name: 'Gold Sparks', flame: ['#fffbeb', '#fde047', '#f59e0b', 'rgba(180,83,9,0)'],   p: [[254, 249, 195], [250, 204, 21], [217, 119, 6]], sparkle: true, price: 2500 },
        { id: 'rainbow', name: 'Rainbow',     flame: null, rainbow: true, challenge: 'earn10k' },
        { id: 'stardust', name: 'Stardust',   flame: ['#ffffff', '#e0e7ff', '#818cf8', 'rgba(99,102,241,0)'], p: [[255, 255, 255], [199, 210, 254], [129, 140, 248]], sparkle: true, challenge: 'perfect' },
    ];

    // ---------- 🎵 first-place victory sounds (all original tunes, played by space-race.js) ----------
    const SOUNDS = [
        { id: 'snd_classic', sound: true, len: 6.6, icon: '🏁', name: 'Stage Clear',    desc: 'The original bouncy 8-bit victory tune.', price: 0 },
        { id: 'snd_chip', sound: true, len: 2.5, icon: '👾', name: 'Level Up',       desc: 'Lightning-fast arcade arpeggios and a power-up sweep.', price: 600 },
        { id: 'snd_steel', sound: true, len: 4.9, icon: '🏝️', name: 'Island Victory', desc: 'Sunny steel drums and a shaker groove.', price: 900 },
        { id: 'snd_royal', sound: true, len: 5.8, icon: '👑', name: 'Royal Fanfare',  desc: 'Trilling palace trumpets and booming timpani.', price: 1200 },
        { id: 'snd_choir', sound: true, len: 6.0, icon: '🌌', name: 'Cosmic Choir',   desc: 'Glowing space choir, chiming bells and a shimmer of stars.', price: 1500 },
        { id: 'snd_synth', sound: true, len: 6.1, icon: '🌆', name: 'Neon Drive',     desc: 'Synthwave night drive: pulsing bass, big drums, soaring lead.', price: 1800 },
        { id: 'snd_punk', sound: true, len: 9.2, icon: '🎸', name: 'Garage Anthem',  desc: 'Fast pop-punk: power chords, gang "HEY!" shouts, a stop-and-go breakdown and a huge final chord.', price: 2200 },
        { id: 'snd_arena', sound: true, len: 10.6, icon: '🏟️', name: "Victor's Anthem", desc: 'A lone whistle, war drums that build, then proud horns and a triumphant finish.', price: 2500 },
        // recorded clips from OpenGameArt.org (free to use; credits on the About page)
        { id: 'snd_jingle',      sound: true, len: 2.2,  icon: '🎉', name: 'Sweet Success',     desc: 'A short, happy "you did it!" jingle.', credit: 'by Fupi · CC0', price: 2800 },
        { id: 'snd_bright',      sound: true, len: 8.3,  icon: '✨', name: 'Bright Fanfare',    desc: 'An upbeat, sparkling victory fanfare.', credit: 'by Umplix · CC0', price: 3000 },
        { id: 'snd_celebration', sound: true, len: 10.1, icon: '🎊', name: 'Grand Celebration', desc: "90s video-game trumpets throwing a party.", credit: 'by Emma_MA · CC0', price: 3400 },
        { id: 'snd_pixel',       sound: true, len: 5.1,  icon: '🏆', name: 'Pixel Champion',    desc: 'A real NES-style stage-clear tune.', credit: '"Victory!" by Jon K. Fite · CC BY 3.0', price: 3600 },
        { id: 'snd_boss',        sound: true, len: 11.8, icon: '🐉', name: 'Boss Defeated',     desc: 'Huge cinematic "boss beaten" music.', credit: 'by cynicmusic · CC0', price: 4000 },
    ];

    // ---------- challenges ----------
    const CHALLENGES = {
        races5:     { label: 'Finish 5 races',                        goal: 5,     get: s => s.races },
        races100:   { label: 'Finish 100 races',                      goal: 100,   get: s => s.races },
        wins10:     { label: 'Win 10 races',                          goal: 10,    get: s => s.wins },
        rare50:     { label: 'Find 50 💎 rare answers',               goal: 50,    get: s => s.rare },
        streak15:   { label: 'Get a 15-answer streak (carries over between races)',                goal: 15,    get: s => s.bestStreak },
        fast60:     { label: 'Finish a 15-point race in under 1:00',  goal: 1,     get: s => (s.best && s.best < 60000 ? 1 : 0) },
        humanwins3: { label: 'Win 3 races against real people',       goal: 3,     get: s => s.humanWins },
        daily7:     { label: 'Race the daily race on 7 different days', goal: 7,   get: s => s.dailyDays },
        earn10k:    { label: 'Earn $10,000 in total',                 goal: 10000, get: s => s.earned, money: true },
        perfect:    { label: 'Win a race without a single miss',      goal: 1,     get: s => s.perfectWins },
        fast1s:     { label: 'Answer a question right in under 1 second', goal: 1, get: s => s.fast1s },
        win5:       { label: 'Win 5 races in a row',                  goal: 5,     get: s => s.bestWinStreak },
        win10:      { label: 'Win 10 races in a row',                 goal: 10,    get: s => s.bestWinStreak },
        rareonly:   { label: 'Finish a race where every many-answer question you got right was a 💎 rare answer (at least 4)', goal: 1, get: s => s.rareRaces },
        win25:      { label: 'Win 25 races in a row',                 goal: 25,    get: s => s.bestWinStreak },
        win50:      { label: 'Win 50 races in a row',                 goal: 50,    get: s => s.bestWinStreak },
        // legendary
        rare1000:     { label: 'Find 1,000 💎 rare answers',                goal: 1000,   get: s => s.rare },
        wins250:      { label: 'Win 250 races',                            goal: 250,    get: s => s.wins },
        streak40:     { label: 'Get a 40-answer streak (carries over between races)',                   goal: 40,     get: s => s.bestStreak },
        fast30:       { label: 'Finish a 15-point race in under 0:30 without boosts', goal: 1, get: s => (s.bestNoBoost && s.bestNoBoost < 30000 ? 1 : 0) },
        fast25:       { label: 'Finish a 15-point race in under 0:25 without boosts', goal: 1, get: s => (s.bestNoBoost && s.bestNoBoost < 25000 ? 1 : 0) },
        races1000:    { label: 'Finish 1,000 races',                       goal: 1000,   get: s => s.races },
        humanwins100: { label: 'Win 100 races against real people',        goal: 100,    get: s => s.humanWins },
        earn250k:     { label: 'Earn $250,000 in total',                   goal: 250000, get: s => s.earned, money: true },
        daily100:     { label: 'Race the daily race on 100 different days', goal: 100,   get: s => s.dailyDays },
    };

    // ---------- saved state ----------
    function fresh() { return { cash: 0, boosts: 1, earned: 0, owned: ['classic', 'fire'], skin: 'classic', trail: 'fire', victory: 'snd_classic', humanWins: 0, perfectWins: 0, winStreak: 0, bestWinStreak: 0, rareRaces: 0, fast1s: 0, dailyDays: [], boostsUsed: 0, bonusDay: '', seenUnlocks: [] }; }
    let G = load();
    if (G.shuffle) { setTimeout(() => { shuffleNow(); save(); }, 0); }
    // Supernova used to need under 0:35; anyone who already earned it that way keeps it
    if (!G.novaKept) { if (G.bestNoBoost && G.bestNoBoost < 35000 && !G.owned.includes('supernova')) G.owned.push('supernova'); G.novaKept = 1; try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
    function load() { try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return fresh(); } }
    // cash is shared with the GeoSpace shop (Clue Duo, Elimination, character items) on other pages and tabs,
    // so read the latest saved cash before every change and before saving
    function syncCash() { try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); if (typeof d.cash === 'number') G.cash = d.cash; if (typeof d.earned === 'number') G.earned = Math.max(G.earned || 0, d.earned); } catch (e) {} }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
    window.addEventListener('storage', e => { if (e.key === KEY) { syncCash(); try { if (overlay && !overlay.classList.contains('hidden')) render(); } catch (er) {} } });

    let statsFn = () => ({});                       // space-race.js supplies its stats (races, wins, rare, best…)
    let drawFn = null;                              // space-race.js supplies drawRocket
    const S = () => Object.assign({}, statsFn(), { bestNoBoost: G.bestNoBoost || 0, humanWins: G.humanWins, perfectWins: G.perfectWins, bestWinStreak: G.bestWinStreak || 0, rareRaces: G.rareRaces || 0, fast1s: G.fast1s || 0, dailyDays: G.dailyDays.length, earned: G.earned });

    const skin = id => SKINS.find(s => s.id === id) || SKINS[0];
    const trail = id => TRAILS.find(t => t.id === id) || TRAILS[0];
    const unlockedByChallenge = item => item.challenge && CHALLENGES[item.challenge].get(S()) >= CHALLENGES[item.challenge].goal;
    const owns = item => G.owned.includes(item.id) || item.price === 0 || unlockedByChallenge(item);
    const money = n => '$' + Math.round(n).toLocaleString('en-US');
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    // ---------- after each race ----------
    // info: { place, dnf, humans (real people in the race), misses, official, day }
    function raceEnded(info) {
        const before = allItems().filter(owns).map(i => i.id);
        let base = info.dnf ? LAST_PAY : (PAYOUT[info.place - 1] || LAST_PAY);
        if (info.easy) base = Math.round(base * 0.5);   // 🟢 easy mode pays half
        else if (info.quick) base = Math.round(base * 1.5);   // ⚡ online quick matches pay 50% more
        let bonus = 0;
        if (G.bonusDay !== info.day) { G.bonusDay = info.day; bonus = DAILY_BONUS; }
        const total = base + bonus;
        syncCash();
        G.cash += total; G.earned += total;
        if (!info.easy && !info.dnf && info.place === 1 && info.humans >= 2) G.humanWins++;
        if (!info.easy && !info.dnf && info.place === 1 && info.misses === 0) G.perfectWins++;
        // win streaks: any finished race except Easy Mode; a loss or not finishing ends the streak
        if (!info.easy) { if (!info.dnf && info.place === 1) { G.winStreak = (G.winStreak || 0) + 1; G.bestWinStreak = Math.max(G.bestWinStreak || 0, G.winStreak); } else G.winStreak = 0; }
        if (!info.easy && !info.dnf && info.rareOnly) G.rareRaces = (G.rareRaces || 0) + 1;
        if (!info.easy && info.fastMs > 0 && info.fastMs < 1000) G.fast1s = (G.fast1s || 0) + 1;
        if (info.official && !G.dailyDays.includes(info.day)) G.dailyDays.push(info.day);
        // fastest 15-point race with NO boosts (for the Supernova challenge)
        if (!info.dnf && !info.easy && info.target === 15 && !(G.usedThisRace > 0) && isFinite(info.finish) && info.finish > 0 && (!G.bestNoBoost || info.finish < G.bestNoBoost)) G.bestNoBoost = Math.round(info.finish);
        shuffleNow(); save();
        const unlocked = allItems().filter(i => owns(i) && !before.includes(i.id) && i.challenge);
        return { base, bonus, total, cash: G.cash, unlocked, easy: !!info.easy, quick: !!info.quick && !info.easy };
    }
    // stats from space-race.js are recorded right before raceEnded(); unlocks that come from them
    // are caught by comparing against what was owned when the race started
    let ownedAtStart = [];
    function raceStarting() { ownedAtStart = allItems().filter(owns).map(i => i.id); G.usedThisRace = 0; }
    function newUnlocksSinceStart() { return allItems().filter(i => i.challenge && owns(i) && !ownedAtStart.includes(i.id)); }
    const allItems = () => SKINS.concat(TRAILS, SOUNDS);
    const kindOf = item => SKINS.includes(item) ? 'skin' : TRAILS.includes(item) ? 'trail' : 'sound';
    const isEquipped = item => ({ skin: G.skin, trail: G.trail, sound: G.victory || 'snd_classic' })[kindOf(item)] === item.id;
    // 🔀 shuffle: pick a random owned rocket / trail / sound for every race (re-rolled when the page loads and after each race)
    const KIND_LIST = { skin: () => SKINS, trail: () => TRAILS, sound: () => SOUNDS };
    const KIND_OF_TAB = { rockets: 'skin', trails: 'trail', sounds: 'sound' };
    function shuffleNow() {
        const sh = G.shuffle || {};
        Object.keys(KIND_LIST).forEach(k => {
            if (!sh[k]) return;
            const cur = { skin: G.skin, trail: G.trail, sound: G.victory || 'snd_classic' }[k];
            const pool = KIND_LIST[k]().filter(owns), others = pool.filter(i => i.id !== cur);
            const pick = (others.length ? others : pool)[Math.floor(Math.random() * (others.length || pool.length))];
            if (pick) equipItem(pick);
        });
    }
    function equipItem(item) { const k = kindOf(item); if (k === 'skin') G.skin = item.id; else if (k === 'trail') G.trail = item.id; else G.victory = item.id; }
    let playFn = () => {};

    // ---------- daily deals: a new set of discounts every day (the same for everyone) ----------
    const localDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const hashStr = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
    const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    let dealCache = null;
    function deals() {
        const day = localDay();
        if (dealCache && dealCache.day === day) return dealCache;
        const r = mulberry(hashStr('sr-deals:' + day));
        const pool = allItems().filter(i => i.price > 0).map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
        const off = {}, list = [];
        // ⭐ deal of the day: 25% off · plus 3 smaller sales: 10 to 20% off
        off[pool[0].id] = 25; list.push({ item: pool[0], pct: 25, star: true });
        pool.slice(1, 4).forEach(i => { const pct = [10, 15, 20][Math.floor(r() * 3)]; off[i.id] = pct; list.push({ item: i, pct }); });
        const dow = new Date().getDay();
        const boostOff = dow === 0 || dow === 6 ? 15 : r() < 0.35 ? 10 : 0;   // weekend boost sale, sometimes a weekday one
        dealCache = { day, off, list, boostOff, weekend: dow === 0 || dow === 6 };
        return dealCache;
    }
    const round50 = n => n < 1000 ? Math.max(10, Math.round(n / 10) * 10) : Math.round(n / 50) * 50;   // tidy sale prices
    const priceOf = item => (deals().off[item.id] ? round50(item.price * (1 - deals().off[item.id] / 100)) : item.price);
    const boostCost = pack => { const base = pack ? BOOST_PACK.price : BOOST_PRICE, o = deals().boostOff; return o ? round50(base * (1 - o / 100)) : base; };
    function endsIn() {
        const d = new Date(), mid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
        const m = Math.max(0, Math.floor((mid - d) / 60000)), h = Math.floor(m / 60);
        return h ? `${h}h ${m % 60}m` : `${m % 60}m`;
    }
    function dealsHtml() {
        const D = deals();
        const chip = ({ item, pct, star }) => `<button class="sr-deal-chip${star ? ' star' : ''}" data-goto="${item.id}">${star ? '⭐ DEAL OF THE DAY: ' : ''}${esc(item.name)} <b>-${pct}%</b></button>`;
        return `<div class="sr-deals"><div class="sr-deals-head">🔥 TODAY'S DEALS <span class="sr-deals-timer">new deals in <b id="sr-deals-left">${endsIn()}</b></span></div>
            <div class="sr-deals-row">${D.list.map(chip).join('')}${D.boostOff ? `<button class="sr-deal-chip boost" data-goto="boosts">⚡ ${D.weekend ? 'WEEKEND ' : ''}BOOST SALE <b>-${D.boostOff}%</b></button>` : ''}</div></div>`;
    }

    // ---------- boosts ----------
    function canBoost() { return G.boosts > 0 && (G.usedThisRace || 0) < BOOSTS_PER_RACE; }
    function useBoost() { if (!canBoost()) return false; G.boosts--; G.usedThisRace = (G.usedThisRace || 0) + 1; G.boostsUsed++; save(); return true; }

    // ---------- shop / hangar overlay ----------
    let overlay = null, mode = 'shop', tab = 'rockets', anim = 0, onChange = () => {};
    function open(m, t) {
        mode = m; tab = t || (m === 'shop' ? 'rockets' : 'rockets');
        if (!overlay) build();
        overlay.classList.remove('hidden');
        render();
        cancelAnimationFrame(anim); loop();
    }
    function close() { if (overlay) overlay.classList.add('hidden'); cancelAnimationFrame(anim); playFn(null); onChange(); }
    function build() {
        overlay = document.createElement('div');
        overlay.id = 'sr-garage'; overlay.className = 'sr-overlay hidden';
        overlay.setAttribute('role', 'dialog'); overlay.setAttribute('aria-modal', 'true');
        overlay.innerHTML = `<div class="sr-gar-card">
            <div class="sr-gar-head">
                <div class="sr-gar-modes"><button data-mode="shop">🛒 Shop</button><button data-mode="hangar">🛠️ Hangar</button></div>
                <div class="sr-gar-wallet" id="sr-gar-wallet"></div>
                <button class="sr-gar-x" aria-label="Close">✕</button>
            </div>
            <div class="sr-gar-tabs" id="sr-gar-tabs"></div>
            <div class="sr-gar-body" id="sr-gar-body"></div>
        </div>`;
        document.body.appendChild(overlay);
        overlay.addEventListener('click', e => {
            if (e.target === overlay || e.target.closest('.sr-gar-x')) return close();
            const m = e.target.closest('[data-mode]'); if (m) { mode = m.dataset.mode; tab = 'rockets'; return render(); }
            const tb = e.target.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; return render(); }
            const act = e.target.closest('[data-act]'); if (act) return action(act.dataset.act, act.dataset.id);
            const go = e.target.closest('[data-goto]');
            if (go) {
                const id = go.dataset.goto;
                tab = id === 'boosts' ? 'boosts' : SKINS.some(sk => sk.id === id) ? 'rockets' : SOUNDS.some(x => x.id === id) ? 'sounds' : 'trails'; render();
                const card = overlay.querySelector(`.sr-gar-item [data-id="${id}"]`);
                if (card) { const it = card.closest('.sr-gar-item'); it.scrollIntoView({ behavior: 'smooth', block: 'center' }); it.classList.remove('flash'); void it.offsetWidth; it.classList.add('flash'); }
            }
        });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay && !overlay.classList.contains('hidden')) close(); });
    }
    function action(act, id) {
        syncCash();
        if (act === 'boost1' || act === 'boostpack') {
            const n = act === 'boost1' ? 1 : BOOST_PACK.n, price = boostCost(act !== 'boost1');
            if (G.cash < price) return toast(`You need ${money(price - G.cash)} more`);
            G.cash -= price; G.boosts += n; save(); toast(`⚡ +${n} boost${n > 1 ? 's' : ''}!`, true); return render();
        }
        if (act === 'shuffle') {
            G.shuffle = Object.assign({}, G.shuffle, { [id]: !(G.shuffle && G.shuffle[id]) });
            if (G.shuffle[id]) { shuffleNow(); toast('🔀 Shuffle on: you get a random one each race', true); } else toast('Shuffle off');
            save(); return render();
        }
        const item = allItems().find(i => i.id === id); if (!item) return;
        if (act === 'play') {
            if (!playFn(item.id)) return toast('🔇 Sound is off. Turn it on in the lobby to hear it');
            overlay.querySelectorAll('.sr-snd-play.playing').forEach(b => b.classList.remove('playing'));
            const b = overlay.querySelector(`.sr-snd-play[data-id="${item.id}"]`); if (b) { b.classList.add('playing'); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove('playing'), (item.len || 6) * 1000); }
            return;
        }
        if (act === 'buy') {
            const cost = priceOf(item);
            if (G.cash < cost) return toast(`You need ${money(cost - G.cash)} more`);
            G.cash -= cost; G.owned.push(item.id);
            equipItem(item);
            save(); toast(`🎉 ${item.name} unlocked and equipped!`, true); return render();
        }
        if (act === 'equip' && owns(item)) { equipItem(item); const k = kindOf(item); const wasOn = G.shuffle && G.shuffle[k]; if (wasOn) G.shuffle = Object.assign({}, G.shuffle, { [k]: false }); save(); toast(`✓ ${item.name} equipped${wasOn ? ' · shuffle off' : ''}`, true); return render(); }
    }
    let toastT = 0;
    function toast(msg, good) {
        const el = overlay.querySelector('.sr-gar-toast') || overlay.querySelector('.sr-gar-card').appendChild(Object.assign(document.createElement('div'), { className: 'sr-gar-toast' }));
        el.textContent = msg; el.classList.toggle('good', !!good); el.classList.add('show');
        clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1600);
    }
    function shuffleBar() {
        const k = KIND_OF_TAB[tab]; if (!k || mode !== 'hangar') return '';
        const on = !!(G.shuffle && G.shuffle[k]), n = KIND_LIST[k]().filter(owns).length;
        const what = { skin: 'rockets', trail: 'trails', sound: 'victory sounds' }[k];
        return `<div class="sr-shuffle${on ? ' on' : ''}"><div><b>🔀 Shuffle my ${what}</b><span>${n < 2 ? `Own 2 or more ${what} to shuffle` : on ? 'A random one each race · equipping one turns shuffle off' : 'Get a random one of yours every race'}</span></div>
            <button class="sr-shuffle-tog" data-act="shuffle" data-id="${k}" ${n < 2 && !on ? 'disabled' : ''} aria-pressed="${on}"><i></i></button></div>`;
    }
    function render() { syncCash();
        overlay.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
        overlay.querySelector('#sr-gar-wallet').innerHTML = `<span>💰 <b>${money(G.cash)}</b></span><span>⚡ <b>${G.boosts}</b></span>`;
        const tabs = mode === 'shop' ? [['rockets', '🚀 Rockets'], ['trails', '🔥 Trails'], ['sounds', '🎵 Sounds'], ['boosts', '⚡ Boosts']] : [['rockets', '🚀 Rockets'], ['trails', '🔥 Trails'], ['sounds', '🎵 Sounds'], ['challenges', '🏅 Challenges']];
        if (!tabs.some(t => t[0] === tab)) tab = 'rockets';
        overlay.querySelector('#sr-gar-tabs').innerHTML = tabs.map(([k, l]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('');
        const body = overlay.querySelector('#sr-gar-body');
        if (tab === 'boosts') { body.innerHTML = dealsHtml() + boostsHtml(); return; }
        if (tab === 'challenges') { body.innerHTML = challengesHtml(); paintPreviews(); return; }
        if (tab === 'sounds') {
            const items = mode === 'shop' ? SOUNDS.filter(i => i.price > 0) : SOUNDS.filter(owns);
            body.innerHTML = (mode === 'shop' ? dealsHtml() : shuffleBar()) + `<div class="sr-gar-hint">🎵 Your victory sound plays when you land on the Moon in <b>1st place</b>. Press ▶ to hear one.</div>`
                + `<div class="sr-gar-grid">${items.map(soundCardHtml).join('')}</div>`;
            return;
        }
        const list = tab === 'rockets' ? SKINS : TRAILS;
        // shop: things for sale you don't own yet · hangar: everything you own + challenge rewards
        const items = mode === 'shop' ? list.filter(i => i.price > 0).sort((a, b) => a.price - b.price) : list.filter(i => owns(i) || i.challenge);
        body.innerHTML = (mode === 'hangar' ? shuffleBar() + `<div class="sr-gar-hint">Pick what you fly. Locked items unlock from 🏅 challenges or the 🛒 shop.</div>` : dealsHtml() + `<div class="sr-gar-hint">Win races to earn cash: 1st ${money(PAYOUT[0])} · 2nd ${money(PAYOUT[1])} · 3rd ${money(PAYOUT[2])} · 4th ${money(PAYOUT[3])} · others ${money(LAST_PAY)}. First race each day: +${money(DAILY_BONUS)}.</div>`)
            + `<div class="sr-gar-grid">${items.map(i => cardHtml(i, tab === 'rockets')).join('')}</div>`;
        paintPreviews();
    }
    function cardHtml(item, isSkin) {
        const equipped = isSkin ? G.skin === item.id : G.trail === item.id;
        const own = owns(item), shuf = mode === 'hangar' && G.shuffle && G.shuffle[isSkin ? 'skin' : 'trail'];
        let foot;
        if (equipped) foot = `<div class="sr-gar-eq">${shuf ? '🔀 UP NEXT' : '✓ EQUIPPED'}</div>`;
        else if (own) foot = `<button class="sr-btn sr-btn-ghost sr-gar-btn" data-act="equip" data-id="${item.id}">Equip</button>`;
        else if (item.challenge) {
            const c = CHALLENGES[item.challenge], v = Math.min(c.get(S()) || 0, c.goal);
            foot = `<div class="sr-gar-lock">🔒 ${esc(c.label)}</div><div class="sr-gar-bar"><i style="width:${(v / c.goal * 100).toFixed(1)}%"></i></div><div class="sr-gar-prog">${c.money ? money(v) : v} / ${c.money ? money(c.goal) : c.goal}</div>`;
        } else {
            const cost = priceOf(item), sale = cost < item.price;
            foot = `<button class="sr-btn ${G.cash >= cost ? 'sr-btn-main' : 'sr-btn-ghost'} sr-gar-btn" data-act="buy" data-id="${item.id}">${sale ? `<s>${money(item.price)}</s> ` : ''}${money(cost)}</button>`;
        }
        const pct = !own && deals().off[item.id], star = pct && deals().list[0].item === item;
        return `<div class="sr-gar-item${equipped ? ' eq' : ''}${own ? '' : ' locked'}${item.legend ? ' legend' : ''}${item.mythic ? ' mythic' : ''}${item.anim ? ' anim' : ''}${pct ? ' sale' : ''}${star ? ' dotd' : ''}">${pct ? `<div class="sr-gar-ribbon">${star ? '⭐ ' : ''}-${pct}%</div>` : ''}
            <canvas class="sr-gar-prev" data-${isSkin ? 'skin' : 'trail'}="${item.id}" width="220" height="110"></canvas>
            <div class="sr-gar-name">${esc(item.name)}${item.mythic ? ' <span class="sr-gar-tag my">✦ MYTHIC</span>' : item.legend ? ' <span class="sr-gar-tag lg">★ LEGENDARY</span>' : item.challenge ? ' <span class="sr-gar-tag">CHALLENGE</span>' : item.anim ? ' <span class="sr-gar-tag an">✨ ANIMATED</span>' : ''}</div>
            ${foot}</div>`;
    }
    function soundCardHtml(item) {
        const equipped = isEquipped(item), own = owns(item);
        let foot;
        if (equipped) foot = `<div class="sr-gar-eq">${G.shuffle && G.shuffle.sound && mode === 'hangar' ? '🔀 UP NEXT' : '✓ EQUIPPED'}</div>`;
        else if (own) foot = `<button class="sr-btn sr-btn-ghost sr-gar-btn" data-act="equip" data-id="${item.id}">Equip</button>`;
        else { const cost = priceOf(item), sale = cost < item.price; foot = `<button class="sr-btn ${G.cash >= cost ? 'sr-btn-main' : 'sr-btn-ghost'} sr-gar-btn" data-act="buy" data-id="${item.id}">${sale ? `<s>${money(item.price)}</s> ` : ''}${money(cost)}</button>`; }
        const pct = !own && deals().off[item.id], star = pct && deals().list[0].item === item;
        return `<div class="sr-gar-item sr-gar-sound${equipped ? ' eq' : ''}${own ? '' : ' locked'}${pct ? ' sale' : ''}${star ? ' dotd' : ''}">${pct ? `<div class="sr-gar-ribbon">${star ? '⭐ ' : ''}-${pct}%</div>` : ''}
            <button class="sr-snd-play" data-act="play" data-id="${item.id}" aria-label="Play ${esc(item.name)}"><span class="sr-snd-icon">${item.icon}</span><span class="sr-snd-btn">▶</span></button>
            <div class="sr-gar-name">${esc(item.name)}</div>
            <div class="sr-snd-desc">${esc(item.desc)}</div>${item.credit ? `<div class="sr-snd-credit">🎵 ${esc(item.credit)}</div>` : ''}
            ${foot}</div>`;
    }
    function boostsHtml() {
        const o = deals().boostOff, b1 = boostCost(false), bp = boostCost(true), was = (n, v) => o ? `<s>${money(n)}</s> ${money(v)}` : money(v);
        return `<div class="sr-gar-boost">
            <div class="sr-gar-boost-icon">⚡</div>
            <div class="sr-gar-boost-txt"><b>BOOST</b><br>Skip any question with <b>no penalty</b>, and it counts as <b>1 correct answer</b>. Up to ${BOOSTS_PER_RACE} per race. Press <b>Enter with an empty box</b> (or the ⚡ button) during a race. (Not allowed in the official daily race, so the leaderboard stays fair.)</div>
            <div class="sr-gar-have">You have <b>${G.boosts}</b></div>
            <div class="sr-gar-boost-btns">
                <button class="sr-btn ${G.cash >= b1 ? 'sr-btn-main' : 'sr-btn-ghost'} sr-boost-buy" data-act="boost1"><span class="bb-n">1 boost</span><span class="bb-p">${was(BOOST_PRICE, b1)}</span></button>
                <button class="sr-btn ${G.cash >= bp ? 'sr-btn-main' : 'sr-btn-ghost'} sr-boost-buy" data-act="boostpack"><span class="bb-n">${BOOST_PACK.n} boosts</span><span class="bb-p">${was(BOOST_PACK.price, bp)}</span><small>save ${money(b1 * BOOST_PACK.n - bp)}</small></button>
            </div></div>`;
    }
    function challengesHtml() {
        const rows = allItems().filter(i => i.challenge).map(i => {
            const c = CHALLENGES[i.challenge], v = Math.min(c.get(S()) || 0, c.goal), done = v >= c.goal, isSkin = SKINS.includes(i);
            return `<div class="sr-gar-ch${done ? ' done' : ''}${i.legend ? ' legend' : ''}${i.mythic ? ' mythic' : ''}"><canvas class="sr-gar-prev sm" data-${isSkin ? 'skin' : 'trail'}="${i.id}" width="132" height="66"></canvas>
                <div class="sr-gar-ch-txt"><b>${i.mythic ? '<span class="sr-gar-tag my">✦ MYTHIC</span> ' : i.legend ? '<span class="sr-gar-tag lg">★ LEGENDARY</span> ' : ''}${esc(c.label)}</b><span>Reward: ${esc(i.name)} ${isSkin ? 'rocket' : 'trail'}</span>
                <div class="sr-gar-bar"><i style="width:${(v / c.goal * 100).toFixed(1)}%"></i></div></div>
                <div class="sr-gar-ch-n">${!done && /^win\d/.test(i.challenge) && G.winStreak ? `<small>now: ${G.winStreak}🔥</small><br>` : ''}${done ? '✅' : (c.money ? money(v) : v) + ' / ' + (c.money ? money(c.goal) : c.goal)}</div></div>`;
        });
        return `<div class="sr-gar-list">${rows.join('')}</div>`;
    }
    // previews: rockets fly with your equipped trail; trails are shown on your equipped rocket
    function paintPreviews(t = performance.now()) {
        if (!drawFn || !overlay) return;
        overlay.querySelectorAll('canvas.sr-gar-prev').forEach(cv => {
            const c = cv.getContext('2d'), W = cv.width, H = cv.height;
            c.clearRect(0, 0, W, H);
            const sk = cv.dataset.skin ? skin(cv.dataset.skin) : skin(G.skin), tr = cv.dataset.trail ? trail(cv.dataset.trail) : trail(G.trail);
            // a few drifting stars
            c.fillStyle = 'rgba(226,232,240,0.5)';
            for (let i = 0; i < 9; i++) { const x = (i * 53 + t / 25) % W, y = (i * 37) % H; c.fillRect(W - x, y, 1.4, 1.4); }
            drawFn(c, W * (sk.legend ? 0.56 : 0.6), H * 0.5 + Math.sin(t / 400 + W) * 3, H / (sk.legend ? 50 : sk.anim ? 42 : 36), '#38bdf8', { skin: sk, trail: tr, flame: 0.75, t });
        });
    }
    let lastTick = 0;
    function loop() {
        paintPreviews();
        const t = performance.now();
        if (t - lastTick > 15000) { lastTick = t; const el = overlay && overlay.querySelector('#sr-deals-left'); if (el) { if (dealCache && dealCache.day !== localDay()) render(); else el.textContent = endsIn(); } }
        anim = requestAnimationFrame(loop);
    }

    // the lobby's wallet line
    function walletHtml() { return `<span title="Cash">💰 <b>${money(G.cash)}</b></span> <span class="sr-wallet-sep">·</span> <span title="Boosts">⚡ <b>${G.boosts}</b></span>`; }

    window.SRGarage = {
        PAYOUT, LAST_PAY, BOOSTS_PER_RACE, SKINS, TRAILS, SOUNDS,
        victory: () => (SOUNDS.some(x => x.id === G.victory) && owns(SOUNDS.find(x => x.id === G.victory)) ? G.victory : 'snd_classic'),
        setPlayer: fn => { playFn = fn; },
        get cash() { syncCash(); return G.cash; }, get boosts() { return G.boosts; }, get usedThisRace() { return G.usedThisRace || 0; },
        skin: id => skin(id || G.skin), trail: id => trail(id || G.trail),
        equipped: () => ({ skin: G.skin, trail: G.trail }),
        // random cosmetics for computer racers (seeded so everyone in a room sees the same)
        botLook: r => ({ skin: SKINS[Math.floor(r() * 9)].id, trail: TRAILS[Math.floor(r() * 5)].id }),
        setStats: fn => { statsFn = fn; }, setDrawer: fn => { drawFn = fn; }, onChange: fn => { onChange = fn; },
        deals, raceStarting, raceEnded, newUnlocksSinceStart, canBoost, useBoost, open, close, walletHtml, money,
        _reset: () => { G = fresh(); save(); },
    };
})();
