# Drift KSA (درفت السعودية)
Five Saudi cars drift on a true, smaller map of Riyadh. Opens in Arabic; the button at the top left turns it to English. All words: `assets/texts.json`. No car names and no logos.

**Screens** (1080x1920): `preview/screens.png`; exact places in `tools/hud.cjs`. Start and result stay between y 230 and 1440. In play Snapchat's own buttons are gone, so the pedals sit at y 1540 to 1850; the top left corner stays free for Snapchat's X.

**Map**: `data/streets.json` in metres from the Kingdom Tower (x east, y north). Distances x0.2; road widths, lots and cars keep their true size. Towers: Kingdom and Faisaliah x0.45, KAFD x0.27. Four drift lots of 140x140 m with a yellow and black edge: KAFD (-860, 1180), Kingdom (-164, 36), King Fahd x King Abdullah, Takhassusi x Tahlia.

**Look (v2, approved 2027-01-01)**: pictures in the project folder `riyadh-drift/play-v2-*.jpg`, built by `tools/play.py`, whose numbers are the design. Start on an open straight King Fahd Road, 90 m before a crossing, never in a round lot. No live lights and no shadows on the phone: light is painted into every picture. Street from the middle: double yellow line, 17 m asphalt (4 lanes), 2.5 m pavement with palms and lamps, 7.5 m parking, 2.5 m pavement, shops. Cracks and old tyre marks lie on the asphalt; both rear wheels print black marks (`skid`, 0.27 m wide) while drifting, and smoke goes to the side so the marks stay in sight. Camera 7.3 m behind, 3.3 m up, 19 degrees down, 55 degrees wide. Car on screen = body x (paint where mask is white) + gloss.

**Play**: 90 seconds. A drift starts at 15 degrees and 25 km/h. Points per second = angle x speed / 40, double from 40 degrees; a full 360 while drifting +100. Combo +1 every 2 s of drift, up to x5, lost after 1.2 s without drift or by a crash, which costs nothing else. Top speed 120. The car never flips and nobody is hurt. The best score is kept. The car moves within two seconds of the start button.

**Assets** (`assets/`), all made by `tools/`:
| What | Where | Tool |
|---|---|---|
| five cars: body, wheel, paint mask, hubs, menu picture | `camry elantra accord shas cruiser` | `export_cars.py` |
| v2 street, shops and offices by day and night, towers, palm, skies, smoke, marks | `street` | `ground.py art.py night.py pack.py` |
| v2 cars (8000 triangles) | `cars2` | `game_cars.py shine.py pack.py` |
| v2 parked and street cars (326 triangles each, one picture) | `parked` | `parked.py` |
| v1: towers, palm, lamp, houses, day and night picture, tile places | `city` | `export_city.py` |
| buttons, radar map and its scale, start screen parts | `ui` | `pictures.cjs` |
| skies (wrap once round, lower edge = horizon), road, lot, sand, edge, smoke, tyre mark, icon | `sky ground smoke.png skid.png icon.png` | `pictures.cjs` |
| sounds, mono; `engine` and `skid` loop, engine pitch 0.7 to 1.9 | `sounds` | `sounds.py` |

The car photos are the owner's own design. Streets: © OpenStreetMap contributors, Overture Maps Foundation (ODbL); this line must be shown in the lens or its description.
