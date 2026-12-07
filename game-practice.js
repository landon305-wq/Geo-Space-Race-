// ==========================================
// GEO-SPACERACE: PRACTICE MODE
// A separate game from Elimination and the Daily Challenge.
//   Maps:  USA (50 states) · Europe (47 countries) · World (197 countries)
//   Modes: STATES / COUNTRIES  - "Find Texas"           (local personal best)
//          CAPITALS (HARD)     - "Austin is the capital of...?"  (online leaderboard)
// Rules: one life, no names on the map, every place comes up once in a random order.
// Tap a place once to select it (yellow), tap it again to lock it in.
// ==========================================
window.practiceGame = (function () {

    // ---------- ONLINE LEADERBOARD (same Supabase project as the other modes) ----------
    const SUPABASE_URL = 'https://ccjlpsapefnnikbschpj.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_q1GbjeHYP7X3Z3DTz4Eftg_0L2toKwO';

    let supabaseClient = null;
    let currentUserId = null;
    if (window.supabase && SUPABASE_URL && SUPABASE_KEY) {
        try {
            supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: 'sb-practice-auth' } });
            initAuth();
        } catch (e) { console.warn('[Practice] Supabase init warning:', e); }
    }
    async function initAuth() {
        if (!supabaseClient) return;
        try {
            const { data: { session } } = await supabaseClient.auth.getSession();
            if (session) currentUserId = session.user.id;
            else {
                const { data, error } = await supabaseClient.auth.signInAnonymously();
                if (!error && data && data.user) currentUserId = data.user.id;
            }
        } catch (err) { console.warn('[Practice] Anonymous auth failed:', err); }
    }

    // ---------- SETTINGS ----------
    const REGIONS = {
        usa:    { label: 'USA',    flag: '🇺🇸', unit: 'States',    one: 'state',   map: 'us-states.geojson',          table: 'usa_capitals_leaderboard' },
        europe: { label: 'EUROPE', flag: '🇪🇺', unit: 'Countries', one: 'country', map: 'europe-countries.geojson',   table: 'europe_capitals_leaderboard' },
        world:  { label: 'WORLD',  flag: '🌍', unit: 'Countries', one: 'country', map: 'world-countries.geojson?v=7', table: 'world_capitals_leaderboard' }
    };
    // drawn flags for the map tabs (flag emojis show up as plain letters on Windows)
    const FLAG_USA = '<svg viewBox="0 0 38 20" class="prac-flag" width="38" height="20"><rect width="38" height="20" fill="#fff"/><path d="M0 0H38V1.54H0ZM0 3.08H38V4.62H0ZM0 6.15H38V7.69H0ZM0 9.23H38V10.77H0ZM0 12.31H38V13.85H0ZM0 15.38H38V16.92H0ZM0 18.46H38V20H0Z" fill="#b22234"/><rect width="15.2" height="10.77" fill="#3c3b6e"/></svg>';
    const FLAG_EU = '<svg viewBox="0 0 30 20" class="prac-flag" width="30" height="20"><rect width="30" height="20" fill="#003399"/><g fill="#ffcc00"><circle cx="15.00" cy="4.00" r="0.9"/><circle cx="18.00" cy="4.80" r="0.9"/><circle cx="20.20" cy="7.00" r="0.9"/><circle cx="21.00" cy="10.00" r="0.9"/><circle cx="20.20" cy="13.00" r="0.9"/><circle cx="18.00" cy="15.20" r="0.9"/><circle cx="15.00" cy="16.00" r="0.9"/><circle cx="12.00" cy="15.20" r="0.9"/><circle cx="9.80" cy="13.00" r="0.9"/><circle cx="9.00" cy="10.00" r="0.9"/><circle cx="9.80" cy="7.00" r="0.9"/><circle cx="12.00" cy="4.80" r="0.9"/></g></svg>';
    const BEST_KEY = (region, type) => `geo_practice_best_${region}_${type}`;
    const LAST_KEY = 'geo_practice_last_choice';
    const REVEAL_DELAY_MS = 1600;   // how long the right answer shows on the map before the results card

    // ---------- CAPITALS ----------
    const US_CAPITALS = {
        'Alabama': 'Montgomery', 'Alaska': 'Juneau', 'Arizona': 'Phoenix', 'Arkansas': 'Little Rock', 'California': 'Sacramento',
        'Colorado': 'Denver', 'Connecticut': 'Hartford', 'Delaware': 'Dover', 'Florida': 'Tallahassee', 'Georgia': 'Atlanta',
        'Hawaii': 'Honolulu', 'Idaho': 'Boise', 'Illinois': 'Springfield', 'Indiana': 'Indianapolis', 'Iowa': 'Des Moines',
        'Kansas': 'Topeka', 'Kentucky': 'Frankfort', 'Louisiana': 'Baton Rouge', 'Maine': 'Augusta', 'Maryland': 'Annapolis',
        'Massachusetts': 'Boston', 'Michigan': 'Lansing', 'Minnesota': 'Saint Paul', 'Mississippi': 'Jackson', 'Missouri': 'Jefferson City',
        'Montana': 'Helena', 'Nebraska': 'Lincoln', 'Nevada': 'Carson City', 'New Hampshire': 'Concord', 'New Jersey': 'Trenton',
        'New Mexico': 'Santa Fe', 'New York': 'Albany', 'North Carolina': 'Raleigh', 'North Dakota': 'Bismarck', 'Ohio': 'Columbus',
        'Oklahoma': 'Oklahoma City', 'Oregon': 'Salem', 'Pennsylvania': 'Harrisburg', 'Rhode Island': 'Providence', 'South Carolina': 'Columbia',
        'South Dakota': 'Pierre', 'Tennessee': 'Nashville', 'Texas': 'Austin', 'Utah': 'Salt Lake City', 'Vermont': 'Montpelier',
        'Virginia': 'Richmond', 'Washington': 'Olympia', 'West Virginia': 'Charleston', 'Wisconsin': 'Madison', 'Wyoming': 'Cheyenne'
    };
    const EUROPE_CAPITALS = {
        'Albania': 'Tirana', 'Andorra': 'Andorra la Vella', 'Austria': 'Vienna', 'Belarus': 'Minsk', 'Belgium': 'Brussels',
        'Bosnia and Herzegovina': 'Sarajevo', 'Bulgaria': 'Sofia', 'Croatia': 'Zagreb', 'Cyprus': 'Nicosia', 'Czechia': 'Prague',
        'Denmark': 'Copenhagen', 'Estonia': 'Tallinn', 'Finland': 'Helsinki', 'France': 'Paris', 'Germany': 'Berlin',
        'Greece': 'Athens', 'Hungary': 'Budapest', 'Iceland': 'Reykjavík', 'Ireland': 'Dublin', 'Italy': 'Rome',
        'Kosovo': 'Pristina', 'Latvia': 'Riga', 'Liechtenstein': 'Vaduz', 'Lithuania': 'Vilnius', 'Luxembourg': 'Luxembourg City',
        'Malta': 'Valletta', 'Moldova': 'Chișinău', 'Monaco': 'Monaco', 'Montenegro': 'Podgorica', 'Netherlands': 'Amsterdam',
        'North Macedonia': 'Skopje', 'Norway': 'Oslo', 'Poland': 'Warsaw', 'Portugal': 'Lisbon', 'Romania': 'Bucharest',
        'Russia': 'Moscow', 'San Marino': 'City of San Marino', 'Serbia': 'Belgrade', 'Slovakia': 'Bratislava', 'Slovenia': 'Ljubljana',
        'Spain': 'Madrid', 'Sweden': 'Stockholm', 'Switzerland': 'Bern', 'Turkey': 'Ankara', 'Ukraine': 'Kyiv',
        'United Kingdom': 'London', 'Vatican City': 'Vatican City'
    };
    const WORLD_CAPITALS = Object.assign({}, EUROPE_CAPITALS, {
        'Afghanistan': 'Kabul', 'Algeria': 'Algiers', 'Angola': 'Luanda', 'Antigua and Barbuda': "Saint John's", 'Argentina': 'Buenos Aires',
        'Armenia': 'Yerevan', 'Australia': 'Canberra', 'Azerbaijan': 'Baku', 'Bahamas': 'Nassau', 'Bahrain': 'Manama',
        'Bangladesh': 'Dhaka', 'Barbados': 'Bridgetown', 'Belize': 'Belmopan', 'Benin': 'Porto-Novo', 'Bhutan': 'Thimphu',
        'Bolivia': 'Sucre / La Paz', 'Botswana': 'Gaborone', 'Brazil': 'Brasília', 'Brunei': 'Bandar Seri Begawan', 'Burkina Faso': 'Ouagadougou',
        'Burundi': 'Gitega', 'Cambodia': 'Phnom Penh', 'Cameroon': 'Yaoundé', 'Canada': 'Ottawa', 'Cape Verde': 'Praia',
        'Central African Republic': 'Bangui', 'Chad': "N'Djamena", 'Chile': 'Santiago', 'China': 'Beijing', 'Colombia': 'Bogotá',
        'Comoros': 'Moroni', 'Costa Rica': 'San José', "Côte d'Ivoire": 'Yamoussoukro', 'Cuba': 'Havana',
        'Democratic Republic of the Congo': 'Kinshasa', 'Djibouti': 'Djibouti', 'Dominica': 'Roseau', 'Dominican Republic': 'Santo Domingo',
        'Ecuador': 'Quito', 'Egypt': 'Cairo', 'El Salvador': 'San Salvador', 'Equatorial Guinea': 'Ciudad de la Paz', 'Eritrea': 'Asmara',
        'Eswatini': 'Mbabane', 'Ethiopia': 'Addis Ababa', 'Fiji': 'Suva', 'Gabon': 'Libreville', 'Gambia': 'Banjul',
        'Georgia': 'Tbilisi', 'Ghana': 'Accra', 'Grenada': "St. George's", 'Guatemala': 'Guatemala City', 'Guinea': 'Conakry',
        'Guinea-Bissau': 'Bissau', 'Guyana': 'Georgetown', 'Haiti': 'Port-au-Prince', 'Honduras': 'Tegucigalpa', 'India': 'New Delhi',
        'Indonesia': 'Jakarta', 'Iran': 'Tehran', 'Iraq': 'Baghdad', 'Israel': 'Jerusalem', 'Jamaica': 'Kingston',
        'Japan': 'Tokyo', 'Jordan': 'Amman', 'Kazakhstan': 'Astana', 'Kenya': 'Nairobi', 'Kiribati': 'South Tarawa',
        'Kuwait': 'Kuwait City', 'Kyrgyzstan': 'Bishkek', 'Laos': 'Vientiane', 'Lebanon': 'Beirut', 'Lesotho': 'Maseru',
        'Liberia': 'Monrovia', 'Libya': 'Tripoli', 'Madagascar': 'Antananarivo', 'Malawi': 'Lilongwe', 'Malaysia': 'Kuala Lumpur',
        'Maldives': 'Malé', 'Mali': 'Bamako', 'Marshall Islands': 'Majuro', 'Mauritania': 'Nouakchott', 'Mauritius': 'Port Louis',
        'Mexico': 'Mexico City', 'Micronesia': 'Palikir', 'Mongolia': 'Ulaanbaatar', 'Morocco': 'Rabat', 'Mozambique': 'Maputo',
        'Myanmar': 'Naypyidaw', 'Namibia': 'Windhoek', 'Nauru': 'Yaren', 'Nepal': 'Kathmandu', 'New Zealand': 'Wellington',
        'Nicaragua': 'Managua', 'Niger': 'Niamey', 'Nigeria': 'Abuja', 'North Korea': 'Pyongyang', 'Oman': 'Muscat',
        'Pakistan': 'Islamabad', 'Palau': 'Ngerulmud', 'Palestine': 'Ramallah', 'Panama': 'Panama City', 'Papua New Guinea': 'Port Moresby',
        'Paraguay': 'Asunción', 'Peru': 'Lima', 'Philippines': 'Manila', 'Qatar': 'Doha', 'Republic of the Congo': 'Brazzaville',
        'Rwanda': 'Kigali', 'Saint Kitts and Nevis': 'Basseterre', 'Saint Lucia': 'Castries', 'Saint Vincent and the Grenadines': 'Kingstown',
        'Samoa': 'Apia', 'Saudi Arabia': 'Riyadh', 'Senegal': 'Dakar', 'Seychelles': 'Victoria', 'Sierra Leone': 'Freetown',
        'Singapore': 'Singapore', 'Solomon Islands': 'Honiara', 'Somalia': 'Mogadishu', 'South Africa': 'Pretoria', 'South Korea': 'Seoul',
        'South Sudan': 'Juba', 'Sri Lanka': 'Sri Jayawardenepura Kotte', 'Sudan': 'Khartoum', 'Suriname': 'Paramaribo', 'Syria': 'Damascus',
        'São Tomé and Príncipe': 'São Tomé', 'Taiwan': 'Taipei', 'Tajikistan': 'Dushanbe', 'Tanzania': 'Dodoma', 'Thailand': 'Bangkok',
        'Timor-Leste': 'Dili', 'Togo': 'Lomé', 'Tonga': "Nukuʻalofa", 'Trinidad and Tobago': 'Port of Spain', 'Tunisia': 'Tunis',
        'Turkmenistan': 'Ashgabat', 'Tuvalu': 'Funafuti', 'Uganda': 'Kampala', 'United Arab Emirates': 'Abu Dhabi',
        'United States': 'Washington, D.C.', 'Uruguay': 'Montevideo', 'Uzbekistan': 'Tashkent', 'Vanuatu': 'Port Vila',
        'Venezuela': 'Caracas', 'Vietnam': 'Hanoi', 'Yemen': 'Sanaa', 'Zambia': 'Lusaka', 'Zimbabwe': 'Harare'
    });
    const CAPITALS = { usa: US_CAPITALS, europe: EUROPE_CAPITALS, world: WORLD_CAPITALS };

    // ---------- STATE ----------
    let pRegion = 'usa';
    let pType = 'places';          // 'places' (states / countries) or 'capitals' (hard mode)
    let pMap = null, pKind = null;
    let pEntries = [];
    let pDeck = [], pIdx = 0, pTarget = null;
    let pFound = new Set();
    let pSelected = null, pWrongEntry = null, pMissedEntry = null;
    let pRunning = false;
    let pLives = 1, pMissed = new Set(), pLock = false, pLabels = [];
    let pLastResult = null;
    let pAudio = null;
    let pBuilding = null;
    const boards = {};

    try {
        const last = JSON.parse(localStorage.getItem(LAST_KEY) || '{}');
        if (REGIONS[last.region]) pRegion = last.region;
        if (validType(pRegion, last.type)) pType = last.type;
    } catch (e) {}

    const $ = id => document.getElementById(id);
    function validType(region, type) {
        return ['places', 'capitals', 'typing', 'typecap'].includes(type);
    }
    const isTyping = () => pType === 'typing' || pType === 'typecap';
    const capsAsked = (type = pType) => type === 'capitals' || type === 'typecap';
    const startLives = () => pType === 'places' ? 1 : 3;
    const US_CODES = { Alabama:'AL',Alaska:'AK',Arizona:'AZ',Arkansas:'AR',California:'CA',Colorado:'CO',Connecticut:'CT',Delaware:'DE',Florida:'FL',Georgia:'GA',Hawaii:'HI',Idaho:'ID',Illinois:'IL',Indiana:'IN',Iowa:'IA',Kansas:'KS',Kentucky:'KY',Louisiana:'LA',Maine:'ME',Maryland:'MD',Massachusetts:'MA',Michigan:'MI',Minnesota:'MN',Mississippi:'MS',Missouri:'MO',Montana:'MT',Nebraska:'NE',Nevada:'NV','New Hampshire':'NH','New Jersey':'NJ','New Mexico':'NM','New York':'NY','North Carolina':'NC','North Dakota':'ND',Ohio:'OH',Oklahoma:'OK',Oregon:'OR',Pennsylvania:'PA','Rhode Island':'RI','South Carolina':'SC','South Dakota':'SD',Tennessee:'TN',Texas:'TX',Utah:'UT',Vermont:'VT',Virginia:'VA',Washington:'WA','West Virginia':'WV',Wisconsin:'WI',Wyoming:'WY' };
    const norm = s => String(s || '').trim().toLowerCase();
    const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
    const isHard = () => pType === 'capitals';

    function getBest(region = pRegion, type = pType) { return Number(localStorage.getItem(BEST_KEY(region, type))) || 0; }
    function setBest(v, region = pRegion, type = pType) { try { localStorage.setItem(BEST_KEY(region, type), String(v)); } catch (e) {} }
    function totalFor(region, type) {
        if (capsAsked(type)) return Object.keys(CAPITALS[region]).length;
        return { usa: 50, europe: 47, world: 197 }[region];
    }
    function typeLabel(region = pRegion, type = pType) {
        return type === 'capitals' ? 'CAPITALS' : type === 'typing' ? 'TYPE THE NAME' : type === 'typecap' ? 'TYPE THE CAPITAL' : REGIONS[region].unit.toUpperCase();
    }
    // what one thing in this run is called ("state", "river", "sea or ocean"...)
    function oneName(region = pRegion, type = pType) {
        return REGIONS[region].one;
    }

    function board(region) {
        if (!boards[region] && window.GeoLeaderboard) {
            boards[region] = window.GeoLeaderboard.create({
                table: REGIONS[region].table,
                localKey: `geo_practice_capitals_lb_${region}`,
                unit: 'Capitals',
                getClient: () => supabaseClient,
                getUserId: () => currentUserId,
                ensureAuth: initAuth,
                getTotal: () => totalFor(region, 'capitals')
            });
        }
        return boards[region];
    }

    // ---------- SOUND ----------
    // use the same sounds as the Elimination modes (playSound in index.html) so clicks sound identical
    const SHARED_SOUND = { ok: 'confirm', good: 'correct', bad: 'wrong' };
    function beep(type) {
        if (SHARED_SOUND[type] && typeof window.playSound === 'function') {
            try { window.playSound(SHARED_SOUND[type]); } catch (e) {}
            return;
        }
        try {
            if (!pAudio) pAudio = new (window.AudioContext || window.webkitAudioContext)();
            if (pAudio.state === 'suspended') pAudio.resume();
            const now = pAudio.currentTime;
            const osc = pAudio.createOscillator();
            const gain = pAudio.createGain();
            if (type === 'good') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(523.25, now);
                osc.frequency.setValueAtTime(783.99, now + 0.08);
                gain.gain.setValueAtTime(0.14, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
            } else if (type === 'bad') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.linearRampToValueAtTime(80, now + 0.45);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
            } else if (type === 'win') {
                osc.type = 'triangle';
                [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => osc.frequency.setValueAtTime(f, now + i * 0.12));
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
            } else {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(900, now + 0.1);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
            }
            osc.connect(gain); gain.connect(pAudio.destination);
            osc.start(now); osc.stop(now + 0.75);
        } catch (e) {}
    }

    // ---------- SCREEN ----------
    function ensureScreen() {
        if ($('practice-screen')) return;
        const el = document.createElement('div');
        el.id = 'practice-screen';
        el.className = 'screen';
        el.innerHTML = `
            <div class="prac-wrap">
                <header class="prac-hud">
                    <button id="prac-home-btn" class="space-btn secondary-btn prac-small-btn">🏠 Home</button>
                    <div class="prac-title" id="prac-title">PRACTICE</div>
                    <button id="prac-mode-btn" class="space-btn secondary-btn prac-small-btn">⚙️ Mode</button>
                </header>
                <div class="prac-prompt" id="prac-prompt">Choose a practice mode</div>
                <div class="prac-tap-hint" id="prac-tap-hint">Tap a ${'place'} once to select it, then tap it again to lock it in.</div>
                <form class="prac-type-form hidden" id="prac-type-form" autocomplete="off">
                    <input id="prac-input" type="text" autocomplete="off" autocorrect="off" autocapitalize="words" spellcheck="false" placeholder="Type your answer…" maxlength="60">
                    <button type="submit" class="space-btn prac-small-btn" id="prac-enter">⏎ ENTER</button>
                    <button type="button" class="space-btn secondary-btn prac-small-btn" id="prac-skip">🤷 SKIP</button>
                </form>
                <div class="prac-progress">
                    <span class="prac-life" id="prac-life">❤️ 1 LIFE</span>
                    <div class="prac-bar"><div class="prac-bar-fill" id="prac-bar-fill"></div></div>
                    <span class="prac-count" id="prac-count">0 / 0</span>
                </div>
                <div class="prac-map-wrap">
                    <div id="practice-map"></div>
                    <div class="prac-loading hidden" id="prac-loading">Loading map...</div>
                </div>
            </div>

            <!-- SETUP -->
            <div id="prac-setup" class="modal hidden">
                <div class="modal-content prac-card">
                    <div class="prac-kicker">📚 PRACTICE MODE</div>
                    <h2>PICK YOUR MAP</h2>
                    <div class="prac-picker" id="prac-region-picker">
                        <button type="button" class="prac-pick" data-region="usa">${FLAG_USA}<span>USA</span></button>
                        <button type="button" class="prac-pick" data-region="europe">${FLAG_EU}<span>EUROPE</span></button>
                        <button type="button" class="prac-pick" data-region="world">🌍<span>WORLD</span></button>
                    </div>
                    <div class="prac-types" id="prac-land-types">
                        <button type="button" class="prac-type" data-type="places">
                            <span class="prac-type-name" id="prac-type-places-name">🗺️ STATES</span>
                            <span class="prac-type-sub" id="prac-type-places-sub">Find each state on the map</span>
                            <span class="prac-type-best" id="prac-type-places-best">Best: 0 / 50</span>
                        </button>
                        <button type="button" class="prac-type hard" data-type="capitals">
                            <span class="prac-type-name">🏛️ CAPITALS <em>🏆 RANKED</em></span>
                            <span class="prac-type-sub" id="prac-type-capitals-sub">Find the state for each capital</span>
                            <span class="prac-type-best" id="prac-type-capitals-best">Best: 0 / 50 · 🏆 Leaderboard</span>
                        </button>
                        <button type="button" class="prac-type typing" data-type="typing">
                            <span class="prac-type-name">✍️ TYPE THE NAME <em class="new">NEW</em></span>
                            <span class="prac-type-sub" id="prac-type-typing-sub">A state lights up. Type its name!</span>
                            <span class="prac-type-best" id="prac-type-typing-best">Best: 0 / 50</span>
                        </button>
                        <button type="button" class="prac-type typing" data-type="typecap">
                            <span class="prac-type-name">✍️ TYPE THE CAPITAL <em class="new">NEW</em></span>
                            <span class="prac-type-sub" id="prac-type-typecap-sub">Type the capital of each state</span>
                            <span class="prac-type-best" id="prac-type-typecap-best">Best: 0 / 50</span>
                        </button>
                    </div>
                    <ul class="prac-rules">
                        <li id="prac-rule-lives">❤️ <b>One life</b>: one wrong answer ends the run</li>
                        <li id="prac-rule-names">🚫 <b>No names</b> on the map</li>
                        <li id="prac-rule-tap">👆👆 Tap once to select, <b>tap again</b> to lock it in</li>
                        <li id="prac-rule-board">🏆 Capitals runs go on the <b>online leaderboard</b></li>
                    </ul>
                    <button id="prac-start-btn" class="space-btn">🚀 START PRACTICE</button>
                    <div class="prac-btn-row">
                        <button id="prac-setup-lb-btn" class="space-btn secondary-btn">🏆 LEADERBOARD</button>
                        <button id="prac-setup-home-btn" class="space-btn secondary-btn">🏠 HOME</button>
                    </div>
                </div>
            </div>

            <!-- RESULTS -->
            <div id="prac-results" class="modal hidden">
                <div class="modal-content prac-card">
                    <div class="prac-kicker" id="prac-res-kicker">PRACTICE</div>
                    <h2 id="prac-res-title">MISSION OVER</h2>
                    <div class="prac-res-score" id="prac-res-score">0 / 0</div>
                    <div class="prac-res-detail" id="prac-res-detail"></div>
                    <div class="prac-res-best" id="prac-res-best"></div>
                    <button id="prac-again-btn" class="space-btn">🔁 PLAY AGAIN</button>
                    <div class="prac-btn-row">
                        <button id="prac-map-btn" class="space-btn secondary-btn">🗺️ SEE MAP</button>
                        <button id="prac-change-btn" class="space-btn secondary-btn">⚙️ CHANGE MODE</button>
                    </div>
                    <div class="prac-btn-row">
                        <button id="prac-res-lb-btn" class="space-btn secondary-btn">🏆 LEADERBOARD</button>
                        <button id="prac-res-home-btn" class="space-btn secondary-btn">🏠 HOME</button>
                    </div>
                </div>
            </div>

            <!-- CAPITALS LEADERBOARD -->
            <div id="prac-lb" class="modal hidden">
                <div class="modal-content prac-card prac-lb-card">
                    <button id="prac-lb-close" class="lb-close-x" aria-label="Close leaderboard">✕</button>
                    <div class="prac-kicker">🏛️ CAPITALS · HARD MODE</div>
                    <h2>LEADERBOARD</h2>
                    <div class="prac-picker small" id="prac-lb-picker">
                        <button type="button" class="prac-pick" data-region="usa">${FLAG_USA}<span>USA</span></button>
                        <button type="button" class="prac-pick" data-region="europe">${FLAG_EU}<span>EUROPE</span></button>
                        <button type="button" class="prac-pick" data-region="world">🌍<span>WORLD</span></button>
                    </div>
                    <div class="prac-lb-note">🌙 A Moon landing = every capital answered with no mistakes</div>
                    <div id="prac-lb-list" class="prac-lb-list"></div>
                    <div class="prac-lb-name">
                        <span>Playing as: <b id="prac-lb-callsign">—</b></span>
                        <button id="prac-lb-rename" class="space-btn secondary-btn prac-small-btn">✏️ CHANGE NAME</button>
                    </div>
                </div>
            </div>

            <button id="prac-show-results" class="space-btn prac-float-btn hidden">📊 RESULTS</button>
        `;
        document.body.appendChild(el);

        $('prac-home-btn').onclick = goHome;
        $('prac-setup-home-btn').onclick = goHome;
        $('prac-res-home-btn').onclick = goHome;
        $('prac-mode-btn').onclick = () => { if (pRunning) abandonRun(); showSetup(); };
        $('prac-change-btn').onclick = showSetup;
        $('prac-start-btn').onclick = () => { beep('ok'); startRun(); };
        $('prac-again-btn').onclick = () => { beep('ok'); startRun(); };
        $('prac-setup-lb-btn').onclick = () => openLeaderboard(pRegion);
        $('prac-res-lb-btn').onclick = () => openLeaderboard(pRegion);
        $('prac-lb-close').onclick = () => $('prac-lb').classList.add('hidden');
        $('prac-type-form').onsubmit = e => { e.preventDefault(); submitTyped(); };
        $('prac-skip').onclick = () => { if (pRunning && !pLock) { beep('bad'); loseLife(null, 'skip'); } };
        $('prac-lb-rename').onclick = async () => {
            if (!window.GeoLeaderboard) return;
            await window.GeoLeaderboard.changeCallsign();
            setTimeout(() => renderLeaderboard(), 600);
        };
        $('prac-map-btn').onclick = () => {
            $('prac-results').classList.add('hidden');
            $('prac-show-results').classList.remove('hidden');
            if (pMap) setTimeout(() => pMap.invalidateSize(), 50);
        };
        $('prac-show-results').onclick = () => {
            $('prac-show-results').classList.add('hidden');
            $('prac-results').classList.remove('hidden');
        };
        el.querySelectorAll('#prac-region-picker .prac-pick').forEach(b => b.onclick = () => {
            beep('ok');
            pRegion = b.dataset.region;
            saveChoice();
            refreshSetup();
            ensureMap(pRegion).catch(err => console.warn(err));
        });
        el.querySelectorAll('.prac-type').forEach(b => b.onclick = () => {
            beep('ok');
            pType = b.dataset.type;
            saveChoice();
            refreshSetup();
        });
        el.querySelectorAll('#prac-lb-picker .prac-pick').forEach(b => b.onclick = () => { beep('ok'); renderLeaderboard(b.dataset.region); });
        window.addEventListener('resize', () => { if (pMap) pMap.invalidateSize(); });
    }

    function saveChoice() { try { localStorage.setItem(LAST_KEY, JSON.stringify({ region: pRegion, type: pType })); } catch (e) {} }

    function showScreen() {
        const home = $('home-screen');
        const game = $('game-screen');
        if (home) { home.classList.add('hidden'); home.style.display = 'none'; }
        if (game) { game.classList.remove('active'); game.style.display = 'none'; }
        const ps = $('practice-screen');
        ps.classList.add('active');
        ps.style.display = 'flex';
    }

    function goHome() {
        if (pRunning) abandonRun();
        ['prac-setup', 'prac-results', 'prac-lb'].forEach(id => $(id) && $(id).classList.add('hidden'));
        $('prac-show-results') && $('prac-show-results').classList.add('hidden');
        const ps = $('practice-screen');
        if (ps) { ps.classList.remove('active'); ps.style.display = 'none'; }
        const home = $('home-screen');
        if (home) { home.classList.remove('hidden'); home.style.display = ''; }
        if (window.refreshDailyHome) window.refreshDailyHome();
    }

    function refreshSetup() {
        const r = REGIONS[pRegion];
        document.querySelectorAll('#prac-region-picker .prac-pick').forEach(b => b.classList.toggle('active', b.dataset.region === pRegion));
        document.querySelectorAll('.prac-type').forEach(b => b.classList.toggle('active', b.dataset.type === pType));
        $('prac-type-places-name').textContent = '🗺️ ' + r.unit.toUpperCase();
        $('prac-type-places-sub').textContent = `Find every ${r.one} on the map`;
        $('prac-type-capitals-sub').textContent = `Find the ${r.one} for each capital city`;
        $('prac-type-places-best').textContent = `Best: ${getBest(pRegion, 'places')} / ${totalFor(pRegion, 'places')}`;
        $('prac-type-capitals-best').textContent = `Best: ${getBest(pRegion, 'capitals')} / ${totalFor(pRegion, 'capitals')} · 🏆 Leaderboard`;
        $('prac-type-typing-sub').textContent = `A ${r.one} lights up on the map. Type its name!`;
        $('prac-type-typecap-sub').textContent = `A ${r.one} lights up. Type its capital city!`;
        $('prac-type-typing-best').textContent = `Best: ${getBest(pRegion, 'typing')} / ${totalFor(pRegion, 'typing')}`;
        $('prac-type-typecap-best').textContent = `Best: ${getBest(pRegion, 'typecap')} / ${totalFor(pRegion, 'typecap')}`;
        const lv = startLives();
        $('prac-rule-lives').innerHTML = lv === 1 ? '❤️ <b>One life</b>: one wrong answer ends the run' : '❤️❤️❤️ <b>Three lives</b>: a miss shows you the answer and costs one life';
        $('prac-rule-names').innerHTML = pType === 'capitals' ? '🏷️ Every ' + r.one + ' is <b>named</b> on the map: you just need the capital' : isTyping() ? '✏️ <b>Spelling doesn\'t have to be perfect</b>: close typos still count' : '🚫 <b>No names</b> on the map';
        $('prac-rule-tap').innerHTML = isTyping() ? '⌨️ Type your answer and press <b>Enter</b>. Stuck? Hit Skip (costs a life)' : '👆👆 Tap once to select, <b>tap again</b> to lock it in';
        $('prac-rule-board').innerHTML = isHard()
            ? '🏆 This run goes on the <b>online leaderboard</b>'
            : '🏆 Pick <b>Capitals</b> to play for the online leaderboard';
        $('prac-start-btn').textContent = isHard() ? '🏛️ START CAPITALS' : isTyping() ? '✍️ START TYPING' : `🚀 START ${r.unit.toUpperCase()} PRACTICE`;
        $('prac-start-btn').classList.toggle('hard', isHard());
        $('prac-title').textContent = `${r.label} · ${typeLabel()}`;
    }

    function showSetup() {
        ensureScreen();
        showScreen();
        $('prac-results').classList.add('hidden');
        $('prac-show-results').classList.add('hidden');
        refreshSetup();
        $('prac-prompt').textContent = 'Choose a practice mode';
        $('prac-setup').classList.remove('hidden');
        ensureMap(pRegion).catch(err => console.warn(err));
    }

    // ---------- MAP ----------
    const STYLE_BASE = { color: '#38bdf8', weight: 1.2, fillColor: '#1e293b', fillOpacity: 0.95 };
    const STYLE_HOVER = { color: '#67e8f9', weight: 2, fillColor: '#334155', fillOpacity: 1 };
    const STYLE_FOUND = { color: '#86efac', weight: 1.6, fillColor: '#16a34a', fillOpacity: 0.95 };
    const STYLE_SELECTED = { color: '#fde68a', weight: 2.5, fillColor: '#f59e0b', fillOpacity: 0.95 };
    const STYLE_WRONG = { color: '#fca5a5', weight: 2.5, fillColor: '#b91c1c', fillOpacity: 0.95 };
    const STYLE_MISSED = { color: '#ffffff', weight: 3, fillColor: '#d97706', fillOpacity: 0.95 };
    const STYLE_GAVEUP = { color: '#fca5a5', weight: 1.4, fillColor: '#7f1d1d', fillOpacity: 0.85 };
    const STYLE_TARGET = { color: '#ffffff', weight: 3, fillColor: '#facc15', fillOpacity: 1 };

    function entryStyle(entry) {
        if (entry === pWrongEntry) return STYLE_WRONG;
        if (entry === pMissedEntry) return STYLE_MISSED;
        if (pFound.has(entry)) return STYLE_FOUND;
        if (pMissed.has(entry)) return STYLE_GAVEUP;
        if (pRunning && isTyping() && entry === pTarget) return STYLE_TARGET;
        if (pRunning && pSelected === entry) return window.GeoShop ? GeoShop.selectStyle(STYLE_SELECTED) : STYLE_SELECTED;
        return STYLE_BASE;
    }
    function applyStyle(entry, st) { entry.parts.forEach(p => p.layer.setStyle(p.tf(st))); }
    function paint(entry) { if (entry) applyStyle(entry, entryStyle(entry)); }
    function paintAll() { pEntries.forEach(paint); }

    function newEntry(name) {
        const entry = { name, norm: norm(name), parts: [] };
        pEntries.push(entry);
        return entry;
    }
    function addPart(entry, layer, tf) {
        entry.parts.push({ layer, tf: tf || (s => s) });
        layer.on('mouseover', () => { if (pRunning && entryStyle(entry) === STYLE_BASE) applyStyle(entry, STYLE_HOVER); });
        layer.on('mouseout', () => paint(entry));
        layer.on('click', e => { if (e && e.originalEvent) L.DomEvent.stopPropagation(e); handleClick(entry); });
    }
    function entryBounds(entry) {
        let b = null;
        entry.parts.forEach(p => {
            const lb = p.layer.getBounds ? p.layer.getBounds() : null;
            if (lb && lb.isValid && lb.isValid()) b = b ? b.extend(lb) : L.latLngBounds(lb.getSouthWest(), lb.getNorthEast());
        });
        return b;
    }

    const geoCache = {};
    let buildToken = 0;
    function ensureMap(region) {
        if (pMap && pKind === region) return Promise.resolve();
        if (pBuilding && pBuilding.region === region) return pBuilding.promise;
        const token = ++buildToken;
        const promise = (async () => {
            if (!window.L) throw new Error('Map library (Leaflet) did not load.');
            if (pMap) { pMap.remove(); pMap = null; }
            pEntries = [];
            pKind = region;
            $('prac-loading').classList.remove('hidden');
            try {
                if (!geoCache[region]) {
                    const res = await fetch(REGIONS[region].map);
                    if (!res.ok) throw new Error('Could not load ' + REGIONS[region].map);
                    geoCache[region] = await res.text();
                }
                if (token !== buildToken) return;   // the player switched maps while this one loaded
                const geo = JSON.parse(geoCache[region]);
                if (region === 'usa') buildUSA(geo);
                else if (region === 'europe') buildEurope(geo);
                else buildWorld(geo);
                fitMap();
                setTimeout(fitMap, 120);
            } finally {
                if (token === buildToken) {
                    $('prac-loading').classList.add('hidden');
                    pBuilding = null;
                }
            }
        })();
        pBuilding = { region, promise };
        return promise;
    }

    function baseMap(opts) {
        return L.map('practice-map', Object.assign({
            zoomControl: true, doubleClickZoom: false, attributionControl: false, zoomSnap: 0.25
        }, opts));
    }

    // USA: Alaska and Hawaii moved into insets so the whole country fits on screen
    const INSETS = {
        alaska: { lng: c => -124.5 + (c + 170) * 0.33, lat: c => 20.6 + (c - 51) * 0.45 },
        hawaii: { lng: c => c + 50.5, lat: c => c + 3.8 }
    };
    const HI_CENTER = [20.6 + 3.8, -157.3 + 50.5];
    function buildUSA(geo) {
        geo.features = (geo.features || []).filter(f => {
            const n = norm(f.properties && (f.properties.name || f.properties.NAME));
            return n && n !== 'puerto rico' && n !== 'district of columbia';
        });
        geo.features.forEach(f => {
            const key = norm(f.properties.name || f.properties.NAME);
            const t = INSETS[key];
            if (!t || !f.geometry) return;
            let polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
            if (key === 'alaska') polys = polys.filter(poly => poly[0].every(pt => pt[0] < 0));
            polys = polys.map(poly => poly.map(ring => ring.map(([x, y]) => [t.lng(x), t.lat(y)])));
            f.geometry = { type: 'MultiPolygon', coordinates: polys };
        });
        pMap = baseMap({ center: [37.8, -96], zoom: 4, minZoom: 2, maxZoom: 10 });
        L.geoJSON(geo, {
            style: () => STYLE_BASE,
            onEachFeature: (feature, layer) => {
                const name = feature.properties.name || feature.properties.NAME;
                const entry = newEntry(name);
                addPart(entry, layer);
                if (norm(name) === 'hawaii') {
                    // the islands are tiny, so Hawaii also gets a big round tap zone (no label)
                    const circle = L.circle(L.latLng(...HI_CENTER), { radius: 330000, interactive: true }).addTo(pMap);
                    addPart(entry, circle, s => ({ color: s.color, weight: 1.8, fillColor: s.fillColor, fillOpacity: (s === STYLE_BASE || s === STYLE_HOVER) ? 0.15 : 0.6, dashArray: '5 4' }));
                }
            }
        }).addTo(pMap);
        paintAll();
    }

    // EUROPE: tiny countries work like Global elimination mode - a small box drawn on the map itself
    // (it grows when you zoom in and shrinks when you zoom out), and Malta gets a dashed island zone.
    // The shapes are copied from world-countries.geojson so both maps match exactly.
    const EU_BOXES = {
        AD: [[1.295, 42.34], [1.865, 42.34], [1.865, 42.76], [1.295, 42.76], [1.295, 42.34]],
        LI: [[9.285, 46.98], [9.815, 46.98], [9.815, 47.34], [9.285, 47.34], [9.285, 46.98]],
        MC: [[7.171, 43.56], [7.669, 43.56], [7.669, 43.92], [7.171, 43.92], [7.171, 43.56]],
        SM: [[12.196, 43.75], [12.724, 43.75], [12.724, 44.13], [12.196, 44.13], [12.196, 43.75]],
        VA: [[12.208, 41.72], [12.692, 41.72], [12.692, 42.08], [12.208, 42.08], [12.208, 41.72]]
    };
    // Malta's real coastline (Europe's map file only has a rough oversized shape for it)
    const EU_SHAPES = {
        MT: [[[[14.568, 35.853], [14.532, 35.82], [14.438, 35.821], [14.352, 35.872], [14.352, 35.978], [14.449, 35.957], [14.539, 35.886], [14.568, 35.853]]], [[[14.312, 36.028], [14.254, 36.012], [14.193, 36.042], [14.179, 36.061], [14.262, 36.077], [14.305, 36.063], [14.319, 36.037], [14.312, 36.028]]]]
    };
    const EU_ZONES = {
        MT: [[14.299, 35.511], [14.2, 35.548], [14.124, 35.6], [14.04, 35.72], [13.887, 35.84], [13.833, 35.96], [13.83, 36.12], [13.872, 36.24], [13.953, 36.323], [14.101, 36.389], [14.348, 36.397], [14.496, 36.354], [14.677, 36.2], [14.852, 36.12], [14.928, 36.04], [14.963, 35.96], [14.963, 35.84], [14.928, 35.76], [14.744, 35.574], [14.645, 35.524], [14.546, 35.502], [14.299, 35.511]]
    };
    function buildEurope(geo) {
        pMap = baseMap({ center: [54.5, 14], zoom: 4, minZoom: 2.5, maxZoom: 11 });
        const abbrOf = f => String((f.properties && f.properties.abbr) || '').toUpperCase();
        const byAbbr = {};
        const entryOf = f => byAbbr[abbrOf(f)] || (byAbbr[abbrOf(f)] = newEntry(f.properties.name));
        const outline = (entry, ring, kind) => {
            const tf = kind === 'zone' ? zoneStyle : (s => ({ ...s }));
            const lyr = L.polygon(ring.map(([x, y]) => [y, x]), tf(STYLE_BASE)).addTo(pMap);
            addPart(entry, lyr, tf);
        };
        const feats = (geo.features || []).filter(f => f.properties && f.properties.name);
        // 1) island zones underneath, 2) real borders, 3) boxes for tiny countries on top (same order as Global)
        feats.forEach(f => { const z = EU_ZONES[abbrOf(f)]; if (z) outline(entryOf(f), z, 'zone'); });
        feats.forEach(f => {
            if (!f.geometry || EU_BOXES[abbrOf(f)]) return;   // tiny countries are only their square
            const entry = entryOf(f);
            const shape = EU_SHAPES[abbrOf(f)];
            const g = shape ? { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: shape } } : f;
            L.geoJSON(g, { style: () => STYLE_BASE }).eachLayer(l => { l.addTo(pMap); addPart(entry, l); });
        });
        feats.forEach(f => { const b = EU_BOXES[abbrOf(f)]; if (b) outline(entryOf(f), b, 'box'); });
        paintAll();
    }

    // WORLD: same map file as Global elimination - island countries get a dashed clickable zone,
    // tiny countries get a small square. No names are drawn.
    const zoneStyle = s => ({ ...s, weight: Math.max(1.1, (s.weight || 1) * 0.8), dashArray: '5 4', fillOpacity: (s.fillOpacity || 0) * 0.35 });
    const thinStyle = s => ({ ...s, weight: Math.max(0.6, (s.weight || 1) * 0.65) });
    function buildWorld(geo) {
        pMap = baseMap({
            center: [20, 10], zoom: 2, minZoom: 1, maxZoom: 8, zoomSnap: 0.5, zoomDelta: 1, wheelPxPerZoomLevel: 60,
            worldCopyJump: false, maxBounds: [[-75, -200], [85, 215]], maxBoundsViscosity: 1.0,
            renderer: L.canvas({ padding: 0.15, tolerance: 4 })
        });
        const byName = {};
        const entryFor = props => byName[props.name] || (byName[props.name] = newEntry(props.name));
        const outline = (entry, ring, kind) => {
            const tf = kind === 'zone' ? zoneStyle : thinStyle;
            const lyr = L.polygon(ring.map(([x, y]) => [y, x]), tf(STYLE_BASE)).addTo(pMap);
            addPart(entry, lyr, tf);
        };
        const feats = (geo.features || []).filter(f => f.properties && f.properties.name);
        feats.forEach(f => { if (!f.properties.neutral && f.properties.zones) f.properties.zones.forEach(r => outline(entryFor(f.properties), r, 'zone')); });
        feats.forEach(f => {
            const p = f.properties;
            if (!f.geometry || (p.box && !p.neutral)) return;   // tiny countries are only their square
            if (p.neutral) {
                L.geoJSON(f, { style: () => ({ color: '#334155', weight: 0.6, fillColor: '#0b1220', fillOpacity: 0.9, dashArray: '3 3' }), interactive: false }).addTo(pMap);
                return;
            }
            const entry = entryFor(p);
            L.geoJSON(f, { style: () => thinStyle(STYLE_BASE), smoothFactor: 1.5 }).eachLayer(l => { l.addTo(pMap); addPart(entry, l, thinStyle); });
        });
        feats.forEach(f => { if (!f.properties.neutral && f.properties.box) outline(entryFor(f.properties), f.properties.box, 'box'); });
        paintAll();
    }

    function fitMap() {
        if (!pMap) return;
        pMap.invalidateSize();
        if (pKind === 'world') pMap.fitBounds([[-56, -170], [78, 190]], { padding: [4, 4] });
        else if (pKind === 'europe') pMap.fitBounds([[34.5, -12], [66, 42]], { padding: [6, 6] });
        else pMap.fitBounds([[17.0, -125.0], [49.4, -66.5]], { padding: [6, 6] });
    }

    // ---------- GAME FLOW ----------
    function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    async function startRun() {
        ensureScreen();
        showScreen();
        ['prac-setup', 'prac-results', 'prac-lb'].forEach(id => $(id).classList.add('hidden'));
        $('prac-show-results').classList.add('hidden');
        refreshSetup();

        // capitals count for the leaderboard, so get the player's name before the run
        if (isHard() && window.GeoLeaderboard && !window.GeoLeaderboard.getCallsign()) {
            await window.GeoLeaderboard.ensureCallsign('Capitals mode counts for the leaderboard. What name should we show?');
        }

        try {
            await ensureMap(pRegion);
        } catch (err) {
            $('prac-prompt').textContent = 'ERROR: ' + err.message;
            return;
        }

        const caps = CAPITALS[pRegion] || {};
        pDeck = shuffle(pEntries.filter(e => !capsAsked() || caps[e.name]));
        pIdx = 0;
        pFound = new Set();
        pSelected = pWrongEntry = pMissedEntry = null;
        pLastResult = null;
        pRunning = true; pLock = false;
        pLives = startLives(); pMissed = new Set();
        $('prac-life').classList.remove('lost');
        updateLives();
        $('prac-type-form').classList.toggle('hidden', !isTyping());
        if (isTyping()) setFeedback('⌨️ Type your answer and press <b>Enter</b>. Small typos are OK!', '');
        setLabels(pType === 'capitals');
        fitMap();
        paintAll();
        nextTarget();
    }

    function promptHTML(entry) {
        if (pType === 'typing') return `✍️ Name the glowing ${REGIONS[pRegion].one}`;
        if (pType === 'typecap') return `✍️ What is the capital of <b>${esc(entry.name)}</b>?`;
        if (isHard()) {
            const cap = CAPITALS[pRegion][entry.name];
            return `🏛️ <b>${esc(cap)}</b> is the capital of which ${REGIONS[pRegion].one}?`;
        }
        return `📍 Find <b>${esc(entry.name)}</b>`;
    }

    function nextTarget() {
        pTarget = pDeck[pIdx];
        $('prac-prompt').innerHTML = promptHTML(pTarget);
        $('prac-prompt').classList.remove('flash-good');
        void $('prac-prompt').offsetWidth;
        if (pIdx > 0) $('prac-prompt').classList.add('flash-good');
        setHint();
        updateHud();
        if (isTyping()) {
            paintAll(); focusTarget(pTarget);
            const inp = $('prac-input'); inp.value = ''; inp.disabled = false; inp.placeholder = pType === 'typing' ? `Type the ${REGIONS[pRegion].one}'s name…` : 'Type the capital city…';
            if (!matchMedia('(pointer: coarse)').matches || pIdx === 0) inp.focus();
        }
    }

    function updateLives() {
        const L = $('prac-life'); const max = startLives();
        L.textContent = max === 1 ? (pLives ? '❤️ 1 LIFE' : '💔 0 LIVES') : '❤️'.repeat(pLives) + '🖤'.repeat(max - pLives);
        L.classList.toggle('lost', pLives <= 0);
    }
    function updateHud() {
        const total = pDeck.length || totalFor(pRegion, pType);
        $('prac-count').textContent = `${pFound.size} / ${total}`;
        $('prac-bar-fill').style.width = (total ? (pFound.size / total) * 100 : 0) + '%';
    }

    function setHint() {
        const h = $('prac-tap-hint');
        if (isTyping()) return;   // typing modes use the hint line for ✅ / ❌ feedback
        if (pSelected) {
            h.innerHTML = '👆 <b>Tap it again</b> to lock it in, or tap a different one';
            h.classList.add('armed');
        } else {
            h.innerHTML = `Tap a ${oneName()} once to select it, then <b>tap it again</b> to lock it in`;
            h.classList.remove('armed');
        }
    }

    function handleClick(entry) {
        if (!pRunning || pLock || isTyping() || !entry || pFound.has(entry) || pMissed.has(entry)) return;
        if (pSelected !== entry) {
            const prev = pSelected;
            pSelected = entry;
            paint(prev);
            paint(entry);
            beep('ok');
            setHint();
            return;
        }
        // second tap on the same place: lock it in
        pSelected = null;
        if (entry === pTarget) {
            pFound.add(entry);
            paint(entry);
            beep('good');
            pIdx++;
            if (pIdx >= pDeck.length) { updateHud(); return finishRun(true); }
            nextTarget();
        } else {
            beep('bad');
            loseLife(entry);
        }
    }

    // a wrong answer (or a skip): lose a life, show the right answer, then move on or end the run
    function loseLife(wrongEntry, why) {
        pLives--; updateLives();
        pWrongEntry = wrongEntry || null; pMissedEntry = pTarget;
        paint(wrongEntry); paint(pTarget);
        const hint = $('prac-tap-hint');
        const ans = capsAsked() ? `${esc(CAPITALS[pRegion][pTarget.name])} (${esc(pTarget.name)})` : esc(pTarget.name);
        const msg = why === 'skip' ? `🤷 Skipped! It was <b>${ans}</b>` : `❌ Wrong! It was <b>${ans}</b>`;
        hint.classList.remove('hidden', 'armed'); hint.innerHTML = msg;
        if (isTyping()) { $('prac-input').disabled = true; setFeedback(msg, 'bad'); }
        showCorrectOnMap(pTarget);
        if (pLives <= 0) { pRunning = false; setTimeout(() => finishRun(false), REVEAL_DELAY_MS); return; }
        pLock = true;
        setTimeout(() => {
            if (!pRunning) return;
            pLock = false;
            const prevWrong = pWrongEntry;
            pMissed.add(pTarget); pWrongEntry = null; pMissedEntry = null;
            paint(prevWrong); paint(pTarget);
            if (isTyping()) setFeedback('⌨️ Type your answer and press <b>Enter</b>', '');
            pIdx++;
            if (pIdx >= pDeck.length) { updateHud(); return finishRun(true); }
            nextTarget();
        }, REVEAL_DELAY_MS);
    }

    // ---------- TYPING MODES: generous spell check ----------
    function setFeedback(html, kind) { const h = $('prac-tap-hint'); h.classList.remove('hidden'); h.innerHTML = html; h.classList.toggle('good', kind === 'good'); h.classList.toggle('bad', kind === 'bad'); }
    function ldist(a, b) { const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j;
        for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
        return d[m][n]; }
    const tol = len => len <= 3 ? 0 : len <= 5 ? 1 : len <= 9 ? 2 : len <= 14 ? 3 : 4;
    function judge(text) {
        const SR = window.SRAnswers; const cap = capsAsked();
        const want = cap ? CAPITALS[pRegion][pTarget.name] : pTarget.name;
        const pool = cap ? (pRegion === 'usa' ? 'stateCapitals' : 'countryCapitals') : (pRegion === 'usa' ? 'states' : 'countries');
        const nrm = SR ? SR.norm : (x => norm(x).normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
        const n = nrm(text); if (!n) return { kind: 'empty' };
        // every acceptable spelling of the right answer
        const wants = String(want).split(' / ').concat([want]);
        if (SR) {
            const canon = wants.map(w => SR.match(w, pool)).filter(Boolean);
            const got = SR.match(text, pool);
            if (got && canon.includes(got)) return { kind: 'right', close: !wants.some(w => nrm(w) === n) };
            const near = SR.nearAnswer(text, pool, canon);
            if (near) return { kind: 'right', close: true };
            if (got) return { kind: 'wrong', got };
        }
        for (const w of wants) { const k = nrm(w); if (k === n) return { kind: 'right' }; if (ldist(n, k) <= tol(k.length)) return { kind: 'right', close: true }; if (n.length >= 4 && k.startsWith(n) && n.length >= k.length * 0.6) return { kind: 'right', close: true }; }
        // a real name of some other place = wrong; anything else = "didn't recognize that", try again
        const others = cap ? Object.values(CAPITALS[pRegion]) : pEntries.map(e => e.name);
        const other = others.find(o => { const k = nrm(o); return k === n || ldist(n, k) <= Math.max(0, tol(k.length) - 1); });
        return other ? { kind: 'wrong', got: other } : { kind: 'unknown' };
    }
    function submitTyped() {
        if (!pRunning || pLock || !isTyping()) return;
        const inp = $('prac-input'); const text = inp.value; const r = judge(text);
        if (r.kind === 'empty') return;
        if (r.kind === 'unknown') { beep('ok'); setFeedback(`🤔 I don't recognize "<b>${esc(text.slice(0, 40))}</b>". Check the spelling and try again (no life lost)`, ''); inp.select(); inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); return; }
        if (r.kind === 'right') {
            const ans = capsAsked() ? CAPITALS[pRegion][pTarget.name] : pTarget.name;
            setFeedback(`✅ <b>${esc(ans)}</b>${r.close ? ' <span class="prac-close">(close enough!)</span>' : ''}`, 'good');
            pFound.add(pTarget); paint(pTarget); beep('good'); pIdx++;
            if (pIdx >= pDeck.length) { updateHud(); return finishRun(true); }
            nextTarget(); return;
        }
        beep('bad'); loseLife(null);
    }
    function focusTarget(entry) {
        if (!pMap || !entry) return;
        const b = entryBounds(entry); if (!b) return;
        const view = pMap.getBounds();
        const px = pMap.latLngToContainerPoint(b.getNorthEast()).distanceTo(pMap.latLngToContainerPoint(b.getSouthWest()));
        if (px < 22 || !view.contains(b)) pMap.flyToBounds(b, { padding: [90, 90], maxZoom: pKind === 'world' ? 5 : 6, duration: 0.7 });
    }

    // ---------- NAME LABELS (capitals mode) ----------
    function setLabels(on) {
        pLabels.forEach(l => l.marker.remove()); pLabels = [];
        if (pMap && pMap._pracLabelZoom) { pMap.off('zoomend', pMap._pracLabelZoom); pMap._pracLabelZoom = null; }
        if (!on || !pMap) return;
        pEntries.forEach(entry => {
            let best = null, bestA = -1;
            entry.parts.forEach(pt => { const lb = pt.layer.getBounds ? pt.layer.getBounds() : null; if (!lb || !lb.isValid()) return; const a = (lb.getNorth() - lb.getSouth()) * (lb.getEast() - lb.getWest()); if (a > bestA) { bestA = a; best = lb; } });
            if (!best) return;
            const short = pRegion === 'usa' ? (US_CODES[entry.name] || entry.name) : entry.name;
            const marker = L.marker(best.getCenter(), { interactive: false, keyboard: false, icon: L.divIcon({ className: 'prac-label', html: `<span>${esc(entry.name)}</span>`, iconSize: null }) }).addTo(pMap);
            pLabels.push({ marker, bounds: best, entry, full: entry.name, short });
        });
        const upd = () => pLabels.forEach(l => {
            const w = pMap.latLngToContainerPoint(l.bounds.getNorthEast()).x - pMap.latLngToContainerPoint(l.bounds.getSouthWest()).x;
            const el = l.marker.getElement(); if (!el) return; const span = el.firstChild;
            const fullW = l.full.length * 6.2, shortW = l.short.length * 6.2;
            if (w >= fullW * 0.85) { span.textContent = l.full; el.style.display = ''; }
            else if (w >= shortW * 0.9 || (pRegion === 'usa' && w >= 8)) { span.textContent = l.short === l.full ? l.full : l.short; el.style.display = (l.short === l.full && w < fullW * 0.5) ? 'none' : ''; }
            else el.style.display = 'none';
        });
        pMap._pracLabelZoom = upd; pMap.on('zoomend', upd); upd();
    }

    function showCorrectOnMap(entry) {
        if (!pMap || !entry) return;
        let n = 0;
        const blink = setInterval(() => {
            n++;
            applyStyle(entry, n % 2 ? STYLE_BASE : STYLE_MISSED);
            if (n >= 6) { clearInterval(blink); paint(entry); }
        }, 220);
        const b = entryBounds(entry);
        if (!b) return;
        const view = pMap.getBounds();
        // small or off-screen answers get zoomed to so the player can actually see them
        const tiny = pMap.latLngToContainerPoint(b.getNorthEast()).distanceTo(pMap.latLngToContainerPoint(b.getSouthWest())) < 30;
        if (tiny || !view.contains(b)) {
            pMap.flyToBounds(b, { padding: [60, 60], maxZoom: pKind === 'world' ? 5 : 6, duration: 0.8 });
        }
    }

    function finishRun(won) {
        pRunning = false;
        pSelected = null;
        const score = pFound.size;
        const total = pDeck.length;
        const prevBest = getBest();
        if (score > prevBest) setBest(score);
        pLastResult = { won, score, total, prevBest, wrong: pWrongEntry, missed: pMissedEntry };

        if (isHard() && score > 0) {
            const lb = board(pRegion);
            if (lb) lb.recordScore(score);
        }
        if (isTyping()) { $('prac-input').disabled = true; }
        paintAll();
        showResults();
    }

    // leaving in the middle of a run still saves the score (it can only be lower than finishing)
    function abandonRun() {
        if (!pRunning) return;
        pRunning = false;
        pSelected = null;
        const score = pFound.size;
        if (score > getBest()) setBest(score);
        if (isHard() && score > 0) {
            const lb = board(pRegion);
            if (lb) lb.recordScore(score);
        }
        paintAll();
    }

    function showResults() {
        const r = pLastResult;
        if (!r) return;
        const reg = REGIONS[pRegion];
        const perfect = r.won && r.score === r.total;
        $('prac-res-kicker').textContent = `${reg.label} · ${typeLabel()}${isHard() ? ' · 🏆 RANKED' : ' PRACTICE'}`;
        $('prac-res-title').textContent = perfect ? '🌙 PERFECT RUN!' : r.won ? '🏁 MISSION COMPLETE' : '💥 MISSION OVER';
        $('prac-res-score').textContent = `${r.score} / ${r.total}`;
        $('prac-res-score').classList.toggle('won', r.won);

        let detail = '';
        if (r.won && !perfect) {
            detail = `You made it through every ${oneName()} with <b>${pLives}</b> ${pLives === 1 ? 'life' : 'lives'} left. Missed ${r.total - r.score}.`;
        } else if (r.won) {
            detail = isTyping()
                ? `You typed <b>every ${capsAsked() ? 'capital' : oneName()}</b> without a single miss!`
                : isHard()
                ? `You named the ${reg.one} for <b>every capital</b> with no mistakes. That's a Moon landing on the leaderboard!`
                : `You found <b>every ${oneName()}</b> without a single mistake!`;
        } else if (isTyping() && r.missed) {
            const cap = capsAsked() ? CAPITALS[pRegion][r.missed.name] : null;
            detail = cap ? `The capital of <span class="good">${esc(r.missed.name)}</span> is <span class="good">${esc(cap)}</span>.` : `That one was <span class="good">${esc(r.missed.name)}</span>.`;
        } else if (r.wrong && r.missed) {
            const capList = CAPITALS[pRegion] || {};
            const cap = capList[r.missed.name];
            detail = isHard()
                ? `<b>${esc(cap)}</b> is the capital of <span class="good">${esc(r.missed.name)}</span>.<br>You picked <span class="bad">${esc(r.wrong.name)}</span>${capList[r.wrong.name] ? ` (capital: ${esc(capList[r.wrong.name])})` : ''}.`
                : `You were looking for <span class="good">${esc(r.missed.name)}</span>.<br>You picked <span class="bad">${esc(r.wrong.name)}</span>.`;
        }
        $('prac-res-detail').innerHTML = detail;

        const best = getBest();
        $('prac-res-best').innerHTML = r.score > r.prevBest
            ? `⭐ <b>New personal best!</b> ${best} / ${r.total}`
            : `Personal best: <b>${best}</b> / ${r.total}`;

        $('prac-res-lb-btn').style.display = isHard() ? '' : 'none';
        $('prac-results').classList.remove('hidden');
        if (r.won) beep('win');
    }

    // ---------- LEADERBOARD ----------
    let lbRegion = 'usa';
    function openLeaderboard(region) {
        ensureScreen();
        $('prac-lb').classList.remove('hidden');
        renderLeaderboard(region || lbRegion);
    }
    async function renderLeaderboard(region) {
        if (region) lbRegion = region;
        document.querySelectorAll('#prac-lb-picker .prac-pick').forEach(b => b.classList.toggle('active', b.dataset.region === lbRegion));
        const name = window.GeoLeaderboard ? window.GeoLeaderboard.getCallsign() : '';
        $('prac-lb-callsign').textContent = name || 'not set yet';
        $('prac-lb-rename').textContent = name ? '✏️ CHANGE NAME' : '✏️ SET NAME';
        const list = $('prac-lb-list');
        list.innerHTML = '<p class="prac-lb-loading">Loading telemetry data...</p>';
        const lb = board(lbRegion);
        const want = lbRegion;
        const html = lb ? await lb.buildHTML(false) : '<p class="prac-lb-loading">Leaderboard unavailable.</p>';
        if (want === lbRegion) list.innerHTML = html;
    }

    // ---------- PUBLIC ----------
    return {
        open() { showSetup(); },
        start(region, type) {
            if (REGIONS[region]) pRegion = region;
            if (validType(pRegion, type)) pType = type;
            saveChoice();
            startRun();
        },
        openLeaderboard,
        getBest
    };
})();
