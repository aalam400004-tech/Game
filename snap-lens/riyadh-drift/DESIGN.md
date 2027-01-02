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

## Online free roam: reactions, horn, names

![online](preview/online.jpg)

Places on 1080x1920 `[left, top, width, height]`. Without full screen everything to press goes up by `LIFT` (420) like the pedals, the top plates down by `DROP` (134).

| Piece | Place | Picture |
|---|---|---|
| fire, laugh, clap | `[40,1500,112,112]` `[172,1500,112,112]` `[304,1500,112,112]` | `react_pad` (pressed: `react_pad_on`), icon `react_*` in the middle at 68% |
| horn | `[684,1504,122,122]` | the same with `react_horn` |
| players online | `[790,106,250,64]` | `chip`, size 34: المتصلين N / N online |
| change car | `[790,186,250,64]` | `chip`, size 34: غيّر السيارة / Change car |

**Name.** White words on the dark plate `chip` (a thin outline alone is lost on white cars, smoke and sky); your own: gold words `#FFB52E` on `tag_mine`. Plate 56 high, words 36, width of the words + 52. Scale `k = clamp(12 / metres, .76, 1)`. 8 px above the roof (1.75 m; Land Cruiser and Shas 2.2 m). Cut after 12 letters with "…". If Snapchat gives no name: لاعب 3 / Player 3.

**Reaction.** `react_bubble` 124k wide (128:148) on top of the name, the icon at 74% of its width. In: 0 to 1.15 to 1 in 0.25 s; stays; out by fading in 0.3 s; 2.5 s in all. A new one replaces the old one. The horn shows `react_horn` for 1 s.

**Crowd at the shared start.** Your own name first, then from near to far: when a name would touch one already placed (or the map, speed and top right plates) it goes up until it is free, at most 230 px, then without its bubble, then it is hidden. Draw far ones first. At most 8 names, none beyond 70 m. Cars start with no hits for 3 s.

**Limits.** One reaction each 1.5 s, one horn each 2 s; the button stands at 40% until then. Horn volume: `clamp(1 - metres / 60, 0, 1)`, your own 0.8; at most 2 horns at once.

Made by `tools/online.cjs` and `tools/online.py`.

## Online: the view from inside

![inside](preview/inside.jpg)

`tools/cockpit/build.py sedan|truck outdir` (shapes, baked light), `finish.py` (1024 jpg under 128 KB), `look.py` (pictures from the eye). Zero is the driver's eye; x forward, y left, z up (y up in the file). One material, the light is in the picture; faces look at the driver only.

| File | Pieces | Triangles |
|---|---|---|
| `cockpit_sedan` | `front` `rear` `wheel` | 5864 |
| `cockpit_truck`, Land Cruiser | `front` `rear_jeep` `wheel` | 5970 |
| `cockpit_truck`, Shas | `front` `rear_pickup` `wheel` | 5952 |

`wheel` stands at its own middle and turns about its local x. Looking 7 degrees down shows the wheel and the bonnet; near plane .06.

| Car | Eye from the middle of the car on the ground: forward, left, up | Bonnet: triangles of the car with all x above |
|---|---|---|
| Elantra | -.25 .37 1.13 | 1.20 |
| Accord | -.20 .37 1.20 | 1.20 |
| Camry | -.18 .37 1.20 | 1.20 |
| Shas | -.05 .39 1.45 | 1.32 |
| Land Cruiser | -.15 .39 1.62 | 1.14 |

Button: `[790,266,250,64]`, `chip`, size 34: من داخل / من برا, Inside / Outside.
