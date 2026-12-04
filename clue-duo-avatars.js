// Clue Duo avatars: little Mii-style characters you can customize.
// A character is a short code (one character per feature) so it fits in the room's presence data.
// Bots get a fixed character picked from their name, so each bot always looks the same.
(function () {
    const SKIN = ['#ffe3cc', '#f6cba5', '#e5ae84', '#c98d60', '#9b6643', '#6e452b'];
    const HAIR_C = ['#1f1b16', '#4a2f1d', '#8b5a2b', '#d6a54b', '#f3d382', '#c2412c', '#e5e7eb', '#7c3aed', '#2563eb', '#ec4899'];
    const SHIRT = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#f1f5f9', '#1f2937'];
    const N = { skin: SKIN.length, hair: 9, hairC: HAIR_C.length, eyes: 6, mouth: 6, shirt: SHIRT.length, acc: 8, extra: 5 };
    const KEYS = ['skin', 'hair', 'hairC', 'eyes', 'mouth', 'shirt', 'acc', 'extra'];
    const DEFAULT = { skin: 1, hair: 1, hairC: 1, eyes: 0, mouth: 0, shirt: 5, acc: 0, extra: 0 };

    const encode = a => a && a.potato ? 'P' : KEYS.map(k => ((a && a[k]) || 0).toString(36)).join('');
    function decode(code) {
        if (code === 'P') return { potato: true };
        const a = { ...DEFAULT };
        if (typeof code === 'string' && code.length === KEYS.length) KEYS.forEach((k, i) => { const v = parseInt(code[i], 36); if (v >= 0 && v < N[k]) a[k] = v; });
        return a;
    }
    // small seeded random so a name always gives the same character
    function seeded(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
    function random(seed) {
        const r = seed == null ? Math.random : seeded(seed), a = {};
        KEYS.forEach(k => { a[k] = Math.floor(r() * N[k]); });
        if (r() < 0.55) a.acc = 0; if (r() < 0.5) a.extra = 0;   // plenty of plain faces too
        return a;
    }
    const forBot = name => name === 'Sputnik' ? { potato: true } : random('duo-bot:' + name);

    // ---------- drawing (SVG, 100 x 100) ----------
    function hairBack(a, c) {
        switch (a.hair) {
            case 3: return `<path d="M24 44 Q22 82 34 88 L66 88 Q78 82 76 44 Z" fill="${c}"/>`;                       // long
            case 4: return `<path d="M25 42 Q24 68 32 70 L68 70 Q76 68 75 42 Z" fill="${c}"/>`;                       // bob
            case 6: return `<path d="M72 40 Q90 48 82 70 Q78 60 70 52 Z" fill="${c}"/>`;                              // ponytail
            case 8: return `<circle cx="50" cy="16" r="9" fill="${c}"/>`;                                              // bun
            default: return '';
        }
    }
    function hairFront(a, c) {
        switch (a.hair) {
            case 0: return '';
            case 1: return `<path d="M26 40 Q27 18 50 17 Q73 18 74 40 Q66 30 50 29 Q34 30 26 40 Z" fill="${c}"/>`;
            case 2: return `<path d="M26 40 L28 24 L35 28 L38 15 L45 25 L50 12 L55 25 L62 15 L65 28 L72 24 L74 40 Q62 30 50 30 Q38 30 26 40 Z" fill="${c}"/>`;
            case 3: case 4: case 6: case 8: return `<path d="M25 44 Q24 17 50 16 Q76 17 75 44 Q72 30 58 27 Q50 34 36 31 Q27 34 25 44 Z" fill="${c}"/>`;
            case 5: return `<g fill="${c}">${[[30, 30], [38, 22], [50, 19], [62, 22], [70, 30], [27, 40], [73, 40], [44, 24], [56, 24]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9"/>`).join('')}</g>`;
            case 7: return `<path d="M44 34 L46 10 L54 10 L56 34 Z" fill="${c}"/><path d="M27 42 Q28 30 40 26 L40 33 Q32 35 27 42 Z M73 42 Q72 30 60 26 L60 33 Q68 35 73 42 Z" fill="${c}" opacity=".55"/>`;
            default: return '';
        }
    }
    function eyes(a) {
        const d = '#1e1b2e';
        switch (a.eyes) {
            case 1: return `<path d="M37 46 Q41 41 45 46 M55 46 Q59 41 63 46" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;            // happy
            case 2: return `<circle cx="41" cy="45" r="4.6" fill="#fff" stroke="${d}" stroke-width="1"/><circle cx="59" cy="45" r="4.6" fill="#fff" stroke="${d}" stroke-width="1"/><circle cx="42" cy="46" r="2.4" fill="${d}"/><circle cx="60" cy="46" r="2.4" fill="${d}"/><circle cx="43" cy="44.6" r=".9" fill="#fff"/><circle cx="61" cy="44.6" r=".9" fill="#fff"/>`; // big
            case 3: return `<path d="M37 46 H45 M55 46 H63" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/>`;                                       // sleepy
            case 4: return `<circle cx="41" cy="45" r="2.8" fill="${d}"/><path d="M55 46 Q59 42 63 46" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`; // wink
            case 5: return `<path d="M37 43 L45 46 M63 43 L55 46" stroke="${d}" stroke-width="2" stroke-linecap="round"/><circle cx="41" cy="47.5" r="2.4" fill="${d}"/><circle cx="59" cy="47.5" r="2.4" fill="${d}"/>`; // determined
            default: return `<circle cx="41" cy="45" r="2.8" fill="${d}"/><circle cx="59" cy="45" r="2.8" fill="${d}"/>`;                                    // dots
        }
    }
    function mouth(a) {
        const d = '#7f1d1d';
        switch (a.mouth) {
            case 1: return `<path d="M41 55 Q50 66 59 55 Z" fill="${d}"/><path d="M44 60 Q50 63 56 60" fill="#fb7185"/>`;     // big grin
            case 2: return `<path d="M43 58 H57" stroke="${d}" stroke-width="2.4" stroke-linecap="round"/>`;                   // flat
            case 3: return `<ellipse cx="50" cy="58" rx="3.6" ry="4.2" fill="${d}"/>`;                                          // oh
            case 4: return `<path d="M43 56 Q50 62 57 56" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M48 59 Q50 64 53 59 Z" fill="#fb7185"/>`; // tongue
            case 5: return `<path d="M44 58 Q52 62 58 55" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`; // smirk
            default: return `<path d="M42 56 Q50 63 58 56" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;  // smile
        }
    }
    function extra(a, hc) {
        switch (a.extra) {
            case 1: return `<ellipse cx="35" cy="53" rx="4.5" ry="2.6" fill="#fb7185" opacity=".45"/><ellipse cx="65" cy="53" rx="4.5" ry="2.6" fill="#fb7185" opacity=".45"/>`;
            case 2: return `<g fill="#9a5a34" opacity=".7">${[[35, 51], [38, 53.5], [34, 54.5], [65, 51], [62, 53.5], [66, 54.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('')}</g>`;
            case 3: return `<path d="M42 54 Q46 50 50 53 Q54 50 58 54 Q54 56 50 54.5 Q46 56 42 54 Z" fill="${hc}"/>`;
            case 4: return `<path d="M28 50 Q30 72 50 74 Q70 72 72 50 Q66 62 58 60 Q50 64 42 60 Q34 62 28 50 Z" fill="${hc}"/>`;
            default: return '';
        }
    }
    function acc(a, sc) {
        switch (a.acc) {
            case 1: return `<g fill="none" stroke="#1f2937" stroke-width="1.8"><circle cx="41" cy="45" r="6.5"/><circle cx="59" cy="45" r="6.5"/><path d="M47.5 45 H52.5 M34.5 44 L27 42 M65.5 44 L73 42"/></g>`;
            case 2: return `<path d="M33 41 H48 Q48 51 40 51 Q33 51 33 41 Z M52 41 H67 Q67 51 60 51 Q52 51 52 41 Z" fill="#0f172a"/><path d="M48 43 H52 M33 42 L26 40 M67 42 L74 40" stroke="#0f172a" stroke-width="1.8"/><path d="M36 43 L40 43" stroke="#fff" stroke-width="1" opacity=".6"/>`;
            case 3: return `<path d="M25 34 Q26 15 50 14 Q74 15 75 34 Z" fill="${sc}"/><path d="M50 34 Q78 34 86 38 Q76 40 50 37 Z" fill="${sc}" opacity=".85"/><circle cx="50" cy="15" r="2.2" fill="#fff" opacity=".7"/>`;
            case 4: return `<path d="M25 46 Q24 16 50 15 Q76 16 75 46" fill="none" stroke="#1f2937" stroke-width="4"/><rect x="19" y="40" width="9" height="15" rx="4" fill="${sc}"/><rect x="72" y="40" width="9" height="15" rx="4" fill="${sc}"/>`;
            case 5: return `<path d="M33 24 L36 9 L43 18 L50 6 L57 18 L64 9 L67 24 Z" fill="#facc15" stroke="#b45309" stroke-width="1.2"/><circle cx="50" cy="16" r="2" fill="#ef4444"/><circle cx="40" cy="19" r="1.5" fill="#3b82f6"/><circle cx="60" cy="19" r="1.5" fill="#22c55e"/>`;
            case 6: return `<path d="M25 37 Q25 12 50 11 Q75 12 75 37 Z" fill="${sc}"/><rect x="23" y="32" width="54" height="8" rx="4" fill="${sc}" stroke="rgba(0,0,0,.15)"/><circle cx="50" cy="9" r="4.5" fill="#f1f5f9"/>`;
            case 7: return `<path d="M60 24 L52 18 L52 30 Z M60 24 L68 18 L68 30 Z" fill="#ec4899"/><circle cx="60" cy="24" r="2.6" fill="#be185d"/>`;
            default: return '';
        }
    }
    function potato() {
        return `<path d="M50 14 Q50 8 46 5 M50 13 Q55 7 61 8" stroke="#16a34a" stroke-width="2.6" fill="none" stroke-linecap="round"/>
            <path d="M30 22 Q50 8 70 20 Q86 32 82 58 Q80 86 54 92 Q28 96 20 72 Q12 46 30 22 Z" fill="#c69157" stroke="#8a5a2b" stroke-width="2"/>
            <path d="M36 26 Q50 18 64 26" stroke="#e5b67b" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/>
            <g fill="#8a5a2b" opacity=".55"><circle cx="30" cy="62" r="2.2"/><circle cx="68" cy="72" r="2.6"/><circle cx="73" cy="40" r="1.8"/><circle cx="42" cy="80" r="1.8"/><circle cx="27" cy="42" r="1.6"/></g>
            <circle cx="41" cy="46" r="7" fill="#fff" stroke="#3b2310" stroke-width="1.2"/><circle cx="60" cy="45" r="7.5" fill="#fff" stroke="#3b2310" stroke-width="1.2"/>
            <circle cx="43" cy="48" r="3.2" fill="#1e1b2e"/><circle cx="58" cy="47" r="3.4" fill="#1e1b2e"/><circle cx="44" cy="46.6" r="1" fill="#fff"/><circle cx="59" cy="45.6" r="1" fill="#fff"/>
            <path d="M40 62 Q51 72 62 61" stroke="#3b2310" stroke-width="2.6" fill="none" stroke-linecap="round"/>
            <ellipse cx="33" cy="58" rx="4" ry="2.4" fill="#f87171" opacity=".5"/><ellipse cx="69" cy="57" rx="4" ry="2.4" fill="#f87171" opacity=".5"/>`;
    }
    function svgInner(spec) {
        const a = typeof spec === 'string' ? decode(spec) : (spec || DEFAULT);
        if (a.potato) return potato();
        const sk = SKIN[a.skin] || SKIN[1], hc = HAIR_C[a.hairC] || HAIR_C[1], sc = SHIRT[a.shirt] || SHIRT[5];
        return hairBack(a, hc)
            + `<path d="M17 101 Q19 76 50 73 Q81 76 83 101 Z" fill="${sc}"/><path d="M40 74 Q50 82 60 74" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`
            + `<rect x="44" y="62" width="12" height="13" rx="5" fill="${sk}"/>`
            + `<circle cx="26.5" cy="48" r="5" fill="${sk}"/><circle cx="73.5" cy="48" r="5" fill="${sk}"/>`
            + `<ellipse cx="50" cy="45" rx="24" ry="25" fill="${sk}"/>`
            + extra(a, hc) + eyes(a) + mouth(a) + hairFront(a, hc) + acc(a, sc);
    }
    const svg = (spec, size = 40, cls = 'av') => `<svg class="${cls}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${svgInner(spec)}</svg>`;

    // ---------- your own character ----------
    const KEY = 'geo_duo_avatar';
    function load() { try { const c = localStorage.getItem(KEY); if (c) return decode(c); } catch (e) {} const a = random(); save(a); return a; }
    function save(a) { try { localStorage.setItem(KEY, encode(a)); } catch (e) {} }

    // ---------- editor ----------
    const ROWS = [
        ['hair', 'Hair', 'style'], ['hairC', 'Hair color', 'color', HAIR_C], ['skin', 'Skin', 'color', SKIN], ['eyes', 'Eyes', 'style'],
        ['mouth', 'Mouth', 'style'], ['extra', 'Face', 'style'], ['acc', 'Extra', 'style'], ['shirt', 'Shirt', 'color', SHIRT]
    ];
    function editor(host, a, onChange) {
        function paint() {
            host.innerHTML = `<div class="av-ed-top">${svg(a, 92, 'av av-ed-big')}<div class="av-ed-btns"><button type="button" class="chip" data-av-rand>🎲 Random</button><button type="button" class="chip on" data-av-done>✓ Done</button></div></div>`
                + ROWS.map(([k, label, type, cols]) => `<div class="av-ed-row"><span>${label}</span><div class="av-ed-opts">`
                    + Array.from({ length: N[k] }, (_, i) => type === 'color'
                        ? `<button type="button" class="av-sw${a[k] === i ? ' on' : ''}" data-av="${k}:${i}" style="background:${cols[i]}" aria-label="${label} ${i + 1}"></button>`
                        : `<button type="button" class="av-opt${a[k] === i ? ' on' : ''}" data-av="${k}:${i}" aria-label="${label} ${i + 1}">${svg({ ...a, [k]: i }, 34)}</button>`).join('')
                    + `</div></div>`).join('');
        }
        host.onclick = e => {
            const b = e.target.closest('[data-av],[data-av-rand],[data-av-done]'); if (!b) return;
            if (b.hasAttribute('data-av-done')) { onChange(a, true); return; }
            if (b.hasAttribute('data-av-rand')) a = random(); else { const [k, v] = b.dataset.av.split(':'); a = { ...a, [k]: +v }; }
            save(a); paint(); onChange(a, false);
        };
        paint();
    }

    window.DuoAvatar = { svg, encode, decode, random, forBot, load, save, editor };
})();
