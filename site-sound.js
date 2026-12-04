// GEO-SPACERACE site-wide sound settings. Load this in <head>, before any game script.
// - Sound effects on/off for the whole site (localStorage 'geo_sfx_on'): every Web Audio sound and every
//   <audio> clip (except the background music) goes through a switch this file controls.
// - Phones: on iPhone/iPad (iOS 17+), the site's audio follows the ring/silent switch, so nothing plays when
//   the phone is on silent. Browsers can't read the ringer on Android, so there the buttons are the control.
(function () {
    if (window.SiteSound) return;
    const KEY = 'geo_sfx_on';
    let sfx = (() => { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } })();

    // "ambient" audio obeys the silent switch (and mixes with other apps instead of stopping them)
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) {}

    // every AudioContext's speakers go through one volume knob we can turn to 0
    const gains = [];
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const proto = window.BaseAudioContext ? BaseAudioContext.prototype : Ctx && Ctx.prototype;
    const desc = proto && Object.getOwnPropertyDescriptor(proto, 'destination');
    if (desc && desc.get) {
        Object.defineProperty(proto, 'destination', {
            configurable: true, enumerable: desc.enumerable,
            get() {
                const real = desc.get.call(this);
                if (window.OfflineAudioContext && this instanceof OfflineAudioContext) return real;
                if (!this.__siteGain) {
                    try {
                        const g = this.createGain(); g.gain.value = sfx ? 1 : 0; g.connect(real);
                        this.__siteGain = g; gains.push(g);
                    } catch (e) { return real; }
                }
                return this.__siteGain;
            }
        });
    }
    // <audio> clips (victory jingles and the like); the background music marks itself __siteMusic
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
        if (!this.__siteMusic) this.muted = !sfx;
        return play.apply(this, arguments);
    };

    const listeners = [];
    function setSfx(v) {
        sfx = !!v;
        try { localStorage.setItem(KEY, sfx ? '1' : '0'); } catch (e) {}
        gains.forEach(g => { try { g.gain.value = sfx ? 1 : 0; } catch (e) {} });
        listeners.forEach(f => { try { f(sfx); } catch (e) {} });
    }
    window.SiteSound = { sfxOn: () => sfx, setSfx, toggleSfx: () => setSfx(!sfx), onChange: f => listeners.push(f) };
})();
