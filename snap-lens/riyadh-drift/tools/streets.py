"""python streets.py segments.json data/streets.json: keeps only what the map needs, in metres from Kingdom Tower (x east, y north)
Source: Overture Maps 2026-12-16 (roads from OpenStreetMap contributors, ODbL)"""
import sys, json, math
LON, LAT = 46.67441, 24.71133; KX = 111320 * math.cos(math.radians(LAT)); KY = 110800
def xy(p): return [round((p[0] - LON) * KX), round((p[1] - LAT) * KY)]
W = {"motorway": 3, "trunk": 3, "primary": 2, "secondary": 1}
if __name__ == "__main__":
    S = [s for s in json.load(open(sys.argv[1])) if s["subtype"] == "road"]
    json.dump([dict(n=s["name"] or "", w=W[s["class"]], p=[xy(p) for p in s["geometry"]]) for s in S], open(sys.argv[2], "w"), ensure_ascii=False, separators=(",", ":"))
