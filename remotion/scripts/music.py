"""Synthesize an original cinematic soundtrack timed to src/timeline.json.

Usage (from the remotion/ folder):  python3 scripts/music.py
Writes public/music.wav
"""
import json
import os
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
tl = json.load(open(os.path.join(ROOT, "src", "timeline.json")))
fps = tl["fps"]
S = {s["id"]: (s["from"] / fps, (s["from"] + s["dur"]) / fps) for s in tl["scenes"]}

sr = 44100
T = tl["total"] / fps
N = int(sr * T)
out = np.zeros((N, 2))
rng = np.random.default_rng(11)


def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * sr)
    if i >= N or i < 0:
        return
    j = min(N, i + len(sig))
    s = sig[: j - i] * gain
    out[i:j, 0] += s * (1 - pan) * 0.7071
    out[i:j, 1] += s * (1 + pan) * 0.7071


def onepole(x, a):
    """Cheap one-pole low-pass (vectorised via cumulative filter in chunks)."""
    from math import exp  # noqa: F401
    y = np.empty_like(x)
    acc = 0.0
    for k in range(len(x)):
        acc += a * (x[k] - acc)
        y[k] = acc
    return y


def tt(d):
    return np.arange(int(d * sr)) / sr


# ---- musical material (A minor) ----
A1, C2, E2, F1, G1 = 55.0, 65.41, 82.41, 43.65, 49.0
pad_chords = [[220.0, 261.63, 329.63], [174.61, 220.0, 261.63], [130.81, 164.81, 196.0], [196.0, 246.94, 293.66]]
bass_notes = [A1, F1, C2, G1]


def pad(freqs, d, gain=0.06):
    t = tt(d)
    sig = sum(np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2.003 * f * t) + 0.2 * np.sin(2 * np.pi * 0.5 * f * t) for f in freqs)
    env = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6)
    return sig * env * gain


def drone(d):
    t = tt(d)
    lfo = 0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * t)
    sig = (np.sin(2 * np.pi * A1 * t) + 0.5 * np.sin(2 * np.pi * A1 * 1.5 * t) + 0.3 * np.sin(2 * np.pi * 110.2 * t)) * lfo
    return sig * np.minimum(1, t / 1.2) * 0.22


def riser(d):
    t = tt(d)
    noise = rng.standard_normal(len(t))
    filt = onepole(noise, 0.02) * 6
    sweep = np.sin(2 * np.pi * np.cumsum(200 + 1800 * (t / d) ** 2) / sr) * 0.15
    return (filt * 0.5 + sweep) * (t / d) ** 2.2


def impact(d=2.2):
    t = tt(d)
    boom = np.sin(2 * np.pi * np.cumsum(34 + 70 * np.exp(-t * 9)) / sr) * np.exp(-t * 2.0)
    crack = onepole(rng.standard_normal(len(t)), 0.3) * np.exp(-t * 18) * 0.8
    shimmer = sum(np.sin(2 * np.pi * f * t) for f in (880.0, 1318.5, 1760.0, 2637.0)) * np.exp(-t * 1.6) * 0.05
    return boom + crack + shimmer


def kick():
    t = tt(0.45)
    f = 42 + 110 * np.exp(-t * 32)
    return np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-t * 7.5)


def hat():
    t = tt(0.07)
    n = rng.standard_normal(len(t))
    return np.diff(np.concatenate([[0], n])) * np.exp(-t * 65) * 0.3


def snare():
    t = tt(0.25)
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25) * 0.4
    noise = onepole(rng.standard_normal(len(t)), 0.45) * np.exp(-t * 16) * 0.7
    return body + noise


def subbass(f, d):
    t = tt(d)
    saw = 2 * ((f * t) % 1) - 1
    return onepole(saw, 0.05) * np.minimum(1, t / 0.01) * np.exp(-t * 3.5) * 0.9


def whoosh(d=0.45):
    t = tt(d)
    e = np.sin(np.pi * t / d) ** 2
    return onepole(rng.standard_normal(len(t)), 0.22) * e * 0.7


def heartbeat():
    t = tt(0.35)
    return np.sin(2 * np.pi * 48 * t) * np.exp(-t * 14) * 0.8


# ---- arrangement ----
o0, o1 = S["open"]
ti0, ti1 = S["title"]
d0, d1 = S["d1"][0], S["d4"][1]
h0, h1 = S["hero"]
e0, e1 = S["end"]

# opening: drone + heartbeat + riser into title
add(drone(ti1 - o0 + 0.5), o0, 1.0)
for k, t0 in enumerate(np.arange(o0 + 0.3, ti0 - 0.2, 0.8)):
    add(heartbeat(), t0, 0.7)
    add(heartbeat(), t0 + 0.22, 0.45)
add(riser(ti0 - o0 - 0.1), o0 + 0.1, 0.9)

# title: impact + pads
add(impact(), ti0, 1.1)
for i, t0 in enumerate(np.arange(ti0, d0, 2.0)):
    add(pad(pad_chords[i % 4], 2.2), t0, 1.0)
add(riser(1.0), d0 - 1.0, 0.6)

# details: driving beat at 120 bpm, a cut every 1.5 s
beat = 0.5
for b, t0 in enumerate(np.arange(d0, h0, beat)):
    bar = int((t0 - d0) / 2.0) % 4
    add(kick(), t0, 0.95)
    if b % 2 == 1:
        add(snare(), t0, 0.55, 0.1)
    add(hat(), t0 + beat / 2, 0.55, 0.35)
    add(hat(), t0 + beat / 4 * 3, 0.25, -0.35)
    add(subbass(bass_notes[bar], beat * 0.95), t0, 0.5)
for i, t0 in enumerate(np.arange(d0, h0, 2.0)):
    add(pad(pad_chords[i % 4], 2.1, 0.045), t0, 1.0)
for s in ("d1", "d2", "d3", "d4"):
    add(whoosh(), S[s][0] - 0.25, 0.9, float(rng.uniform(-0.6, 0.6)))

# hero + CTA: impact, half-time groove, then final hit into end card
add(impact(), h0, 1.0)
for b, t0 in enumerate(np.arange(h0, e0, beat * 2)):
    add(kick(), t0, 0.7)
    add(hat(), t0 + beat, 0.4, 0.3)
for i, t0 in enumerate(np.arange(h0, e1, 2.0)):
    add(pad(pad_chords[(i + 2) % 4], 2.2, 0.06), t0, 1.0)
add(impact(2.5), e0, 0.9)

# master: soft clip, fade out
fade = np.ones(N)
fl = int(1.4 * sr)
fade[-fl:] = np.linspace(1, 0, fl)
out *= fade[:, None]
out = np.tanh(out * 1.2)
out /= np.max(np.abs(out)) * 1.1

dst = os.path.join(ROOT, "public", "music.wav")
w = wave.open(dst, "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(sr)
w.writeframes((out * 32767).astype("<i2").tobytes())
w.close()
print("wrote", dst, f"{T:.2f}s")
