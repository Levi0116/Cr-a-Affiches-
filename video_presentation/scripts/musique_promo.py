"""Musique de la vidéo publicitaire MonRestoDjaz — style afro-house dynamique,
124 BPM, entièrement synthétisée (aucun échantillon externe, aucun droit tiers).

    python3 scripts/musique_promo.py   →  public/audio/musique-promo.wav

Les changements de scène tombent sur des débuts de mesure (voir COUPES) :
chacun reçoit un impact, la révélation du produit reçoit le « drop ».
"""
import os
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio')
rng = np.random.default_rng(11)

BPM = 124
TEMPS = 60 / BPM
DOUBLE = TEMPS / 4  # double-croche
MESURE = 4 * TEMPS
# WHATSAPP=1 : version courte (1 min 29) pour les diffusions WhatsApp.
WHATSAPP = os.environ.get('WHATSAPP') == '1'
# Débuts de scène (en mesures) — doivent correspondre aux durées des scènes.
if WHATSAPP:
    NB_MESURES = 46
    COUPES = [5, 11, 15, 20, 25, 30, 34, 38, 41]
    DROP = 11
    FIN_GROOVE = 42
    FICHIER = 'musique-whatsapp.wav'
else:
    NB_MESURES = 58
    COUPES = [5, 13, 17, 22, 27, 30, 35, 39, 43, 47, 50, 53]
    DROP = 13
    FIN_GROOVE = 54
    FICHIER = 'musique-promo.wav'
DUREE = NB_MESURES * MESURE + 3.0
N = int(DUREE * SR)
G = np.zeros((N, 2))
ACC = np.zeros(N)  # enveloppe de la grosse caisse (pour le « pompage »)


def t_(d):
    return np.arange(int(d * SR)) / SR


def filtre(x, bas=None, haut=None):
    n = len(x)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    if bas:
        X *= 1 / np.sqrt(1 + (f / bas) ** 4)
    if haut:
        X *= 1 / np.sqrt(1 + (haut / np.maximum(f, 1)) ** 4)
    return np.fft.irfft(X, n)


def hz(note):
    return 440.0 * 2 ** ((note - 69) / 12)


def poser(s, t, vol=1.0, pan=0.0, couche=None):
    i = int(t * SR)
    if i >= N:
        return
    s = s[: N - i] * vol
    gauche, droite = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    cible = G if couche is None else couche
    cible[i:i + len(s), 0] += s * gauche
    cible[i:i + len(s), 1] += s * droite


# ------------------------------------------------------------- instruments
def grosse_caisse():
    t = t_(0.42)
    f = 48 + 110 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t * 7.5)
    s[:120] += rng.standard_normal(120) * np.linspace(0.5, 0, 120)
    return np.tanh(s * 1.6)


def clap():
    t = t_(0.22)
    bruit = filtre(rng.standard_normal(len(t)), bas=5000, haut=900)
    env = np.zeros(len(t))
    for k, d in enumerate((0, 0.011, 0.022)):
        i = int(d * SR)
        env[i:] += np.exp(-(t[: len(t) - i]) * (90 if k < 2 else 22)) * (0.7 if k < 2 else 1)
    return bruit * env * 0.9


def charleston(ouvert=False):
    d = 0.22 if ouvert else 0.045
    t = t_(d)
    s = filtre(rng.standard_normal(len(t)), haut=7000)
    return s * np.exp(-t * (14 if ouvert else 80)) * (0.45 if ouvert else 0.35)


def shaker():
    t = t_(0.07)
    return filtre(rng.standard_normal(len(t)), haut=5500) * np.sin(np.pi * t / 0.07) * 0.25


def conga(note):
    t = t_(0.28)
    f = hz(note) * (1 + 0.5 * np.exp(-t * 40))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 16)
    return s * 0.6


def log_drum(note, d):
    """Basse « log drum » : sinus avec glissé descendant et saturation douce."""
    t = t_(d + 0.08)
    f = hz(note) * (1 + 0.9 * np.exp(-t * 30))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR)
    s += 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    env = np.exp(-t * 3.2) * np.clip((d + 0.08 - t) / 0.06, 0, 1)
    return np.tanh(s * env * 2.2) * 0.8


def accord_scie(notes, d):
    t = t_(d)
    s = np.zeros(len(t))
    for n in notes:
        for det in (-0.12, 0, 0.12):
            f = hz(n + det)
            s += 2 * ((t * f) % 1) - 1
    s = filtre(s, bas=2600, haut=180)
    env = np.minimum(1, t / 0.004) * np.exp(-t * 9)
    return s * env * 0.12


def nappe(notes, d, brillance=1400):
    t = t_(d)
    s = np.zeros(len(t))
    for n in notes:
        for det in (-0.08, 0.08):
            s += np.sin(2 * np.pi * hz(n + det) * t) + 0.3 * np.sin(4 * np.pi * hz(n + det) * t)
    env = np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)
    return filtre(s, bas=brillance) * env * 0.07


def pluck(note):
    t = t_(0.35)
    f = hz(note)
    s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t)
    return s * np.exp(-t * 12) * 0.22


def impact():
    t = t_(1.6)
    f = 32 + 70 * np.exp(-t * 9)
    boum = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.8)
    crash = filtre(rng.standard_normal(len(t)), haut=3500) * np.exp(-t * 2.2) * 0.35
    return np.tanh(boum * 1.4) * 0.9 + crash


def montee(d):
    t = t_(d)
    s = filtre(rng.standard_normal(len(t)), bas=7000, haut=600)
    return s * (t / d) ** 2.5 * 0.6


def roulement(d):
    """Roulement de caisse claire qui accélère (avant le drop)."""
    s = np.zeros(int(d * SR) + SR)
    t = 0.0
    while t < d:
        x = d and t / d
        pas = DOUBLE * (2 if x < 0.5 else 1 if x < 0.8 else 0.5)
        c = clap() * (0.3 + 0.7 * x)
        i = int(t * SR)
        s[i:i + len(c)] += c[: len(s) - i]
        t += pas
    return s


# ------------------------------------------------------------- harmonie
# La mineur : Am – F – C – G (énergie), et Am – F – Dm – E (tension).
ACCORDS = [([57, 60, 64], 45), ([53, 57, 60], 41), ([48, 52, 55], 36), ([55, 59, 62], 43)]
TENSION = [([57, 60, 64], 45), ([53, 57, 60], 41), ([50, 53, 57], 38), ([52, 56, 59], 40)]
PENTA = [69, 72, 74, 76, 79, 81, 84]
MOTIF = [0, 2, 3, 2, 4, 3, 2, 1, 0, 2, 3, 5, 4, 3, 2, 3]

# Rythmes en double-croches (0..15).
LOG = [(0, 3), (3, 3), (6, 2), (10, 3), (13, 3)]
STABS = [2, 6, 9, 14]
CONGAS = [(3, 0), (7, 1), (10, 0), (11, 1), (15, 0)]


def section(m):
    if m < 5:
        return 'accroche'
    if m < DROP - 2:
        return 'tension'
    if m < DROP:
        return 'montee'
    if m < FIN_GROOVE:
        return 'groove'
    if m < NB_MESURES - 1:
        return 'final'
    return 'fin'


for m in range(NB_MESURES):
    t0 = m * MESURE
    sec = section(m)
    notes, racine = (TENSION if sec in ('tension', 'montee') else ACCORDS)[m % 4]
    pleine = sec in ('accroche', 'groove', 'final')

    if sec == 'fin':
        poser(nappe([57, 60, 64, 69], MESURE * 2), t0, vol=1.2)
        poser(log_drum(racine - 12, MESURE), t0, vol=0.9)
        continue

    # Grosse caisse : quatre temps (en tension, seulement le 1er temps).
    for k in range(4):
        if pleine or (sec == 'montee' and m == DROP - 1) or (sec == 'tension' and k == 0):
            kc = grosse_caisse()
            poser(kc, t0 + k * TEMPS, vol=1.0 if pleine else 0.7)
            i = int((t0 + k * TEMPS) * SR)
            env = np.exp(-np.arange(int(0.25 * SR)) / SR * 14)
            ACC[i:i + len(env)] = np.maximum(ACC[i:i + len(env)], env[: N - i])
    if pleine:
        for k in (1, 3):
            poser(clap(), t0 + k * TEMPS, vol=0.75, pan=0.05)
        for k in range(16):
            if k % 4 == 2:
                poser(charleston(True), t0 + k * DOUBLE, vol=0.8, pan=0.25)
            elif k % 2:
                poser(charleston(), t0 + k * DOUBLE, vol=0.6, pan=-0.2)
            poser(shaker(), t0 + k * DOUBLE, vol=0.7 if k % 2 == 0 else 0.4, pan=0.45)
        if sec != 'accroche':
            for pos, n in CONGAS:
                poser(conga(62 + n * 5), t0 + pos * DOUBLE, vol=0.55, pan=-0.45 if n else 0.4)
        # Basse log drum
        for pos, longueur in LOG:
            note = racine - 12 + (7 if pos == 10 else 0) + (12 if pos == 13 and m % 2 else 0)
            poser(log_drum(note, longueur * DOUBLE), t0 + pos * DOUBLE, vol=0.95)
        # Accords en stabs
        for pos in STABS:
            poser(accord_scie(notes, 0.22), t0 + pos * DOUBLE, vol=1.0, pan=0.15 if pos % 4 else -0.15)
        # Mélodie (une mesure sur deux dans le groove)
        if sec in ('groove', 'final') and (m // 2) % 2 == 1:
            for k in range(16):
                if k % 2 == 0 or k in (7, 11):
                    deg = MOTIF[(k + m) % len(MOTIF)]
                    poser(pluck(PENTA[deg]), t0 + k * DOUBLE, vol=0.8, pan=0.3 if k % 4 else -0.3)
        poser(nappe(notes, MESURE, 1800), t0, vol=0.6)
    else:
        # Tension : nappe sombre, pulsation de basse, tic-tac aigu
        poser(nappe(notes, MESURE, 900), t0, vol=1.3)
        for k in range(4):
            poser(log_drum(racine - 12, TEMPS * 0.6), t0 + k * TEMPS, vol=0.45)
        for k in range(8):
            poser(charleston(), t0 + k * TEMPS / 2, vol=0.45, pan=0.5 if k % 2 else -0.5)
        if m >= DROP - 4:
            for pos, n in CONGAS:
                poser(conga(60 + n * 5), t0 + pos * DOUBLE, vol=0.35)

# Montée vers le drop + roulement
poser(montee(2 * MESURE), (DROP - 2) * MESURE, vol=0.7)
poser(roulement(2 * MESURE - DOUBLE), (DROP - 2) * MESURE, vol=0.55)
# Petite montée à la fin de l'accroche
poser(montee(MESURE), 4 * MESURE, vol=0.45)
# Impacts sur chaque coupe (plus fort sur le drop)
for c in COUPES:
    poser(impact(), c * MESURE, vol=1.25 if c == DROP else 0.7)
poser(impact(), 0, vol=0.8)
poser(impact(), (NB_MESURES - 1) * MESURE, vol=1.0)

# « Pompage » : on baisse légèrement le reste du mix sur chaque grosse caisse
# (la grosse caisse elle-même reste intacte car déjà posée dans G : on applique
# un pompage doux global, perçu comme une respiration dynamique).
pompe = 1 - 0.28 * ACC
G *= pompe[:, None]

# Petite réverbération et fondus
rev = G.copy()
for k, (dl, a) in enumerate([(0.071, 0.22), (0.113, 0.17), (0.173, 0.11), (0.257, 0.07)]):
    d = int(dl * SR)
    rev[d:, k % 2] += G[:-d, (k + 1) % 2] * a
G = rev
G[: int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))[:, None]
fin = int((NB_MESURES * MESURE + 0.3) * SR)
G[fin:] *= np.linspace(1, 0, N - fin)[:, None]

x = np.tanh(G / (np.max(np.abs(G)) or 1) * 1.4)
x = x / np.max(np.abs(x)) * 0.92
with wave.open(os.path.join(OUT, FICHIER), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype('<i2').tobytes())
print('ok', round(DUREE, 1), 's —', NB_MESURES, 'mesures à', BPM, 'BPM')
