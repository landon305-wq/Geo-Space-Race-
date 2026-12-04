# Tiny offline renderer: drives libfluidsynth through ctypes and writes a stereo WAV.
import ctypes, numpy as np, wave
L = ctypes.CDLL('libfluidsynth.so.3')
L.new_fluid_settings.restype = ctypes.c_void_p
L.new_fluid_synth.restype = ctypes.c_void_p; L.new_fluid_synth.argtypes = [ctypes.c_void_p]
for f in ['fluid_settings_setnum']: getattr(L, f).argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_double]
L.fluid_settings_setint.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int]
L.fluid_synth_sfload.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_int]
for f in ['fluid_synth_noteon', 'fluid_synth_cc']: getattr(L, f).argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.c_int]
L.fluid_synth_noteoff.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
L.fluid_synth_program_change.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
L.fluid_synth_pitch_bend.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
L.fluid_synth_write_float.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.c_void_p, ctypes.c_int, ctypes.c_int, ctypes.c_void_p, ctypes.c_int, ctypes.c_int]
SR = 44100
def render(events, seconds, out, setup, sf='/usr/share/sounds/sf2/TimGM6mb.sf2'):
    """events: list of (time_sec, kind, chan, a, b). setup: list of (chan, program, {cc: val})"""
    st = L.new_fluid_settings()
    L.fluid_settings_setnum(st, b'synth.sample-rate', float(SR))
    L.fluid_settings_setnum(st, b'synth.gain', 0.35)
    L.fluid_settings_setint(st, b'synth.reverb.active', 1); L.fluid_settings_setint(st, b'synth.chorus.active', 1)
    L.fluid_settings_setnum(st, b'synth.reverb.room-size', 0.72); L.fluid_settings_setnum(st, b'synth.reverb.damp', 0.35)
    L.fluid_settings_setnum(st, b'synth.reverb.width', 0.9); L.fluid_settings_setnum(st, b'synth.reverb.level', 0.7)
    L.fluid_settings_setint(st, b'synth.polyphony', 256)
    syn = L.new_fluid_synth(st)
    assert L.fluid_synth_sfload(syn, sf.encode(), 1) >= 0
    for ch, prog, ccs in setup:
        if ch != 9: L.fluid_synth_program_change(syn, ch, prog)
        for c, v in ccs.items(): L.fluid_synth_cc(syn, ch, c, v)
    ev = sorted(events, key=lambda e: (e[0], 0 if e[1] == 'off' else 1))
    total = int(seconds * SR); out_l = np.zeros(total, np.float32); out_r = np.zeros(total, np.float32)
    pos = 0; i = 0; BLK = 64
    while pos < total:
        while i < len(ev) and ev[i][0] * SR <= pos:
            t, k, ch, a, b = ev[i]
            if k == 'on': L.fluid_synth_noteon(syn, ch, a, b)
            elif k == 'off': L.fluid_synth_noteoff(syn, ch, a)
            elif k == 'cc': L.fluid_synth_cc(syn, ch, a, b)
            elif k == 'bend': L.fluid_synth_pitch_bend(syn, ch, a)
            i += 1
        n = min(BLK, total - pos)
        bl = np.zeros(n, np.float32); br = np.zeros(n, np.float32)
        L.fluid_synth_write_float(syn, n, bl.ctypes.data, 0, 1, br.ctypes.data, 0, 1)
        out_l[pos:pos + n] = bl; out_r[pos:pos + n] = br; pos += n
    st_ = np.stack([out_l, out_r], 1)
    peak = np.max(np.abs(st_)) or 1; st_ = st_ / peak * 0.89
    with wave.open(out, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st_ * 32767).astype('<i2').tobytes())
    return out
if __name__ == '__main__':
    ev = []
    for i, n in enumerate([60, 64, 67, 72]): ev += [(i * 0.5, 'on', 0, n, 90), (i * 0.5 + 0.45, 'off', 0, n, 0)]
    render(ev, 3, '/home/claude/music/test.wav', [(0, 0, {7: 110})]); print('ok')
