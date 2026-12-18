# Graph Report - Game  (2026-12-18)

## Corpus Check
- 50 files · ~57,422 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .rules 2)

## Summary
- 667 nodes · 1113 edges · 36 communities (29 shown, 7 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 83 edges (avg confidence: 0.85)
- Token cost: 242,741 input · 0 output

## Community Hubs (Navigation)
- Hub Shell and Duel UI
- Cloud Sync and Progress
- Penalty Kick Game
- Hub Features (Docs)
- Firestore Rules Tests
- Core Wallets and Audio
- Game Contract and Duels (Docs)
- Promo Audio and Build
- Admin Panel
- Promo Video Scenes
- Bottle Flip Game
- Computer Opponent Bot
- Puck Game
- Penalty E2E Tests
- Basketball Game
- Cans Game
- Paper Toss Game
- People E2E Tests
- Share Image (og.png)
- Firebase E2E Test
- Brand Asset Renderer
- App Icons
- Promo Capture Script
- Online People and Gifts
- Old Rules Test
- Physics Test Harness
- Promo Video Renderer
- Graphify Setup Docs
- Cans Calibration
- Firebase Config
- Site Config
- Admin Toast
- Panel Dialog

## God Nodes (most connected - your core abstractions)
1. `renderPanel()` - 22 edges
2. `playerDetails()` - 16 edges
3. `evaluate()` - 16 edges
4. `render()` - 15 edges
5. `paneCodes()` - 15 edges
6. `el()` - 14 edges
7. `leaveDuel()` - 13 edges
8. `btn()` - 12 edges
9. `paneNews()` - 10 edges
10. `viewMenu()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `logo() animated logo` --semantically_similar_to--> `Text logo (.logo ألعاب عالم ٤٠٤)`  [INFERRED] [semantically similar]
  tools/promo/video.html → src/body.html
- `Game grid (#grid)` --implements--> `Game Hub (ساحة الألعاب)`  [INFERRED]
  src/body.html → HANDOFF.md
- `Stage canvas (#c)` --references--> `Game contract (GAMES.push interface)`  [INFERRED]
  src/body.html → HANDOFF.md
- `Duel HUD (#duelhud)` --implements--> `Duel rules (ROUNDS=5, D.phase, turns)`  [INFERRED]
  src/body.html → HANDOFF.md
- `sceneDuel()` --conceptually_related_to--> `Duel rules (ROUNDS=5, D.phase, turns)`  [INFERRED]
  tools/promo/video.html → HANDOFF.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Phase 2 cloud/admin stack** — handoff_admin_panel, handoff_firebase, handoff_firestore_wallets, handoff_firestore_rules_security, handoff_cloud_module [EXTRACTED 1.00]
- **Hub games implementing the game contract** — handoff_bottle_flip_game, handoff_basketball_game, handoff_paper_toss_game, handoff_puck_game, handoff_cans_game, handoff_penalty_game, handoff_game_contract [INFERRED 0.95]
- **Promo video scene flow** — tools_promo_video_render, tools_promo_video_scene_room, tools_promo_video_scene_phone, tools_promo_video_scene_clip, tools_promo_video_scene_duel, tools_promo_video_scene_end, tools_promo_video_timeline [EXTRACTED 1.00]
- **Share card composition: logo + tagline + CTA** — brand_og_logo, brand_og_tagline, brand_og_cta [INFERRED 0.85]
- **Games 404 App Icon Set (32/180/512)** — brand_favicon_32, brand_icon_180, brand_icon_512 [INFERRED 0.95]

## Communities (36 total, 7 thin omitted)

### Community 0 - "Hub Shell and Duel UI"
Cohesion: 0.06
Nodes (84): arm(), botLevels(), btn(), canThrow(), chat, chatAdd(), chatBox, chatBtn (+76 more)

### Community 1 - "Cloud Sync and Progress"
Cohesion: 0.07
Nodes (29): closeCloud(), Cloud, CLOUD_VIEWS, cloudPanel(), fmtDate(), GAME_IDS, gamePicker(), NEW_IDS (+21 more)

### Community 2 - "Penalty Kick Game"
Cohesion: 0.09
Nodes (25): ballAt(), cellQuad(), curveOf(), draw(), drawBall(), drawFrame(), drawKeeper(), drawNet() (+17 more)

### Community 3 - "Hub Features (Docs)"
Cohesion: 0.06
Nodes (33): Achievements (19 ACH), Admin panel (admin.html, phase 2), Brand identity «ألعاب عالم ٤٠٤», build.py bundler, Cloud.flush overflow carry, 30-cloud.js cloud module, Daily reward 7-day cycle, Firebase (Anonymous Auth + Firestore) (+25 more)

### Community 4 - "Firestore Rules Tests"
Cohesion: 0.08
Nodes (22): esbuild, firebase, firebase-tools, dependencies, esbuild@^0.28.2, firebase@^13.5.1, devDependencies, firebase-tools@^14.27.0 (+14 more)

### Community 5 - "Core Wallets and Audio"
Cohesion: 0.08
Nodes (20): audio(), C, ctx, cv, FX, GAMES, host, loadWallets() (+12 more)

### Community 6 - "Game Contract and Duels (Docs)"
Cohesion: 0.09
Nodes (28): Basketball game (كرة السلة), Computer opponent (25-bot.js), Bottle Flip game (تقليب القارورة), Can Knockdown game (إسقاط العلب), Duel rules (ROUNDS=5, D.phase, turns), Game Hub (ساحة الألعاب), GitHub Pages deployment (aalam400004-tech/Game), host API (hintOff/skin/streak/side...) (+20 more)

### Community 7 - "Promo Audio and Build"
Cohesion: 0.13
Nodes (17): bandnoise(), boom(), cheer(), chime(), clap(), ding(), env(), glitch_sfx() (+9 more)

### Community 8 - "Admin Panel"
Cohesion: 0.25
Nodes (28): act(), boot(), btn(), busy(), clean(), col(), el(), field() (+20 more)

### Community 9 - "Promo Video Scenes"
Cohesion: 0.16
Nodes (25): ElevenLabs narrator voice (Liam, eleven_v3), Promo video pipeline (30s short 1080x1920), caption() pop-in caption, chip() label chip, confetti(), flash(), gameWorld() background, glitch() effect (+17 more)

### Community 10 - "Bottle Flip Game"
Cohesion: 0.13
Nodes (17): classify(), clipArea(), draw(), drawBottle(), makeBody(), pickMat(), polyArea(), preview() (+9 more)

### Community 11 - "Computer Opponent Bot"
Cohesion: 0.14
Nodes (21): frame(), BOT, BOT_BOX, BOT_LV, botAimNow(), botBegin(), botDrag(), botEnd() (+13 more)

### Community 12 - "Puck Game"
Cohesion: 0.09
Nodes (5): draw(), drawBoard(), drawPuck(), skinThumb(), thumb()

### Community 13 - "Penalty E2E Tests"
Cohesion: 0.12
Nodes (19): AIM, chains, { chromium }, deliver(), dir, FAKE, fs, H() (+11 more)

### Community 14 - "Basketball Game"
Cohesion: 0.12
Nodes (7): draw(), drawBall(), drawHoop(), hexMix(), pebbleTex(), skinThumb(), thumb()

### Community 15 - "Cans Game"
Cohesion: 0.12
Nodes (6): draw(), drawBall(), drawCan(), drawShelf(), skinThumb(), thumb()

### Community 16 - "Paper Toss Game"
Cohesion: 0.12
Nodes (7): draw(), drawBin(), drawPaper(), segHit(), skinThumb(), stepBall(), thumb()

### Community 17 - "People E2E Tests"
Cohesion: 0.15
Nodes (10): chains, { chromium }, deliver(), dir, fs, http, path, player() (+2 more)

### Community 18 - "Share Image (og.png)"
Cohesion: 0.23
Nodes (13): Open Graph Share Image (og.png), Game: Basketball (كرة السلة) - clean swish shot, Game: Bottle Flip (تقليب القارورة) - drag and let it land, CTA button: Play now for free (العب الحين مجاناً), Drag-and-release (flick) game mechanic, Game preview grid (4 tilted cards), Logo: Alam 404 Games (ألعاب عالم ٤٠٤), Solo or online multiplayer play (+5 more)

### Community 19 - "Firebase E2E Test"
Cohesion: 0.20
Nodes (6): { chromium }, dir, fs, http, path, srv

### Community 20 - "Brand Asset Renderer"
Cohesion: 0.20
Nodes (6): C, { chromium }, fs, out, path, root

### Community 21 - "App Icons"
Cohesion: 0.31
Nodes (9): Favicon 32px (404 Card Mark), Simplified 404 Card Mark, Apple Touch Icon 180px (Games 404 Logo), Games 404 Logo Mark, Large App Icon 512px (Games 404 Logo), Brand Palette: Navy, Coral Red, Yellow, Cyan, 'Games' Label Tag (ألعاب), Glitch-Effect Arabic 404 Numerals (+1 more)

### Community 22 - "Promo Capture Script"
Cohesion: 0.22
Nodes (6): { chromium }, fs, OUT, path, PLAN, root

### Community 23 - "Online People and Gifts"
Cohesion: 0.36
Nodes (7): closePeople(), giftView(), openPeople(), People, renderPeople(), saveNick(), STATUS()

### Community 24 - "Old Rules Test"
Cohesion: 0.22
Nodes (6): { chromium }, dir, fs, http, path, srv

### Community 25 - "Physics Test Harness"
Cohesion: 0.44
Nodes (7): classify(), makeBody(), PH, stepBody(), wrapAngle(), env, run()

### Community 26 - "Promo Video Renderer"
Cohesion: 0.25
Nodes (6): { chromium }, fs, path, root, TL, work

### Community 27 - "Graphify Setup Docs"
Cohesion: 0.40
Nodes (3): graphify skill (/graphify trigger), graphify knowledge graph (graphify-out/), graphify update . after code changes

### Community 28 - "Cans Calibration"
Cohesion: 0.60
Nodes (3): fallen(), shot(), world()

## Knowledge Gaps
- **38 isolated node(s):** `graphify skill (/graphify trigger)`, `graphify update . after code changes`, `GitHub Pages deployment (aalam400004-tech/Game)`, `View logical world coordinates (View.LW/LH/scale)`, `Random matchmaking filtered by gm` (+33 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 287 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `frame()` connect `Computer Opponent Bot` to `Hub Shell and Duel UI`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `renderPanel()` (e.g. with `viewFinal()` and `viewLobby()`) actually correct?**
  _`renderPanel()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `graphify skill (/graphify trigger)`, `graphify update . after code changes`, `GitHub Pages deployment (aalam400004-tech/Game)` to the rest of the system?**
  _38 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Hub Shell and Duel UI` be split into smaller, more focused modules?**
  _Cohesion score 0.0636193531141406 - nodes in this community are weakly interconnected._
- **Why does `wal()` connect `Core Wallets and Audio` to `Computer Opponent Bot`?**
  _High betweenness centrality (0.015) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `render()` (e.g. with `paneNews()` and `paneCodes()`) actually correct?**
  _`render()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Should `Cloud Sync and Progress` be split into smaller, more focused modules?**
  _Cohesion score 0.07435897435897436 - nodes in this community are weakly interconnected._