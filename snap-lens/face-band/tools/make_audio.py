#!/usr/bin/env python3
"""Synthesizes every Face Band sound (no samples from the internet).

usage: python3 tools/make_audio.py            -> writes Assets/Audio/*.wav
       python3 tools/make_audio.py --check    -> only checks the existing files

All files: 44.1 kHz, mono, 16-bit WAV, 3 ms fade-in, 30 ms fade-out to exact silence,
loudness matched (RMS of the loudest 100 ms window), peak under -1 dBFS.
"""
import math
import os
import sys
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "Assets", "Audio")
TARGET_DB = -15.0  # loudest-100ms RMS, dBFS
PEAK = 10 ** (-1.0 / 20)
rng = np.random.default_rng(7)


def t_axis(dur):
    return np.arange(int(SR * dur)) / SR


def env_exp(t, tau):
    return np.exp(-t / tau)


def onepole_lp(x, fc):
    a = math.exp(-2 * math.pi * fc / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def hp(x, fc):
    return x - onepole_lp(x, fc)


def bp(x, lo, hi):
    return onepole_lp(hp(x, lo), hi)


def kick():
    t = t_axis(0.45)
    # pitch drop 220 -> 55 Hz; saturation adds harmonics so it still thumps on small phone speakers
    f = 55 + 165 * np.exp(-t / 0.04)
    phase = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(phase) * env_exp(t, 0.15)
    click = hp(rng.standard_normal(len(t)), 2000) * env_exp(t, 0.005) * 0.5
    return np.tanh(2.6 * body) + click


def snare():
    t = t_axis(0.32)
    noise = bp(rng.standard_normal(len(t)), 1200, 7000) * env_exp(t, 0.075)
    tone = (np.sin(2 * np.pi * 185 * t) + 0.5 * np.sin(2 * np.pi * 330 * t)) * env_exp(t, 0.05)
    return noise * 1.1 + tone * 0.6


def clap():
    t = t_axis(0.38)
    env = np.zeros_like(t)
    for k, d in enumerate([0.0, 0.011, 0.022]):
        m = t >= d
        env[m] += env_exp(t[m] - d, 0.006 if k < 2 else 0.11)
    noise = bp(rng.standard_normal(len(t)), 900, 3200)
    return noise * env


def metallic(t):
    # six detuned square waves (classic analog hat / cymbal metal)
    fs = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]
    return sum(np.sign(np.sin(2 * np.pi * f * 2.1 * t + k)) for k, f in enumerate(fs)) / 6


def hat():
    t = t_axis(0.13)
    x = 0.6 * metallic(t) + 0.6 * rng.standard_normal(len(t))
    return hp(hp(x, 6000), 6000) * env_exp(t, 0.028)


def crash():
    t = t_axis(1.5)
    x = 0.5 * metallic(t) + rng.standard_normal(len(t))
    x = hp(hp(x, 3500), 2500)
    env = env_exp(t, 0.45) * (1 - np.exp(-t / 0.002))
    shimmer = 1 + 0.08 * np.sin(2 * np.pi * 6.5 * t)
    return x * env * shimmer


def bell(freq):
    """Soft electric-piano / glockenspiel tone: bright attack, warm tail."""
    t = t_axis(1.2)
    partials = [(1.0, 1.0, 0.55), (2.0, 0.45, 0.32), (3.0, 0.18, 0.2), (4.16, 0.12, 0.09), (5.43, 0.05, 0.05)]
    x = np.zeros_like(t)
    for ratio, amp, tau in partials:
        x += amp * np.sin(2 * np.pi * freq * ratio * t) * env_exp(t, tau)
    # tiny FM shimmer on the fundamental for a "bell" edge in the first moments
    x += 0.15 * np.sin(2 * np.pi * freq * t + 1.2 * np.sin(2 * np.pi * freq * 3.5 * t) * env_exp(t, 0.05)) * env_exp(t, 0.12)
    attack = 1 - np.exp(-t / 0.002)
    return x * attack


def loudest_rms(x, win=0.1):
    n = int(SR * win)
    if len(x) <= n:
        return float(np.sqrt(np.mean(x ** 2)))
    c = np.cumsum(np.concatenate([[0], x ** 2]))
    return float(np.sqrt(np.max(c[n:] - c[:-n]) / n))


# small per-sound level offsets (dB): low kick sounds quieter on phones at equal RMS, hat is a light accent
OFFSET = {"kick": 2.0, "hat": -1.5}


def finish(x, name=""):
    x = x - np.mean(x)
    x = x * (10 ** ((TARGET_DB + OFFSET.get(name, 0)) / 20) / max(loudest_rms(x), 1e-9))
    p = np.max(np.abs(x))
    if p > PEAK:  # gentle limit so loud hits stay matched without clipping
        x = PEAK * np.tanh(x / PEAK)
    fi, fo = int(SR * 0.003), int(SR * 0.03)
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.cos(np.linspace(0, math.pi / 2, fo)) ** 2
    x[-1] = 0.0
    return x


def write(name, x):
    os.makedirs(OUT, exist_ok=True)
    data = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, path
        return np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float) / 32767


NOTES = [523.25, 587.33, 659.26, 783.99, 880.0, 1046.5, 1174.66, 1318.51]  # C major pentatonic


def all_sounds():
    s = {"kick": kick(), "snare": snare(), "clap": clap(), "hat": hat(), "crash": crash()}
    for i, f in enumerate(NOTES):
        s["bell%d" % i] = bell(f)
    return s


def check():
    total = 0
    levels = {}
    for f in sorted(os.listdir(OUT)):
        if not f.endswith(".wav"):
            continue
        p = os.path.join(OUT, f)
        x = read(p)
        total += os.path.getsize(p)
        peak = np.max(np.abs(x))
        db = 20 * math.log10(loudest_rms(x))
        levels[f] = db - OFFSET.get(f[:-4], 0)
        assert abs(x[0]) < 0.01 and x[-1] == 0, f + ": must start/end silent (no click)"
        assert peak <= PEAK + 1e-3, f + ": clipping"
        assert np.max(np.abs(x[-int(SR * 0.005):])) < 0.02, f + ": tail not faded"
        print("  %-10s %5.2fs  peak %5.1f dBFS  loud-RMS %5.1f dB" % (f, len(x) / SR, 20 * math.log10(peak), db))
    spread = max(levels.values()) - min(levels.values())
    print("  loudness spread (after the intended OFFSET per sound) %.1f dB, total %.0f KB" % (spread, total / 1024))
    assert len(levels) == 13, "expected 13 sounds"
    assert spread <= 3.0, "sounds not level-matched"
    assert total < 2.5 * 1024 * 1024
    print("AUDIO OK")


if __name__ == "__main__":
    if "--check" not in sys.argv:
        for name, x in all_sounds().items():
            write(name, finish(x, name))
    check()
