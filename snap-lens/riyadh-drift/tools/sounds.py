"""python3 sounds.py outdir: our own sounds, mono 22050 Hz. engine and skid are loops without a click: play engine at pitch 0.7 (standing) to 1.9 (top speed)."""
import sys, os, wave, numpy as np
out = sys.argv[1]; R = 22050; G = np.random.default_rng(3); os.makedirs(out, exist_ok=True)
t = lambda s: np.arange(int(R * s)) / R
def save(n, x, peak=.8): x = x / np.abs(x).max() * peak; w = wave.open(f"{out}/{n}.wav", "wb"); w.setparams((1, 2, R, 0, "NONE", "")); w.writeframes((x * 32767).astype("<i2").tobytes()); w.close(); print(n, round(len(x) / R, 2), "s", "seam", round(float(abs(x[0] - x[-1])), 3))
def band(n, lo, hi, tilt=0): F = np.fft.rfft(G.normal(size=n)); f = np.fft.rfftfreq(n, 1 / R); F *= np.exp(-.5 * ((f - (lo + hi) / 2) / ((hi - lo) / 2)) ** 2) * np.maximum(f, 20) ** tilt; x = np.fft.irfft(F, n); return x / x.std() # made in the frequency domain, so it loops
# engine: four cylinders firing 50 times a second, whole cycles only, each firing a little different
x = t(2); e = np.zeros(len(x)); cyl = (1, .86, .95, .8); T = len(x) / 100
for i in range(100):
    s = int(i * T); m = np.arange(int(T * 3)); k = cyl[i % 4] * (1 + .05 * G.normal()); p = k * np.exp(-m / (T * .42)) * (np.sin(2 * np.pi * 92 * m / R) + .55 * np.sin(2 * np.pi * 205 * m / R + .6) + .28 * np.sin(2 * np.pi * 430 * m / R)); np.add.at(e, (s + m) % len(x), p * np.minimum(1, m / 9))
save("engine", np.tanh(e * .9) + .05 * band(len(x), 300, 1400) * (1 + .5 * np.sin(2 * np.pi * 50 * x)))
# tyres: a few close squeals that wander, over a hiss
x = t(2); q = np.zeros(len(x))
for f0, a in ((820, 1), (905, .7), (1240, .45), (1690, .3)): w = 2 * np.pi * x / 2; q += a * np.sin(2 * np.pi * f0 * x + 7 * np.sin(3 * w + f0) + 3 * np.sin(8 * w + a)) * (1 + .35 * np.sin(5 * w + f0))
save("skid", np.tanh(q * .8) * (1 + .15 * band(len(x), 5, 30)) + .42 * band(len(x), 1400, 4200), .7)
x = t(.55); save("brake", np.exp(-x * 5) * (np.sin(2 * np.pi * (980 * x - 330 * x * x)) + .5 * np.sin(2 * np.pi * (1420 * x - 420 * x * x)) + .5 * band(len(x), 1500, 4500)) * np.minimum(1, x * 80) * np.minimum(1, (.55 - x) * 20), .7)
x = t(.45); save("crash", np.exp(-x * 11) * (1.4 * np.sin(2 * np.pi * (95 * x - 60 * x * x)) + .8 * band(len(x), 200, 2200)) * np.minimum(1, x * 400), .8)
def bell(f, s, d): x = t(s); return np.exp(-x * d) * (np.sin(2 * np.pi * f * x) + .35 * np.sin(4 * np.pi * f * x) + .12 * np.sin(6.02 * np.pi * f * x)) * np.minimum(1, x * 500) * np.minimum(1, (s - x) * 60)
def tune(notes, s): y = np.zeros(int(R * s)); [y.__setitem__(slice(int(R * a), int(R * a) + len(b)), y[int(R * a):int(R * a) + len(b)] + b[:len(y) - int(R * a)]) for a, b in notes]; return y
save("point", bell(1318.5, .16, 22), .5); save("combo", tune([(0, bell(784, .2, 12)), (.07, bell(1046.5, .2, 12)), (.14, bell(1568, .34, 9))], .5), .65)
save("tap", bell(660, .09, 45), .5); save("end", tune([(0, bell(523.3, .5, 6)), (.14, bell(659.3, .5, 6)), (.28, bell(784, .5, 6)), (.42, bell(1046.5, .8, 4)), (.42, bell(784, .8, 4) * .6)], 1.25), .7)
save("record", tune([(0, bell(784, .3, 9)), (.1, bell(988, .3, 9)), (.2, bell(1175, .3, 9)), (.3, bell(1568, 1, 4)), (.3, bell(1175, 1, 4) * .6), (.42, bell(2093, .8, 6) * .4)], 1.35), .7)
# go: the engine revs up once
x = t(.9); f = 45 + 95 * np.minimum(1, x / .45) - 40 * np.maximum(0, x - .5) / .4; h = np.cumsum(f) / R * 2 * np.pi; save("go", np.tanh(1.3 * sum(a * np.sin(k * h + k) for k, a in ((1, 1), (2, .8), (3, .5), (4, .4), (6, .25), (8, .15)))) * np.minimum(1, x * 25) * np.minimum(1, (.9 - x) * 4) + .05 * band(len(x), 300, 1500) * np.minimum(1, (.9 - x) * 4), .75)
