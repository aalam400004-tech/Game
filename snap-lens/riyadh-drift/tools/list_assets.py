"""python tools/list_assets.py: writes the list of pictures and sounds into DriftKSA.ts"""
import os, re
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); f = H + "/Assets/Scripts/DriftKSA.ts"; s = open(f).read()
def block(folder, ext, kind):
    return "".join(f'  {n}: load(() => requireAsset("../{folder}/{n}.{ext}"), "{n}.{ext}") as {kind},\n' for n in sorted(x.rsplit(".", 1)[0] for x in os.listdir(f"{H}/Assets/{folder}") if x.endswith("." + ext)))
s = re.sub(r"(const TEX[^\n]*= \{\n).*?(\};)", lambda m: m[1] + block("Textures", "png", "Texture") + m[2], s, count=1, flags=re.S); s = re.sub(r"(const SND[^\n]*= \{\n).*?(\};)", lambda m: m[1] + block("Audio", "wav", "AudioTrackAsset") + m[2], s, count=1, flags=re.S); open(f, "w").write(s)
