# Hearts of Copper – kleine Partitur-Bibliothek: schreibt MIDI-Dateien für FluidSynth
import random, struct

PPQ = 480
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def p(name):
    """'C#4' -> 61, 'Bb3' -> 58"""
    if isinstance(name, int):
        return name
    n = NOTE[name[0]]
    i = 1
    while i < len(name) and name[i] in '#b':
        n += 1 if name[i] == '#' else -1
        i += 1
    return n + 12 * (int(name[i:]) + 1)


QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'm7': [0, 3, 7, 10], 'maj7': [0, 4, 7, 11], 'dim': [0, 3, 6],
        'sus4': [0, 5, 7], 'sus2': [0, 2, 7], 'add9': [0, 4, 7, 14], 'madd9': [0, 3, 7, 14], '6': [0, 4, 7, 9], 'm6': [0, 3, 7, 9]}


def chord(name):
    """'Dm' -> (root pc, [intervals], bass pc). Unterstützt 'C/E'."""
    bass = None
    if '/' in name:
        name, b = name.split('/')
        bass = (NOTE[b[0]] + (1 if '#' in b else -1 if 'b' in b[1:] else 0)) % 12
    r = NOTE[name[0]]
    rest = name[1:]
    if rest[:1] in ('#', 'b'):
        r += 1 if rest[0] == '#' else -1
        rest = rest[1:]
    r %= 12
    return r, QUAL[rest], bass if bass is not None else r


def pcs(name):
    r, iv, _ = chord(name)
    return sorted(set((r + i) % 12 for i in iv))


def voicing(name, lo, hi, n, prev=None):
    """Akkord mit n Stimmen zwischen lo und hi, möglichst nahe an der vorigen Lage."""
    cand = [x for x in range(lo, hi + 1) if x % 12 in pcs(name)]
    best, bs = None, 1e9
    import itertools
    root = chord(name)[0]
    for combo in itertools.combinations(cand, n):
        if max(combo) - min(combo) > 19:
            continue
        have = set(x % 12 for x in combo)
        miss = len(set(pcs(name)) - have)
        s = miss * 12
        if prev:
            s += sum(min(abs(a - b) for b in prev) for a in combo) * 0.8
        else:
            s += abs(sum(combo) / n - (lo + hi) / 2) * 0.5
        if (min(combo) % 12) != root:
            s += 2
        for a, b in zip(combo, combo[1:]):
            if b - a < 3:
                s += 3
        if s < bs:
            bs, best = s, list(combo)
    return best or [lo + root]


class Score:
    def __init__(self, bpm, beats=4, seed=1):
        self.ev = []
        self.bpm = bpm
        self.beats = beats
        self.tempos = [(0, bpm)]
        self.rng = random.Random(seed)
        self.programs = {}

    def program(self, ch, prog, bank=0, vol=100, pan=64, rev=70, cho=0):
        self.programs[ch] = (prog, bank, vol, pan, rev, cho)

    def tempo(self, beat, bpm):
        self.tempos.append((beat, bpm))

    def note(self, ch, pitch, beat, dur, vel, hum=True):
        pitch = p(pitch)
        if hum:
            beat += self.rng.uniform(-0.015, 0.015)
            vel += self.rng.randint(-5, 5)
        vel = max(1, min(127, int(vel)))
        beat = max(0, beat)
        self.ev.append((beat, 1, ch, pitch, vel))
        self.ev.append((beat + max(0.05, dur * 0.97), 0, ch, pitch, 0))

    def cc(self, ch, num, val, beat):
        self.ev.append((beat, 2, ch, num, max(0, min(127, int(val)))))

    def ramp(self, ch, num, a, b, beat, dur, steps=None):
        steps = steps or max(2, int(dur * 4))
        for i in range(steps + 1):
            self.cc(ch, num, a + (b - a) * i / steps, beat + dur * i / steps)

    def bar(self, n):
        return n * self.beats

    def write(self, path):
        tracks = []
        # Spur 0: Tempo
        t0 = []
        for beat, bpm in sorted(self.tempos):
            us = int(60000000 / bpm)
            t0.append((int(beat * PPQ), b'\xff\x51\x03' + us.to_bytes(3, 'big')))
        tracks.append(t0)
        chans = sorted(set(e[2] for e in self.ev) | set(self.programs))
        for ch in chans:
            evs = []
            if ch in self.programs:
                prog, bank, vol, pan, rev, cho = self.programs[ch]
                evs.append((0, bytes([0xB0 | ch, 0, bank])))
                evs.append((0, bytes([0xC0 | ch, prog])))
                evs.append((0, bytes([0xB0 | ch, 7, vol])))
                evs.append((0, bytes([0xB0 | ch, 10, pan])))
                evs.append((0, bytes([0xB0 | ch, 91, rev])))
                evs.append((0, bytes([0xB0 | ch, 93, cho])))
                evs.append((0, bytes([0xB0 | ch, 11, 100])))
            for beat, kind, c, a, b in self.ev:
                if c != ch:
                    continue
                t = int(beat * PPQ) + 1
                if kind == 1:
                    evs.append((t, bytes([0x90 | ch, a, b])))
                elif kind == 0:
                    evs.append((t, bytes([0x80 | ch, a, 0])))
                else:
                    evs.append((t, bytes([0xB0 | ch, a, b])))
            evs.sort(key=lambda e: (e[0], 0 if e[1][0] & 0xF0 == 0x80 else 1))
            tracks.append(evs)
        out = b'MThd' + struct.pack('>IHHH', 6, 1, len(tracks), PPQ)
        for tr in tracks:
            data = b''
            last = 0
            for t, msg in tr:
                d = max(0, t - last)
                last = t
                vl = [d & 0x7F]
                d >>= 7
                while d:
                    vl.insert(0, (d & 0x7F) | 0x80)
                    d >>= 7
                data += bytes(vl) + msg
            data += b'\x00\xff\x2f\x00'
            out += b'MTrk' + struct.pack('>I', len(data)) + data
        open(path, 'wb').write(out)
