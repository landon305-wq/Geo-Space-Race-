// GEO-SPACERACE · Reverse Trivia rule checker.
// Reads "structural" clues that aren't facts about one place: letters ("starts with Z"), regions ("an African country"),
// size and population ("largest country in Africa", "more people than Canada"), neighbors, coastlines, islands, hemispheres.
// Each rule turns into the set of places it fits, so we can say for sure whether a clue fits the answer.
window.AskRules = (function () {
    const A = window.SRAnswers, F = window.ASK_FACTS;
    const STATES = A.STATES.filter(s => s !== 'Puerto Rico' && s !== 'District of Columbia'), COUNTRIES = A.COUNTRIES.slice();
    const deacc = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
    const low = s => deacc(s).toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"');
    const letters = s => low(s).replace(/[^a-z]/g, '');
    const multi = id => new Set((F.multi.find(m => m.id === id) || { all: [] }).all);
    const S = (...xs) => new Set(xs);

    // ---------- data ----------
    // population in millions (countries ~2024, states 2020 census)
    const POP = { Afghanistan: 41, Albania: 2.8, Algeria: 46, Andorra: 0.08, Angola: 37, 'Antigua and Barbuda': 0.09, Argentina: 46, Armenia: 3, Australia: 27, Austria: 9.1, Azerbaijan: 10.2, Bahamas: 0.41, Bahrain: 1.5, Bangladesh: 173,
        Barbados: 0.28, Belarus: 9.1, Belgium: 11.8, Belize: 0.41, Benin: 14, Bhutan: 0.79, Bolivia: 12.4, 'Bosnia and Herzegovina': 3.2, Botswana: 2.7, Brazil: 212, Brunei: 0.46, Bulgaria: 6.4, 'Burkina Faso': 23, Burundi: 14,
        Cambodia: 17.6, Cameroon: 29, Canada: 41, 'Cape Verde': 0.52, 'Central African Republic': 5.9, Chad: 19, Chile: 19.7, China: 1410, Colombia: 52.9, Comoros: 0.87, 'Costa Rica': 5.2, Croatia: 3.9, Cuba: 11, Cyprus: 1.3,
        Czechia: 10.9, "Côte d'Ivoire": 31, 'Democratic Republic of the Congo': 109, Denmark: 6, Djibouti: 1.2, Dominica: 0.07, 'Dominican Republic': 11.4, Ecuador: 18, Egypt: 116, 'El Salvador': 6.3, 'Equatorial Guinea': 1.9,
        Eritrea: 3.7, Estonia: 1.37, Eswatini: 1.2, Ethiopia: 129, Fiji: 0.93, Finland: 5.6, France: 68.5, Gabon: 2.5, Gambia: 2.8, Georgia: 3.7, Germany: 84, Ghana: 34, Greece: 10.4, Grenada: 0.12, Guatemala: 18.4, Guinea: 14.5,
        'Guinea-Bissau': 2.2, Guyana: 0.83, Haiti: 11.8, Honduras: 10.8, Hungary: 9.6, Iceland: 0.39, India: 1440, Indonesia: 281, Iran: 91, Iraq: 46, Ireland: 5.3, Israel: 9.9, Italy: 59, Jamaica: 2.8, Japan: 124, Jordan: 11.5,
        Kazakhstan: 20.6, Kenya: 56, Kiribati: 0.13, Kosovo: 1.6, Kuwait: 4.9, Kyrgyzstan: 7.2, Laos: 7.8, Latvia: 1.87, Lebanon: 5.8, Lesotho: 2.3, Liberia: 5.6, Libya: 7.4, Liechtenstein: 0.04, Lithuania: 2.9, Luxembourg: 0.67,
        Madagascar: 31.9, Malawi: 21.7, Malaysia: 35.6, Maldives: 0.53, Mali: 24.5, Malta: 0.56, 'Marshall Islands': 0.04, Mauritania: 5.2, Mauritius: 1.27, Mexico: 131, Micronesia: 0.11, Moldova: 2.4, Monaco: 0.039, Mongolia: 3.5,
        Montenegro: 0.62, Morocco: 38, Mozambique: 34.6, Myanmar: 54.5, Namibia: 3, Nauru: 0.012, Nepal: 29.7, Netherlands: 18, 'New Zealand': 5.3, Nicaragua: 7, Niger: 27, Nigeria: 233, 'North Korea': 26.5, 'North Macedonia': 1.8,
        Norway: 5.6, Oman: 5.3, Pakistan: 251, Palau: 0.018, Palestine: 5.5, Panama: 4.5, 'Papua New Guinea': 10.6, Paraguay: 6.9, Peru: 34, Philippines: 115.8, Poland: 36.6, Portugal: 10.6, Qatar: 3.1, 'Republic of the Congo': 6.3,
        Romania: 19, Russia: 144, Rwanda: 14.3, 'Saint Kitts and Nevis': 0.047, 'Saint Lucia': 0.18, 'Saint Vincent and the Grenadines': 0.1, Samoa: 0.22, 'San Marino': 0.034, 'Saudi Arabia': 33.9, Senegal: 18.5, Serbia: 6.6,
        Seychelles: 0.13, 'Sierra Leone': 8.6, Singapore: 6, Slovakia: 5.4, Slovenia: 2.1, 'Solomon Islands': 0.82, Somalia: 19, 'South Africa': 63, 'South Korea': 51.7, 'South Sudan': 11.9, Spain: 48.6, 'Sri Lanka': 21.9, Sudan: 50,
        Suriname: 0.63, Sweden: 10.6, Switzerland: 9, Syria: 24, 'São Tomé and Príncipe': 0.23, Taiwan: 23.4, Tajikistan: 10.6, Tanzania: 68.6, Thailand: 71.7, 'Timor-Leste': 1.4, Togo: 9.5, Tonga: 0.1, 'Trinidad and Tobago': 1.5,
        Tunisia: 12.3, Turkey: 85.5, Turkmenistan: 7.5, Tuvalu: 0.01, Uganda: 50, Ukraine: 37, 'United Arab Emirates': 10.9, 'United Kingdom': 69, 'United States': 340, Uruguay: 3.4, Uzbekistan: 36.4, Vanuatu: 0.33,
        'Vatican City': 0.0008, Venezuela: 28.4, Vietnam: 101, Yemen: 40.6, Zambia: 21.3, Zimbabwe: 16.6 };
    const SPOP = { Alabama: 5.02, Alaska: 0.73, Arizona: 7.15, Arkansas: 3.01, California: 39.5, Colorado: 5.77, Connecticut: 3.61, Delaware: 0.99, Florida: 21.5, Georgia: 10.7, Hawaii: 1.46, Idaho: 1.84, Illinois: 12.8, Indiana: 6.79,
        Iowa: 3.19, Kansas: 2.94, Kentucky: 4.51, Louisiana: 4.66, Maine: 1.36, Maryland: 6.18, Massachusetts: 7.03, Michigan: 10.08, Minnesota: 5.71, Mississippi: 2.96, Missouri: 6.15, Montana: 1.08, Nebraska: 1.96, Nevada: 3.1,
        'New Hampshire': 1.38, 'New Jersey': 9.29, 'New Mexico': 2.12, 'New York': 20.2, 'North Carolina': 10.4, 'North Dakota': 0.78, Ohio: 11.8, Oklahoma: 3.96, Oregon: 4.24, Pennsylvania: 13.0, 'Rhode Island': 1.1,
        'South Carolina': 5.12, 'South Dakota': 0.89, Tennessee: 6.91, Texas: 29.1, Utah: 3.27, Vermont: 0.64, Virginia: 8.63, Washington: 7.71, 'West Virginia': 1.79, Wisconsin: 5.89, Wyoming: 0.58 };
    // total area in km² (France: metropolitan)
    const AREA = { Afghanistan: 652230, Albania: 28748, Algeria: 2381741, Andorra: 468, Angola: 1246700, 'Antigua and Barbuda': 442, Argentina: 2780400, Armenia: 29743, Australia: 7692024, Austria: 83871, Azerbaijan: 86600,
        Bahamas: 13943, Bahrain: 780, Bangladesh: 147570, Barbados: 430, Belarus: 207600, Belgium: 30528, Belize: 22966, Benin: 114763, Bhutan: 38394, Bolivia: 1098581, 'Bosnia and Herzegovina': 51197, Botswana: 581730,
        Brazil: 8515767, Brunei: 5765, Bulgaria: 110879, 'Burkina Faso': 274200, Burundi: 27834, Cambodia: 181035, Cameroon: 475442, Canada: 9984670, 'Cape Verde': 4033, 'Central African Republic': 622984, Chad: 1284000,
        Chile: 756102, China: 9596961, Colombia: 1141748, Comoros: 1861, 'Costa Rica': 51100, Croatia: 56594, Cuba: 109884, Cyprus: 9251, Czechia: 78871, "Côte d'Ivoire": 322463, 'Democratic Republic of the Congo': 2344858,
        Denmark: 42933, Djibouti: 23200, Dominica: 751, 'Dominican Republic': 48671, Ecuador: 276841, Egypt: 1002450, 'El Salvador': 21041, 'Equatorial Guinea': 28051, Eritrea: 117600, Estonia: 45339, Eswatini: 17364,
        Ethiopia: 1104300, Fiji: 18274, Finland: 338424, France: 551695, Gabon: 267668, Gambia: 11295, Georgia: 69700, Germany: 357592, Ghana: 238533, Greece: 131957, Grenada: 344, Guatemala: 108889, Guinea: 245857,
        'Guinea-Bissau': 36125, Guyana: 214969, Haiti: 27750, Honduras: 112492, Hungary: 93028, Iceland: 103000, India: 3287263, Indonesia: 1904569, Iran: 1648195, Iraq: 438317, Ireland: 70273, Israel: 22072, Italy: 301340,
        Jamaica: 10991, Japan: 377975, Jordan: 89342, Kazakhstan: 2724900, Kenya: 580367, Kiribati: 811, Kosovo: 10887, Kuwait: 17818, Kyrgyzstan: 199951, Laos: 236800, Latvia: 64589, Lebanon: 10452, Lesotho: 30355,
        Liberia: 111369, Libya: 1759540, Liechtenstein: 160, Lithuania: 65300, Luxembourg: 2586, Madagascar: 587041, Malawi: 118484, Malaysia: 330803, Maldives: 300, Mali: 1240192, Malta: 316, 'Marshall Islands': 181,
        Mauritania: 1030700, Mauritius: 2040, Mexico: 1964375, Micronesia: 702, Moldova: 33846, Monaco: 2, Mongolia: 1564110, Montenegro: 13812, Morocco: 446550, Mozambique: 801590, Myanmar: 676578, Namibia: 825615, Nauru: 21,
        Nepal: 147181, Netherlands: 41850, 'New Zealand': 268021, Nicaragua: 130373, Niger: 1267000, Nigeria: 923768, 'North Korea': 120538, 'North Macedonia': 25713, Norway: 385207, Oman: 309500, Pakistan: 881913, Palau: 459,
        Palestine: 6020, Panama: 75417, 'Papua New Guinea': 462840, Paraguay: 406752, Peru: 1285216, Philippines: 300000, Poland: 312696, Portugal: 92212, Qatar: 11586, 'Republic of the Congo': 342000, Romania: 238397,
        Russia: 17098246, Rwanda: 26338, 'Saint Kitts and Nevis': 261, 'Saint Lucia': 616, 'Saint Vincent and the Grenadines': 389, Samoa: 2842, 'San Marino': 61, 'Saudi Arabia': 2149690, Senegal: 196722, Serbia: 77474,
        Seychelles: 459, 'Sierra Leone': 71740, Singapore: 728, Slovakia: 49035, Slovenia: 20273, 'Solomon Islands': 28896, Somalia: 637657, 'South Africa': 1221037, 'South Korea': 100210, 'South Sudan': 619745, Spain: 505990,
        'Sri Lanka': 65610, Sudan: 1861484, Suriname: 163820, Sweden: 450295, Switzerland: 41285, Syria: 185180, 'São Tomé and Príncipe': 964, Taiwan: 36193, Tajikistan: 143100, Tanzania: 945087, Thailand: 513120,
        'Timor-Leste': 14874, Togo: 56785, Tonga: 747, 'Trinidad and Tobago': 5128, Tunisia: 163610, Turkey: 783562, Turkmenistan: 488100, Tuvalu: 26, Uganda: 241550, Ukraine: 603550, 'United Arab Emirates': 83600,
        'United Kingdom': 242495, 'United States': 9833520, Uruguay: 176215, Uzbekistan: 448978, Vanuatu: 12189, 'Vatican City': 0.49, Venezuela: 916445, Vietnam: 331212, Yemen: 527968, Zambia: 752612, Zimbabwe: 390757,
        Alabama: 135767, Alaska: 1723337, Arizona: 295234, Arkansas: 137732, California: 423967, Colorado: 269601, Connecticut: 14357, Delaware: 6446, Florida: 170312, 'Georgia (US)': 153910, Hawaii: 28313, Idaho: 216443,
        Illinois: 149995, Indiana: 94326, Iowa: 145746, Kansas: 213100, Kentucky: 104656, Louisiana: 135659, Maine: 91633, Maryland: 32131, Massachusetts: 27336, Michigan: 250487, Minnesota: 225163, Mississippi: 125438,
        Missouri: 180540, Montana: 380831, Nebraska: 200330, Nevada: 286380, 'New Hampshire': 24214, 'New Jersey': 22591, 'New Mexico': 314917, 'New York': 141297, 'North Carolina': 139391, 'North Dakota': 183108, Ohio: 116098,
        Oklahoma: 181037, Oregon: 254799, Pennsylvania: 119280, 'Rhode Island': 4001, 'South Carolina': 82933, 'South Dakota': 199729, Tennessee: 109153, Texas: 695662, Utah: 219882, Vermont: 24906, Virginia: 110787,
        Washington: 184661, 'West Virginia': 62756, Wisconsin: 169635, Wyoming: 253335 };
    const areaOf = (p, map) => map === 'us' && p === 'Georgia' ? AREA['Georgia (US)'] : AREA[p];
    const ALIAS = { "Côte d'Ivoire": ['Ivory Coast'], Czechia: ['Czech Republic'], Eswatini: ['Swaziland'], Myanmar: ['Burma'], 'Timor-Leste': ['East Timor'], 'Cape Verde': ['Cabo Verde'],
        'Democratic Republic of the Congo': ['Congo', 'DR Congo'], 'Republic of the Congo': ['Congo'], 'United States': ['USA', 'America'], 'United Kingdom': ['Britain', 'Great Britain', 'UK'], Netherlands: ['Holland'],
        'North Macedonia': ['Macedonia'], Turkey: ['Turkiye'], 'Vatican City': ['Vatican'], Gambia: ['The Gambia'], Bahamas: ['The Bahamas'] };
    const names = p => [p].concat(ALIAS[p] || []);

    // regions
    const union = (...sets) => new Set(sets.flatMap(s => [...s]));
    const W = {
        africa: new Set([...multi('africa')].filter(x => x !== 'Spain' && x !== 'France')), europe: multi('europe'), asia: multi('asia'), sa: multi('sa'), oceania: multi('oceania'), ca: multi('camerica'), carib: multi('caribbean'), mideast: multi('mideast'), sea: multi('seasia'),
        nordic: multi('nordic'), westAfrica: multi('westAfrica'), southAsia: multi('southAsia'), centralAsia: multi('centralAsia'), eastAsia: multi('eastAsia'),
        northAfrica: S('Egypt', 'Libya', 'Tunisia', 'Algeria', 'Morocco', 'Sudan', 'Mauritania'),
        eastAfrica: S('Kenya', 'Tanzania', 'Uganda', 'Rwanda', 'Burundi', 'Ethiopia', 'Somalia', 'Djibouti', 'Eritrea', 'South Sudan', 'Madagascar', 'Mozambique', 'Malawi', 'Zambia', 'Zimbabwe', 'Comoros', 'Seychelles', 'Mauritius'),
        southernAfrica: S('South Africa', 'Namibia', 'Botswana', 'Zimbabwe', 'Zambia', 'Mozambique', 'Lesotho', 'Eswatini', 'Angola', 'Malawi', 'Madagascar'),
        centralAfrica: S('Cameroon', 'Central African Republic', 'Chad', 'Republic of the Congo', 'Democratic Republic of the Congo', 'Equatorial Guinea', 'Gabon', 'São Tomé and Príncipe', 'Angola'),
        scandinavia: S('Norway', 'Sweden', 'Denmark'), balkans: S('Albania', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Kosovo', 'Montenegro', 'North Macedonia', 'Serbia', 'Greece', 'Slovenia', 'Romania'),
        easternEurope: S('Poland', 'Czechia', 'Slovakia', 'Hungary', 'Romania', 'Bulgaria', 'Moldova', 'Ukraine', 'Belarus', 'Russia', 'Estonia', 'Latvia', 'Lithuania'),
        westernEurope: S('France', 'Belgium', 'Netherlands', 'Luxembourg', 'Germany', 'Switzerland', 'Austria', 'Liechtenstein', 'Monaco', 'United Kingdom', 'Ireland', 'Spain', 'Portugal', 'Andorra')
    };
    W.na = union(W.ca, W.carib, S('United States', 'Canada', 'Mexico'));
    W.latam = union(W.sa, W.ca, S('Mexico', 'Cuba', 'Dominican Republic', 'Haiti'));
    W.americas = union(W.na, W.sa);
    W.asiaAll = W.asia;
    const U = {
        newEngland: multi('newEngland'), midwest: multi('midwest'), rockies: multi('rockies'), plains: multi('plains'), pnw: multi('pnw'), gulf: multi('gulf'), greatLakes: multi('greatLakes'), atlantic: multi('atlantic'), pacific: multi('pacific'),
        south: S('Delaware', 'Maryland', 'Virginia', 'West Virginia', 'Kentucky', 'Tennessee', 'North Carolina', 'South Carolina', 'Georgia', 'Florida', 'Alabama', 'Mississippi', 'Arkansas', 'Louisiana', 'Oklahoma', 'Texas'),
        deepSouth: S('Alabama', 'Georgia', 'Louisiana', 'Mississippi', 'South Carolina'),
        northeast: S('Maine', 'New Hampshire', 'Vermont', 'Massachusetts', 'Rhode Island', 'Connecticut', 'New York', 'New Jersey', 'Pennsylvania'),
        midAtlantic: S('New York', 'New Jersey', 'Pennsylvania', 'Delaware', 'Maryland'),
        southwest: S('Arizona', 'New Mexico', 'Texas', 'Oklahoma', 'Nevada'),
        westCoast: S('California', 'Oregon', 'Washington'),
        west: S('Washington', 'Oregon', 'California', 'Nevada', 'Idaho', 'Montana', 'Wyoming', 'Utah', 'Colorado', 'Arizona', 'New Mexico', 'Alaska', 'Hawaii'),
        lower48: new Set(STATES.filter(s => s !== 'Alaska' && s !== 'Hawaii'))
    };
    const L = '(?<![a-z])', R = '(?![a-z])';
    // each region: [label, key, words]. A region only counts as "the place is in it": "in Africa", "an African country"
    const REGIONS = {
        world: [
            ['in North Africa', 'northAfrica', 'north(?:ern)? africa|north african'], ['in West Africa', 'westAfrica', 'west(?:ern)? africa|west african'], ['in East Africa', 'eastAfrica', 'east(?:ern)? africa|east african'],
            ['in southern Africa', 'southernAfrica', 'southern africa(?:n)?'], ['in Central Africa', 'centralAfrica', 'central africa(?:n)?(?! republic)'],
            ['in Africa', 'africa', 'african?(?! republic)'],
            ['in Southeast Asia', 'sea', 'south ?east(?:ern)? asian?'], ['in South Asia', 'southAsia', 'south asian?'], ['in Central Asia', 'centralAsia', 'central asian?'], ['in East Asia', 'eastAsia', 'east asian?'],
            ['in the Middle East', 'mideast', 'middle east(?:ern)?|mid ?east(?:ern)?'], ['in Asia', 'asia', 'asian?'],
            ['in Scandinavia', 'scandinavia', 'scandinavian?'], ['Nordic', 'nordic', 'nordic|nordics'], ['in the Balkans', 'balkans', 'balkans?|balkan'], ['in Eastern Europe', 'easternEurope', 'eastern europe(?:an)?'],
            ['in Western Europe', 'westernEurope', 'western europe(?:an)?'], ['in Europe', 'europe', 'europe(?:an)?'],
            ['in South America', 'sa', 'south american?'], ['in Central America', 'ca', 'central american?'], ['in Latin America', 'latam', 'latin american?'], ['in North America', 'na', 'north american?'],
            ['in the Caribbean', 'carib', 'caribbean'], ['in Oceania', 'oceania', 'oceania|pacific island|south pacific'], ['in the Americas', 'americas', 'americas']],
        us: [['in New England', 'newEngland', 'new england'], ['in the Midwest', 'midwest', 'mid ?west(?:ern)?'], ['in the Deep South', 'deepSouth', 'deep south(?:ern)?'],
            ['in the South', 'south', 'south(?:ern)?(?! carolina| dakota|west|east)|dixie'], ['in the Northeast', 'northeast', 'north ?east(?:ern)?'], ['Mid-Atlantic', 'midAtlantic', 'mid ?atlantic'],
            ['in the Southwest', 'southwest', 'south ?west(?:ern)?'], ['on the West Coast', 'westCoast', 'west coast'], ['on the East Coast', 'atlantic', 'east coast|eastern seaboard|atlantic coast'], ['in the Pacific Northwest', 'pnw', 'pacific north ?west|pnw'],
            ['a Great Plains state', 'plains', 'great plains|plains'], ['a Rocky Mountain state', 'rockies', 'rocky mountains?|rockies|rocky mountain'], ['on the Gulf Coast', 'gulf', 'gulf coast|gulf of mexico|gulf of america|gulf'],
            ['on the Great Lakes', 'greatLakes', 'great lakes?'], ['in the contiguous US', 'lower48', 'lower 48|contiguous (?:us|united states)'], ['in the West', 'west', 'west(?:ern)?(?! virginia| coast)']]
    };
    const regionRe = re => `${L}(?:(?:in|within|from|on|of|located in|part of) (?:the )?(?:continent of |region of )?(?:${re})${R}(?! (?:union|cup|league|championship|nations|games|countries? (?:invaded|colonized))\\b)|(?:${re}) (?:country|countries|nation|nations|state|states|island nation|island country|island)${R})`;
    const regionSet = (map, key) => map === 'us' ? U[key] : W[key];

    // ---------- shapes: area, bounding box ----------
    const geo = { us: null, world: null };
    async function ready(map) {
        if (geo[map]) return geo[map];
        const out = {};
        try {
            const r = await fetch(map === 'us' ? 'us-states.geojson' : 'world-countries.geojson?v=7'); const g = await r.json();
            g.features.forEach(f => {
                const n = f.properties && (f.properties.name || f.properties.NAME); if (!n || !f.geometry) return;
                let rings = f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates.map(p => p[0]) : [];
                if (n === 'Alaska') rings = rings.filter(rg => rg.every(p => p[0] < 0));
                let area = 0, minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
                rings.forEach(rg => { let a = 0, lat0 = rg.reduce((s, p) => s + p[1], 0) / rg.length, k = Math.cos(lat0 * Math.PI / 180);
                    for (let i = 1; i < rg.length; i++) a += (rg[i - 1][0] * rg[i][1] - rg[i][0] * rg[i - 1][1]);
                    area += Math.abs(a / 2) * k * 111.32 * 110.57;
                    rg.forEach(([x, y]) => { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }); });
                out[n] = { area, minX, maxX, minY, maxY };
            });
        } catch (e) {}
        return (geo[map] = out);
    }

    // ---------- reading the clue ----------
    const NUM = { zero: 0, no: 0, none: 0, one: 1, single: 1, only: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15 };
    const num = s => s == null ? NaN : /^\d+$/.test(s) ? +s : (NUM[s] != null ? NUM[s] : NaN);
    const ORD = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, fifth: 5, '5th': 5, sixth: 6, '6th': 6, seventh: 7, '7th': 7, eighth: 8, '8th': 8, ninth: 9, '9th': 9, tenth: 10, '10th': 10 };
    const LET = `(?:the )?(?:letter )?(?:(?:an?|the) (?=["']?[a-z]["']?(?![a-z])))?["']?([a-z])["']?${R}`;

    function placeAt(str, map) {   // a place named at the start of str (for "bigger than X")
        const s = ' ' + low(str).replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
        const pool = map === 'us' ? STATES : COUNTRIES;
        let best = null;
        pool.forEach(p => names(p).forEach(n => { const k = ' ' + low(n).replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim() + ' '; if (s.startsWith(k) || s.startsWith(' the' + k)) { if (!best || k.length > best.k.length) best = { p, k }; } }));
        return best && best.p;
    }

    async function check(text, target, map) {
        const pool = map === 'us' ? STATES : COUNTRIES, G = await ready(map), pop = map === 'us' ? SPOP : POP;
        const unit = map === 'us' ? 'state' : 'country', units = map === 'us' ? 'states' : 'countries';
        let t = ' ' + low(text).replace(/[?!.,;:()]/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
        const preds = [], spans = [];
        const add = (re, fn) => { let m; const rx = new RegExp(re, 'g'); while ((m = rx.exec(t))) { const p = fn(m); if (p) { p.set = new Set([...p.set].filter(x => pool.includes(x))); preds.push(p); spans.push(m[0]); } if (!rx.global) break; } };
        const where = fn => new Set(pool.filter(fn));
        const anyName = (p, fn) => names(p).some(n => fn(letters(n), low(n)));

        // --- letters ---
        add(`${L}(?:starts?|starting|begins?|beginning) and ends? with ${LET}`, m => ({ set: where(p => anyName(p, l => l[0] === m[1] && l.slice(-1) === m[1])), yes: `starts and ends with ${m[1].toUpperCase()}`, no: `doesn't start and end with ${m[1].toUpperCase()}`, kind: 'letter' }));
        add(`${L}(?:starts?|starting|begins?|beginning) and ends? with the same letter`, () => ({ set: where(p => anyName(p, l => l[0] === l.slice(-1))), yes: 'starts and ends with the same letter', no: "doesn't start and end with the same letter", kind: 'letter' }));
        add(`${L}(?:(?<!(?:starts?|begins?) and )ends? with the same letter(?: (?:it|that it|as it) (?:starts?|begins?)(?: with)?)?|same (?:first and last|last and first) letter|first and last letters? (?:are|is) the same)${R}`, () => ({ set: where(p => anyName(p, l => l[0] === l.slice(-1))), yes: 'starts and ends with the same letter', no: "doesn't start and end with the same letter", kind: 'letter' }));
        add(`${L}(?:starts?|starting|begins?|beginning|first letter is|first letter of (?:its|the) name is) (?:with |in )?(?:an? )?vowel`, () => ({ set: where(p => anyName(p, l => 'aeiou'.includes(l[0]))), yes: 'starts with a vowel', no: "doesn't start with a vowel", kind: 'letter' }));
        add(`${L}(?:(?:name )?(?:starts?|starting|begins?|beginning)(?! and) (?:with|in)|first letter(?: of (?:its|the) name)? is|first letter) ${LET}`, m => ({ set: where(p => anyName(p, l => l[0] === m[1])), yes: `starts with ${m[1].toUpperCase()}`, no: `doesn't start with ${m[1].toUpperCase()}`, kind: 'letter' }));
        add(`${L}(?:ends?|ending|last letter is) (?:with|in) (?:an? )?vowel`, () => ({ set: where(p => anyName(p, l => 'aeiou'.includes(l.slice(-1)))), yes: 'ends with a vowel', no: "doesn't end with a vowel", kind: 'letter' }));
        add(`${L}(?:(?<!starts and )ends?|ending|last letter is|last letters? (?:are|is)) (?:with |in )?(?:the )?(?:letters? )?(?:(?:an?) (?=["']?-?[a-z]["']?(?![a-z])))?["']?-?([a-z]{1,5})["']?${R}(?! letter| vowel)`, m => {
            if (/^(the|a|an|in|with|vowel|same|that|this|its|it|up|at|on)$/.test(m[1])) return null;
            return { set: where(p => anyName(p, l => l.endsWith(m[1]))), yes: `ends in "${m[1]}"`, no: `doesn't end in "${m[1]}"`, kind: 'letter' }; });
        add(`${L}(?:no|without|doesn'?t (?:have|contain|use)|does not (?:have|contain|use)|lacks?) (?:the |any )?(?:letter )?(?:(?:an?) (?=["']?[a-z]["']?(?![a-z])))?["']?([a-z])["']?(?:'?s)?${R}(?! (?:coast|ocean|sea|border|neighbo))`, m => {
            if (/^(a|i)$/.test(m[1]) && !/letter/.test(m[0])) return null;
            return { set: where(p => !anyName(p, l => l.includes(m[1]))), yes: `has no ${m[1].toUpperCase()} in its name`, no: `has ${/^[aeiou]/.test(m[1]) ? 'an' : 'a'} ${m[1].toUpperCase()} in its name`, kind: 'letter' }; });
        add(`${L}(?<!(?:starts?|ends?|begins?|starting|ending|beginning|and) )(?:has|have|with|contains?|containing|includes?|including|uses?)(?: the| a| an)? letter ["']?([a-z])["']?${R}`, m => ({ set: where(p => anyName(p, l => l.includes(m[1]))), yes: `has ${m[1].toUpperCase()} in its name`, no: `has no ${m[1].toUpperCase()} in its name`, kind: 'letter' }));
        add(`${L}(?:has|have|with|contains?|containing|includes?)(?: an?| the)? ["']?([a-z])["']? in (?:it|its name|it'?s name|the name|their name)${R}`, m => ({ set: where(p => anyName(p, l => l.includes(m[1]))), yes: `has ${m[1].toUpperCase()} in its name`, no: `has no ${m[1].toUpperCase()} in its name`, kind: 'letter' }));
        add(`${L}(?:double|two) (?:letters?|["']?([a-z])["']?(?:'?s)?)${R}(?! long| word| letter)`, m => m[1] ? { set: where(p => anyName(p, l => l.includes(m[1] + m[1]))), yes: `has a double ${m[1].toUpperCase()}`, no: `has no double ${m[1].toUpperCase()}`, kind: 'letter' }
            : { set: where(p => anyName(p, l => /(.)\1/.test(l))), yes: 'has a double letter', no: 'has no double letters', kind: 'letter' });
        add(`${L}(\\d+|${Object.keys(NUM).join('|')})[- ]letters?(?: long| word| name)?${R}|${L}(?:has|with|is|name is) (\\d+|${Object.keys(NUM).join('|')}) letters${R}`, m => { const n = num(m[1] || m[2]); if (!(n > 0)) return null;
            return { set: where(p => anyName(p, l => l.length === n)), yes: `has ${n} letters`, no: `doesn't have ${n} letters`, kind: 'letter' }; });
        add(`${L}(?:more than|over|at least) (\\d+|${Object.keys(NUM).join('|')}) letters${R}`, m => { const n = num(m[1]); return n > 0 && { set: where(p => anyName(p, l => l.length > n)), yes: `has more than ${n} letters`, no: `doesn't have more than ${n} letters`, kind: 'letter' }; });
        add(`${L}(?:fewer|less) than (\\d+|${Object.keys(NUM).join('|')}) letters${R}`, m => { const n = num(m[1]); return n > 0 && { set: where(p => anyName(p, l => l.length < n)), yes: `has fewer than ${n} letters`, no: `doesn't have fewer than ${n} letters`, kind: 'letter' }; });
        add(`${L}(one|single|two|three|four|five|\\d)[- ]words?${R}(?: name)?`, m => { const n = num(m[1]); if (!(n > 0)) return null;
            return { set: where(p => anyName(p, (l, raw) => raw.split(/[\s-]+/).filter(Boolean).length === n)), yes: `has a ${n}-word name`, no: `doesn't have a ${n}-word name`, kind: 'letter' }; });
        add(`${L}(?:more than one word|multi ?word|multiple words)${R}`, () => ({ set: where(p => low(p).split(/[\s-]+/).length > 1), yes: 'has a name with more than one word', no: 'has a one-word name', kind: 'letter' }));
        add(`${L}(longest|shortest) name${R}`, m => { const by = pool.slice().sort((a, b) => letters(a).length - letters(b).length); const best = m[1] === 'longest' ? letters(by[by.length - 1]).length : letters(by[0]).length;
            return { set: where(p => letters(p).length === best), yes: `has the ${m[1]} name`, no: `doesn't have the ${m[1]} name`, kind: 'super', famous: true }; });

        // --- regions ---
        (REGIONS[map] || []).forEach(([label, key, re]) => add(regionRe(re), () => { const s = regionSet(map, key); if (!s || !s.size) return null;
            return { set: s, yes: `is ${label}`, no: `isn't ${label}`, kind: 'region', region: key }; }));
        // a region word inside a longer region word only counts once ("southeast asia" also matches "asia" for countries anyway: same answer)

        // --- coast / landlocked / island / hemisphere ---
        const landlocked = map === 'us' ? where(p => !U.atlantic.has(p) && !U.pacific.has(p) && !U.gulf.has(p)) : multi('landlocked');
        add(`${L}(?:landlocked|land locked|no (?:coast|coastline|ocean|sea|beaches?)|(?:doesn'?t|does not|don'?t) (?:have|touch|border) (?:a |an |the |any )?(?:coast|coastline|ocean|sea))${R}`, () => ({ set: landlocked, yes: 'has no ocean coastline', no: 'has an ocean coastline', kind: 'geo' }));
        add(`${L}(?:coastal|has (?:a |an )?(?:coast|coastline|ocean coast)|on the (?:coast|ocean|sea)|touches the (?:ocean|sea))${R}`, () => ({ set: where(p => !landlocked.has(p)), yes: 'has a coastline', no: 'has no coastline', kind: 'geo' }));
        add(`${L}(?:island (?:nation|country|state)|(?:is|on) an island|made (?:up )?of islands|archipelago)${R}`, () => ({ set: map === 'us' ? S('Hawaii') : multi('island'), yes: 'is an island nation', no: "isn't an island nation", kind: 'geo' }));
        add(`${L}(northern|southern|eastern|western) hemisphere${R}|${L}(north|south) of the equator${R}`, m => { const h = m[1] || (m[2] === 'north' ? 'northern' : 'southern');
            const f = { northern: g => g.maxY > 0, southern: g => g.minY < 0, eastern: g => g.maxX > 0, western: g => g.minX < 0 }[h];
            return { set: where(p => G[p] && f(G[p])), yes: `is (at least partly) in the ${h} hemisphere`, no: `isn't in the ${h} hemisphere`, kind: 'geo' }; });

        // --- neighbors ---
        const adj = map === 'us' ? F.usAdj : F.wAdj, nb = p => (adj[p] || []).filter(x => pool.includes(x)).length;
        add(`${L}(?:borders?|bordering|touches|touching|neighbou?rs?) (?:exactly |only |just )?(\\d+|${Object.keys(NUM).join('|')}) (?:other )?(?:countries|country|states|state|nations?|neighbou?rs?)${R}`, m => { const n = num(m[1]); if (isNaN(n)) return null;
            return { set: where(p => nb(p) === n), yes: `borders ${n} other ${n === 1 ? unit : units}`, no: `doesn't border exactly ${n} ${n === 1 ? unit : units}`, kind: 'geo', n }; });
        add(`${L}(?:has|with) (?:exactly |only |just )?(\\d+|${Object.keys(NUM).join('|')}) (?:land )?(?:neighbou?rs?|neighbou?ring (?:countries|states)|bordering (?:countries|states)|borders)${R}`, m => { const n = num(m[1]); if (isNaN(n)) return null;
            return { set: where(p => nb(p) === n), yes: `has ${n} neighbor${n === 1 ? '' : 's'}`, no: `doesn't have ${n} neighbor${n === 1 ? '' : 's'}`, kind: 'geo' }; });
        add(`${L}(?:doesn'?t|does not|don'?t) (?:border|touch) any (?:other )?(?:countries|country|states|state)|${L}(?:no|zero) (?:land )?(?:neighbou?rs?|borders|bordering)${R}`, () => ({ set: where(p => nb(p) === 0), yes: `borders no other ${units}`, no: `borders other ${units}`, kind: 'geo' }));
        add(`${L}borders? (?:the )?most (?:other )?(?:countries|states|neighbou?rs)|${L}most (?:neighbou?rs|neighbou?ring (?:countries|states)|borders)${R}`, () => { const mx = Math.max(...pool.map(nb)); return { set: where(p => nb(p) === mx), yes: `borders the most ${units}`, no: `doesn't border the most ${units}`, kind: 'super' }; });

        // --- scope for superlatives: every region mentioned ---
        const scopeSet = () => { let s = new Set(pool); preds.filter(p => p.kind === 'region' || p.kind === 'geo' || p.kind === 'letter').forEach(r => { s = new Set([...s].filter(x => r.set.has(x))); }); return s; };
        const scopeLabel = () => { const r = preds.filter(p => p.kind === 'region'), g = preds.filter(p => p.kind === 'geo' || p.kind === 'letter');
            return (g.length ? ' that ' + g.map(x => x.yes).join(' and ') : '') + (r.length ? ' ' + r.map(x => x.yes.replace(/^is /, '').replace(/^a /, '')).join(', ') : (map === 'us' || g.length) ? '' : ' in the world'); };

        // --- size and population superlatives ---
        const SUP = { largest: 'area+', biggest: 'area+', smallest: 'area-', tiniest: 'area-', 'most populous': 'pop+', 'most populated': 'pop+', 'least populous': 'pop-', 'least populated': 'pop-', 'highest population': 'pop+', 'lowest population': 'pop-',
            'biggest population': 'pop+', 'smallest population': 'pop-', 'largest population': 'pop+', 'most people': 'pop+', 'fewest people': 'pop-', 'least people': 'pop-', 'most residents': 'pop+', 'fewest residents': 'pop-',
            northernmost: 'maxY+', southernmost: 'minY-', easternmost: 'maxX+', westernmost: 'minX-', 'most northern': 'maxY+', 'most southern': 'minY-', 'furthest north': 'maxY+', 'furthest south': 'minY-', 'farthest north': 'maxY+', 'farthest south': 'minY-' };
        const supRe = `${L}(?:(one of the|${Object.keys(ORD).join('|')}) )?(${Object.keys(SUP).sort((a, b) => b.length - a.length).join('|')})${R}(?: (?:country|countries|state|states|nation|nations))?(?: (?:by|in) (area|land|size|land area|population|people))?(?= |$)`;
        const supMatches = []; { const rx = new RegExp(supRe, 'g'); let m; while ((m = rx.exec(t))) supMatches.push(m); }
        supMatches.forEach(m => {
            // "biggest city", "largest lake" etc. are facts, not size rules
            const nextW = t.slice(m.index + m[0].length).trim().split(' '), after = /^(landlocked|island|coastal|african|european|asian|american|caribbean|midwestern|southern|northern|eastern|western|land|locked)$/.test(nextW[0]) ? (nextW.find((w, i) => i > 0 && !/^(landlocked|island|coastal|african|european|asian|american|south|north|central|caribbean|midwestern|southern|northern|eastern|western|land|locked)$/.test(w)) || '') : (nextW[0] || '');
            if (after && !/^(country|countries|state|states|nation|nations|in|of|on|by|and|that|which|with|whose|where|to|is|for|outside|nation)$/.test(after) && !/(by|in) (population|area)/.test(m[0])) return;
            if (/^(city|cities|town|lake|river|mountain|island|desert|economy|producer|exporter|importer|airport|stadium|state'?s|country'?s|church|mosque|building|waterfall|population)$/.test(after) && !/(by|in) (population|area)/.test(m[0])) return;
            let kind = SUP[m[2]]; if (m[3] && /pop|people/.test(m[3]) && /^area/.test(kind)) kind = kind.replace('area', 'pop');
            const [field, dir] = [kind.slice(0, -1), kind.slice(-1)];
            const val = p => field === 'pop' ? pop[p] : field === 'area' ? areaOf(p, map) : (G[p] && G[p][field]);
            const scope = [...scopeSet()].filter(p => val(p) != null).sort((a, b) => dir === '+' ? val(b) - val(a) : val(a) - val(b));
            if (!scope.length) return;
            const top = m[1] === 'one of the' ? Math.max(3, Math.min(10, Math.ceil(scope.length * 0.1))) : 1, rank = ORD[m[1]] || 1;
            const set = new Set(m[1] === 'one of the' ? scope.slice(0, top) : [scope[rank - 1]]);
            const word = { area: dir === '+' ? 'largest' : 'smallest', pop: dir === '+' ? 'most populous' : 'least populous' }[field] || m[2];
            const ord = rank > 1 ? ['', '', 'second-', 'third-', 'fourth-', 'fifth-', 'sixth-', 'seventh-', 'eighth-', 'ninth-', 'tenth-'][rank] : '';
            const label = m[1] === 'one of the' ? `is one of the ${word} ${units}${scopeLabel()}` : `is the ${ord}${word} ${unit}${scopeLabel()}`;
            preds.push({ set, yes: label, no: label.replace(/^is /, "isn't ") + (set.size === 1 ? ` (that's ${[...set][0]})` : ''), kind: 'super', famous: rank === 1 && !preds.some(p => p.kind !== 'super' && p.kind !== 'compare') && m[1] !== 'one of the' });
            spans.push(m[0]);
        });

        // --- comparisons with another place ---
        add(`${L}(bigger|larger|smaller|more populous|less populous|more people|fewer people|less people|more populated|less populated) than (?:the )?([a-z' ]{3,40})`, m => {
            const other = placeAt(m[2], map); if (!other) return null;
            const byPop = /popul|people/.test(m[1]), more = /bigger|larger|more/.test(m[1]);
            const val = p => byPop ? pop[p] : areaOf(p, map); if (val(other) == null) return null;
            const set = where(p => val(p) != null && p !== other && (more ? val(p) > val(other) : val(p) < val(other)));
            const w = byPop ? (more ? 'has more people than' : 'has fewer people than') : (more ? 'is bigger than' : 'is smaller than');
            return { set, yes: `${w} ${other}`, no: `${w.replace(/^is /, "isn't ").replace(/^has /, "doesn't have ")} ${other}`, kind: 'compare' };
        });
        // --- population numbers ---
        add(`${L}(?:population (?:of )?|with |has )?(over|more than|above|greater than|at least|under|less than|below|fewer than) ([\\d.,]+) ?(million|billion|thousand|k|m|b)?(?: (?:people|residents|inhabitants|population))?${R}`, m => {
            if (!/popul|people|resident|inhabit|million|billion/.test(m[0])) return null;
            let n = parseFloat(m[2].replace(/,/g, '')); if (isNaN(n)) return null;
            const mult = /billion|^b$/.test(m[3] || '') ? 1000 : /million|^m$/.test(m[3] || '') ? 1 : /thousand|^k$/.test(m[3] || '') ? 0.001 : n >= 10000 ? 1e-6 : 1;
            n *= mult; const over = /over|more|above|greater|least/.test(m[1]);
            const set = where(p => pop[p] != null && (over ? pop[p] > n : pop[p] < n));
            const shown = n >= 1000 ? (n / 1000) + ' billion' : n >= 1 ? n + ' million' : Math.round(n * 1e6).toLocaleString();
            return { set, yes: `has ${over ? 'more' : 'fewer'} than ${shown} people`, no: `doesn't have ${over ? 'more' : 'fewer'} than ${shown} people (it has about ${fmtPop(pop[target])})`, kind: 'compare' };
        });

        // ---------- verdict ----------
        if (!preds.length) return { preds: [], rest: text };
        let fit = new Set(pool); preds.forEach(p => { fit = new Set([...fit].filter(x => p.set.has(x))); });
        const bad = preds.filter(p => !p.set.has(target));
        let rest = t; spans.forEach(s => { rest = rest.replace(s, ' '); });
        rest = rest.replace(/\b(name|a|an|the|one|of|that|which|what|whose|its|it|is|in|on|and|with|country|countries|state|states|nation|nations|us|u s|place|has|have|a name|starts?|letters?|words?|by|area|population|size|land|located|this|me|only|also|both|but|other|and its|word|world|earth|planet|entire|whole|usa|america|united|all|of all|any|most|least)\b/g, ' ').replace(/\s+/g, ' ').trim();
        return { preds, bad, fit: [...fit], rest, ok: !bad.length };
    }
    function fmtPop(m) { return m == null ? '?' : m >= 1000 ? (m / 1000).toFixed(2).replace(/\.?0+$/, '') + ' billion' : m >= 1 ? (Math.round(m * 10) / 10) + ' million' : Math.round(m * 1e6).toLocaleString(); }
    // how rare a rule-based clue is: depends on how many places it leaves
    function points(res) {
        const P = res.preds, n = res.fit.length, hasSup = P.some(p => p.kind === 'super');
        const many = (hasSup ? P.filter(p => p.kind === 'super' || p.kind === 'compare') : P).length >= 2;
        if (P.length === 1 && P[0].famous) return 15;          // "largest state": the classic "clever" answer
        if (P.every(p => p.kind === 'region')) return n <= 6 ? 30 : 10;
        if (n === 1) return many ? 85 : 60;
        if (n <= 4) return many ? 60 : 30;
        if (n <= 15) return 30;
        return 10;
    }
    return { check, points, ready, POP, SPOP, fmtPop };
})();
