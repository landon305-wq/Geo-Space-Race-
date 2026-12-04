# Original background music for GEO-SPACERACE, written as notes and rendered with sampled GM instruments.
import random, math, subprocess, sys
from music_fs import render

Q = {'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10], '7': [0, 4, 7, 10], 'maj': [0, 4, 7], 'min': [0, 3, 7], 'm9': [0, 3, 7, 10, 14],
     'maj9': [0, 4, 7, 11, 14], '9': [0, 4, 7, 10, 14], 'sus': [0, 5, 7], 'm': [0, 3, 7], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9]}
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'])}
def ch(name):   # 'Fmaj7' -> (root pitch class, intervals)
    root = name[:2] if len(name) > 1 and name[1] in '#b' else name[:1]
    return NOTE[root], Q[name[len(root):] or 'maj']

class Song:
    def __init__(self, bpm, swing=0.0, seed=1):
        self.bpm, self.swing, self.ev, self.r = bpm, swing, [], random.Random(seed)
        self.beat = 60 / bpm
    def t(self, beat):   # beat position -> seconds (with swing on off-beat eighths)
        b = int(beat); frac = beat - b
        if self.swing and abs(frac - 0.5) < 1e-6: frac = 0.5 + self.swing * 0.5 * (2 / 3 - 0.5) * 2
        return (b + frac) * self.beat
    def note(self, chn, pitch, beat, dur, vel, human=0.012):
        j = self.r.uniform(-human, human); v = max(1, min(127, int(vel + self.r.uniform(-7, 7))))
        s = max(0, self.t(beat) + j); e = self.t(beat + dur) - 0.02
        self.ev += [(s, 'on', chn, int(pitch), v), (max(s + 0.03, e), 'off', chn, int(pitch), 0)]
    def cc(self, chn, beat, c, v): self.ev.append((self.t(beat), 'cc', chn, c, v))

def voicing(name, low=52, high=72, ext=True):
    r, iv = ch(name); notes = []
    for i in (iv if ext else iv[:3]):
        p = r + i
        while p < low: p += 12
        while p > high: p -= 12
        notes.append(p)
    return sorted(set(notes))

def scale_of(key, minor=False):
    base = NOTE[key]; steps = [0, 2, 3, 5, 7, 8, 10] if minor else [0, 2, 4, 5, 7, 9, 11]
    return [base + s + 12 * o for o in range(2, 9) for s in steps]

def melody(song, chn, chords, bar0, bars, key, minor=False, lo=67, hi=86, vel=80, density=0.55, motif=None, long_end=True):
    """phrases of 2 bars: chord tones on strong beats, scale steps between; returns the motif (rhythm) used"""
    sc = [p for p in scale_of(key, minor) if lo <= p <= hi]
    r = song.r
    pats = [[0, 1, 1.5, 2, 3, 4, 5.5, 6], [0, 0.5, 1, 2, 3.5, 4, 5, 6], [0, 1.5, 2, 2.5, 3, 4.5, 5, 6], [0, 2, 2.5, 3, 4, 6], [0.5, 1, 1.5, 2, 3, 4, 4.5, 5, 6], [0, 1, 2, 3, 4, 5, 6]]
    if motif is None: motif = [r.choice(pats) for _ in range(2)]
    cur = r.choice(sc[len(sc) // 3: 2 * len(sc) // 3])
    for ph in range(bars // 2):
        rhythm = motif[ph % 2] if r.random() < 0.75 else r.choice(pats)
        for k, pos in enumerate(rhythm):
            beat = bar0 * 4 + ph * 8 + pos
            chord = chords[(ph * 2 + int(pos // 4)) % len(chords)]
            croot, civ = ch(chord); tones = [(croot + i) % 12 for i in civ[:4]]
            strong = pos % 1 == 0 and int(pos) % 2 == 0
            cands = [p for p in sc if abs(p - cur) <= (4 if strong else 2) and p != cur or (p == cur and r.random() < 0.15)]
            if strong: cands = [p for p in cands if p % 12 in tones] or [p for p in sc if p % 12 in tones and abs(p - cur) <= 7] or cands
            if not cands: cands = sc
            # drift back toward the middle of the range
            mid = (lo + hi) / 2
            cands.sort(key=lambda p: abs(p - cur) + 0.15 * abs(p - mid) + r.random() * 2)
            cur = cands[0] if r.random() < 0.7 else r.choice(cands[:3])
            nxt = rhythm[k + 1] if k + 1 < len(rhythm) else 8
            dur = min(nxt - pos, 2) * 0.95
            if long_end and k == len(rhythm) - 1: dur = max(dur, 1.5)
            song.note(chn, cur, beat, dur, vel + (8 if strong else 0))
    return motif

def comp(song, chn, chords, bar0, bars, pattern, low=52, high=72, vel=62, ext=True):
    for b in range(bars):
        v = voicing(chords[b % len(chords)], low, high, ext)
        for pos, dur, acc in pattern:
            for p in v: song.note(chn, p, (bar0 + b) * 4 + pos, dur, vel + acc, human=0.008)

def arp(song, chn, chords, bar0, bars, step=0.5, low=55, high=79, vel=60, shape=(0, 1, 2, 3, 2, 1, 0, 1)):
    for b in range(bars):
        v = voicing(chords[b % len(chords)], low, low + 14)
        v = v + [p + 12 for p in v]
        for i in range(int(4 / step)):
            p = v[shape[i % len(shape)] % len(v)]
            song.note(chn, p, (bar0 + b) * 4 + i * step, step * 1.6, vel + (6 if i % 4 == 0 else 0), human=0.006)

def bass(song, chn, chords, bar0, bars, pattern, vel=88, base=36):
    for b in range(bars):
        r, iv = ch(chords[b % len(chords)]); root = base + (r - base) % 12
        nxt = ch(chords[(b + 1) % len(chords)])[0]; nroot = base + (nxt - base) % 12
        for pos, dur, kind in pattern:
            p = {'R': root, '5': root + 7, '8': root + 12, '3': root + iv[1], 'A': nroot + (1 if nroot < root else -1), '7': root + iv[-1] if len(iv) > 3 else root + 10}[kind]
            song.note(chn, p, (bar0 + b) * 4 + pos, dur, vel + (6 if pos == 0 else 0), human=0.006)

def drums(song, bar0, bars, hits, vel=70):
    # hits: list of (pos_in_bar, gm_note, vel_offset)
    for b in range(bars):
        for pos, n, acc in hits:
            song.note(9, n, (bar0 + b) * 4 + pos, 0.25, vel + acc, human=0.007)

def fill(song, bar, vel=72):
    for i, n in enumerate([38, 38, 45, 45, 43, 43, 41, 49]):
        song.note(9, n, bar * 4 + 2 + i * 0.25, 0.25, vel + i * 3, human=0.004)

def finish(song, name, setup, total_bars, out):
    secs = song.t(total_bars * 4) + 4.0
    wav = f'/home/claude/music/{name}.wav'
    render(song.ev, secs, wav, setup)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', f'afade=t=in:d=1.5,afade=t=out:st={secs - 5}:d=5,loudnorm=I=-18:TP=-2:LRA=9', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '112k', out], check=True)
    print(name, round(secs), 's')

# ============ 1. Orbit Lounge: smooth jazz (Rhodes, upright bass, brushes, vibraphone, alto sax) ============
def orbit_lounge(out):
    s = Song(84, swing=0.6, seed=11)
    A = ['Fmaj7', 'Dm7', 'Gm7', 'C7', 'Fmaj7', 'Dm7', 'Gm7', 'C7']
    B = ['Bbmaj7', 'Am7', 'Gm7', 'C9', 'Am7', 'Dm7', 'Gm7', 'C7']
    form = [('i', A[:4]), ('a', A), ('a', A), ('b', B), ('a', A), ('b', B), ('o', ['Fmaj7', 'Dm7', 'Gm7', 'Fmaj9'])]
    RH = 0; BS = 1; VIB = 2; SAX = 3
    bar = 0; motif = None
    for sec, chords in form:
        n = len(chords)
        comp(s, RH, chords, 0, 0, [])
        for b in range(n): comp(s, RH, [chords[b]], 0, 0, [])
        # comp: Rhodes on 1 and the "and" of 2 (Charleston), soft
        for b in range(n):
            v = voicing(chords[b], 53, 70)
            for pos, d in [(0, 1.4), (1.5, 1.0)] if sec != 'o' else [(0, 3.8)]:
                for p in v: s.note(RH, p, (bar + b) * 4 + pos, d, 56)
        bass(s, BS, chords, 0, 0, [])
        for b in range(n):
            r = ch(chords[b])[0]; nr = ch(chords[(b + 1) % n])[0]; root = 36 + (r - 36) % 12
            walk = [root, root + ch(chords[b])[1][1], root + 7, 36 + (nr - 36) % 12 + (1 if (36 + (nr - 36) % 12) < root else -1)]
            for i, p in enumerate(walk if sec != 'o' else [root]): s.note(BS, p, (bar + b) * 4 + i, 0.95 if sec != 'o' else 3.8, 84)
        if sec != 'i':
            drums(s, bar, n, [(0, 51, -6), (1, 51, -10), (1.5, 51, -16), (2, 51, -6), (3, 51, -10), (3.5, 51, -16), (1, 37, -22), (3, 37, -20), (0, 36, -24), (2, 36, -30), (1, 44, -18), (3, 44, -18)], vel=72)
        if sec == 'a': motif = melody(s, VIB, chords, bar, n, 'F', lo=65, hi=84, vel=78, motif=motif)
        if sec == 'b': melody(s, SAX, chords, bar, n, 'F', lo=60, hi=79, vel=82)
        if sec in ('a', 'b') and bar + n < 44: fill(s, bar + n - 1, vel=50)
        bar += n
    finish(s, 'orbit-lounge', [(RH, 4, {7: 92, 10: 50, 91: 60, 93: 30}), (BS, 32, {7: 112, 10: 64, 91: 20}), (VIB, 11, {7: 96, 10: 78, 91: 70}), (SAX, 65, {7: 92, 10: 60, 91: 60}), (9, 0, {7: 88, 91: 40})], bar, out)

# ============ 2. Passport: upbeat acoustic travel (steel guitar, piano, bass, flute, shaker) ============
def passport(out):
    s = Song(104, seed=22)
    A = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D']
    B = ['C', 'G', 'D', 'Em', 'C', 'G', 'Am7', 'D']
    form = [('i', A[:4]), ('a', A), ('b', B), ('a', A), ('b', B), ('a2', A), ('o', ['C', 'D', 'G', 'G'])]
    GTR = 0; PNO = 1; BS = 2; FL = 3; WH = 4
    bar = 0; motif = None
    for sec, chords in form:
        n = len(chords)
        strum = [(0, 0.9, 6), (1, 0.45, -6), (1.5, 0.45, -2), (2.5, 0.45, -4), (3, 0.45, -6), (3.5, 0.45, -2)]
        comp(s, GTR, chords, bar, n, strum if sec != 'o' else [(0, 3.5, 0)], 50, 69, vel=64, ext=False)
        if sec in ('b', 'a2'): arp(s, PNO, chords, bar, n, step=1, low=67, vel=52, shape=(0, 2, 1, 3))
        bass(s, BS, chords, bar, n, [(0, 1.4, 'R'), (1.5, 0.5, 'R'), (2, 1, '5'), (3, 0.5, '8'), (3.5, 0.5, 'A')] if sec != 'o' else [(0, 3.8, 'R')], vel=84, base=36)
        if sec != 'i': drums(s, bar, n, [(0, 36, 0), (2, 36, -6), (2.5, 36, -14), (1, 38, -8), (3, 38, -6)] + [(i * 0.5, 70, -24 + (6 if i % 2 else 0)) for i in range(8)] + [(i * 0.5, 42, -26) for i in range(8)], vel=74)
        else: drums(s, bar, n, [(i * 0.5, 70, -26 + (6 if i % 2 else 0)) for i in range(8)], vel=74)
        if sec in ('a', 'a2'): motif = melody(s, FL, chords, bar, n, 'G', lo=69, hi=88, vel=80, motif=motif)
        if sec == 'b': melody(s, WH, chords, bar, n, 'G', lo=72, hi=88, vel=74)
        if sec != 'o' and sec != 'i': fill(s, bar + n - 1, vel=56)
        bar += n
    finish(s, 'passport', [(GTR, 25, {7: 100, 10: 44, 91: 40, 93: 40}), (PNO, 0, {7: 84, 10: 80, 91: 60}), (BS, 33, {7: 108, 10: 64}), (FL, 73, {7: 98, 10: 74, 91: 70}), (WH, 78, {7: 84, 10: 54, 91: 70}), (9, 0, {7: 92, 91: 30})], bar, out)

# ============ 3. Starlight: calm & cinematic (piano, strings, warm pad, cello) ============
def starlight(out):
    s = Song(72, seed=33)
    A = ['Am', 'F', 'C', 'G', 'Am', 'F', 'C', 'Esus']
    B = ['F', 'G', 'Em', 'Am', 'F', 'G', 'C', 'G']
    form = [('i', A[:4]), ('a', A), ('b', B), ('a', A), ('b', B), ('o', ['F', 'G', 'Am', 'Am'])]
    PNO = 0; STR = 1; PAD = 2; CEL = 3; MEL = 4
    bar = 0; motif = None
    for sec, chords in form:
        n = len(chords)
        arp(s, PNO, chords, bar, n, step=0.5, low=55, vel=54, shape=(0, 1, 2, 3, 4, 3, 2, 1))
        comp(s, PAD, chords, bar, n, [(0, 3.95, 0)], 48, 67, vel=44, ext=False)
        if sec != 'i': comp(s, STR, chords, bar, n, [(0, 3.95, 0)], 55, 76, vel=50 if sec == 'a' else 60, ext=False)
        bass(s, CEL, chords, bar, n, [(0, 3.9, 'R')], vel=70, base=36)
        if sec in ('a', 'b'): motif = melody(s, MEL, chords, bar, n, 'C', lo=69, hi=88, vel=74, density=0.4, motif=motif if sec == 'a' else None)
        bar += n
    finish(s, 'starlight', [(PNO, 0, {7: 104, 10: 58, 91: 80}), (STR, 49, {7: 84, 10: 70, 91: 90}), (PAD, 89, {7: 70, 10: 64, 91: 90}), (CEL, 42, {7: 88, 10: 54, 91: 70}), (MEL, 0, {7: 100, 10: 70, 91: 85})], bar, out)

# ============ 4. Fiesta Plaza: festive & bright (nylon guitar, accordion, clarinet, trumpet, tambourine) ============
def fiesta(out):
    s = Song(116, seed=44)
    A = ['D', 'A', 'Bm', 'G', 'D', 'A', 'G', 'A']
    B = ['G', 'D', 'A', 'Bm', 'G', 'D', 'Em', 'A']
    form = [('i', A[:4]), ('a', A), ('b', B), ('a', A), ('b', B), ('a', A), ('o', ['G', 'A', 'D', 'D'])]
    GTR = 0; ACC = 1; BS = 2; CLA = 3; TPT = 4
    bar = 0; motif = None
    for sec, chords in form:
        n = len(chords)
        comp(s, GTR, chords, bar, n, [(0, 0.4, 8), (0.5, 0.3, -6), (1, 0.4, 0), (1.5, 0.3, -6), (2, 0.4, 6), (2.5, 0.3, -6), (3, 0.4, 0), (3.5, 0.3, -4)] if sec != 'o' else [(0, 3.5, 0)], 52, 69, vel=60, ext=False)
        if sec in ('b',): comp(s, ACC, chords, bar, n, [(1, 0.4, 0), (3, 0.4, 0)], 60, 76, vel=58, ext=False)
        bass(s, BS, chords, bar, n, [(0, 0.9, 'R'), (1, 0.9, '5'), (2, 0.9, 'R'), (3, 0.9, '5')] if sec != 'o' else [(0, 3.8, 'R')], vel=86, base=38)
        if sec != 'i': drums(s, bar, n, [(i * 0.5, 54, -22 + (8 if i % 2 == 0 else 0)) for i in range(8)] + [(0, 36, -6), (2, 36, -10), (1, 39, -16), (3, 39, -14), (1.5, 61, -20), (3.5, 60, -20)], vel=76)
        if sec == 'a': motif = melody(s, CLA, chords, bar, n, 'D', lo=66, hi=86, vel=82, motif=motif)
        if sec == 'b': melody(s, TPT, chords, bar, n, 'D', lo=64, hi=81, vel=78)
        if sec in ('a', 'b'): fill(s, bar + n - 1, vel=56)
        bar += n
    finish(s, 'fiesta-plaza', [(GTR, 24, {7: 104, 10: 46, 91: 40}), (ACC, 21, {7: 78, 10: 84, 91: 50}), (BS, 32, {7: 104, 10: 64}), (CLA, 71, {7: 96, 10: 70, 91: 60}), (TPT, 56, {7: 80, 10: 56, 91: 60}), (9, 0, {7: 86, 91: 30})], bar, out)

# ============ 5. Night Drive: smooth funk (electric bass, clean guitar, Rhodes, tenor sax, tight drums) ============
def night_drive(out):
    s = Song(96, seed=55)
    A = ['Am7', 'D9', 'Fmaj7', 'E7', 'Am7', 'D9', 'Fmaj7', 'E7']
    B = ['Dm7', 'G7', 'Cmaj7', 'Fmaj7', 'Bm7', 'E7', 'Am7', 'E7']
    form = [('i', A[:4]), ('a', A), ('b', B), ('a', A), ('b', B), ('o', ['Am7', 'D9', 'Fmaj7', 'Am7'])]
    BS = 0; GTR = 1; RH = 2; SAX = 3
    bar = 0; motif = None
    for sec, chords in form:
        n = len(chords)
        bass(s, BS, chords, bar, n, [(0, 0.7, 'R'), (0.75, 0.25, 'R'), (1.5, 0.4, '8'), (2, 0.5, '5'), (2.75, 0.25, '7'), (3, 0.4, 'R'), (3.5, 0.4, 'A')] if sec != 'o' else [(0, 3.8, 'R')], vel=90, base=33)
        comp(s, GTR, chords, bar, n, [(0.5, 0.2, 0), (1.75, 0.2, -4), (2.5, 0.2, 0), (3.75, 0.2, -4)] if sec != 'o' else [], 60, 74, vel=58)
        comp(s, RH, chords, bar, n, [(0, 3.8, 0)], 52, 70, vel=44)
        if sec != 'i': drums(s, bar, n, [(0, 36, 0), (1.75, 36, -14), (2.5, 36, -8), (1, 38, -4), (3, 38, -2)] + [(i * 0.25, 42, -28 + (10 if i % 2 == 0 else 0)) for i in range(16)], vel=76)
        if sec in ('a', 'b'): motif = melody(s, SAX, chords, bar, n, 'A', minor=True, lo=57, hi=76, vel=84, motif=motif if sec == 'a' else None)
        if sec in ('a', 'b'): fill(s, bar + n - 1, vel=54)
        bar += n
    finish(s, 'night-drive', [(BS, 33, {7: 112, 10: 64}), (GTR, 27, {7: 82, 10: 34, 91: 50, 93: 60}), (RH, 4, {7: 80, 10: 90, 91: 70, 93: 40}), (SAX, 66, {7: 96, 10: 66, 91: 70}), (9, 0, {7: 90, 91: 25})], bar, out)

if __name__ == '__main__':
    which = sys.argv[1:] or ['orbit', 'passport', 'starlight', 'fiesta', 'night']
    d = '/home/claude/music/out'; subprocess.run(['mkdir', '-p', d])
    if 'orbit' in which: orbit_lounge(f'{d}/orbit-lounge.mp3')
    if 'passport' in which: passport(f'{d}/passport.mp3')
    if 'starlight' in which: starlight(f'{d}/starlight.mp3')
    if 'fiesta' in which: fiesta(f'{d}/fiesta-plaza.mp3')
    if 'night' in which: night_drive(f'{d}/night-drive.mp3')
