// =====================================================================
// GEO-SPACERACE game ads (Google AdSense H5 Games Ads, Ad Placement API)
// ---------------------------------------------------------------------
// Shows a full-screen ad at natural breaks between games:
//   * when a player comes back to the home screen after playing a mission
//   * in Space Race, after a solo race when the player taps RACE AGAIN or
//     goes back to the Space Race menu (never in multiplayer rooms)
//
// OFF by default. H5 Games Ads need separate approval from Google. Only
// switch GAME_ADS_ON to true after AdSense has approved this site for
// H5 Games Ads. While it is false, nothing here shows or requests an ad.
//
// Uses the AdSense script that is already on the page. No ads are ever
// placed next to buttons or inside a game in progress.
// =====================================================================
(function () {
    var GAME_ADS_ON = false;          // turn on only after H5 Games Ads approval
    var MIN_GAP_MS = 3 * 60 * 1000;   // at most one game ad every 3 minutes
    var MIN_PLAY_MS = 20 * 1000;      // player must be away from home at least 20s

    window.adsbygoogle = window.adsbygoogle || [];
    var adBreak = window.adBreak = window.adBreak || function (o) { window.adsbygoogle.push(o); };
    var adConfig = window.adConfig = window.adConfig || function (o) { window.adsbygoogle.push(o); };
    if (GAME_ADS_ON) {
        // Space Race has no AdSense code of its own, so load it only when game ads are on
        if (!document.querySelector('script[src*="adsbygoogle.js"]')) {
            var tag = document.createElement('script');
            tag.async = true;
            tag.crossOrigin = 'anonymous';
            tag.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5097600965533779';
            document.head.appendChild(tag);
        }
        adConfig({ preloadAdBreaks: 'on', sound: 'on' });
    }

    var lastAd = 0;
    function canShow() { return GAME_ADS_ON && Date.now() - lastAd >= MIN_GAP_MS; }

    // Ask Google for an ad at a natural break. done() always runs, ad or not.
    function gameAdBreak(name, done) {
        done = done || function () {};
        if (!canShow()) { done(); return; }
        lastAd = Date.now();
        var muted = [];
        adBreak({
            type: 'next',
            name: name,
            beforeAd: function () {
                document.querySelectorAll('audio, video').forEach(function (m) {
                    if (!m.muted) { m.muted = true; muted.push(m); }
                });
            },
            afterAd: function () {
                muted.forEach(function (m) { m.muted = false; });
                muted = [];
            },
            adBreakDone: function () { done(); }
        });
    }
    window.gameAdBreak = gameAdBreak;

    function init() {
        // Home page: player returns to the home screen after a mission
        var home = document.getElementById('home-screen');
        if (home) {
            var isVisible = function () { return getComputedStyle(home).display !== 'none' && !home.classList.contains('hidden'); };
            var shown = isVisible();
            var leftAt = 0;
            new MutationObserver(function () {
                var now = isVisible();
                if (now === shown) return;
                if (!now) leftAt = Date.now();
                else if (leftAt && Date.now() - leftAt >= MIN_PLAY_MS) gameAdBreak('return_home');
                shown = now;
            }).observe(home, { attributes: true, attributeFilter: ['class', 'style'] });
        }

        // Space Race: solo race results buttons
        ['sr-again-btn', 'sr-home-btn'].forEach(function (id) {
            var btn = document.getElementById(id);
            if (!btn) return;
            btn.addEventListener('click', function (e) {
                if (btn._adDone) { btn._adDone = false; return; }
                if (!canShow()) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                gameAdBreak(id === 'sr-again-btn' ? 'race_again' : 'race_menu', function () {
                    btn._adDone = true;
                    btn.click();
                });
            }, true);
        });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
