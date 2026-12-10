# Hearts of Copper – Soundeffekte.
# Bedienklänge entstehen durch physikalisch inspirierte Synthese (Holz, Papier, Stempel, Metall),
# große Momente werden mit dem Orchester (FluidSynth) eingespielt.
# Aufruf: python sfx.py <Arbeitsordner> <Zielordner>
import sys, os, subprocess
import numpy as np
from score import Score, p
import render as R

SR = 44100
rng = np.random.default_rng(7)


def t(d):
    return np.arange(int(d * SR)) / SR


def env(d, a=0.002, dec=0.05):
    x = t(d)
    e = np.minimum(1, x / max(a, 1e-4)) * np.exp(-np.maximum(0, x - a) / dec)
    return e


def noise(d):
    return rng.standard_normal(int(d * SR))


def bp(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    m = np.convolve(m, np.ones(40) / 40, mode='same')
    return np.fft.irfft(X * m, n=len(x))


def lp(x, hi):
    return bp(x, 0, hi)


def modal(freqs, decays, amps, d):
    x = t(d)
    out = np.zeros_like(x)
    for f, dc, a in zip(freqs, decays, amps):
        out += a * np.sin(2 * np.pi * f * x + rng.uniform(0, 6.28)) * np.exp(-x / dc)
    return out


def room(x, size=0.25, mix=0.18, damp=5000):
    n = int(size * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 5))
    ir = lp(ir, damp)
    ir /= np.abs(ir).sum() ** 0.5 * 4
    wet = np.convolve(x, ir)
    dry = np.concatenate([x, np.zeros(len(wet) - len(x))])
    return dry * (1 - mix) + wet * mix


def fit(x, peak=0.9):
    m = np.abs(x).max()
    return x / m * peak if m > 0 else x


def mix(*parts):
    n = max(len(a) + int(o * SR) for o, a in parts)
    out = np.zeros(n)
    for o, a in parts:
        s = int(o * SR); out[s:s + len(a)] += a
    return out


def save_wav(path, x, peak=0.9):
    x = fit(x, peak)
    R.write(path, np.stack([x, x], axis=1).astype(np.float32))


# ---------------- synthetische Bedienklänge ----------------
def wood_click(f0=1.0, d=0.09):
    k = modal([1180 * f0, 2650 * f0, 4100 * f0, 6200 * f0], [0.018, 0.012, 0.008, 0.005], [1, .6, .35, .2], d)
    n = bp(noise(d), 2500, 9000) * env(d, 0.0005, 0.004) * 0.8
    return (k + n) * env(d, 0.0005, 0.03)


def knock(f0=1.0, d=0.22):
    k = modal([180 * f0, 410 * f0, 760 * f0, 1350 * f0], [0.06, 0.04, 0.025, 0.012], [1, .7, .4, .2], d)
    n = lp(noise(d), 1500) * env(d, 0.001, 0.008) * 0.6
    return k + n


def paper(d=0.28, lo=1200, hi=7000, rise=True):
    x = t(d)
    n = bp(noise(d), lo, hi)
    shape = np.sin(np.pi * np.minimum(1, x / d)) ** (1.5 if rise else 3)
    flutter = 0.65 + 0.35 * np.abs(np.sin(2 * np.pi * (28 + 30 * x / d) * x))
    return n * shape * flutter


def thump(d=0.35, f1=110, f2=45):
    x = t(d)
    f = f2 + (f1 - f2) * np.exp(-x / 0.03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-x / 0.09)


def metal(f0=1.0, d=0.8):
    fr = np.array([1630, 2760, 4120, 5480, 7300]) * f0
    return modal(fr, [0.35, 0.25, 0.15, 0.1, 0.06], [1, .7, .5, .3, .2], d) * env(d, 0.0008, 0.5)


def boom(d=2.4, cut=180):
    x = t(d)
    n = lp(noise(d), cut) * (np.minimum(1, x / 0.01) * np.exp(-x / 0.45))
    crack = bp(noise(d), 800, 4000) * env(d, 0.001, 0.02) * 0.25
    return n * 6 + crack


def synth_all(dest):
    S = {}
    S['click'] = room(wood_click(1.0), 0.12, 0.12)
    S['tap'] = room(wood_click(0.75, 0.07) * 0.7, 0.12, 0.1)
    S['tick'] = wood_click(1.5, 0.04) * 0.6
    S['select'] = room(mix((0, knock(1.6, 0.16) * 0.8), (0.004, wood_click(0.9) * 0.5)), 0.15, 0.15)
    S['open'] = room(paper(0.24, 1500, 8000, True), 0.18, 0.15)
    S['close'] = room(paper(0.2, 1000, 6000, False) * 0.8, 0.15, 0.12)
    S['tab'] = paper(0.09, 2500, 9000, True) * 0.7
    S['stamp'] = room(mix((0, thump(0.35, 140, 50)), (0, lp(noise(0.12), 2500) * env(0.12, 0.001, 0.02) * 0.8), (0.01, knock(0.8) * 0.4)), 0.2, 0.2)
    S['queue'] = mix((0, wood_click(1.1)), (0.07, wood_click(1.3) * 0.8))
    S['deny'] = room(mix((0, knock(0.7)), (0.13, knock(0.62) * 0.85)), 0.15, 0.15)
    S['pause'] = room(knock(1.1, 0.25) * 0.8, 0.2, 0.18)
    S['built'] = room(mix((0, metal(1.0, 0.7) * 0.6), (0, thump(0.25, 160, 60) * 0.5), (0.22, metal(1.07, 0.9) * 0.7), (0.22, thump(0.25, 160, 60) * 0.5)), 0.4, 0.25)
    S['battle'] = room(mix((0, boom(2.2)), (0.55, boom(2.0, 150) * 0.7), (1.1, boom(2.2, 220) * 0.5)), 1.2, 0.35, 2500)
    S['nuke'] = room(mix((0, boom(5.0, 90) * 1.4), (0, lp(noise(5), 400) * np.exp(-t(5) / 1.6) * 2)), 1.6, 0.4, 1500)
    S['save'] = room(mix((0, paper(0.3, 900, 6000, True)), (0.26, wood_click(0.9) * 0.6)), 0.15, 0.12)
    for k, x in S.items():
        save_wav(os.path.join(dest, k + '.wav'), x, 0.85 if k not in ('tick', 'tab', 'tap') else 0.6)
    return list(S)


# ---------------- Orchester-Cues ----------------
VLN, STR, VC, CB, HRN, TPT, TBN, TUBA, TIMP, DR, FL, OB, CL, HARP, CHOIR, X = range(16)


def cue(bpm=90):
    s = Score(bpm, 4, seed=3)
    from compose import setup
    setup(s, {X: (9, 90, 64, 80)})  # Glockenspiel
    return s


def chordn(s, ch, notes, b, d, v):
    for n in notes:
        s.note(ch, n, b, d, v)


def cues():
    C = {}
    s = cue(100)  # Hinweis
    s.note(X, 'G5', 0, .5, 80); s.note(X, 'C6', .45, 1.2, 84)
    C['notify'] = s
    s = cue(120)  # Forschung
    for i, n in enumerate(['C5', 'E5', 'G5', 'C6']):
        s.note(X, n, i * .25, 1.5, 76); s.note(HARP, n, i * .25, 2, 70)
    chordn(s, STR, ['C4', 'G4', 'E5'], .9, 2.2, 56)
    C['tech'] = s
    s = cue(80)  # Fokus
    chordn(s, CHOIR, ['C4', 'G4', 'E5'], 0, 2.6, 70); chordn(s, HRN, ['C3', 'G3', 'E4'], 0, 2.6, 76); chordn(s, STR, ['C3', 'G3', 'C4', 'E4'], 0, 2.6, 66)
    s.ramp(CHOIR, 11, 30, 115, 0, 1.4); s.ramp(HRN, 11, 30, 110, 0, 1.4); s.ramp(STR, 11, 30, 110, 0, 1.4)
    s.note(TIMP, 'C2', 1.3, 1, 70)
    C['focus'] = s
    s = cue(120)  # Division einsatzbereit
    for i in range(6):
        s.note(DR, 38, i * .125, .125, 60 + i * 8, hum=False)
    s.note(DR, 38, .75, .5, 110); s.note(DR, 36, .75, .5, 90)
    s.note(HRN, 'G3', 1, .45, 86); s.note(HRN, 'C4', 1.5, 1.4, 92)
    C['ready'] = s
    s = cue(100)  # Warnung
    chordn(s, TBN, ['C3', 'Eb3', 'G3'], 0, 1.2, 100); chordn(s, HRN, ['C4', 'Eb4'], 0, 1.2, 96); s.note(TUBA, 'C2', 0, 1.2, 100)
    s.note(TIMP, 'C2', 0, 1, 112)
    s.ramp(TBN, 11, 127, 60, .1, 1)
    C['alarm'] = s
    s = cue(76)  # Krieg erklärt
    chordn(s, TBN, ['C3', 'G3', 'C4'], 0, 3, 112); chordn(s, TPT, ['C4', 'Eb4', 'G4', 'C5'], 0, 3, 108); chordn(s, HRN, ['G3', 'C4', 'Eb4'], 0, 3, 104)
    chordn(s, VLN, ['C4', 'G4', 'Eb5', 'C6'], 0, 3, 108); s.note(CB, 'C2', 0, 3, 110); s.note(TUBA, 'C2', 0, 3, 108); s.note(VC, 'C3', 0, 3, 108)
    for ch in (TBN, TPT, HRN, VLN, CB, TUBA, VC):
        s.cc(ch, 11, 127, 0); s.ramp(ch, 11, 127, 70, .15, .4); s.ramp(ch, 11, 70, 120, .6, 2.2)
    s.note(TIMP, 'C2', 0, .5, 120)
    for i in range(18):
        s.note(TIMP, 'C2', .5 + i * .125, .125, 60 + i * 3.5, hum=False)
    s.note(DR, 57, 0, 3, 112); s.note(DR, 57, 2.75, 2, 100)
    C['war'] = s
    s = cue(70)  # Kapitulation
    for i, (n, b) in enumerate([('G2', 0), ('G2', .75), ('C2', 1.5)]):
        s.note(TIMP, n, b, .6, 112 - i * 4)
    chordn(s, TBN, ['C3', 'Eb3', 'G3'], 1.5, 2.5, 96); chordn(s, HRN, ['C4', 'Eb4', 'G4'], 1.5, 2.5, 90); s.note(TUBA, 'C2', 1.5, 2.5, 96)
    for ch in (TBN, HRN, TUBA):
        s.ramp(ch, 11, 120, 40, 2, 2)
    C['capitulate'] = s
    s = cue(70)  # Frieden
    chordn(s, STR, ['F3', 'C4', 'A4', 'F5'], 0, 3, 72); chordn(s, HRN, ['F3', 'A3', 'C4'], 0, 3, 74); s.note(CB, 'F2', 0, 3, 70)
    s.note(OB, 'C5', 0, 1, 76); s.note(OB, 'A5', 1, 2, 80)
    for ch in (STR, HRN, CB):
        s.ramp(ch, 11, 40, 110, 0, 1.2); s.ramp(ch, 11, 110, 50, 2, 1)
    s.note(HARP, 'F4', 0, 2, 60); s.note(HARP, 'A4', .15, 2, 60); s.note(HARP, 'C5', .3, 2, 60); s.note(HARP, 'F5', .45, 2, 60)
    C['peace'] = s
    s = cue(116)  # Sieg
    fan = [('C5', 1 / 3), ('C5', 1 / 3), ('C5', 1 / 3), ('E5', 1), ('G5', 1), ('C6', 2.5)]
    b = 0
    for n, d in fan:
        s.note(TPT, n, b, d, 108); s.note(TPT, p(n) - 12, b, d, 96); b += d
    chordn(s, HRN, ['C4', 'E4', 'G4'], 2.33, 2.6, 100); chordn(s, TBN, ['C3', 'G3', 'E4'], 2.33, 2.6, 98); s.note(TUBA, 'C2', 2.33, 2.6, 100)
    chordn(s, STR, ['C4', 'G4', 'E5', 'C6'], 2.33, 2.6, 96)
    s.note(TIMP, 'C2', 2.33, .5, 115); s.note(TIMP, 'G2', 3.33, .5, 110); s.note(DR, 57, 3.33, 3, 110)
    C['victory'] = s
    s = cue(60)  # Niederlage
    chordn(s, STR, ['A2', 'E3', 'C4', 'A4'], 0, 4, 76); s.note(CB, 'A1', 0, 4, 80)
    for i, n in enumerate(['E4', 'D4', 'C4', 'B3', 'A3']):
        s.note(VC, n, i * .75, .8, 84)
    s.note(TIMP, 'A1', 0, 1, 90); s.ramp(STR, 11, 110, 30, 1, 3)
    C['defeat'] = s
    s = cue(100)  # Ereignis
    for i, n in enumerate(['D4', 'F4', 'A4', 'C5', 'D5', 'F5', 'A5', 'D6']):
        s.note(HARP, n, i * .08, 2, 66 + i * 3)
    chordn(s, STR, ['D3', 'A3', 'F4', 'D5'], .4, 2.4, 70); s.ramp(STR, 11, 20, 110, .4, 1.2); s.ramp(STR, 11, 110, 40, 2, 1)
    C['event'] = s
    s = cue(120)  # Marschbefehl
    s.note(DR, 38, 0, .15, 70); s.note(DR, 38, .12, .15, 78); s.note(DR, 38, .25, .3, 96); s.note(DR, 36, .25, .3, 80)
    C['move'] = s
    s = cue(130)  # Angriff
    s.note(DR, 38, 0, .15, 80); s.note(DR, 38, .12, .15, 90); s.note(DR, 38, .25, .3, 110); s.note(DR, 36, .25, .3, 96)
    s.note(TPT, 'G4', .25, .3, 104); s.note(TPT, 'C5', .5, .3, 106); s.note(TPT, 'E5', .75, .9, 110)
    C['attack'] = s
    s = cue(120)  # Halt
    s.note(DR, 36, 0, .4, 96); s.note(DR, 38, 0, .4, 100)
    C['halt'] = s
    s = cue(120)  # Flottenbefehl
    s.note(TUBA, 'F1', 0, 1.2, 96); s.note(TBN, 'F2', 0, 1.2, 80); s.ramp(TUBA, 11, 60, 120, 0, .3); s.ramp(TUBA, 11, 120, 40, .8, .4)
    C['order'] = s
    s = cue(110)  # Weiter
    s.note(DR, 38, 0, .3, 74)
    C['unpause'] = s
    s = cue(100)  # Bestätigt
    s.note(X, 'E5', 0, .6, 64); s.note(X, 'A5', .18, .9, 70)
    C['confirm'] = s
    s = cue(100)  # Stadt erobert
    s.note(TPT, 'G4', 0, .5, 100); s.note(TPT, 'C5', .5, 1.6, 104); chordn(s, HRN, ['E4', 'G4'], .5, 1.6, 92); s.note(TIMP, 'C2', .5, .6, 100)
    C['capture'] = s
    return C


if __name__ == '__main__':
    work, dest = sys.argv[1], sys.argv[2]
    os.makedirs(work, exist_ok=True); os.makedirs(dest, exist_ok=True)
    names = synth_all(dest)
    for name, sc in cues().items():
        mid = os.path.join(work, 'sfx_' + name + '.mid'); wav = os.path.join(work, 'sfx_' + name + '.wav')
        sc.write(mid)
        R.render(mid, wav, gain=0.7, room=0.6, level=0.6)
        R.trim(wav, thresh=0.001, tail=0.1)
        a, sr = R.read(wav)
        out = os.path.join(dest, name + '.mp3')
        R.encode(wav, out, kbps=96, loud=-16, fade_out=min(0.4, len(a) / sr / 4), mono=False)
        names.append(name)
    print(len(names), 'Effekte:', ' '.join(sorted(names)))
