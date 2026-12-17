# Generates one voice clip per scene via ElevenLabs (with character timestamps)
import json, base64, sys, os, urllib.request
BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
VOICES = {"narrator": "nPczCjzI2devNBz1zQrb", "caller": "pNInz6obpgDQGcFmaJgB"}
only = set(sys.argv[2:])
scenes = json.load(open(os.path.join(BASE, "scenes.json")))
total = 0
for s in scenes:
    if not s.get("voice") or (only and s["id"] not in only):
        continue
    text = " ".join(l["t"] for l in s["lines"])
    total += len(text)
    body = json.dumps({"text": text, "model_id": "eleven_v3", "language_code": "ar",
                       "voice_settings": {"stability": 0.5, "similarity_boost": 0.8}}).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[s['voice']]}/with-timestamps?output_format=mp3_44100_128",
        data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req))
    open(f"{OUT}/{s['id']}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump({"text": text, "alignment": d["alignment"]}, open(f"{OUT}/{s['id']}.json", "w"), ensure_ascii=False)
    print(s["id"], len(text), "chars ok")
print("total chars", total)
