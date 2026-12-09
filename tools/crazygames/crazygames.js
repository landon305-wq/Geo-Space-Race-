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
        } catch (e) { ready = false; }
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
})();
