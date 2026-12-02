# 🍌 Banana Quest: Arcade Cabinet Edition
### CIS046-3 Software for Enterprise | Academic Year 2026/2027
**Author:** Lenin Maharjan  
**Student ID:** 2425736  
**Module:** CIS046-3 Software for Enterprise  
**Repository Standard:** First-Class (70%+) Enterprise Architecture (`v1.8.1`)  

---

## 📖 Project Overview

**Banana Quest** is a full-stack, 90s-arcade-themed web application developed for the university module *CIS046-3 Software for Enterprise*. It demonstrates enterprise-grade software engineering principles across all four curriculum themes:

1. **Theme 1: Modularity & Version Control** — Strict separation of concerns across a clean backend Model-View-Controller (MVC) architecture, decoupled frontend ES6 modules (`api`, `audio`, `eventBus`, `gameState`, `settings`, `ui`, `app`), automated CI-ready smoke testing, and Git Flow `--no-ff` milestone tagging.
2. **Theme 2: Event-Driven Architecture (`v1.3.0`)** — Isolated domain `EventTarget` Pub/Sub bus (`public/js/eventBus.js`) decoupled from global `window`, clean non-technical arcade toast notifications (`showToast`), procedural Web Audio synthesis, and opt-in `?debug=true` console telemetry.
3. **Theme 3: Interoperability & Fault-Tolerance (`v1.2.0`)** — Resilient proxy integration with Marc Conrad's Banana REST API (`2500ms` abort timeout), a producer-consumer pre-fetch queue, 12 locally cached PNG fallback puzzles (`public/assets/fallback/puzzle_0.png`–`puzzle_11.png`), and graceful system monospace CSS font fallbacks (`'Courier New', monospace`, `'Consolas'`).
4. **Theme 4: Virtual Identity & Security Hardening (`v1.1.0` & Lifecycle Hardening)** — Stateful session cookies (`connect.sid`) with fixation regeneration (`req.session.regenerate`), salted `bcrypt` password hashing, strict credential validation, Stored XSS elimination, security headers, and server-authoritative lives/timeout/score integrity.

---

## 🎨 1994 Hardware Cabinet UI/UX Overhaul (`v1.7.0`)

- **Tabletop Chassis, Recessed CRT & Pixel SVGs**: Physical charcoal arcade bezel (`.cabinet-chassis`) with corner screws and speaker vents housing a cobalt-navy recessed CRT screen (`#13182e`), zero blurry neon glows, sharp `0px` pixel geometry, custom `16×16` `crispEdges` SVG sprites (zero OS emojis), and Sanwa-style plunger buttons synced live to physical `0–9` keystrokes (`.is-pressed`).
- **One-Click Home Difficulty Selector & Scoped Top 5 Leaderboards (`v1.6.0`–`v1.7.0`)**: Tactile `60S RELAXED`, `45S ARCADE`, and `20S TURBO` buttons inside `#dashboard-section` stay synced with Settings and switch the folder-style Hall of Fame tabs (`#leaderboard-tabs`), backed by non-destructive SQLite schema migration (`difficulty` column).
- **Segmented LED Timer Bar & Zero-CLS Viewport**: Color-shifting segmented countdown drain bar (`#timer-bar-fill`) above a fixed `min-height: 280px` monitor frame (`220px` under compact height breakpoint, `DECODING STAGE...`).
- **Single-Screen Fit & Control Deck Legend**: `@media (max-height: 820px)` layout optimization for `1280×720` / `1440×900` screens plus engraved metal footer `KEYS [0-9] FIRE ANSWER · KEY [F] LINK / CACHE FAILOVER · KEY [ESC] CLOSE MENU`.
- **Graceful HTTP 401 Session Expiry & Reduced Motion**: Protected fetches emit `auth-expired` to return safely to Login with an arcade toast, while `@media (prefers-reduced-motion: reduce)` and `aria-live` / `aria-label` tags support assistive preferences.

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime** | Node.js (v20+ / v24) | High-performance asynchronous JavaScript server runtime |
| **Backend Framework** | Express.js (v4.19) | Scalable HTTP server, routing, and security header middleware pipeline |
| **Session & Auth** | `express-session` & `bcryptjs` | Hardened session ID management (`connect.sid`) & salted password hashing |
| **Database** | SQLite3 (`sqlite3`) | Persistent storage (`database.sqlite` in dev/prod; `:memory:` in tests) |
| **External Service** | Marc Conrad's Banana API | Remote procedural math puzzle generation with local PNG failover |
| **Frontend Core** | Native Vanilla JavaScript (ES6 Modules) | Zero-framework modular client (`api`, `audio`, `eventBus`, `gameState`, `settings`, `ui`, `app`) |
| **Event Bus** | `EventTarget` & `CustomEvent` | Dedicated domain Pub/Sub channel isolated from `window` with opt-in telemetry |
| **Audio Synthesizer** | Web Audio API | Low-latency 8-bit procedural sound synthesis (no audio files required) |
| **Styling & VFX** | Modern CSS3 (Grid/Flexbox/Tokens) | 90s arcade CRT scanlines, toast banners, responsive cabinet bezel, monospace fallbacks |
| **Testing** | Node.js Test Harness (`assert` / `fetch`) | In-memory automated smoke, interop & security tests (`npm test`) |

---

## 🔔 Theme 2 Event-Driven Architecture & Developer Telemetry (`v1.3.0`)

- **Isolated Domain Event Bus ([public/js/eventBus.js](public/js/eventBus.js))**:
  - Exports a dedicated `eventBus = new EventTarget()`, `emitEvent(eventName, detail)`, and `onEvent(eventName, handler)` (which returns an unsubscribe function).
  - Isolates application events (`timer-tick`, `timer-expired`, `auth-success`, `auth-logout`, `puzzle-loaded`, `guess-evaluated`, `game-start`, `game-over`, `score-saved`, `streak-updated`) away from `window`, while genuine hardware/DOM bindings (`keydown`) remain on `window`.
- **Clean Player Experience + User Toasts**:
  - Players never see raw internal logs or developer terminals in the UI.
  - Lightweight, XSS-safe arcade toast banners (`ui.showToast()`) inform players cleanly during transitions:
    - Offline failover / toggle: `OFFLINE CACHE ENGAGED — PLAYING LOCAL BACKUP` (`warning`)
    - Live recovery / toggle: `CONNECTED TO LIVE BANANA API` (`info`)
    - Network/session guess failure: `CONNECTION INTERRUPTED — PLEASE RETRY` (`error`)
- **Opt-In `?debug=true` Developer Telemetry**:
  - Append `?debug=true` to the URL (e.g., `http://localhost:3000/?debug=true`) **or** run `localStorage.setItem('banana_quest_debug', 'true')` in browser DevTools to stream structured `[EventBus]` payloads with ISO timestamps into `console.debug()`.

---

## 📁 Repository Directory Structure

```text
bananaAPI_Quest/
├── .github/
│   └── pull_request_template.md       # Enterprise PR code review checklist
├── public/                            # Static frontend client assets
│   ├── assets/
│   │   └── fallback/
│   │       └── puzzle_0.png .. puzzle_11.png  # 12 localized offline fallback PNG puzzles (0–9)
│   ├── css/
│   │   └── style.css                  # 90s arcade CRT system, toast UI & monospace fallbacks
│   ├── js/
│   │   ├── api.js                     # REST API client layer (auth, game start, puzzle, scores)
│   │   ├── app.js                     # Modular client orchestrator (~435 lines)
│   │   ├── audio.js                   # Procedural Web Audio API 8-bit sound synthesizer
│   │   ├── eventBus.js                # Isolated EventTarget Pub/Sub bus & ?debug=true telemetry
│   │   ├── gameState.js               # Client HUD run-state helpers & countdown timers
│   │   ├── settings.js                # Hardware DIP switch settings persistence (localStorage)
│   │   └── ui.js                      # Safe DOM builders, toast notifications & CRT effects
│   └── index.html                     # Semantic HTML5 retro arcade cabinet UI
├── src/                               # Backend server source code (MVC encapsulation)
│   ├── config/
│   │   └── fallbackPuzzles.js         # Local /assets/fallback/puzzle_0..11.png cache manifest
│   ├── controllers/
│   │   ├── authController.js          # Virtual Identity (validation, bcrypt, session fixation defense)
│   │   └── bananaController.js        # Server-authoritative game state, replay defense & leaderboard
│   ├── middleware/
│   │   └── authMiddleware.js          # Authentication security gate (guards routes with HTTP 401)
│   ├── models/
│   │   └── db.js                      # SQLite schema & :memory: isolation when NODE_ENV=test
│   ├── routes/
│   │   ├── authRoutes.js              # REST endpoints for authentication (/api/register, /api/login)
│   │   └── bananaRoutes.js            # Protected gameplay endpoints (/api/game/start, /api/puzzle, etc.)
│   ├── services/
│   │   └── puzzleService.js           # Pre-fetch buffer queue, API proxy, and fallback failover
│   └── server.js                      # Express bootstrap, hardened session config & security headers
├── tests/
│   └── smoke.test.js                  # Reproducible in-memory smoke & security test suite (npm test)
├── .env.example                       # Template environment configuration (PORT, SESSION_SECRET)
├── .gitignore                         # Hardened git ignore (excludes node_modules, sqlite, .env, *.zip)
├── package.json                       # Project manifest and scripts
├── package-lock.json                  # Deterministic dependency tree
└── README.md                          # Enterprise documentation & compliance declaration
```

---

## 🚀 Setup & Execution Guide

### Prerequisites
- **Node.js**: Version 18.0.0 or higher (Tested on Node.js v24.11.0)
- **npm**: Version 9.0.0 or higher

### Installation & Environment Setup
```bash
git clone https://github.com/lenin-maharjan/bananaAPI_Quest.git
cd bananaAPI_Quest
npm install
cp .env.example .env
```
Edit `.env` and set a strong random `SESSION_SECRET` before running in production.

### Running the Application
```bash
npm start
```
Navigate to `http://localhost:3000` (or `http://localhost:3000/?debug=true` for EventBus console telemetry).

### Running Automated Smoke & Security Tests
```bash
npm test
```
The test runner configures `NODE_ENV=test` for `:memory:` SQLite isolation (leaving `database.sqlite` untouched), binds Express to an ephemeral port (`port 0`), verifies ES6 modules (including `/js/eventBus.js`), security headers, credential/XSS policies, session cookie flags and session rotation, local `/assets/fallback/` offline asset serving, replay defense, score anti-spoofing, and session teardown, then exits with code `0`.

---

## 🔀 Version Control Strategy & Semantic Release History

All features and audits follow Git Flow branching, Conventional Commits, and non-fast-forward merges (`git merge --no-ff`) preserved on `main`:

| Tag | Milestone Summary |
| :--- | :--- |
| `v0.1.0` | Initial working Banana Quest prototype and Express server |
| `v0.5.0` | MVC backend encapsulation and SQLite/bcrypt Virtual Identity |
| `v0.8.0` | Full-stack ES6 modules, service layer, and producer-consumer pre-fetch queue |
| `v1.0.0` | Frontend state modularization (`settings.js`, `gameState.js`), smoke tests, PR template & docs |
| `v1.1.0` | Theme 4 Virtual Identity hardening (XSS fix, session rotation, anti-spoofing, replay block, `:memory:` DB) |
| `v1.2.0` | Theme 3 true offline interoperability (12 localized PNG fallback puzzles, CSS monospace fallbacks) |
| `v1.3.0` | Theme 2 isolated `EventTarget` Pub/Sub bus (`eventBus.js`), opt-in `?debug=true` telemetry, arcade toast UX & release packaging |
| `v1.4.0` | UI polish: visual timer drain bar, anti-CLS puzzle frame, HTTP `401` expiry recovery & ARIA / reduced-motion accessibility |
| `v1.6.0` | Home difficulty pills (`7340dcf`), lifecycle security/failover fixes (`0e44f0d`) & separate Easy/Normal/Hard SQLite leaderboards |
| `v1.7.0` | Creative-developer 1994 hardware tabletop arcade cabinet & recessed CRT UI overhaul, 16x16 pixel-art SVGs, Sanwa keycap press sync & `Escape` modal UX |
| `v1.8.0` | Precision `8px` hardware framing, CRT glass curvature vignette, live hardware telemetry bezel strip (`#tech-telemetry-bar` with RTT, buffer & SID status), stage counter (`#puzzle-round-badge`), live hit/miss banner countdowns & keycap visual feedback |
| `v1.8.1` | Final pre-recording polish: visibility guard on stale `puzzle-loaded` events, image `onload`/`onerror` timer gating, native `--env-file-if-exists=.env` start script, synced docs metrics & clean BREO tree |

---

## ⚖️ Academic Integrity & AI Assistance Disclosure

In accordance with university regulations for module **CIS046-3 Software for Enterprise AY 26/27**, this project maintains transparent attribution of human authorship, external dependencies, and generative AI assistance:

| File / Component | Primary Author | AI Assistance Disclosure (Gemini / Google Antigravity IDE) | External Documentation & References |
| :--- | :--- | :--- | :--- |
| `src/server.js` | Lenin Maharjan | Middleware pipeline, session security config & headers verified by author. | [Express.js](https://expressjs.com/), [express-session](https://github.com/expressjs/session) |
| `src/models/db.js` | Lenin Maharjan | SQLite table schemas, parameterized queries & `:memory:` isolation verified by author. | [SQLite3 Node.js](https://github.com/TryGhost/node-sqlite3) |
| `src/controllers/authController.js` | Lenin Maharjan | Bcrypt hashing, strict credential validation & session regeneration verified by author. | [bcryptjs](https://github.com/dcodeIO/bcrypt.js), [express-session](https://expressjs.com/en/resources/middleware/session.html) |
| `src/controllers/bananaController.js` | Lenin Maharjan | Server-side scoring, replay protection & anti-spoofing logic verified by author. | [Express API](https://expressjs.com/en/4x/api.html) |
| `src/middleware/authMiddleware.js` | Lenin Maharjan | Architecture by author; drafted session guard returning HTTP 401. | [Express Middleware](https://expressjs.com/en/guide/using-middleware.html) |
| `src/services/puzzleService.js` | Lenin Maharjan | Designed producer-consumer queue; drafted abort timeouts with AI. | [Marc Conrad API](https://marcconrad.com/uob/banana/doc.php), [AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) |
| `src/config/fallbackPuzzles.js` | Lenin Maharjan | Curated 12-puzzle local manifest reviewed and verified by author. | [Marc Conrad Banana Dataset](https://marcconrad.com/uob/banana/doc.php) |
| `src/routes/*.js` | Lenin Maharjan | Route mapping and `requireAuth` middleware protection verified by author. | [Express Routing](https://expressjs.com/en/guide/routing.html) |
| `public/assets/fallback/*` | Marc Conrad (Puzzle Art) | Downloaded & localized from Marc Conrad's Banana dataset for offline failover. | [Marc Conrad Banana Dataset](https://marcconrad.com/uob/banana/doc.php) |
| `public/js/eventBus.js` | Lenin Maharjan | Designed isolated `EventTarget` Pub/Sub & `?debug=true` telemetry; drafted with AI. | [MDN EventTarget](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget) |
| `public/js/app.js` | Lenin Maharjan | Designed Pub/Sub orchestrator (~435 lines) synced with server state & toasts; refactored with AI. | [DOM CustomEvent](https://developer.mozilla.org/en-US/docs/Web/API/CustomEvent) |
| `public/js/gameState.js` | Lenin Maharjan | Designed scoring multipliers & timers; implementation drafted with AI. | [Window Timers](https://developer.mozilla.org/en-US/docs/Web/API/setInterval) |
| `public/js/settings.js` | Lenin Maharjan | Designed DIP switch persistence; localStorage wrapper and zero-volume fix drafted with AI. | [Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) |
| `public/js/audio.js` | Lenin Maharjan | Designed 8-bit sound envelopes; synthesizer drafted and volume handling refined with AI. | [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API) |
| `public/js/ui.js` | Lenin Maharjan | Safe DOM element creation (`textContent`, `replaceChildren`), toasts & CRT effects verified by author. | [DOM API](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model) |
| `public/js/api.js` | Lenin Maharjan | Asynchronous REST client methods drafted and verified by author. | [Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API) |
| `public/css/style.css` | Lenin Maharjan | CRT scanlines, toast styles, monospace offline fallbacks & cabinet layout designed by author. | [Google Fonts Press Start 2P & VT323](https://fonts.google.com/) |
| `public/index.html` | Lenin Maharjan | Semantic HTML5 structure and responsive hierarchy designed by author. | [HTML5 Living Standard](https://developer.mozilla.org/en-US/docs/Web/HTML) |
| `tests/smoke.test.js` | Lenin Maharjan | Test plan and security/interop assertion matrix designed by author; drafted with AI. | [Node.js Assert](https://nodejs.org/api/assert.html) |
| `.env.example` | Lenin Maharjan | Environment variable configuration template for `PORT` and `SESSION_SECRET`. | [Twelve-Factor Config](https://12factor.net/config) |

---

## 📜 License & Acknowledgements
- **Author**: Lenin Maharjan (Student ID: 2425736)
- **Module**: CIS046-3 Software for Enterprise, University of Bedfordshire AY 2026/2027
- **Banana Puzzle Web Service**: Created and maintained by **Marc Conrad** (`https://marcconrad.com/uob/banana/`).
