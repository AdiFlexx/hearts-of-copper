# Hearts of Copper – Musik. Fünf Orchesterstücke, als Partitur geschrieben und mit FluidSynth eingespielt.
# Aufruf: python compose.py <Arbeitsordner> <Zielordner>
import sys, os
from score import Score, p, chord, voicing
import render as R

# Kanäle
VLN, STR, VC, CB, HRN, TPT, TBN, TUBA, TIMP, DR, FL, OB, CL, HARP, CHOIR, X = range(16)


def setup(s, extra=None):
    s.program(VLN, 48, vol=104, pan=50, rev=80)     # Violinen (Streicherensemble)
    s.program(STR, 49, vol=92, pan=74, rev=90)      # weiche Streicherflächen
    s.program(VC, 42, vol=100, pan=84, rev=70)      # Celli
    s.program(CB, 43, vol=98, pan=78, rev=60)       # Kontrabässe
    s.program(HRN, 60, vol=96, pan=40, rev=95)      # Hörner
    s.program(TPT, 56, vol=88, pan=58, rev=85)      # Trompeten
    s.program(TBN, 57, vol=88, pan=82, rev=85)      # Posaunen
    s.program(TUBA, 58, vol=90, pan=74, rev=70)     # Tuba
    s.program(TIMP, 47, vol=100, pan=64, rev=90)    # Pauken
    s.program(DR, 48, bank=128, vol=96, pan=64, rev=80)  # Orchesterschlagwerk
    s.program(FL, 73, vol=86, pan=44, rev=90)
    s.program(OB, 68, vol=88, pan=56, rev=85)
    s.program(CL, 71, vol=84, pan=70, rev=85)
    s.program(HARP, 46, vol=84, pan=30, rev=95)
    s.program(CHOIR, 52, vol=80, pan=64, rev=110)
    if extra:
        for ch, prog in extra.items():
            s.program(ch, prog[0], vol=prog[1], pan=prog[2] if len(prog) > 2 else 64, rev=prog[3] if len(prog) > 3 else 80)


def melody(s, ch, notes, start, vel, shift=0, leg=1.0, swell=False):
    b = start
    for n, d in notes:
        if n != 'r':
            v = vel(b) if callable(vel) else vel
            s.note(ch, p(n) + shift, b, d * leg, v + (6 if d >= 2 else 0))
        b += d
    return b


def chords_at(prog, start_bar, beats):
    """prog: Liste von Akkorden je Takt oder (Akkord, Akkord) für halbe Takte -> [(beat, dauer, akkord)]"""
    out = []
    for i, c in enumerate(prog):
        b0 = (start_bar + i) * beats
        if isinstance(c, tuple):
            h = beats / len(c)
            for k, cc in enumerate(c):
                out.append((b0 + k * h, h, cc))
        else:
            out.append((b0, beats, c))
    return out


def pad(s, ch, prog, start_bar, lo, hi, n, vel, beats=4, ties=True):
    prev = None
    for b, d, c in chords_at(prog, start_bar, beats):
        v = voicing(c, p(lo), p(hi), n, prev)
        for x in v:
            s.note(ch, x, b, d + (0.02 if ties else 0), vel(b) if callable(vel) else vel)
        prev = v


def bass(s, ch, prog, start_bar, octave, vel, beats=4, rhythm=None):
    for b, d, c in chords_at(prog, start_bar, beats):
        bp = chord(c)[2] + 12 * (octave + 1)
        if rhythm is None:
            s.note(ch, bp, b, d, vel)
        else:
            for off, dur, iv in rhythm:
                if off < d:
                    s.note(ch, bp + iv, b + off, min(dur, d - off), vel + (8 if off == 0 else 0))


def arp(s, ch, prog, start_bar, lo, vel, beats=4, step=0.5, pattern=(0, 1, 2, 3, 2, 1, 2, 3)):
    for b, d, c in chords_at(prog, start_bar, beats):
        r, iv, bs = chord(c)
        base = p(lo)
        tones = []
        k = 0
        while len(tones) < 7:
            for i in sorted(iv):
                x = (r + i) % 12
                cand = base + ((x - base) % 12) + 12 * k
                if not tones or cand > tones[-1]:
                    tones.append(cand)
            k += 1
        tones = sorted(set(tones))[:7]
        n = int(d / step)
        for j in range(n):
            s.note(ch, tones[pattern[j % len(pattern)] % len(tones)], b + j * step, step * 1.6, vel(b + j * step) if callable(vel) else vel)


def expr(s, ch, points):
    """points: [(beat, wert), ...] -> lineare Expression-Kurve (CC11)"""
    for (b0, v0), (b1, v1) in zip(points, points[1:]):
        s.ramp(ch, 11, v0, v1, b0, b1 - b0)


def roll(s, ch, pitch, beat, dur, v0, v1, step=0.125):
    n = int(dur / step)
    for i in range(n):
        s.note(ch, pitch, beat + i * step, step, v0 + (v1 - v0) * i / max(1, n - 1), hum=False)


def drumhit(s, n, beat, vel):
    s.note(DR, n, beat, 1.5, vel)


# ============================================================ 1. HAUPTTHEMA (Menü)
def main_theme():
    s = Score(76, 4, seed=11)
    setup(s)
    B = 4
    themeA1 = [('D4', 1.5), ('E4', .5), ('F4', 1), ('A4', 1), ('Bb4', 2), ('A4', 1), ('G4', 1), ('A4', 1.5), ('G4', .5), ('F4', 1), ('C5', 1), ('E4', 2), ('G4', 2),
               ('F4', 1.5), ('G4', .5), ('A4', 1), ('D5', 1), ('D5', 2), ('C5', 1), ('Bb4', 1), ('A4', 1.5), ('G4', .5), ('F4', 1), ('E4', 1), ('A4', 4)]
    themeA2 = [('D5', 1.5), ('E5', .5), ('F5', 1), ('D5', 1), ('F5', 2), ('E5', 1), ('D5', 1), ('C5', 1.5), ('D5', .5), ('C5', 1), ('A4', 1), ('G4', 2), ('E4', 1), ('G4', 1),
               ('F4', 1), ('G4', 1), ('A4', 1), ('Bb4', 1), ('D5', 2), ('C5', 1), ('Bb4', 1), ('A4', 2), ('C#5', 1), ('E5', 1), ('D5', 4)]
    themeB = [('F5', 3), ('D5', 1), ('C5', 2), ('A4', 2), ('Bb4', 2), ('D5', 1), ('G5', 1), ('F5', 3), ('E5', 1),
              ('D5', 2), ('F5', 2), ('E5', 2), ('G5', 2), ('A5', 2), ('G5', 1), ('E5', 1), ('C#5', 2), ('E5', 2)]
    progA = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Gm', 'A', 'A', 'Dm', 'Bb', 'F', 'C', 'Bb', 'Gm', 'A', 'Dm']
    progB = ['Bb', 'F', 'Gm', 'Dm', 'Bb', 'C', 'A', 'A']
    motif = [('A3', 1), ('D4', 1), ('E4', .5), ('F4', 1.5), ('E4', 2), ('D4', 2)]
    # --- Intro (Takte 0–7)
    intro = ['Dm', 'Dm', 'Dm', 'Dm', 'Bb', 'F', 'C', 'A']
    pad(s, STR, intro, 0, 'D3', 'A4', 3, 58)
    bass(s, CB, intro, 0, 1, 62)
    bass(s, VC, intro, 0, 2, 58)
    expr(s, STR, [(0, 40), (8, 85), (28, 95)])
    expr(s, CB, [(0, 50), (8, 90)])
    melody(s, HRN, motif, 1 * B, 72)
    melody(s, OB, [('A4', 1), ('D5', 1), ('E5', .5), ('F5', 1.5), ('E5', 2), ('C#5', 2)], 5 * B, 70)
    arp(s, HARP, intro[2:], 2, 'D3', 58, step=0.5)
    roll(s, TIMP, 'D2', 3 * B + 2, 2, 30, 80)
    roll(s, TIMP, 'A1', 7 * B, 4, 30, 90)
    drumhit(s, 57, 8 * B, 70)
    # --- Thema A (Takte 8–23): Hörner, dann Violinen + Flöte
    melody(s, HRN, themeA1, 8 * B, 86)
    melody(s, VLN, themeA2, 16 * B, 88)
    melody(s, FL, themeA2, 16 * B, 74, shift=12)
    pad(s, STR, progA, 8, 'F3', 'D5', 3, 70)
    bass(s, CB, progA, 8, 1, 76, rhythm=[(0, 2, 0), (2, 2, 0)])
    arp(s, VC, progA, 8, 'D2', lambda b: 62 + (b - 32) / 2.5, step=0.5, pattern=(0, 2, 3, 2, 1, 2, 3, 2))
    arp(s, HARP, progA[8:], 16, 'A3', 54, step=0.5, pattern=(0, 1, 2, 3, 4, 3, 2, 1))
    pad(s, CL, progA[8:], 16, 'A3', 'F4', 1, 60)
    for k in range(8, 24, 2):
        s.note(TIMP, chord(progA[k - 8])[2] + 36 if chord(progA[k - 8])[2] <= 7 else chord(progA[k - 8])[2] + 24, k * B, 1, 70)
    expr(s, VLN, [(16 * B, 85), (22 * B, 110), (24 * B, 115)])
    # --- Thema B (Takte 24–31): Höhepunkt
    melody(s, VLN, themeB, 24 * B, 98)
    melody(s, TPT, themeB, 24 * B, 84, shift=-12)
    pad(s, HRN, progB, 24, 'F3', 'D5', 3, 84)
    pad(s, CHOIR, progB, 24, 'A3', 'F5', 4, 72)
    pad(s, STR, progB, 24, 'D3', 'A4', 3, 80)
    bass(s, CB, progB, 24, 1, 88, rhythm=[(0, 1.5, 0), (1.5, .5, 0), (2, 2, 0)])
    bass(s, TUBA, progB, 24, 1, 74, rhythm=[(0, 2, 0), (2, 2, 7)])
    arp(s, VC, progB, 24, 'D2', 78, step=0.5, pattern=(0, 1, 2, 1, 0, 1, 2, 3))
    for k in range(24, 32):
        c = progB[k - 24]; r = chord(c)[2]
        s.note(TIMP, (r + 24) if r > 7 else (r + 36), k * B, 1, 92)
        s.note(TIMP, (r + 24) if r > 7 else (r + 36), k * B + 2.5, .5, 70)
    drumhit(s, 57, 24 * B, 92)
    roll(s, DR, 38, 31 * B, 4, 40, 112)
    roll(s, TIMP, 'A1', 31 * B + 2, 2, 50, 110)
    expr(s, CHOIR, [(24 * B, 50), (31 * B, 110), (32 * B, 120)])
    # --- Reprise A (Takte 32–47) im vollen Orchester
    full = themeA1 + themeA2
    melody(s, VLN, full, 32 * B, 102)
    melody(s, TPT, full, 32 * B, 92)
    melody(s, FL, full, 32 * B, 80, shift=12)
    pad(s, HRN, progA, 32, 'F3', 'D5', 3, 90)
    pad(s, TBN, progA, 32, 'D3', 'A4', 2, 78)
    pad(s, CHOIR, progA, 32, 'A3', 'F5', 3, 80)
    pad(s, STR, progA, 32, 'D3', 'D5', 4, 86)
    bass(s, CB, progA, 32, 1, 92, rhythm=[(0, 1.5, 0), (1.5, .5, 0), (2, 1, 0), (3, 1, 7)])
    bass(s, TUBA, progA, 32, 1, 80, rhythm=[(0, 2, 0), (2, 2, 0)])
    arp(s, VC, progA, 32, 'D2', 82, step=0.5, pattern=(0, 2, 3, 2, 1, 2, 3, 2))
    for k in range(32, 48):
        c = (progA)[k - 32]; r = chord(c)[2]; tp = (r + 24) if r > 7 else (r + 36)
        s.note(TIMP, tp, k * B, 1, 96); s.note(TIMP, tp, k * B + 2, 1, 80)
        if k % 4 == 0:
            drumhit(s, 57, k * B, 84)
    roll(s, DR, 38, 39 * B, 4, 40, 105)
    expr(s, VLN, [(32 * B, 112), (46 * B, 120), (48 * B, 110)])
    # --- Coda (Takte 48–53)
    coda = ['Dm', 'Bb', 'Gm', 'A', 'Dm', 'Dm']
    pad(s, STR, coda, 48, 'D3', 'A4', 4, 72)
    pad(s, HRN, coda[4:], 52, 'D3', 'A4', 3, 70)
    pad(s, CHOIR, coda[4:], 52, 'D3', 'A4', 3, 64)
    bass(s, CB, coda, 48, 1, 74)
    melody(s, HRN, motif, 48 * B, 74)
    melody(s, OB, [('A4', 1), ('D5', 1), ('E5', .5), ('F5', 1.5), ('E5', 2), ('C#5', 2)], 50 * B, 66)
    roll(s, TIMP, 'D2', 52 * B, 6, 80, 30)
    s.note(TIMP, 'D2', 53 * B + 2.2, 2, 100)
    expr(s, STR, [(48 * B, 100), (54 * B, 40)])
    expr(s, CHOIR, [(52 * B, 100), (54 * B, 30)])
    expr(s, HRN, [(52 * B, 100), (54 * B, 40)])
    return s


# ============================================================ 2. FRIEDENSZEIT
def peace_theme():
    s = Score(84, 4, seed=22)
    setup(s, {X: (45, 92, 80, 70)})  # Pizzicato
    B = 4
    t1 = [('A4', 1.5), ('Bb4', .5), ('C5', 2), ('G4', 1), ('A4', .5), ('G4', .5), ('E4', 2), ('F4', 1.5), ('G4', .5), ('A4', 1), ('D5', 1), ('D5', 2), ('C5', 1), ('Bb4', 1),
          ('A4', 1.5), ('Bb4', .5), ('C5', 1), ('F5', 1), ('D5', 2), ('Bb4', 1), ('G4', 1), ('A4', 1), ('G4', 1), ('E4', 1), ('G4', 1), ('F4', 4)]
    t2 = [('D5', 1.5), ('C5', .5), ('Bb4', 1), ('D5', 1), ('C5', 2), ('A4', 2), ('Bb4', 1), ('A4', 1), ('G4', 1), ('Bb4', 1), ('A4', 1), ('G4', 1), ('E4', 2),
          ('F4', 1), ('A4', 1), ('D5', 1), ('F5', 1), ('F5', 1.5), ('E5', .5), ('D5', 1), ('Bb4', 1), ('C5', 1), ('D5', .5), ('C5', .5), ('Bb4', 1), ('G4', 1), ('A4', 4)]
    br = [('A3', 2), ('D4', 1), ('F4', 1), ('E4', 3), ('C4', 1), ('D4', 2), ('F4', 1), ('Bb3', 1), ('C4', 1.5), ('D4', .5), ('E4', 2),
          ('F4', 2), ('A4', 1), ('F4', 1), ('E4', 2), ('C4', 2), ('D4', 1), ('Bb3', 1), ('G3', 1), ('Bb3', 1), ('C4', 2), ('E4', 1), ('G4', 1)]
    p1 = ['F', 'C/E', 'Dm', 'Bb', 'F', 'Gm', 'C', 'F']
    p2 = ['Bb', 'F/A', 'Gm', 'C', 'Dm', 'Bb', 'C', 'F']
    pb = ['Dm', 'Am', 'Bb', 'C', 'Dm', 'Am', 'Gm', 'C']
    # Intro
    intro = ['F', 'C/E', 'Dm', 'Bb']
    arp(s, HARP, intro, 0, 'F3', 56, step=0.5, pattern=(0, 1, 2, 3, 4, 3, 2, 1))
    pad(s, STR, intro, 0, 'F3', 'C5', 3, 52)
    expr(s, STR, [(0, 30), (16, 80)])
    # Thema
    melody(s, OB, t1, 4 * B, 76)
    melody(s, FL, t2, 12 * B, 74)
    pad(s, STR, p1 + p2, 4, 'F3', 'D5', 3, 60)
    pad(s, CL, p1 + p2, 4, 'C4', 'A4', 1, 52)
    bass(s, X, p1 + p2, 4, 2, 70, rhythm=[(0, 1, 0), (1, 1, 7), (2, 1, 12), (3, 1, 7)])
    bass(s, CB, p1 + p2, 4, 1, 58)
    arp(s, HARP, p1 + p2, 4, 'F3', 46, step=1, pattern=(0, 2, 1, 3))
    # Überleitung: Celli singen
    melody(s, VC, br, 20 * B, 82)
    pad(s, STR, pb, 20, 'A3', 'F5', 3, 64)
    pad(s, HRN, pb, 20, 'F3', 'C5', 2, 56)
    bass(s, CB, pb, 20, 1, 66)
    arp(s, HARP, pb, 20, 'D3', 50, step=0.5, pattern=(0, 1, 2, 3, 2, 1, 2, 3))
    expr(s, STR, [(20 * B, 70), (26 * B, 100), (28 * B, 90)])
    # Reprise: Violinen, dann Flöte + Oboe
    melody(s, VLN, t1, 28 * B, 86)
    melody(s, FL, t2, 36 * B, 78, shift=12)
    melody(s, OB, t2, 36 * B, 72)
    pad(s, STR, p1 + p2, 28, 'F3', 'D5', 4, 66)
    pad(s, HRN, p1 + p2, 28, 'F3', 'C5', 2, 58)
    bass(s, X, p1 + p2, 28, 2, 72, rhythm=[(0, 1, 0), (1, 1, 7), (2, 1, 12), (3, 1, 7)])
    bass(s, CB, p1 + p2, 28, 1, 62)
    arp(s, VC, p1 + p2, 28, 'F2', 54, step=1, pattern=(0, 2, 1, 2))
    arp(s, HARP, p2, 36, 'C4', 48, step=0.5, pattern=(0, 1, 2, 3, 4, 3, 2, 1))
    # Coda
    coda = ['F', 'Bb', 'Gm', 'C', 'F', 'F']
    pad(s, STR, coda, 44, 'F3', 'C5', 4, 60)
    bass(s, CB, coda, 44, 1, 58)
    melody(s, OB, [('C5', 2), ('A4', 2), ('D5', 2), ('Bb4', 2), ('Bb4', 2), ('G4', 2), ('E4', 2), ('G4', 2), ('F4', 8)], 44 * B, 70)
    arp(s, HARP, coda, 44, 'F3', 50, step=0.5, pattern=(0, 1, 2, 3, 4, 5, 6, 5))
    s.note(HARP, 'F5', 49 * B + 2, 3, 60)
    expr(s, STR, [(44 * B, 90), (50 * B, 30)])
    return s


# ============================================================ 3. ZWISCHEN DEN KRIEGEN (Klavier, 3/4)
def interlude_theme():
    s = Score(74, 3, seed=33)
    setup(s, {X: (0, 96, 60, 70)})  # Konzertflügel
    B = 3
    m = [('G4', 2), ('Bb4', 1), ('G4', 1), ('Eb4', 2), ('C5', 2), ('Ab4', 1), ('F4', 3),
         ('G4', 1), ('Bb4', 1), ('Eb5', 1), ('Eb5', 2), ('C5', 1), ('Ab4', 2), ('C5', 1), ('Bb4', 3),
         ('Eb5', 2), ('D5', 1), ('C5', 2), ('Ab4', 1), ('Bb4', 1), ('G4', 1), ('Eb4', 1), ('F4', 2), ('Bb4', 1),
         ('C5', 1), ('Ab4', 1), ('Eb5', 1), ('D5', 2), ('F5', 1), ('Ab4', 1), ('F4', 1), ('D4', 1), ('Eb4', 3)]
    pr = ['Eb', 'Cm', 'Ab', 'Bb', 'Eb/G', 'Ab', 'Fm7', 'Bb', 'Cm', 'Ab', 'Eb/Bb', 'Bb', 'Ab', 'Bb', 'Bb7', 'Eb']

    def lh(prog, bar, vel):
        for i, c in enumerate(prog):
            r, iv, bs = chord(c)
            b0 = (bar + i) * B
            base = p('Eb2') + ((bs - 3) % 12)
            s.note(X, base, b0, 2.9, vel + 6)
            five = base + 7 if (r + 7) % 12 in [(r + x) % 12 for x in iv] else base + iv[1]
            top = voicing(c, p('G3'), p('Eb4'), 2)
            s.note(X, five, b0 + 1, 1.8, vel - 10)
            for t in top:
                s.note(X, t, b0 + 2, 0.9, vel - 14)
    lh(['Eb', 'Cm', 'Ab', 'Bb'], 0, 58)
    # A: Klavier allein mit leisen Streichern
    lh(pr, 4, 56)
    melody(s, X, m, 4 * B, 74)
    pad(s, STR, pr, 4, 'Eb3', 'Bb4', 3, 46, beats=3)
    expr(s, STR, [(4 * B, 40), (20 * B, 70)])
    # A': Streicher übernehmen, Flöte mit Gegenstimme
    lh(pr, 20, 52)
    melody(s, VLN, m, 20 * B, 82)
    pad(s, STR, pr, 20, 'Eb3', 'Bb4', 3, 58, beats=3)
    pad(s, FL, pr, 20, 'Bb4', 'G5', 1, 56, beats=3)
    bass(s, CB, pr, 20, 1, 60, beats=3)
    pad(s, HRN, pr[8:], 28, 'Eb3', 'Bb4', 2, 56, beats=3)
    expr(s, VLN, [(20 * B, 80), (34 * B, 108), (36 * B, 96)])
    # A'': Klarinette und Klavier, zurückgenommen
    lh(pr, 36, 50)
    melody(s, CL, m, 36 * B, 78)
    melody(s, X, m[:16], 44 * B, 60, shift=12)
    pad(s, STR, pr, 36, 'Eb3', 'Bb4', 3, 50, beats=3)
    arp(s, HARP, pr, 36, 'Eb3', 42, beats=3, step=0.5, pattern=(0, 1, 2, 3, 2, 1))
    # Coda
    coda = ['Ab', 'Bb', 'Eb', 'Eb']
    lh(coda, 52, 46)
    melody(s, X, [('C5', 3), ('D5', 3), ('Eb5', 6)], 52 * B, 60)
    pad(s, STR, coda, 52, 'Eb3', 'Bb4', 3, 44, beats=3)
    expr(s, STR, [(52 * B, 70), (56 * B, 20)])
    return s


# ============================================================ 4. MARSCH DER KOLONNEN (Krieg)
def march_theme():
    s = Score(108, 4, seed=44)
    setup(s, {X: (44, 84, 64, 85)})  # Tremolo-Streicher
    B = 4
    t1 = [('C5', 1.5), ('C5', .5), ('G4', 1), ('C5', 1), ('Eb5', 1.5), ('D5', .5), ('C5', 1), ('G4', 1), ('Ab4', 1.5), ('Bb4', .5), ('C5', 1), ('Eb5', 1), ('D5', 3), ('Bb4', 1),
          ('G5', 1.5), ('F5', .5), ('Eb5', 1), ('D5', 1), ('C5', 1.5), ('Ab4', .5), ('F4', 1), ('Ab4', 1), ('G4', 1), ('B4', 1), ('D5', 1), ('F5', 1), ('G5', 2), ('D5', 1), ('B4', 1)]
    t2 = [('C5', 1.5), ('Eb5', .5), ('Ab5', 2), ('G5', 1.5), ('F5', .5), ('Eb5', 1), ('Bb4', 1), ('Ab4', 1), ('C5', 1), ('F5', 1), ('Ab5', 1), ('G5', 3), ('F5', .5), ('D5', .5),
          ('Eb5', 1.5), ('D5', .5), ('C5', 1), ('G4', 1), ('Ab4', 1), ('C5', 1), ('Eb5', 1), ('C5', 1), ('D5', 1), ('B4', 1), ('G4', 1), ('B4', 1), ('C5', 4)]
    tb = [('C5', 2), ('Eb5', 2), ('Bb4', 2), ('G4', 2), ('Ab4', 1.5), ('G4', .5), ('F4', 1), ('C5', 1), ('B4', 3), ('D5', 1),
          ('Eb5', 2), ('C5', 1), ('Ab4', 1), ('G4', 2), ('Bb4', 1), ('Eb5', 1), ('F5', 2), ('Db5', 1), ('Ab4', 1), ('G4', 2), ('B4', 1), ('D5', 1)]
    p1 = ['Cm', 'Cm', 'Ab', 'Bb', 'Cm', 'Fm', 'G', 'G']
    p2 = ['Ab', 'Eb', 'Fm', 'G', 'Cm', 'Ab', 'G', 'Cm']
    pb = ['Ab', 'Eb', 'Fm', 'G', 'Ab', 'Eb', 'Db', 'G']
    gallop = [(0, .5, 0), (.5, .5, 0), (1, .5, 12), (1.5, .5, 0), (2, .5, 7), (2.5, .5, 0), (3, .5, 12), (3.5, .5, 0)]

    def snare(bar0, bars, vel):
        pat = [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 1, 1, 1]
        for b in range(bars):
            for i, x in enumerate(pat):
                if x:
                    acc = 18 if i in (0, 8) else 0
                    s.note(DR, 38, (bar0 + b) * B + i * .25, .25, vel + acc)
            s.note(DR, 36, (bar0 + b) * B, 1, vel + 6)
            s.note(DR, 36, (bar0 + b) * B + 2, 1, vel)

    def timpani(prog, bar0, vel):
        for i, c in enumerate(prog):
            r = chord(c)[2]; tp = (r + 24) if r > 7 else (r + 36)
            s.note(TIMP, tp, (bar0 + i) * B, 1, vel); s.note(TIMP, tp + 7 if tp + 7 <= 55 else tp - 5, (bar0 + i) * B + 2, 1, vel - 10)

    # Intro
    snare(0, 4, 66)
    bass(s, VC, ['Cm'] * 4, 0, 2, 74, rhythm=gallop)
    bass(s, CB, ['Cm'] * 4, 0, 1, 76, rhythm=gallop)
    roll(s, TIMP, 'C2', 3 * B, 4, 40, 100)
    expr(s, VC, [(0, 70), (16, 105)])
    # Thema A
    melody(s, HRN, t1, 4 * B, 92)
    melody(s, TPT, t2, 12 * B, 92)
    melody(s, HRN, t2, 12 * B, 80, shift=-12)
    snare(4, 16, 70)
    bass(s, VC, p1 + p2, 4, 2, 80, rhythm=gallop)
    bass(s, CB, p1 + p2, 4, 1, 82, rhythm=gallop)
    bass(s, TUBA, p1 + p2, 4, 1, 72, rhythm=[(0, 1, 0), (2, 1, 7)])
    pad(s, X, p1 + p2, 4, 'G3', 'Eb5', 3, 70)
    pad(s, TBN, p2, 12, 'C3', 'G4', 2, 74)
    timpani(p1 + p2, 4, 82)
    drumhit(s, 57, 4 * B, 86); drumhit(s, 57, 12 * B, 90)
    # Teil B: Streicher in Oktaven, Blechbläser-Stöße
    melody(s, VLN, tb, 20 * B, 100)
    melody(s, VC, tb, 20 * B, 86, shift=-12)
    for i, c in enumerate(pb):
        v = voicing(c, p('C4'), p('G5'), 3)
        for x in v:
            s.note(TPT, x, (20 + i) * B, .4, 88); s.note(TPT, x, (20 + i) * B + 2.5, .4, 80)
        vb = voicing(c, p('C3'), p('G4'), 3)
        for x in vb:
            s.note(TBN, x, (20 + i) * B, 1.5, 82)
    bass(s, CB, pb, 20, 1, 86, rhythm=gallop)
    bass(s, TUBA, pb, 20, 1, 80, rhythm=[(0, 1, 0), (2, 1, 0)])
    pad(s, CHOIR, pb, 20, 'C4', 'G5', 3, 70)
    snare(20, 8, 74)
    timpani(pb, 20, 88)
    roll(s, DR, 38, 27 * B, 4, 50, 118)
    # Reprise im Fortissimo
    melody(s, TPT, t1 + t2, 28 * B, 100)
    melody(s, VLN, t1 + t2, 28 * B, 104)
    melody(s, FL, t1 + t2, 28 * B, 80, shift=12)
    pad(s, HRN, p1 + p2, 28, 'Eb3', 'C5', 3, 92)
    pad(s, TBN, p1 + p2, 28, 'C3', 'G4', 2, 84)
    pad(s, CHOIR, p1 + p2, 28, 'C4', 'G5', 3, 78)
    pad(s, X, p1 + p2, 28, 'G3', 'Eb5', 4, 78)
    bass(s, VC, p1 + p2, 28, 2, 88, rhythm=gallop)
    bass(s, CB, p1 + p2, 28, 1, 90, rhythm=gallop)
    bass(s, TUBA, p1 + p2, 28, 1, 84, rhythm=[(0, 1, 0), (2, 1, 7)])
    snare(28, 16, 80)
    timpani(p1 + p2, 28, 94)
    for k in (28, 32, 36, 40):
        drumhit(s, 57, k * B, 96)
    # Coda
    for i, (b, d) in enumerate([(44 * B, 1), (44 * B + 1.5, .5), (44 * B + 2, 1), (45 * B, 1), (46 * B, 6)]):
        for x in voicing('Cm', p('C4'), p('C6'), 4):
            s.note(TPT, x, b, d, 104)
        for x in voicing('Cm', p('C3'), p('G4'), 3):
            s.note(TBN, x, b, d, 100); s.note(HRN, x + 12, b, d, 96)
        s.note(CB, 'C2', b, d, 100); s.note(TUBA, 'C2', b, d, 96); s.note(VC, 'C3', b, d, 100)
        s.note(TIMP, 'C2', b, min(d, 1), 110)
    s.note(VLN, 'C6', 46 * B, 6, 104); s.note(VLN, 'G5', 46 * B, 6, 100)
    roll(s, TIMP, 'C2', 46 * B + 1, 4.5, 60, 118)
    drumhit(s, 57, 46 * B, 110)
    for ch in (TPT, TBN, HRN, VLN, CB, TUBA, VC):
        expr(s, ch, [(46 * B, 115), (48 * B, 60)])
    return s


# ============================================================ 5. DIE LANGE NACHT (Krieg, düster)
def night_theme():
    s = Score(66, 4, seed=55)
    setup(s, {X: (44, 80, 70, 90)})
    B = 4
    la = [('E4', 2), ('C4', 1), ('A3', 1), ('F4', 3), ('E4', 1), ('D4', 2), ('F4', 1), ('A4', 1), ('B4', 2), ('G#4', 2),
          ('A4', 2), ('C5', 1), ('B4', 1), ('A4', 3), ('F4', 1), ('G4', 1.5), ('F4', .5), ('E4', 1), ('D4', 1), ('E4', 4)]
    lb = [('C5', 2), ('A4', 2), ('B4', 2), ('D5', 2), ('E5', 3), ('C5', 1), ('B4', 2), ('A4', 2),
          ('A4', 2), ('C5', 1), ('F5', 1), ('E5', 2), ('D5', 1), ('F5', 1), ('E5', 2), ('D5', 1), ('B4', 1), ('G#4', 4)]
    pa = ['Am', 'F', 'Dm', 'E', 'Am', 'F', 'G', 'E']
    pb = ['F', 'G', 'Am', 'Am/G', 'F', 'Dm', 'E', 'E']

    def pulse(prog, bar0, vel):
        for i, c in enumerate(prog):
            r = chord(c)[2]; bp = r + 36
            for q in range(4):
                s.note(CB, bp, (bar0 + i) * B + q, .7, vel + (8 if q == 0 else 0))
                s.note(VC, bp + 12, (bar0 + i) * B + q, .7, vel - 4 + (8 if q == 0 else 0))

    def heart(bar0, bars, vel):
        for b in range(bars):
            s.note(TIMP, 'A1', (bar0 + b) * B, .8, vel); s.note(TIMP, 'A1', (bar0 + b) * B + .6, .8, vel - 18)
    # Intro
    pulse(['Am'] * 4, 0, 58)
    heart(0, 4, 64)
    pad(s, X, ['Am', 'Am', 'F', 'E'], 0, 'E4', 'C6', 2, 50)
    expr(s, X, [(0, 30), (16, 80)])
    # A: Horn-Klage
    melody(s, HRN, la, 4 * B, 80)
    pulse(pa, 4, 62)
    pad(s, STR, pa, 4, 'A3', 'E5', 3, 56)
    heart(4, 8, 60)
    # A: Celli und Bratschen
    melody(s, VC, la, 12 * B, 86)
    melody(s, STR, la, 12 * B, 60, shift=12)
    pulse(pa, 12, 64)
    pad(s, X, pa, 12, 'E4', 'C6', 3, 56)
    pad(s, CL, pa, 12, 'A3', 'E4', 1, 54)
    heart(12, 8, 62)
    # B: hohe Violinen
    melody(s, VLN, lb, 20 * B, 90)
    pad(s, STR, pb, 20, 'A3', 'E5', 3, 66)
    pad(s, HRN, pb, 20, 'C3', 'A4', 2, 62)
    pulse(pb, 20, 66)
    heart(20, 8, 68)
    expr(s, VLN, [(20 * B, 80), (26 * B, 115), (28 * B, 100)])
    roll(s, TIMP, 'E2', 27 * B, 4, 40, 100)
    # A': volles Orchester
    melody(s, VLN, la, 28 * B, 98)
    melody(s, HRN, la, 28 * B, 90, shift=-12)
    pad(s, TBN, pa, 28, 'C3', 'A4', 3, 76)
    pad(s, CHOIR, pa, 28, 'A3', 'E5', 3, 74)
    pad(s, X, pa, 28, 'E4', 'C6', 3, 66)
    pulse(pa, 28, 74)
    bass(s, TUBA, pa, 28, 1, 70)
    heart(28, 8, 80)
    drumhit(s, 57, 28 * B, 86)
    # B': Höhepunkt und Zusammenbruch
    melody(s, VLN, lb, 36 * B, 104)
    melody(s, TPT, lb, 36 * B, 82, shift=-12)
    pad(s, HRN, pb, 36, 'C3', 'A4', 3, 86)
    pad(s, CHOIR, pb, 36, 'A3', 'E5', 3, 82)
    pulse(pb, 36, 80)
    bass(s, TUBA, pb, 36, 1, 76)
    heart(36, 8, 86)
    roll(s, TIMP, 'E2', 43 * B, 4, 50, 112)
    drumhit(s, 57, 44 * B, 100)
    # Coda
    coda = ['Am', 'F', 'Dm', 'E', 'Am', 'Am']
    pad(s, STR, coda, 44, 'A3', 'E5', 3, 64)
    pulse(coda[:4], 44, 60)
    melody(s, HRN, [('E4', 2), ('C4', 1), ('A3', 1), ('F4', 3), ('E4', 1), ('D4', 2), ('B3', 2), ('G#3', 4), ('A3', 8)], 44 * B, 70)
    s.note(CB, 'A1', 48 * B, 8, 60)
    heart(48, 2, 50)
    expr(s, STR, [(44 * B, 100), (50 * B, 20)])
    expr(s, HRN, [(46 * B, 100), (50 * B, 30)])
    return s


TRACKS = [('theme', main_theme, 0.48), ('peace1', peace_theme, 0.55), ('peace2', interlude_theme, 0.55), ('war1', march_theme, 0.42), ('war2', night_theme, 0.5)]

if __name__ == '__main__':
    work, dest = sys.argv[1], sys.argv[2]
    os.makedirs(work, exist_ok=True); os.makedirs(dest, exist_ok=True)
    only = sys.argv[3:] or None
    for name, fn, gain in TRACKS:
        if only and name not in only:
            continue
        sc = fn()
        mid = os.path.join(work, name + '.mid'); wav = os.path.join(work, name + '.wav')
        sc.write(mid)
        R.render(mid, wav, gain=gain)
        R.trim(wav, thresh=0.0008, tail=0.2)
        a, sr = R.read(wav)
        R.encode(wav, os.path.join(dest, name + '.mp3'), kbps=112, loud=-17, fade_in=0.4, fade_out=2.5)
        import numpy as np
        print('%-8s %5.1f s  Spitze %.2f' % (name, len(a) / sr, float(np.abs(a).max())))
