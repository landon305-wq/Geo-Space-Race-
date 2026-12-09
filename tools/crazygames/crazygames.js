// =====================================================================
// GEO-SPACERACE on CrazyGames: SDK v3 glue (used only in the CrazyGames build,
// which replaces game-ads.js with this file).
//  * init + loading events
//  * gameplayStart / gameplayStop: playing while a game screen is showing
//  * midgame ads only at natural breaks (back to the home screen after a mission,
//    after a solo Space Race, after a Clue Duo match), at most one every 3 minutes
//  * the CrazyGames "mute audio" setting overrides the in-game sound buttons
// Off CrazyGames (environment "disabled") nothing here calls the SDK, so the game
// works the same as on the website, and it also works with ad blockers.
// =====================================================================
(function () {
    var MIN_GAP_MS = 3 * 60 * 1000;
    var MIN_PLAY_MS = 20 * 1000;
    var ready = false, lastAd = Date.now(), adOn = false, settingsMute = false;

    function sdk() { return ready && window.CrazyGames && window.CrazyGames.SDK; }
    function applyMute() {
        if (window.SiteSound && window.SiteSound.forceMute) window.SiteSound.forceMute(settingsMute || adOn);
    }
    function onSettings(s) { settingsMute = !!(s && s.muteAudio); applyMute(); }

    // ---------- gameplay start / stop ----------
    function shown(el) {
        if (!el) return false;
        var cs = getComputedStyle(el);
        return cs.display !== 'none' && cs.visibility !== 'hidden' && !el.classList.contains('hidden') && el.getClientRects().length > 0;
    }
    function isPlaying() {
        var home = document.getElementById('home-screen');           // index.html
        if (home) return !shown(home);
        var race = document.getElementById('sr-race');               // space-race.html
        if (race) return shown(race);
        return ['game', 'trivia', 'result'].some(function (id) {     // clue-duo.html
            var s = document.getElementById(id); return s && s.classList.contains('active');
        });
    }
    var playing = false;
    function syncGameplay() {
        var S = sdk(); if (!S || adOn) return;
        var now = isPlaying();
        if (now === playing) return;
        playing = now;
        try { if (now) S.game.gameplayStart(); else S.game.gameplayStop(); } catch (e) {}
    }

    // ---------- midgame ads ----------
    function gameAdBreak(name, done) {
        done = done || function () {};
        var S = sdk();
        if (!S || adOn || Date.now() - lastAd < MIN_GAP_MS) { done(); return; }
        lastAd = Date.now();
        var finished = false;
        var finish = function () {
            if (finished) return; finished = true;
            adOn = false; applyMute(); playing = !isPlaying(); syncGameplay(); done();
        };
        try {
            S.ad.requestAd('midgame', {
                adStarted: function () {
                    adOn = true; applyMute();
                    if (playing) { try { S.game.gameplayStop(); } catch (e) {} playing = false; }
                },
                adFinished: finish,
                adError: finish
            });
        } catch (e) { finish(); }
    }
    window.gameAdBreak = gameAdBreak;

    function hookButtons(ids, name) {
        ids.forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('click', function (e) {
                if (btn._adDone) { btn._adDone = false; return; }
                if (!sdk() || Date.now() - lastAd < MIN_GAP_MS) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                gameAdBreak(name + '_' + id, function () { btn._adDone = true; btn.click(); });
            }, true);
        });
    }

    function hookPage() {
        var home = document.getElementById('home-screen');
        if (home) {
            var was = shown(home), leftAt = 0;
            new MutationObserver(function () {
                var now = shown(home);
                if (now === was) return;
                if (!now) leftAt = Date.now();
                else if (leftAt && Date.now() - leftAt >= MIN_PLAY_MS) gameAdBreak('return_home');
                was = now;
            }).observe(home, { attributes: true, attributeFilter: ['class', 'style'] });
        }
        hookButtons(['sr-again-btn', 'sr-home-btn'], 'race');     // Space Race, after a solo race
        hookButtons(['againBtn', 'menuBtn'], 'duo');              // Clue Duo, after a match
        setInterval(syncGameplay, 500);
    }

    // ---------- multiplayer: invite links, room data, instant multiplayer ----------
    // Invite params: { game: 'race' | 'duo', room: 'ABCD' }. Joining reuses the pages' own
    // ?room=CODE links, which already open the room on space-race.html / clue-duo.html.
    var PAGE = { race: 'space-race.html', duo: 'clue-duo.html' };
    function here() { return (location.pathname.split('/').pop() || 'index.html'); }
    function goToRoom(p) {
        if (!p || !PAGE[p.game]) return;
        var code = String(p.room || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
        if (!code) return;
        var q = new URLSearchParams(location.search);
        if (here() === PAGE[p.game] && (q.get('room') || '').toUpperCase() === code) return;  // already there
        location.href = PAGE[p.game] + '?room=' + code;
    }
    function currentRoom() {
        var c, el;
        el = document.getElementById('sr-room');
        if (el && shown(el)) {
            c = (document.getElementById('sr-room-code') || {}).textContent || '';
            return /^[A-Z]{4}$/.test(c.trim()) ? { game: 'race', room: c.trim(), open: true } : null;
        }
        el = document.getElementById('lobby');
        if (el && el.classList.contains('active')) {
            c = (document.getElementById('roomCode') || {}).textContent || '';
            return /^[A-Z]{4}$/.test(c.trim()) ? { game: 'duo', room: c.trim(), open: true } : null;
        }
        return null;
    }
    function link(p) {
        try { var l = sdk().game.inviteLink({ game: p.game, room: p.room }); return typeof l === 'string' ? l : ''; } catch (e) { return ''; }
    }
    var roomState = 'none', roomKey = '';   // none | open | playing
    function syncRoom() {
        var S = sdk(); if (!S) return;
        var r = currentRoom();
        try {
            if (r) {
                var key = r.game + ':' + r.room;
                if (roomState !== 'open' || key !== roomKey) {
                    S.game.updateRoom({ roomId: key, isJoinable: true, inviteParams: { game: r.game, room: r.room } });
                    var l = link(r), box = document.getElementById('sr-room-link');
                    if (l && box && r.game === 'race') box.textContent = l;   // "Copy link" copies the CrazyGames invite link
                }
                roomState = 'open'; roomKey = key;
            } else if (roomState !== 'none' && isPlaying()) {
                if (roomState === 'open') S.game.updateRoom({ isJoinable: false });
                roomState = 'playing';
            } else if (roomState !== 'none') {
                S.game.leftRoom(); roomState = 'none'; roomKey = '';
            }
        } catch (e) {}
    }
    function hookDuoCopy() {
        var btn = document.getElementById('copyBtn');
        if (!btn) return;
        btn.addEventListener('click', function (e) {
            var r = currentRoom(); if (!sdk() || !r) return;
            var l = link(r); if (!l) return;
            e.preventDefault(); e.stopImmediatePropagation();
            (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(function () {
                var t = btn.textContent; btn.textContent = '✓ Copied!'; setTimeout(function () { btn.textContent = t; }, 1800);
            }, function () { try { window.prompt('Copy this invite link:', l); } catch (x) {} });
        }, true);
    }
    function instantMultiplayer() {
        // CrazyGames "instant multiplayer": open a private Space Race room straight away
        var flag = 'cg_instant_done';
        try { if (sessionStorage.getItem(flag)) return; sessionStorage.setItem(flag, '1'); } catch (e) {}
        if (here() !== PAGE.race) { location.href = PAGE.race + '?cgInstant=1'; return; }
        var tries = 0, t = setInterval(function () {
            var b = document.getElementById('sr-create-btn');
            if (b && shown(b)) { clearInterval(t); b.click(); }
            else if (++tries > 40) clearInterval(t);
        }, 250);
    }
    function startMultiplayer(S) {
        hookDuoCopy();
        S.game.addJoinRoomListener(goToRoom);
        var p = S.game.inviteParams;
        if (p && p.game) {
            var seen = 'cg_invite_' + p.game + '_' + p.room, done = false;
            try { done = !!sessionStorage.getItem(seen); sessionStorage.setItem(seen, '1'); } catch (e) {}
            if (!done) goToRoom(p);
        }
        else if (S.game.isInstantMultiplayer || /[?&]cgInstant=1/.test(location.search)) {
            if (/[?&]cgInstant=1/.test(location.search)) { try { sessionStorage.removeItem('cg_instant_done'); } catch (e) {} }
            instantMultiplayer();
        }
        setInterval(syncRoom, 1000);
    }

    async function start() {
        hookPage();
        if (!window.CrazyGames || !window.CrazyGames.SDK) return;  // blocked or offline: play on without it
        try {
            await window.CrazyGames.SDK.init();
            var env = window.CrazyGames.SDK.environment;
            if (env !== 'crazygames' && env !== 'local') return;
            ready = true;
            var S = window.CrazyGames.SDK;
            onSettings(S.game.settings);
            S.game.addSettingsChangeListener(onSettings);
            if (document.readyState !== 'complete') {
                try { S.game.loadingStart(); } catch (e) {}
                addEventListener('load', function () { try { S.game.loadingStop(); } catch (e) {} });
            }
            syncGameplay();
            startMultiplayer(S);
        } catch (e) { ready = false; }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
