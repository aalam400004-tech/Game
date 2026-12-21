#!/usr/bin/env python3
"""Synthesizes every "حزّر فزّر" sound (nothing from the internet).

usage: python3 tools/make_audio.py            -> writes Assets/Audio/*.wav
       python3 tools/make_audio.py --check    -> only checks the existing files

tap   : short soft click for buttons
right : two rising bell notes (correct answer)
wrong : low falling buzz (wrong answer / time up)
tick  : wood-block tick (last 3 seconds)
end   : small 4-note fanfare (result screen)

All files: 44.1 kHz, mono, 16-bit WAV, 3 ms fade-in, 30 ms fade-out to silence,
loudness matched (RMS of the loudest 100 ms window), peak under -1 dBFS.
"""
import os
import sys
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "Assets", "Audio")
TARGET_DB = -16.0
PEAK = 10 ** (-1.0 / 20)
rng = np.random.default_rng(11)


def t_axis(dur):
    return np.arange(int(SR * dur)) / SR


def bell(freq, dur, tau):
    t = t_axis(dur)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.01 * t) + 0.12 * np.sin(2 * np.pi * freq * 3.0 * t)
    return s * np.exp(-t / tau)


def place(parts, total):
    out = np.zeros(int(SR * total))
    for start, sig in parts:
        i = int(SR * start)
        n = min(len(sig), len(out) - i)
        out[i:i + n] += sig[:n]
    return out


def tap():
    t = t_axis(0.07)
    return np.sin(2 * np.pi * 1400 * t) * np.exp(-t / 0.012) + 0.2 * rng.standard_normal(len(t)) * np.exp(-t / 0.004)


def right():
    return place([(0.0, bell(880.0, 0.35, 0.12)), (0.11, bell(1318.5, 0.5, 0.18))], 0.62)


def wrong():
    t = t_axis(0.45)
    f = 220 - 90 * t / 0.45
    phase = 2 * np.pi * np.cumsum(f) / SR
    saw = 2 * ((phase / (2 * np.pi)) % 1.0) - 1
    sq = np.sign(np.sin(phase * 1.01))
    return (0.6 * saw + 0.4 * sq) * np.minimum(1, np.exp(-(t - 0.25) / 0.08)) * 0.8


def tick():
    t = t_axis(0.09)
    return (np.sin(2 * np.pi * 1900 * t) + 0.5 * np.sin(2 * np.pi * 950 * t)) * np.exp(-t / 0.015)


def end():
    notes = [(0.0, 523.25), (0.13, 659.25), (0.26, 783.99), (0.42, 1046.5)]
    return place([(s, bell(f, 0.8 if i == 3 else 0.3, 0.3 if i == 3 else 0.1)) for i, (s, f) in enumerate(notes)], 1.3)


SOUNDS = {"tap": tap, "right": right, "wrong": wrong, "tick": tick, "end": end}


def loud_db(x):
    w = int(SR * 0.1)
    if len(x) <= w:
        return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    c = np.cumsum(np.concatenate([[0], x ** 2]))
    return 20 * np.log10(np.sqrt(np.max(c[w:] - c[:-w]) / w) + 1e-12)


def finish(x):
    x = x - np.mean(x)
    fi, fo = int(SR * 0.003), int(SR * 0.03)
    x[:fi] *= np.linspace(0, 1, fi)
    x[-fo:] *= np.linspace(1, 0, fo)
    x *= 10 ** ((TARGET_DB - loud_db(x)) / 20)
    p = np.max(np.abs(x))
    if p > PEAK:
        x *= PEAK / p
    return x


def write(name, x):
    path = os.path.join(OUT, name + ".wav")
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    return path


def check():
    ok = True
    total = 0
    for name in SOUNDS:
        path = os.path.join(OUT, name + ".wav")
        with wave.open(path, "rb") as w:
            assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, name
            x = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32767
        total += os.path.getsize(path)
        peak = 20 * np.log10(np.max(np.abs(x)) + 1e-12)
        good = peak <= -0.9 and abs(x[-1]) < 1e-3 and abs(loud_db(x) - TARGET_DB) < 1.5
        ok &= good
        print(f"{name:6} {len(x) / SR:.2f}s peak {peak:5.1f} dB loud {loud_db(x):5.1f} dB {'ok' if good else 'BAD'}")
    print(f"audio total {total / 1024:.0f} KB")
    return ok


if __name__ == "__main__":
    if "--check" not in sys.argv:
        os.makedirs(OUT, exist_ok=True)
        for name, fn in SOUNDS.items():
            write(name, finish(fn()))
    sys.exit(0 if check() else 1)
