// GEO-SPACERACE characters ("Miis"): build a little person, then move and resize every feature to make it as
// normal or as silly as you like. A character is a short code (one character per setting) so it fits in a
// game room's presence data. Bots get a fixed character from their name; Sputnik is always a potato.
// Some hats, glasses, face extras, outfits, backgrounds, skins and food skins (your face on a fruit or
// vegetable, see FOOD) cost cash (see PRICES); window.GeoShop owns the wallet and remembers what you bought.
(function () {
    const SKIN = ['#ffe3cc', '#f6cba5', '#e5ae84', '#c98d60', '#9b6643', '#6e452b', '#9ae6b4', '#c4b5fd'];
    const HAIR_C = ['#1f1b16', '#4a2f1d', '#8b5a2b', '#d6a54b', '#f3d382', '#c2412c', '#e5e7eb', '#7c3aed', '#2563eb', '#ec4899', '#22c55e', '#f97316'];
    const SHIRT = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f1f5f9', '#1f2937'];
    const BODY = ['Person', 'Sputnik potato', 'Apple', 'Orange', 'Lemon', 'Strawberry', 'Watermelon', 'Pineapple', 'Banana', 'Pear', 'Grapes', 'Peach', 'Cherry', 'Avocado', 'Carrot', 'Pumpkin', 'Golden apple'];
    const BG = [null, ['#fb923c', '#be185d'], ['#22d3ee', '#1e3a8a'], ['#86efac', '#14532d'], ['#7c3aed', '#020617'], ['#fde68a', '#b45309'], 'rainbow', ['#0f766e', '#042f2e']];

    // every setting: [key, how many choices, default]
    const FIELDS = [
        ['skin', SKIN.length, 1], ['face', 6, 0], ['headW', 7, 3], ['headH', 7, 3],
        ['hair', 12, 1], ['hairC', HAIR_C.length, 1], ['brows', 6, 0], ['browY', 7, 3], ['browTilt', 5, 2],
        ['eyes', 8, 0], ['eyeSize', 7, 3], ['eyeGap', 9, 4], ['eyeY', 9, 4],
        ['nose', 6, 0], ['noseSize', 7, 3], ['noseY', 9, 4],
        ['mouth', 8, 0], ['mouthSize', 7, 3], ['mouthY', 9, 4],
        ['extra', 12, 0], ['glasses', 12, 0], ['hat', 21, 0], ['shirt', SHIRT.length, 5], ['outfit', 8, 0], ['bg', BG.length, 0],
        ['body', BODY.length, 0]   // keep this last: codes from before food skins simply stop one setting early
    ];
    const KEYS = FIELDS.map(f => f[0]), N = Object.fromEntries(FIELDS.map(f => [f[0], f[1]]));
    const DEFAULT = Object.fromEntries(FIELDS.map(f => [f[0], f[2]]));

    // names shown in the editor and the shop; anything with a price must be bought first
    const NAMES = {
        hat: ['None', 'Cap', 'Beanie', 'Crown', 'Headphones', 'Bow', 'Top hat', 'Cowboy hat', 'Wizard hat', 'Party hat', 'Chef hat', 'Viking helmet', 'Astronaut helmet', 'Propeller cap', 'Halo', 'Flower crown', 'Pirate hat', 'Bunny ears', 'Cat ears', 'Traffic cone', 'Chicken'],
        glasses: ['None', 'Glasses', 'Sunglasses', 'Monocle', 'Heart glasses', 'Star glasses', '3D glasses', 'Taped nerd glasses', 'Eye patch', 'VR headset', 'Googly-eye glasses', 'Ski goggles'],
        extra: ['None', 'Blush', 'Freckles', 'Mustache', 'Beard', 'Curly mustache', 'Clown nose', 'Face paint', 'Bandage', 'Goatee', 'Sweat drop', 'Star cheeks'],
        outfit: ['T-shirt', 'Stripes', 'Sports jersey', 'Tuxedo', 'Hoodie', 'Space suit', 'Hawaiian shirt', 'Superhero cape'],
        bg: ['Space', 'Sunset', 'Ocean', 'Forest', 'Galaxy', 'Gold', 'Rainbow', 'Map grid'],
        skin: ['Light', 'Fair', 'Tan', 'Brown', 'Dark brown', 'Deep', 'Alien green', 'Alien purple'],
        body: BODY
    };
    const PRICES = {
        hat: { 6: 400, 7: 400, 8: 600, 9: 250, 10: 300, 11: 500, 12: 1000, 13: 450, 14: 700, 15: 400, 16: 550, 17: 350, 18: 350, 19: 200, 20: 900 },
        glasses: { 3: 250, 4: 300, 5: 300, 6: 200, 7: 150, 8: 250, 9: 500, 10: 400, 11: 350 },
        extra: { 5: 250, 6: 200, 7: 300, 8: 100, 9: 200, 10: 150, 11: 250 },
        outfit: { 1: 200, 2: 300, 3: 500, 4: 250, 5: 800, 6: 400, 7: 700 },
        bg: { 1: 150, 2: 150, 3: 150, 4: 400, 5: 700, 6: 500, 7: 250 },
        skin: { 6: 300, 7: 300 },
        body: { 1: 800, 2: 400, 3: 400, 4: 400, 5: 600, 6: 700, 7: 900, 8: 600, 9: 400, 10: 700, 11: 500, 12: 700, 13: 800, 14: 500, 15: 900, 16: 2500 }
    };
    const priceOf = (k, v) => (PRICES[k] && PRICES[k][v]) || 0;
    const owns = (k, v) => !priceOf(k, v) || (window.GeoShop && GeoShop.owns('av:' + k + ':' + v));

    // ---------- codes ----------
    // a person (body 0) leaves off the last setting, so their code is the same as before food skins existed
    function encode(a) {
        if (a && a.potato) return 'P';
        const c = '2' + KEYS.map(k => Math.max(0, Math.min(N[k] - 1, (a && a[k] != null ? a[k] : DEFAULT[k]))).toString(36)).join('');
        return c.endsWith('0') ? c.slice(0, -1) : c;
    }
    function decode(code) {
        if (code === 'P') return { potato: true };
        const a = { ...DEFAULT };
        if (typeof code !== 'string') return a;
        if (code[0] === '2' && (code.length === KEYS.length + 1 || code.length === KEYS.length)) { KEYS.forEach((k, i) => { const v = parseInt(code[i + 1], 36); if (v >= 0 && v < N[k]) a[k] = v; }); return a; }
        if (code.length === 8) {   // first version: skin, hair, hairC, eyes, mouth, shirt, accessory, extra
            const v = [...code].map(c => parseInt(c, 36) || 0);
            Object.assign(a, { skin: v[0] % 6, hair: v[1] % 9, hairC: v[2] % 10, eyes: v[3] % 6, mouth: v[4] % 6, shirt: v[5] % 10, extra: v[7] % 5 });
            const acc = v[6]; if (acc === 1 || acc === 2) a.glasses = acc; else a.hat = { 3: 1, 4: 4, 5: 3, 6: 2, 7: 5 }[acc] || 0;
        }
        return a;
    }
    function seeded(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
    // a random character; only free items unless it's a bot (bots show off a few shop items)
    function random(seed, allowPaid) {
        const r = seed == null ? Math.random : seeded(seed), a = {};
        const pick = (k, lo = 0, hi = N[k] - 1) => { let v, n = 0; do { v = lo + Math.floor(r() * (hi - lo + 1)); } while (!allowPaid && priceOf(k, v) && ++n < 30); return allowPaid || !priceOf(k, v) ? v : 0; };
        KEYS.forEach(k => { if (k !== 'body') a[k] = pick(k); });
        // sliders: mostly near the middle so random people look like people, with the odd goofy one
        ['headW', 'headH', 'browY', 'eyeSize', 'noseSize', 'mouthSize'].forEach(k => { a[k] = r() < 0.75 ? 2 + Math.floor(r() * 3) : a[k]; });
        ['eyeGap', 'eyeY', 'noseY', 'mouthY'].forEach(k => { a[k] = r() < 0.75 ? 3 + Math.floor(r() * 3) : a[k]; });
        a.browTilt = r() < 0.7 ? 2 : a.browTilt;
        if (r() < 0.55) a.hat = 0; if (r() < 0.6) a.glasses = 0; if (r() < 0.5) a.extra = 0; if (r() < 0.6) a.outfit = 0; if (r() < 0.7) a.bg = 0;
        if (a.skin > 5 && r() < 0.8) a.skin = Math.floor(r() * 6);
        // picked last so every bot keeps the look it had before food skins; about 1 bot in 7 shows one off
        a.body = allowPaid && r() < 0.15 ? 1 + Math.floor(r() * (BODY.length - 1)) : 0;
        return a;
    }
    const forBot = name => name === 'Sputnik' ? { potato: true } : random('duo-bot:' + name, true);

    // ---------- drawing (SVG, 100 x 100) ----------
    function geo(a) {
        const rx = 19.5 + a.headW * 1.5, ry = 20.5 + a.headH * 1.5;
        const ey = 38.5 + a.eyeY * 1.4, gap = 4 + a.eyeGap * 1.3, es = 0.66 + a.eyeSize * 0.12;
        return { rx, ry, sx: rx / 24, sy: ry / 25, ey, gap, es, ny: 47.5 + a.noseY * 1.3, ns: 0.6 + a.noseSize * 0.15, my: 53 + a.mouthY * 1.45, ms: 0.65 + a.mouthSize * 0.12 };
    }
    // wrap hair and hats so they stretch with the head
    const fit = (g, s) => s ? `<g transform="translate(50 45) scale(${g.sx.toFixed(3)} ${g.sy.toFixed(3)}) translate(-50 -45)">${s}</g>` : '';
    function headShape(a, g, fill) {
        const { rx, ry } = g, cx = 50, cy = 45;
        switch (a.face) {
            case 1: return `<ellipse cx="${cx}" cy="${cy + 1}" rx="${rx * 0.9}" ry="${ry * 1.06}" fill="${fill}"/>`;
            case 2: return `<rect x="${cx - rx}" y="${cy - ry}" width="${rx * 2}" height="${ry * 2}" rx="${rx * 0.45}" fill="${fill}"/>`;
            case 3: return `<ellipse cx="${cx}" cy="${cy + 1}" rx="${rx * 1.12}" ry="${ry * 0.9}" fill="${fill}"/>`;
            case 4: return `<path d="M${cx - rx} ${cy - 4} Q${cx - rx} ${cy - ry} ${cx} ${cy - ry} Q${cx + rx} ${cy - ry} ${cx + rx} ${cy - 4} Q${cx + rx * 0.95} ${cy + ry * 0.75} ${cx} ${cy + ry * 1.05} Q${cx - rx * 0.95} ${cy + ry * 0.75} ${cx - rx} ${cy - 4} Z" fill="${fill}"/>`;   // heart / pointy chin
            case 5: return `<path d="M${cx - rx} ${cy} Q${cx - rx} ${cy - ry} ${cx} ${cy - ry} Q${cx + rx} ${cy - ry} ${cx + rx} ${cy} L${cx + rx} ${cy + ry * 0.4} Q${cx + rx} ${cy + ry} ${cx} ${cy + ry} Q${cx - rx} ${cy + ry} ${cx - rx} ${cy + ry * 0.4} Z" fill="${fill}"/>`; // block jaw
            default: return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
        }
    }
    function hairBack(a, c) {
        switch (a.hair) {
            case 3: return `<path d="M24 44 Q22 82 34 88 L66 88 Q78 82 76 44 Z" fill="${c}"/>`;
            case 4: return `<path d="M25 42 Q24 68 32 70 L68 70 Q76 68 75 42 Z" fill="${c}"/>`;
            case 6: return `<path d="M72 40 Q90 48 82 70 Q78 60 70 52 Z" fill="${c}"/>`;
            case 8: return `<circle cx="50" cy="16" r="9" fill="${c}"/>`;
            case 10: return `<path d="M24 40 Q12 44 14 62 Q20 56 26 50 Z M76 40 Q88 44 86 62 Q80 56 74 50 Z" fill="${c}"/>`;
            case 11: return `<circle cx="50" cy="34" r="31" fill="${c}"/>`;
            default: return '';
        }
    }
    function hairFront(a, c) {
        switch (a.hair) {
            case 0: return '';
            case 1: return `<path d="M26 40 Q27 18 50 17 Q73 18 74 40 Q66 30 50 29 Q34 30 26 40 Z" fill="${c}"/>`;
            case 2: return `<path d="M26 40 L28 24 L35 28 L38 15 L45 25 L50 12 L55 25 L62 15 L65 28 L72 24 L74 40 Q62 30 50 30 Q38 30 26 40 Z" fill="${c}"/>`;
            case 3: case 4: case 6: case 8: case 10: return `<path d="M25 44 Q24 17 50 16 Q76 17 75 44 Q72 30 58 27 Q50 34 36 31 Q27 34 25 44 Z" fill="${c}"/>`;
            case 5: return `<g fill="${c}">${[[30, 30], [38, 22], [50, 19], [62, 22], [70, 30], [27, 40], [73, 40], [44, 24], [56, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`;
            case 7: return `<path d="M44 34 L46 10 L54 10 L56 34 Z" fill="${c}"/><path d="M27 42 Q28 30 40 26 L40 33 Q32 35 27 42 Z M73 42 Q72 30 60 26 L60 33 Q68 35 73 42 Z" fill="${c}" opacity=".55"/>`;
            case 9: return `<path d="M25 42 Q24 17 52 17 Q77 18 75 40 Q70 26 42 30 Q30 31 25 42 Z" fill="${c}"/><path d="M42 30 Q47 22 58 21" stroke="rgba(0,0,0,.2)" stroke-width="1.2" fill="none"/>`;   // side part
            case 11: return `<path d="M27 38 Q30 26 50 25 Q70 26 73 38 Q62 32 50 33 Q38 32 27 38 Z" fill="${c}"/>`;   // giant afro (big part is behind)
            default: return '';
        }
    }
    function eye(style, wink) {
        const d = '#1e1b2e';
        if (wink) return `<path d="M-4 1 Q0 -4 4 1" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
        switch (style) {
            case 1: return `<path d="M-4 1 Q0 -4 4 1" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
            case 2: return `<circle r="4.6" fill="#fff" stroke="${d}" stroke-width="1"/><circle cx="1" cy="1" r="2.4" fill="${d}"/><circle cx="2" cy="-.4" r=".9" fill="#fff"/>`;
            case 3: return `<path d="M-4 1 H4" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/>`;
            case 4: return `<circle r="2.8" fill="${d}"/>`;
            case 5: return `<circle cy="2" r="2.4" fill="${d}"/>`;
            case 6: return `<ellipse rx="3.6" ry="4.2" fill="#fff" stroke="${d}" stroke-width="1"/><circle cy=".6" r="2.3" fill="${d}"/><path d="M-3.5 -3 L-5 -5.5 M0 -4.2 L0 -7 M3.5 -3 L5 -5.5" stroke="${d}" stroke-width="1.1" stroke-linecap="round"/>`;   // lashes
            case 7: return `<circle r="4.4" fill="#fff" stroke="${d}" stroke-width="1"/><path d="M0 0 m-.5 0 a.5 .5 0 1 1 1 0 a1.2 1.2 0 1 1 -2.2 0 a2 2 0 1 1 3.8 .3" stroke="${d}" stroke-width=".9" fill="none"/>`;   // dizzy
            default: return `<circle r="2.8" fill="${d}"/>`;
        }
    }
    function brow(a, side, g) {
        const d = 'rgba(30,27,46,.85)', y = g.ey - 6.5 * g.es - (a.browY - 3) * 1.4, x = 50 + side * g.gap, tilt = (a.browTilt - 2) * 11 * side;
        const tf = (s, extra = 0) => `<g transform="translate(${x} ${y}) rotate(${tilt + extra * side})">${s}</g>`;
        switch (a.brows) {
            case 1: return tf(`<path d="M-5 1 Q0 -3 5 1" stroke="${d}" stroke-width="3.6" fill="none" stroke-linecap="round"/>`);
            case 2: return tf(`<path d="M-4.5 0 H4.5" stroke="${d}" stroke-width="1.3" stroke-linecap="round"/>`);
            case 3: return tf(`<path d="M-5 -1.5 L5 1.5" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`, 0);
            case 4: return tf(`<path d="M-5 1.5 L5 -1.5" stroke="${d}" stroke-width="2.2" stroke-linecap="round"/>`, 0);
            case 5: return side < 0 ? `<path d="M${50 - g.gap - 5} ${y} Q50 ${y - 3} ${50 + g.gap + 5} ${y}" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>` : '';
            default: return tf(`<path d="M-4.5 1 Q0 -2 4.5 1" stroke="${d}" stroke-width="2" fill="none" stroke-linecap="round"/>`);
        }
    }
    function nose(a, g, sk) {
        const t = s => `<g transform="translate(50 ${g.ny}) scale(${g.ns})">${s}</g>`, sh = 'rgba(0,0,0,.22)';
        if (a.extra === 6) return t(`<circle r="4.4" fill="#ef4444"/><circle cx="-1.3" cy="-1.4" r="1.2" fill="#fff" opacity=".7"/>`);   // clown nose replaces the nose
        switch (a.nose) {
            case 1: return t(`<circle r="3.2" fill="${sk}" stroke="${sh}" stroke-width="1.2"/>`);
            case 2: return t(`<path d="M0 -7 L3.4 3 Q0 4.4 -3.4 3 Z" fill="${sk}" stroke="${sh}" stroke-width="1.1"/>`);
            case 3: return t(`<ellipse rx="5.2" ry="4.4" fill="${sk}" stroke="${sh}" stroke-width="1.2"/><circle cx="-1.6" cy="-1.4" r="1.2" fill="#fff" opacity=".35"/>`);
            case 4: return t(`<path d="M-1 -7 Q5 -1 3 3 Q0 4 -2 2" fill="none" stroke="${sh}" stroke-width="1.6" stroke-linecap="round"/>`);
            case 5: return t(`<ellipse rx="4.6" ry="3.4" fill="#f9a8d4" stroke="rgba(190,24,93,.5)" stroke-width="1"/><ellipse cx="-1.6" rx=".9" ry="1.3" fill="#9d174d"/><ellipse cx="1.6" rx=".9" ry="1.3" fill="#9d174d"/>`);
            default: return t(`<path d="M-2 1.5 Q0 3 2 1.5" stroke="${sh}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
        }
    }
    function mouth(a, g) {
        // .avm is the mouth you picked; .avmo is an open "talking" mouth that Clue Duo flips to when the character speaks
        const d = '#7f1d1d', t = s => `<g transform="translate(50 ${g.my}) scale(${g.ms})"><g class="avm">${s}</g><ellipse class="avmo" cy="1.5" rx="4.6" ry="4.4" fill="${d}" opacity="0"/></g>`;
        switch (a.mouth) {
            case 1: return t(`<path d="M-9 -2 Q0 9 9 -2 Z" fill="${d}"/><path d="M-6 3 Q0 6 6 3" fill="#fb7185"/>`);
            case 2: return t(`<path d="M-7 1 H7" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`);
            case 3: return t(`<ellipse cy="1" rx="3.6" ry="4.2" fill="${d}"/>`);
            case 4: return t(`<path d="M-7 -1 Q0 5 7 -1" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-2 2 Q0 7 3 2 Z" fill="#fb7185"/>`);
            case 5: return t(`<path d="M-6 1 Q2 5 8 -2" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
            case 6: return t(`<path d="M-7 -1 Q0 5 7 -1" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="-3" y="0.6" width="2.8" height="3.6" rx=".6" fill="#fff" stroke="${d}" stroke-width=".6"/><rect x=".2" y="0.6" width="2.8" height="3.6" rx=".6" fill="#fff" stroke="${d}" stroke-width=".6"/>`);   // buck teeth
            case 7: return t(`<path d="M-8 0 Q-5 -3 -2.5 0 T2.5 0 T8 0" stroke="${d}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`);   // wobbly
            default: return t(`<path d="M-8 -1 Q0 6 8 -1" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
        }
    }
    function extra(a, g, hc) {
        const cy = g.ey + 8, cx = g.gap + 6;
        switch (a.extra) {
            case 1: return `<ellipse cx="${50 - cx}" cy="${cy}" rx="4.5" ry="2.6" fill="#fb7185" opacity=".45"/><ellipse cx="${50 + cx}" cy="${cy}" rx="4.5" ry="2.6" fill="#fb7185" opacity=".45"/>`;
            case 2: return `<g fill="#9a5a34" opacity=".7">${[[-cx, -1], [-cx + 3, 1.5], [-cx - 1, 2.5], [cx, -1], [cx - 3, 1.5], [cx + 1, 2.5]].map(([x, y]) => `<circle cx="${50 + x}" cy="${cy + y}" r=".9"/>`).join('')}</g>`;
            case 3: return `<path d="M42 ${g.ny + 4} Q46 ${g.ny} 50 ${g.ny + 3} Q54 ${g.ny} 58 ${g.ny + 4} Q54 ${g.ny + 6} 50 ${g.ny + 4.5} Q46 ${g.ny + 6} 42 ${g.ny + 4} Z" fill="${hc}"/>`;
            case 4: return fit(g, `<path d="M28 50 Q30 72 50 74 Q70 72 72 50 Q66 62 58 60 Q50 64 42 60 Q34 62 28 50 Z" fill="${hc}"/>`);
            case 5: return `<path d="M50 ${g.ny + 3.5} Q44 ${g.ny + 1} 40 ${g.ny + 4} Q36 ${g.ny + 7} 38 ${g.ny + 1} M50 ${g.ny + 3.5} Q56 ${g.ny + 1} 60 ${g.ny + 4} Q64 ${g.ny + 7} 62 ${g.ny + 1}" stroke="${hc}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
            case 7: return `<g fill="none" stroke-width="1.8" stroke-linecap="round"><path d="M${50 - cx - 4} ${cy - 2} h6 M${50 - cx - 4} ${cy + 1} h6" stroke="#2563eb"/><path d="M${50 + cx - 2} ${cy - 2} h6 M${50 + cx - 2} ${cy + 1} h6" stroke="#ef4444"/></g>`;
            case 8: return `<g transform="translate(${50 + cx} ${cy - 1}) rotate(-25)"><rect x="-5" y="-2" width="10" height="4" rx="1.5" fill="#fde68a" stroke="#d97706" stroke-width=".5"/><path d="M-1 -1 v2 M1 -1 v2" stroke="#d97706" stroke-width=".5"/></g>`;
            case 9: return fit(g, `<path d="M45 67 Q50 76 55 67 Q50 70 45 67 Z" fill="${hc}"/>`);
            case 10: return `<path d="M${50 + g.rx * 0.7} 30 q3 5 0 7 q-3 -2 0 -7 Z" fill="#7dd3fc" stroke="#0284c7" stroke-width=".5"/>`;
            case 11: return [-cx, cx].map(x => `<path transform="translate(${50 + x} ${cy})" d="M0 -3 L.9 -1 L3 -.9 L1.4 .6 L1.9 2.8 L0 1.7 L-1.9 2.8 L-1.4 .6 L-3 -.9 L-.9 -1 Z" fill="#facc15"/>`).join('');
            default: return '';
        }
    }
    function glasses(a, g) {
        const L = 50 - g.gap, R = 50 + g.gap, y = g.ey, r = 6.3 * g.es, f = '#1f2937';
        const arms = `<path d="M${L - r} ${y - 1} L${50 - g.rx - 1} ${y - 3} M${R + r} ${y - 1} L${50 + g.rx + 1} ${y - 3}" stroke="${f}" stroke-width="1.6"/>`;
        switch (a.glasses) {
            case 1: return `<g fill="none" stroke="${f}" stroke-width="1.8"><circle cx="${L}" cy="${y}" r="${r}"/><circle cx="${R}" cy="${y}" r="${r}"/><path d="M${L + r} ${y} H${R - r}"/></g>` + arms;
            case 2: return `<path d="M${L - r} ${y - 4} H${L + r} Q${L + r} ${y + 5} ${L} ${y + 5} Q${L - r} ${y + 5} ${L - r} ${y - 4} Z M${R - r} ${y - 4} H${R + r} Q${R + r} ${y + 5} ${R} ${y + 5} Q${R - r} ${y + 5} ${R - r} ${y - 4} Z" fill="#0f172a"/><path d="M${L + r} ${y - 3} H${R - r}" stroke="#0f172a" stroke-width="1.8"/>` + arms;
            case 3: return `<circle cx="${R}" cy="${y}" r="${r}" fill="rgba(255,255,255,.15)" stroke="#b45309" stroke-width="1.6"/><path d="M${R + r * 0.7} ${y + r * 0.7} Q${R + r + 2} ${y + 12} ${R + 4} ${y + 22}" stroke="#b45309" stroke-width=".8" fill="none"/>`;
            case 4: return [L, R].map(x => `<path transform="translate(${x} ${y}) scale(${r / 6})" d="M0 5 L-6 -1 Q-7 -6 -3 -6 Q-1 -6 0 -3 Q1 -6 3 -6 Q7 -6 6 -1 Z" fill="#f43f5e" stroke="#9f1239" stroke-width="1"/>`).join('') + `<path d="M${L + r * 0.8} ${y - 2} H${R - r * 0.8}" stroke="#9f1239" stroke-width="1.4"/>`;
            case 5: return [L, R].map(x => `<path transform="translate(${x} ${y}) scale(${r / 6})" d="M0 -7 L2 -2.3 L7 -2 L3.2 1.4 L4.4 6.4 L0 3.7 L-4.4 6.4 L-3.2 1.4 L-7 -2 L-2 -2.3 Z" fill="#facc15" stroke="#a16207" stroke-width="1"/>`).join('') + `<path d="M${L + r * 0.8} ${y} H${R - r * 0.8}" stroke="#a16207" stroke-width="1.4"/>`;
            case 6: return `<rect x="${L - r}" y="${y - 4.5}" width="${r * 2}" height="9" rx="1.5" fill="rgba(239,68,68,.6)" stroke="#f8fafc" stroke-width="1.4"/><rect x="${R - r}" y="${y - 4.5}" width="${r * 2}" height="9" rx="1.5" fill="rgba(6,182,212,.6)" stroke="#f8fafc" stroke-width="1.4"/><path d="M${L + r} ${y} H${R - r}" stroke="#f8fafc" stroke-width="2"/>`;
            case 7: return `<g fill="none" stroke="${f}" stroke-width="2.6"><rect x="${L - r}" y="${y - 5}" width="${r * 2}" height="10" rx="2"/><rect x="${R - r}" y="${y - 5}" width="${r * 2}" height="10" rx="2"/></g><rect x="48" y="${y - 2.5}" width="4" height="5" fill="#f8fafc" stroke="#cbd5e1" stroke-width=".6"/>` + arms;
            case 8: return `<path d="M${50 - g.rx} ${y - 9} L${R + r + 2} ${y + 4}" stroke="#111" stroke-width="1.4"/><ellipse cx="${L}" cy="${y}" rx="${r}" ry="${r * 0.85}" fill="#111"/>`;
            case 9: return `<rect x="${L - r - 2}" y="${y - 6}" width="${(R - L) + 2 * r + 4}" height="12" rx="4" fill="#e2e8f0" stroke="#334155" stroke-width="1.4"/><rect x="${L - r}" y="${y - 3.5}" width="${(R - L) + 2 * r}" height="7" rx="3" fill="#0f172a"/><path d="M${L - r + 2} ${y - 1} h4" stroke="#38bdf8" stroke-width="1.2"/>`;
            case 10: return [L, R].map((x, i) => `<circle cx="${x}" cy="${y}" r="${r + 0.5}" fill="#fff" stroke="${f}" stroke-width="1.4"/><circle cx="${x + (i ? -2 : 2.5)}" cy="${y + (i ? 2.5 : -1.5)}" r="${r * 0.45}" fill="#111"/>`).join('') + `<path d="M${L + r} ${y} H${R - r}" stroke="${f}" stroke-width="1.6"/>`;
            case 11: return `<rect x="${L - r - 2}" y="${y - 6}" width="${(R - L) + 2 * r + 4}" height="12" rx="6" fill="rgba(251,146,60,.75)" stroke="#1f2937" stroke-width="2"/><path d="M${L - r} ${y - 2} q6 -3 12 0" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/><path d="M${50 - g.rx - 1} ${y} H${L - r - 2} M${R + r + 2} ${y} H${50 + g.rx + 1}" stroke="#1f2937" stroke-width="2.4"/>`;
            default: return '';
        }
    }
    function hat(a, sc, g) {
        switch (a.hat) {
            case 1: return `<path d="M25 34 Q26 15 50 14 Q74 15 75 34 Z" fill="${sc}"/><path d="M50 34 Q78 34 86 38 Q76 40 50 37 Z" fill="${sc}" opacity=".85"/><circle cx="50" cy="15" r="2.2" fill="#fff" opacity=".7"/>`;
            case 2: return `<path d="M25 37 Q25 12 50 11 Q75 12 75 37 Z" fill="${sc}"/><rect x="23" y="32" width="54" height="8" rx="4" fill="${sc}" stroke="rgba(0,0,0,.15)"/><circle cx="50" cy="9" r="4.5" fill="#f1f5f9"/>`;
            case 3: return `<path d="M33 24 L36 9 L43 18 L50 6 L57 18 L64 9 L67 24 Z" fill="#facc15" stroke="#b45309" stroke-width="1.2"/><circle cx="50" cy="16" r="2" fill="#ef4444"/><circle cx="40" cy="19" r="1.5" fill="#3b82f6"/><circle cx="60" cy="19" r="1.5" fill="#22c55e"/>`;
            case 4: return `<path d="M25 46 Q24 16 50 15 Q76 16 75 46" fill="none" stroke="#1f2937" stroke-width="4"/><rect x="19" y="40" width="9" height="15" rx="4" fill="${sc}"/><rect x="72" y="40" width="9" height="15" rx="4" fill="${sc}"/>`;
            case 5: return `<path d="M60 24 L52 18 L52 30 Z M60 24 L68 18 L68 30 Z" fill="#ec4899"/><circle cx="60" cy="24" r="2.6" fill="#be185d"/>`;
            case 6: return `<rect x="34" y="-2" width="32" height="26" rx="2" fill="#111827"/><rect x="34" y="16" width="32" height="5" fill="#dc2626"/><ellipse cx="50" cy="24" rx="27" ry="4.5" fill="#111827"/>`;
            case 7: return `<path d="M34 24 Q34 4 42 6 Q50 10 58 6 Q66 4 66 24 Z" fill="#92400e"/><path d="M14 22 Q20 30 50 29 Q80 30 86 22 Q80 26 50 25 Q20 26 14 22 Z" fill="#78350f"/><path d="M35 21 H65" stroke="#fbbf24" stroke-width="2"/>`;
            case 8: return `<path d="M22 28 Q50 34 78 28 L56 -16 Q52 -20 50 -12 Z" fill="#4338ca"/><ellipse cx="50" cy="29" rx="31" ry="5" fill="#3730a3"/><g fill="#fde047"><circle cx="45" cy="10" r="1.6"/><circle cx="56" cy="18" r="1.3"/><circle cx="50" cy="0" r="1.1"/></g><path d="M41 21 l1.5 -3.5 l1.5 3.5 l-3.5 -2 h4 z" fill="#fde047"/>`;
            case 9: return `<path d="M38 22 L50 -8 L62 22 Z" fill="#ec4899"/><path d="M41 15 L59 15 M44 7 L56 7" stroke="#fde047" stroke-width="2.4"/><circle cx="50" cy="-9" r="3.4" fill="#22d3ee"/><path d="M44 22 Q50 25 56 22" stroke="#fff" stroke-width="1" fill="none"/>`;
            case 10: return `<rect x="35" y="14" width="30" height="12" rx="2" fill="#f8fafc" stroke="#cbd5e1"/><g fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"><circle cx="38" cy="8" r="8"/><circle cx="50" cy="3" r="9"/><circle cx="62" cy="8" r="8"/></g><path d="M35 20 H65" stroke="#cbd5e1"/>`;
            case 11: return `<path d="M26 32 Q26 10 50 10 Q74 10 74 32 Z" fill="#9ca3af" stroke="#4b5563" stroke-width="1.2"/><path d="M26 31 H74" stroke="#a16207" stroke-width="4"/><path d="M27 22 Q12 18 14 2 Q20 12 30 16 Z M73 22 Q88 18 86 2 Q80 12 70 16 Z" fill="#fef3c7" stroke="#a8a29e" stroke-width="1"/>`;
            case 13: return `<path d="M25 34 Q26 15 50 14 Q74 15 75 34 Z" fill="#ef4444"/><path d="M25 28 Q50 24 75 28" stroke="#facc15" stroke-width="3" fill="none"/><path d="M50 14 V5" stroke="#334155" stroke-width="1.6"/><ellipse cx="50" cy="5" rx="13" ry="2.4" fill="#22d3ee" transform="rotate(-8 50 5)"/><circle cx="50" cy="5" r="1.8" fill="#334155"/>`;
            case 14: return `<ellipse cx="50" cy="4" rx="17" ry="4.5" fill="none" stroke="#fde047" stroke-width="3"/><ellipse cx="50" cy="4" rx="17" ry="4.5" fill="none" stroke="#fffbeb" stroke-width="1"/>`;
            case 15: return [[28, 30, '#f472b6'], [36, 22, '#facc15'], [45, 18, '#a78bfa'], [55, 18, '#fb7185'], [64, 22, '#60a5fa'], [72, 30, '#f472b6']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><circle r="2.6" cx="-2.4" fill="${c}"/><circle r="2.6" cx="2.4" fill="${c}"/><circle r="2.6" cy="-2.4" fill="${c}"/><circle r="2.6" cy="2.4" fill="${c}"/><circle r="1.8" fill="#fde047"/></g>`).join('') + `<path d="M28 31 Q50 14 72 31" stroke="#16a34a" stroke-width="1.4" fill="none"/>`;
            case 16: return `<path d="M16 28 Q30 4 50 12 Q70 4 84 28 Q70 22 50 26 Q30 22 16 28 Z" fill="#111827"/><circle cx="50" cy="17" r="3.4" fill="#f8fafc"/><path d="M47 22 l6 -6 M47 16 l6 6" stroke="#f8fafc" stroke-width="1.2"/>`;
            case 17: return `<path d="M38 24 Q30 -8 38 -12 Q45 -8 44 22 Z M62 24 Q70 -8 62 -12 Q55 -8 56 22 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.2"/><path d="M38 20 Q34 -4 38 -8 M62 20 Q66 -4 62 -8" stroke="#f9a8d4" stroke-width="3" fill="none" stroke-linecap="round"/>`;
            case 18: return `<path d="M27 30 L29 6 L44 20 Z M73 30 L71 6 L56 20 Z" fill="#334155"/><path d="M30 24 L31 12 L39 20 Z M70 24 L69 12 L61 20 Z" fill="#f9a8d4"/>`;
            case 19: return `<path d="M30 28 L50 -16 L70 28 Z" fill="#f97316"/><path d="M38 10 L62 10 L65 17 L35 17 Z" fill="#f8fafc"/><rect x="24" y="26" width="52" height="5" rx="2" fill="#ea580c"/>`;
            case 20: return `<g transform="translate(0 7)"><ellipse cx="50" cy="12" rx="16" ry="11" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/><path d="M36 8 Q30 2 34 -2 Q38 4 40 6 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/><circle cx="62" cy="1" r="7" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/><path d="M60 -6 q1 -4 3 -1 q2 -3 3 1 q2 -2 2 2 Z" fill="#ef4444"/><path d="M68 1 L74 3 L68 4 Z" fill="#f59e0b"/><path d="M66 5 q1 4 -1 4 q-2 0 -1 -3" fill="#ef4444"/><circle cx="63.5" cy="0" r="1.1" fill="#111"/><path d="M44 12 Q50 16 56 12" stroke="#e2e8f0" stroke-width="1.2" fill="none"/></g>`;
            default: return '';
        }
    }
    function outfit(a, sc) {
        const body = `M17 101 Q19 76 50 73 Q81 76 83 101 Z`;
        const clip = 'url(#avb)';
        switch (a.outfit) {
            case 1: return `<path d="${body}" fill="${sc}"/><g clip-path="${clip}" fill="rgba(255,255,255,.55)"><rect x="0" y="80" width="100" height="4"/><rect x="0" y="89" width="100" height="4"/><rect x="0" y="98" width="100" height="4"/></g>`;
            case 2: return `<path d="${body}" fill="${sc}"/><path d="M24 101 Q25 84 33 79 M76 101 Q75 84 67 79" stroke="#fff" stroke-width="3" fill="none"/><text x="50" y="97" font-size="15" font-weight="900" text-anchor="middle" fill="#fff" font-family="Arial">10</text>`;
            case 3: return `<path d="${body}" fill="#111827"/><path d="M42 74 L50 101 L58 74 Q50 78 42 74 Z" fill="#f8fafc"/><path d="M45 77 L50 74 L55 77 L50 80 Z" fill="#dc2626"/><circle cx="50" cy="88" r="1" fill="#111"/><circle cx="50" cy="94" r="1" fill="#111"/>`;
            case 4: return `<path d="${body}" fill="${sc}"/><path d="M32 78 Q50 92 68 78 Q60 74 50 74 Q40 74 32 78 Z" fill="rgba(0,0,0,.18)"/><path d="M46 84 v9 M54 84 v9" stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round"/><rect x="38" y="94" width="24" height="7" rx="3" fill="rgba(0,0,0,.12)"/>`;
            case 5: return `<path d="${body}" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/><rect x="40" y="84" width="20" height="11" rx="2" fill="#334155"/><circle cx="45" cy="89.5" r="1.6" fill="#ef4444"/><circle cx="50" cy="89.5" r="1.6" fill="#22c55e"/><circle cx="55" cy="89.5" r="1.6" fill="#38bdf8"/><path d="M26 86 h8 M66 86 h8" stroke="#f97316" stroke-width="3"/>`;
            case 6: return `<path d="${body}" fill="${sc}"/><g clip-path="${clip}">${[[30, 84], [44, 92], [60, 82], [70, 95], [36, 98], [55, 99]].map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${i * 40})"><ellipse rx="4" ry="1.6" fill="#fef08a"/><ellipse rx="4" ry="1.6" fill="#fef08a" transform="rotate(60)"/><ellipse rx="4" ry="1.6" fill="#fef08a" transform="rotate(120)"/><circle r="1.3" fill="#f97316"/></g>`).join('')}</g><path d="M44 74 L50 84 L56 74" stroke="rgba(0,0,0,.2)" stroke-width="1.5" fill="none"/>`;
            case 7: return `<path d="M12 101 Q14 70 50 72 Q86 70 88 101 Z" fill="#dc2626"/><path d="${body}" fill="${sc}"/><path d="M43 82 L57 82 L50 95 Z" fill="#facc15" stroke="#b45309" stroke-width="1"/><text x="50" y="90" font-size="7" font-weight="900" text-anchor="middle" fill="#b91c1c" font-family="Arial">G</text>`;
            default: return `<path d="${body}" fill="${sc}"/><path d="M40 74 Q50 82 60 74" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;
        }
    }
    function bg(a) {
        const b = BG[a.bg];
        if (!b) return '';
        if (b === 'rainbow') return `<defs><linearGradient id="avr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f43f5e"/><stop offset=".25" stop-color="#f59e0b"/><stop offset=".5" stop-color="#22c55e"/><stop offset=".75" stop-color="#3b82f6"/><stop offset="1" stop-color="#a855f7"/></linearGradient></defs><rect x="-6" y="-12" width="112" height="112" fill="url(#avr)"/>`;
        let s = `<defs><radialGradient id="avg${a.bg}" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="${b[0]}"/><stop offset="1" stop-color="${b[1]}"/></radialGradient></defs><rect x="-6" y="-12" width="112" height="112" fill="url(#avg${a.bg})"/>`;
        if (a.bg === 4) s += [[12, 14], [84, 20], [20, 70], [88, 64], [70, 10], [10, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#fff"/>`).join('');
        if (a.bg === 7) s += `<path d="M0 20 H100 M0 40 H100 M0 60 H100 M0 80 H100 M20 0 V100 M40 0 V100 M60 0 V100 M80 0 V100" stroke="rgba(94,234,212,.25)" stroke-width=".8"/>`;
        return s;
    }
    function potato() {
        return `<path d="M50 14 Q50 8 46 5 M50 13 Q55 7 61 8" stroke="#16a34a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
            <path d="M30 22 Q50 8 70 20 Q86 32 82 58 Q80 86 54 92 Q28 96 20 72 Q12 46 30 22 Z" fill="#c69157" stroke="#8a5a2b" stroke-width="2"/>
            <path d="M36 26 Q50 18 64 26" stroke="#e5b67b" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>
            <g fill="#8a5a2b" opacity=".55"><circle cx="30" cy="62" r="2.2"/><circle cx="68" cy="72" r="2.6"/><circle cx="73" cy="40" r="1.8"/><circle cx="42" cy="80" r="1.8"/><circle cx="27" cy="42" r="1.6"/></g>
            <circle cx="41" cy="46" r="7" fill="#fff" stroke="#3b2310" stroke-width="1.2"/><circle cx="60" cy="45" r="7.5" fill="#fff" stroke="#3b2310" stroke-width="1.2"/>
            <circle cx="43" cy="48" r="3.2" fill="#1e1b2e"/><circle cx="58" cy="47" r="3.4" fill="#1e1b2e"/><circle cx="44" cy="46.6" r="1" fill="#fff"/><circle cx="59" cy="45.6" r="1" fill="#fff"/>
            <path class="avm" d="M40 62 Q51 72 62 61" stroke="#3b2310" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse class="avmo" cx="51" cy="65" rx="6" ry="5.5" fill="#3b2310" opacity="0"/>
            <ellipse cx="33" cy="58" rx="4" ry="2.4" fill="#f87171" opacity=".5"/><ellipse cx="69" cy="57" rx="4" ry="2.4" fill="#f87171" opacity=".5"/>`;
    }
    // ---------- food skins ----------
    // Your eyes, brows, nose, mouth, face extras, glasses, hat and background on a fruit or vegetable instead of a
    // person (hair, ears, skin color, head shape and outfit don't show). For each one: c = main color (noses use it),
    // w = half its width at eye level (glasses arms reach it), dy = move the face down, hy / hs = move and size the hat.
    const leaf = (x, y, rot = 0, c = '#22c55e', e = '#15803d') => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M0 0 Q7 -10 18 -7 Q10 3 0 0 Z" fill="${c}" stroke="${e}" stroke-width="1"/>`;
    const shine = (x, y, rx, ry, rot = 25, o = 0.3) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${x} ${y})"/>`;
    const dots = (pts, c, r = 1, o = 0.5) => `<g fill="${c}" opacity="${o}">${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
    const stem = (d, c = '#78350f', w = 3.2) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const APPLE = 'M50 27 C40 17 14 18 15 48 C16 76 34 93 50 87 C66 93 84 76 85 48 C86 18 60 17 50 27 Z';
    const apple = (fill, edge) => stem('M50 29 Q47 18 53 8') + leaf(53, 14, -10) + `<path d="${APPLE}" fill="${fill}" stroke="${edge}" stroke-width="2"/>` + shine(29, 40, 5, 9);
    const sparkle = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -5 Q1 -1 5 0 Q1 1 0 5 Q-1 1 -5 0 Q-1 -1 0 -5 Z" fill="#fef9c3"/>`;
    const lattice = () => { let d = ''; for (let k = -70; k <= 100; k += 11) d += `M${k} 20 L${k + 80} 100 M${k + 80} 20 L${k} 100 `; return d; };
    const GRAPES = [[28, 28], [44, 24], [60, 24], [74, 30], [20, 46], [36, 42], [52, 40], [68, 42], [82, 48], [26, 62], [42, 58], [58, 58], [74, 62], [34, 76], [50, 74], [66, 76], [42, 88], [58, 88]];
    const FOOD = [
        null,   // 0 = a person
        { c: '#c69157', w: 32, hy: -4, hs: 1.15, draw: () =>   // 1 Sputnik potato
            `<path d="M50 14 Q50 8 46 5 M50 13 Q55 7 61 8" stroke="#16a34a" stroke-width="2.6" fill="none" stroke-linecap="round"/>`
            + `<path d="M30 22 Q50 8 70 20 Q86 32 82 58 Q80 86 54 92 Q28 96 20 72 Q12 46 30 22 Z" fill="#c69157" stroke="#8a5a2b" stroke-width="2"/>`
            + `<path d="M36 26 Q50 18 64 26" stroke="#e5b67b" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>`
            + dots([[24, 64], [70, 78], [77, 40], [40, 84], [24, 46]], '#8a5a2b', 2, 0.55) },
        { c: '#ef4444', w: 34, hy: -2, hs: 1.2, draw: () => apple('#ef4444', '#991b1b') },   // 2 apple
        { c: '#fb923c', w: 34, hy: -1, hs: 1.2, draw: () =>   // 3 orange
            `<circle cx="50" cy="54" r="35" fill="#fb923c" stroke="#c2410c" stroke-width="2"/>`
            + dots([[24, 40], [21, 58], [28, 76], [72, 80], [79, 60], [77, 38], [50, 84], [38, 86], [62, 86]], '#c2410c', 1, 0.45)
            + shine(32, 36, 5, 9) + leaf(51, 20, -20) + `<ellipse cx="50" cy="20" rx="3.5" ry="2" fill="#65a30d"/>` },
        { c: '#fde047', w: 36, hs: 1.2, draw: () =>   // 4 lemon
            `<path d="M8 53 Q10 45 18 43 Q28 22 50 22 Q72 22 82 43 Q90 45 92 53 Q90 61 82 63 Q72 85 50 85 Q28 85 18 63 Q10 61 8 53 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>`
            + dots([[24, 46], [22, 60], [30, 74], [70, 76], [78, 60], [76, 44], [50, 80]], '#ca8a04', 1, 0.35)
            + shine(30, 38, 4, 8) + leaf(50, 23, -25, '#4ade80') },
        { c: '#ef4444', w: 30, dy: 3, hy: 2, hs: 1.15, draw: () =>   // 5 strawberry
            `<path d="M50 93 Q24 80 18 54 Q14 32 32 26 Q42 23 50 28 Q58 23 68 26 Q86 32 82 54 Q76 80 50 93 Z" fill="#ef4444" stroke="#b91c1c" stroke-width="2"/>`
            + `<g fill="#fef08a">${[[26, 44], [74, 44], [22, 58], [78, 58], [30, 72], [70, 72], [40, 82], [60, 82], [50, 87]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="1.9"/>`).join('')}</g>`
            + stem('M50 26 Q50 16 54 11', '#15803d', 2.6)
            + `<path d="M50 30 L40 18 L44 28 L30 24 L40 32 L28 37 L50 33 L72 37 L60 32 L70 24 L56 28 L60 18 Z" fill="#22c55e" stroke="#15803d" stroke-width="1" stroke-linejoin="round"/>` },
        { c: '#f43f5e', w: 26, dy: 2, hy: -4, hs: 1.1, draw: () =>   // 6 watermelon slice
            `<path d="M7 27 Q50 0 93 27 L50 99 Z" fill="#15803d" stroke="#14532d" stroke-width="1.6" stroke-linejoin="round"/>`
            + `<path d="M11 29 Q50 6 89 29 L50 95 Z" fill="#bbf7d0"/><path d="M14 31 Q50 11 86 31 L50 91 Z" fill="#f43f5e"/>`
            + `<g fill="#1f2937">${[[24, 34, -30], [76, 34, 30], [44, 74, -15], [56, 74, 15], [50, 84, 0]].map(([x, y, t]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2.3" transform="rotate(${t} ${x} ${y})"/>`).join('')}</g>` },
        { c: '#facc15', w: 30, dy: 6, hy: 6, hs: 1.1, draw: () =>   // 7 pineapple
            `<path d="M34 34 L24 12 L40 24 L38 0 L48 18 L50 -8 L52 18 L62 0 L60 24 L76 12 L66 34 Z" fill="#16a34a" stroke="#14532d" stroke-width="1.2" stroke-linejoin="round"/>`
            + `<defs><clipPath id="avpn"><ellipse cx="50" cy="61" rx="31" ry="34"/></clipPath></defs>`
            + `<ellipse cx="50" cy="61" rx="31" ry="34" fill="#facc15" stroke="#b45309" stroke-width="2"/>`
            + `<path clip-path="url(#avpn)" d="${lattice()}" stroke="#d97706" stroke-width="1.3" opacity=".45"/>` },
        { c: '#fde047', w: 34, dy: 8, hy: 12, hs: 1.1, draw: () =>   // 8 banana
            `<path d="M88 27 L95 17 Q98 15 99 19 L93 30 Z" fill="#65a30d" stroke="#3f6212" stroke-width="1"/>`
            + `<path d="M8 30 Q6 24 12 25 Q50 44 88 25 Q94 24 92 30 Q88 84 50 86 Q12 84 8 30 Z" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>`
            + `<path d="M14 44 Q22 80 50 82 Q78 80 86 44 Q80 74 50 77 Q20 74 14 44 Z" fill="#eab308" opacity=".45"/>`
            + `<ellipse cx="9" cy="29" rx="2.6" ry="2.2" fill="#44403c"/>` + dots([[22, 62], [80, 58], [72, 72]], '#a16207', 1.8, 0.5) + shine(19, 36, 2.5, 5, -50) },
        { c: '#a3e635', w: 22, dy: 8, hy: -3, hs: 0.95, draw: () =>   // 9 pear
            stem('M50 18 Q50 9 55 4') + leaf(53, 9, -15)
            + `<path d="M50 16 Q40 16 38 30 Q37 42 28 52 Q14 66 20 80 Q28 96 50 95 Q72 96 80 80 Q86 66 72 52 Q63 42 62 30 Q60 16 50 16 Z" fill="#a3e635" stroke="#4d7c0f" stroke-width="2"/>`
            + shine(30, 66, 4, 9, 20) + dots([[26, 76], [74, 74], [68, 86]], '#65a30d', 1.2, 0.5) },
        { c: '#a78bfa', w: 32, dy: 4, hy: -4, hs: 1.15, draw: () =>   // 10 grapes
            stem('M50 18 Q49 8 55 2') + leaf(54, 6, -30)
            + `<path d="M16 28 Q50 14 84 28 Q88 58 50 96 Q12 58 16 28 Z" fill="#a78bfa"/>`
            + `<g fill="#a78bfa" stroke="#6d28d9" stroke-width="1.2">${GRAPES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`).join('')}</g>`
            + `<g fill="#fff" opacity=".35">${GRAPES.filter(([x, y]) => x < 30 || x > 70 || y < 34 || y > 75).map(([x, y]) => `<circle cx="${x - 4}" cy="${y - 4}" r="2"/>`).join('')}</g>`
            + `<circle cx="50" cy="55" r="23" fill="#a78bfa" stroke="#6d28d9" stroke-width="1.2"/>` },   // one big smooth grape in front for the face
        { c: '#fdba74', w: 34, hy: -2, hs: 1.2, draw: () =>   // 11 peach
            stem('M50 26 Q49 18 52 12') + leaf(52, 17, -15)
            + `<defs><radialGradient id="avpch" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#fed7aa"/><stop offset=".6" stop-color="#fdba74"/><stop offset="1" stop-color="#fb7185"/></radialGradient></defs>`
            + `<path d="M50 24 C36 14 14 24 16 52 C18 80 36 92 50 90 C64 92 82 80 84 52 C86 24 64 14 50 24 Z" fill="url(#avpch)" stroke="#e11d48" stroke-width="1.6"/>`
            + `<path d="M53 26 Q76 36 78 62" stroke="#f43f5e" stroke-width="1.6" fill="none" opacity=".35"/>` },
        { c: '#dc2626', w: 29, dy: 6, hy: 8, hs: 1.1, draw: () =>   // 12 cherry
            stem('M50 31 Q54 12 66 3 M85 71 Q80 30 66 3', '#65a30d', 2.6) + leaf(66, 3, -20)
            + `<circle cx="85" cy="82" r="12" fill="#b91c1c" stroke="#7f1d1d" stroke-width="1.6"/>` + shine(81, 78, 2, 4)
            + `<circle cx="50" cy="60" r="31" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>` + shine(27, 62, 3.5, 7, 15) },
        { c: '#d9f99d', w: 20, dy: 2, hy: -6, hs: 0.9, draw: () => {   // 13 avocado
            const d = 'M50 10 Q34 10 30 32 Q26 46 18 58 Q8 80 24 92 Q36 100 50 99 Q64 100 76 92 Q92 80 82 58 Q74 46 70 32 Q66 10 50 10 Z';
            return `<path d="${d}" fill="#3f6212" stroke="#1a2e05" stroke-width="2"/>`
                + `<g transform="translate(50 62) scale(.88) translate(-50 -62)"><path d="${d}" fill="#bef264"/></g>`
                + `<g transform="translate(50 62) scale(.8) translate(-50 -62)"><path d="${d}" fill="#d9f99d"/></g>`
                + `<circle cx="50" cy="79" r="12" fill="#92400e" stroke="#78350f" stroke-width="1.4"/>` + shine(46, 75, 3, 5, -20, 0.35); } },
        { c: '#f97316', w: 30, hs: 1.15, draw: () =>   // 14 carrot
            `<path d="M50 24 Q38 6 30 0 Q42 4 48 16 Q46 -2 50 -8 Q54 -2 52 16 Q58 4 70 0 Q62 6 50 24 Z" fill="#22c55e" stroke="#15803d" stroke-width="1" stroke-linejoin="round"/>`
            + `<path d="M18 26 Q50 16 82 26 Q80 50 58 92 Q50 104 42 92 Q20 50 18 26 Z" fill="#f97316" stroke="#c2410c" stroke-width="2" stroke-linejoin="round"/>`
            + `<path d="M21 40 h6 M79 50 h-6 M29 70 h6 M67 74 h-5 M44 88 h5" stroke="#c2410c" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>` },
        { c: '#fb923c', w: 38, dy: 4, hy: 4, hs: 1.25, draw: () =>   // 15 pumpkin
            `<path d="M47 27 Q46 15 52 10 L58 12 Q54 17 54 27 Z" fill="#65a30d" stroke="#3f6212" stroke-width="1"/>` + stem('M55 14 Q66 8 64 18 Q62 24 70 22', '#65a30d', 1.4)
            + `<g stroke="#c2410c" stroke-width="1.6"><ellipse cx="27" cy="60" rx="20" ry="31" fill="#ea580c"/><ellipse cx="73" cy="60" rx="20" ry="31" fill="#ea580c"/>`
            + `<ellipse cx="39" cy="60" rx="21" ry="33" fill="#f97316"/><ellipse cx="61" cy="60" rx="21" ry="33" fill="#f97316"/><ellipse cx="50" cy="60" rx="19" ry="34" fill="#fb923c"/></g>` },
        { c: '#facc15', w: 34, hy: -2, hs: 1.2, draw: () =>   // 16 golden apple
            `<defs><linearGradient id="avgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fef08a"/><stop offset=".5" stop-color="#facc15"/><stop offset="1" stop-color="#ca8a04"/></linearGradient></defs>`
            + apple('url(#avgold)', '#a16207') + sparkle(12, 22) + sparkle(90, 30, 0.8) + sparkle(88, 84, 1.1) + sparkle(14, 80, 0.7) }
    ];
    function food(a, F) {
        const g = geo(a), fg = { ...g, rx: F.w, sx: 1, sy: 1 }, hc = HAIR_C[a.hairC] || HAIR_C[1], sc = SHIRT[a.shirt] || SHIRT[5];
        const astro = a.hat === 12, hs = F.hs || 1.1, hy = F.hy || 0;
        const face = extra(a, fg, hc) + brow(a, -1, fg) + brow(a, 1, fg)
            + `<g transform="translate(${50 - g.gap} ${g.ey}) scale(${g.es})">${eye(a.eyes, false)}</g><g transform="translate(${50 + g.gap} ${g.ey}) scale(${g.es})">${eye(a.eyes, a.eyes === 4)}</g>`
            + nose(a, fg, F.c) + mouth(a, fg) + glasses(a, fg);
        return bg(a)
            + (astro ? `<circle cx="50" cy="52" r="44" fill="rgba(186,230,253,.18)" stroke="#e2e8f0" stroke-width="3"/>` : '')
            + F.draw()
            + `<g transform="translate(0 ${F.dy || 0})">${face}</g>`
            + (a.hat && !astro ? `<g transform="translate(50 ${45 + hy}) scale(${hs}) translate(-50 -45)">${hat(a, sc, fg)}</g>` : '')
            + (astro ? `<path d="M14 36 Q22 14 42 8" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>` : '');
    }
    function svgInner(spec) {
        const a = typeof spec === 'string' ? decode(spec) : { ...DEFAULT, ...(spec || {}) };
        if (a.potato) return potato();
        if (a.body && FOOD[a.body]) return food(a, FOOD[a.body]);
        const g = geo(a), sk = SKIN[a.skin] || SKIN[1], hc = HAIR_C[a.hairC] || HAIR_C[1], sc = SHIRT[a.shirt] || SHIRT[5];
        const astro = a.hat === 12;
        return bg(a) + `<defs><clipPath id="avb"><path d="M17 101 Q19 76 50 73 Q81 76 83 101 Z"/></clipPath></defs>`
            + (astro ? `<circle cx="50" cy="44" r="36" fill="rgba(186,230,253,.18)" stroke="#e2e8f0" stroke-width="3"/>` : '')
            + fit(g, hairBack(a, hc))
            + outfit(a, sc)
            + `<rect x="44" y="62" width="12" height="13" rx="5" fill="${sk}"/>`
            + `<circle cx="${50 - g.rx + 2}" cy="48" r="5" fill="${sk}"/><circle cx="${50 + g.rx - 2}" cy="48" r="5" fill="${sk}"/>`
            + headShape(a, g, sk)
            + extra(a, g, hc) + brow(a, -1, g) + brow(a, 1, g)
            + `<g transform="translate(${50 - g.gap} ${g.ey}) scale(${g.es})">${eye(a.eyes, false)}</g><g transform="translate(${50 + g.gap} ${g.ey}) scale(${g.es})">${eye(a.eyes, a.eyes === 4)}</g>`
            + nose(a, g, sk) + mouth(a, g)
            + fit(g, hairFront(a, hc)) + glasses(a, g) + fit(g, hat(a, sc, g))
            + (astro ? `<path d="M22 30 Q30 14 46 12" stroke="#fff" stroke-width="2.4" fill="none" opacity=".6" stroke-linecap="round"/>` : '');
    }
    // tall hats (wizard, cone, bunny ears) poke above the head, so leave a little room at the top
    const VB = '-6 -12 112 112';
    let uid = 0;
    // each SVG gets its own ids so many characters can share one page
    const svg = (spec, size = 40, cls = 'av') => { const id = 'a' + (++uid); return `<svg class="${cls}" viewBox="${VB}" width="${size}" height="${size}" aria-hidden="true">${svgInner(spec).replace(/id="(av[a-z0-9]*)"/g, `id="$1${id}"`).replace(/url\(#(av[a-z0-9]*)\)/g, `url(#$1${id})`)}</svg>`; };

    // ---------- your own character ----------
    const KEY = 'geo_duo_avatar';
    function load() { try { const c = localStorage.getItem(KEY); if (c) return decode(c); } catch (e) {} const a = random(); save(a); return a; }
    function save(a) { try { localStorage.setItem(KEY, encode(a)); } catch (e) {} }

    // ---------- editor ----------
    // [key, label, kind, extra]: kind 'pick' (mini previews), 'color', 'slider' ([low label, high label])
    const TABS = [
        ['🙂 Face', [['face', 'Shape', 'pick'], ['skin', 'Skin', 'color', SKIN], ['headW', 'Width', 'slider', ['thin', 'wide']], ['headH', 'Height', 'slider', ['short', 'tall']]]],
        ['💇 Hair', [['hair', 'Style', 'pick'], ['hairC', 'Color', 'color', HAIR_C], ['brows', 'Eyebrows', 'pick'], ['browY', 'Brow height', 'slider', ['low', 'high']], ['browTilt', 'Brow tilt', 'slider', ['sad', 'angry']]]],
        ['👀 Eyes', [['eyes', 'Eyes', 'pick'], ['eyeSize', 'Size', 'slider', ['tiny', 'huge']], ['eyeGap', 'Distance', 'slider', ['close', 'far apart']], ['eyeY', 'Height', 'slider', ['high', 'low']]]],
        ['👃 Nose & mouth', [['nose', 'Nose', 'pick'], ['noseSize', 'Nose size', 'slider', ['small', 'big']], ['noseY', 'Nose height', 'slider', ['high', 'low']], ['mouth', 'Mouth', 'pick'], ['mouthSize', 'Mouth size', 'slider', ['small', 'big']], ['mouthY', 'Mouth height', 'slider', ['high', 'low']]]],
        ['🎩 Style', [['hat', 'Hat', 'pick'], ['glasses', 'Glasses', 'pick'], ['extra', 'Face extra', 'pick'], ['outfit', 'Outfit', 'pick'], ['shirt', 'Shirt color', 'color', SHIRT], ['bg', 'Background', 'pick']]],
        ['🍓 Food skins', [['body', 'Be a', 'pick']]]
    ];
    function editor(host, a, onChange) {
        let tab = 0;
        const money = n => '$' + n.toLocaleString('en-US');
        function opt(k, i, label) {
            const p = priceOf(k, i), locked = p && !owns(k, i), nm = (NAMES[k] && NAMES[k][i]) || `${label} ${i + 1}`;
            return `<button type="button" class="av-opt${a[k] === i ? ' on' : ''}${locked ? ' locked' : ''}" data-av="${k}:${i}" title="${nm}${locked ? ' · ' + money(p) : ''}">${svg({ ...a, [k]: i }, 36)}${locked ? `<span class="av-price">🔒${money(p)}</span>` : ''}</button>`;
        }
        function paint() {
            const rows = TABS[tab][1].map(([k, label, kind, x]) => {
                if (kind === 'slider') return `<div class="av-ed-row"><span>${label}</span><div class="av-slide"><small>${x[0]}</small><input type="range" min="0" max="${N[k] - 1}" value="${a[k]}" data-avs="${k}"><small>${x[1]}</small></div></div>`;
                if (kind === 'color') return `<div class="av-ed-row"><span>${label}</span><div class="av-ed-opts">${x.map((c, i) => { const p = priceOf(k, i), locked = p && !owns(k, i); return `<button type="button" class="av-sw${a[k] === i ? ' on' : ''}${locked ? ' locked' : ''}" data-av="${k}:${i}" style="background:${c}" title="${(NAMES[k] && NAMES[k][i]) || ''}${locked ? ' · ' + money(p) : ''}">${locked ? '🔒' : ''}</button>`; }).join('')}</div></div>`;
                return `<div class="av-ed-row"><span>${label}</span><div class="av-ed-opts">${Array.from({ length: N[k] }, (_, i) => opt(k, i, label)).join('')}</div></div>`;
            }).join('');
            host.innerHTML = `<div class="av-ed-top">${svg(a, 96, 'av av-ed-big')}<div class="av-ed-side"><div class="av-ed-cash">💰 <b>${window.GeoShop ? money(GeoShop.cash()) : '$0'}</b> <small>earn cash in Space Race, Elimination and Clue Duo</small></div><div class="av-ed-btns"><button type="button" class="chip" data-av-rand>🎲 Random</button><button type="button" class="chip" data-av-reset>↺ Reset face</button><button type="button" class="chip on" data-av-done>✓ Done</button></div></div></div>`
                + `<div class="av-tabs">${TABS.map((t, i) => `<button type="button" class="av-tab${i === tab ? ' on' : ''}" data-av-tab="${i}">${t[0]}</button>`).join('')}</div>`
                + (a.body && TABS[tab][1][0][0] !== 'body' ? `<div class="av-note">🍓 With a food skin on (${BODY[a.body]}), face shape, skin color, head size, hair and outfit don't show. Pick <b>Person</b> in 🍓 Food skins to go back.</div>` : '') + rows;
        }
        function set(na) { a = na; save(a); onChange(a, false); }
        host.oninput = e => { const s = e.target.closest('[data-avs]'); if (!s) return; set({ ...a, [s.dataset.avs]: +s.value }); const big = host.querySelector('.av-ed-big'); if (big) big.outerHTML = svg(a, 96, 'av av-ed-big'); };
        host.onchange = () => paint();
        host.onclick = e => {
            const b = e.target.closest('[data-av],[data-av-rand],[data-av-done],[data-av-tab],[data-av-reset]'); if (!b) return;
            if (b.hasAttribute('data-av-done')) { onChange(a, true); return; }
            if (b.hasAttribute('data-av-tab')) { tab = +b.dataset.avTab; return paint(); }
            if (b.hasAttribute('data-av-rand')) { set(random()); return paint(); }
            if (b.hasAttribute('data-av-reset')) { const r = { ...a }; ['headW', 'headH', 'browY', 'browTilt', 'eyeSize', 'eyeGap', 'eyeY', 'noseSize', 'noseY', 'mouthSize', 'mouthY'].forEach(k => { r[k] = DEFAULT[k]; }); set(r); return paint(); }
            const [k, v] = b.dataset.av.split(':'), i = +v, p = priceOf(k, i);
            if (p && !owns(k, i)) {
                if (!window.GeoShop) return;
                const nm = (NAMES[k] && NAMES[k][i]) || k;
                if (GeoShop.cash() < p) { GeoShop.toast(`🔒 ${nm} costs ${money(p)}. You have ${money(GeoShop.cash())}. Win games to earn more!`); return; }
                if (!confirm(`Buy ${nm} for ${money(p)}?`)) return;
                if (!GeoShop.buy('av:' + k + ':' + i, p, nm)) return;
            }
            set({ ...a, [k]: i }); paint();
        };
        paint();
    }

    window.DuoAvatar = { svg, encode, decode, random, forBot, load, save, editor, NAMES, PRICES, priceOf, owns, DEFAULT };
})();
