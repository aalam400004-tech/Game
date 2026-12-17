# Builds timeline.json: absolute start/end of every scene and subtitle line,
# using the per-character timestamps returned by ElevenLabs.
import json, os, sys, subprocess
import numpy as np

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = sys.argv[1]
FPS = 30
# (pre, post) silence padding around each voiced scene, seconds
PAD = {"s1": (0.7, 0.3), "s2": (0.3, 0.3), "s3": (0.3, 0.4), "s4": (0.2, 0.3),
       "s5": (0.2, 1.5), "s6": (0.3, 0.4), "s7": (0.2, 0.4), "s8": (0.2, 0.4),
       "s9": (0.3, 0.5), "s10": (0.2, 0.7), "s11": (0.4, 1.6), "s12": (0.3, 3.0)}

def duration(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "csv=p=0", p]).decode())

def envelope(p, dur):
    """RMS loudness per video frame (0..1), used to animate the call waveform."""
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"])
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop = 16000 // FPS
    n = int(dur * FPS) + 1
    env = [float(np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2))) if i * hop < len(x) else 0 for i in range(n)]
    m = max(env) or 1
    return [round(e / m, 3) for e in env]

scenes = json.load(open(os.path.join(BASE, "scenes.json")))
t = 0.0
out = []
for s in scenes:
    if not s.get("voice"):
        out.append({"id": s["id"], "start": round(t, 3), "end": round(t + s["dur"], 3), "lines": []})
        t += s["dur"]
        continue
    al = json.load(open(f"{AUDIO}/{s['id']}.json"))["alignment"]
    starts, ends = al["character_start_times_seconds"], al["character_end_times_seconds"]
    adur = duration(f"{AUDIO}/{s['id']}.mp3")
    pre, post = PAD[s["id"]]
    vstart = t + pre
    lines, off = [], 0
    for l in s["lines"]:
        a, b = off, off + len(l["t"]) - 1
        lines.append({"text": l.get("show", l["t"]), "hl": l.get("hl", []),
                      "start": round(vstart + starts[a], 3), "end": round(vstart + ends[b], 3)})
        off += len(l["t"]) + 1
    end = vstart + adur + post
    sc = {"id": s["id"], "start": round(t, 3), "end": round(end, 3), "voice": s["voice"],
          "voiceStart": round(vstart, 3), "lines": lines}
    if s["voice"] == "caller":
        sc["env"] = envelope(f"{AUDIO}/{s['id']}.mp3", adur)
    out.append(sc)
    t = end
json.dump({"fps": FPS, "duration": round(t, 3), "scenes": out}, open(os.path.join(BASE, "timeline.json"), "w"),
          ensure_ascii=False, indent=1)
print("total", round(t, 2), "s")
for s in out:
    print(s["id"], s["start"], s["end"], [(l["start"], l["text"]) for l in s["lines"]][:1])
