// ==========================================
// GEO-SPACERACE · HEAD TO HEAD: ANSWER RARITY
// How well known each state and country is, most famous first. Head to Head uses this to sort the right
// answers of a many-answer question into 4 rarity tiers (Common, Uncommon, Rare, Legendary).
// Tiers are relative to the question: for "Click a country that borders Germany", France is Common and
// Luxembourg is Legendary. A very famous place is never above Uncommon, and a very obscure one is never
// below Rare. Edit the order here to change how rare an answer is.
// ==========================================
window.H2H_RARITY = (function () {
    const US = [
        'California', 'Texas', 'Florida', 'New York', 'Hawaii', 'Alaska', 'Washington', 'Arizona', 'Nevada', 'Colorado',
        'Illinois', 'Michigan', 'Georgia', 'Massachusetts', 'Ohio', 'Pennsylvania', 'New Jersey', 'Louisiana', 'Tennessee',
        'North Carolina', 'Virginia', 'Oregon', 'Utah', 'Minnesota', 'Maine', 'Wisconsin', 'Oklahoma', 'Kentucky', 'Montana',
        'Idaho', 'Missouri', 'South Carolina', 'Alabama', 'Indiana', 'New Mexico', 'Maryland', 'Mississippi', 'Connecticut',
        'Vermont', 'Iowa', 'Kansas', 'Arkansas', 'Wyoming', 'Nebraska', 'West Virginia', 'New Hampshire', 'Rhode Island',
        'Delaware', 'North Dakota', 'South Dakota', 'District of Columbia', 'Puerto Rico'
    ];
    const WORLD = [
        // household names
        'United States', 'Canada', 'Mexico', 'China', 'Russia', 'Japan', 'United Kingdom', 'France', 'Germany', 'Italy',
        'Spain', 'Brazil', 'Australia', 'India', 'Egypt', 'Argentina', 'South Africa', 'Greece', 'Ireland', 'Portugal',
        'Sweden', 'Norway', 'Switzerland', 'Netherlands', 'Israel', 'South Korea', 'North Korea', 'Turkey', 'Saudi Arabia',
        'Iran', 'Iraq', 'Afghanistan', 'Ukraine', 'Poland', 'Cuba', 'Jamaica', 'Chile', 'Peru', 'Colombia', 'New Zealand',
        // well known
        'Iceland', 'Finland', 'Denmark', 'Belgium', 'Austria', 'Vietnam', 'Thailand', 'Philippines', 'Indonesia', 'Pakistan',
        'Kenya', 'Nigeria', 'Morocco', 'Ethiopia', 'Venezuela', 'Ecuador', 'Bolivia', 'Uruguay', 'Paraguay', 'Panama',
        'Costa Rica', 'Haiti', 'Dominican Republic', 'Mongolia', 'Kazakhstan', 'Madagascar', 'Syria', 'Lebanon', 'Jordan',
        'United Arab Emirates', 'Qatar', 'Kuwait', 'Singapore', 'Malaysia', 'Taiwan', 'Nepal', 'Bangladesh', 'Sri Lanka',
        'Hungary', 'Czechia', 'Romania', 'Croatia', 'Serbia', 'Bulgaria', 'Belarus', 'Algeria', 'Libya', 'Tunisia', 'Sudan',
        'Somalia', 'Ghana', 'Tanzania', 'Zimbabwe', 'Democratic Republic of the Congo',
        // known to geography fans
        'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Bahamas', 'Belize', 'Trinidad and Tobago', 'Barbados', 'Guyana',
        'Suriname', 'Myanmar', 'Cambodia', 'Laos', 'Slovakia', 'Slovenia', 'Estonia', 'Latvia', 'Lithuania', 'Luxembourg',
        'Monaco', 'Vatican City', 'Malta', 'Cyprus', 'Albania', 'Bosnia and Herzegovina', 'Montenegro', 'North Macedonia',
        'Kosovo', 'Moldova', 'Georgia', 'Armenia', 'Azerbaijan', 'Uzbekistan', 'Turkmenistan', 'Kyrgyzstan', 'Tajikistan',
        'Yemen', 'Oman', 'Bahrain', 'Palestine', 'Uganda', 'Rwanda', 'Angola', 'Mozambique', 'Namibia', 'Botswana', 'Zambia',
        'Cameroon', 'Senegal', 'Mali', 'Niger', 'Chad', "Côte d'Ivoire", 'Papua New Guinea', 'Fiji', 'Brunei', 'Bhutan',
        'Maldives', 'Liechtenstein', 'Andorra', 'San Marino',
        // deep cuts
        'Malawi', 'Burkina Faso', 'Benin', 'Togo', 'Guinea', 'Sierra Leone', 'Liberia', 'Gambia', 'Mauritania', 'Eritrea',
        'Djibouti', 'South Sudan', 'Central African Republic', 'Republic of the Congo', 'Gabon', 'Equatorial Guinea', 'Burundi',
        'Lesotho', 'Eswatini', 'Mauritius', 'Seychelles', 'Guinea-Bissau', 'Cape Verde', 'Comoros', 'São Tomé and Príncipe',
        'Timor-Leste', 'Samoa', 'Tonga', 'Vanuatu', 'Solomon Islands', 'Saint Lucia', 'Grenada', 'Dominica',
        'Antigua and Barbuda', 'Saint Kitts and Nevis', 'Saint Vincent and the Grenadines', 'Kiribati', 'Micronesia', 'Palau',
        'Marshall Islands', 'Tuvalu', 'Nauru'
    ];
    const EUROPE = [
        'Albania', 'Andorra', 'Austria', 'Belarus', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia',
        'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Italy', 'Kosovo',
        'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Monaco', 'Montenegro', 'Netherlands',
        'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'Russia', 'San Marino', 'Serbia', 'Slovakia', 'Slovenia',
        'Spain', 'Sweden', 'Switzerland', 'Turkey', 'Ukraine', 'United Kingdom', 'Vatican City'
    ];

    const TIERS = [
        { key: 'common', name: 'Common', pts: 100, icon: '⚪', color: '#94a3b8' },
        { key: 'uncommon', name: 'Uncommon', pts: 200, icon: '🟢', color: '#4ade80' },
        { key: 'rare', name: 'Rare', pts: 300, icon: '🔷', color: '#60a5fa' },
        { key: 'legendary', name: 'Legendary', pts: 500, icon: '💎', color: '#fbbf24' }
    ];
    const SINGLE_PTS = 300;

    // the places a map can have, most famous first
    function universe(map) {
        if (map === 'us') return US;
        if (map === 'europe') return WORLD.filter(n => EUROPE.includes(n));
        return WORLD;
    }

    // answers -> { name: tier index 0-3 }
    function tiersFor(answers, map) {
        const list = universe(map), N = list.length;
        const rank = n => { const i = list.indexOf(n); return i < 0 ? N : i; };
        const sorted = answers.slice().sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
        const out = {};
        sorted.forEach((name, r) => {
            const rel = (r + 0.5) / sorted.length;
            let t = rel < 0.4 ? 0 : rel < 0.65 ? 1 : rel < 0.87 ? 2 : 3;
            const idx = rank(name);
            if (idx < N * 0.12) t = Math.min(t, 1);        // a household name is never Rare
            if (idx >= N * 0.78) t = Math.max(t, 2);       // a deep cut is always at least Rare
            out[name] = t;
        });
        return out;
    }

    return { US, WORLD, EUROPE, TIERS, SINGLE_PTS, tiersFor, universe };
})();
