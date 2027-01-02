"""python finish.py dir kind [quality] : the baked light -> cockpit_<kind>.jpg, 1024, tone and size"""
import sys, os, numpy as np; from PIL import Image
D, K = sys.argv[1:3]; q = int(sys.argv[3]) if len(sys.argv) > 3 else 88; a = np.load(D + "/bake.npy").astype("f4"); n = a.shape[0] // 1024
a = np.nan_to_num(a); a = a.reshape(1024, n, 1024, n, 3).mean((1, 3)) if n > 1 else a; a = a * float(os.environ.get("GAIN", 1)); a = a * (1 + a / 9) / (1 + a); a = np.where(a <= .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055); i = Image.fromarray((np.clip(a, 0, 1) * 255).round().astype("u1"))
while True:
    f = f"{D}/cockpit_{K}.jpg"; i.save(f, quality=q, optimize=True, progressive=False); s = os.path.getsize(f)
    if s < 128000 or q < 40: break
    q -= 2
print(f, s, "quality", q)
