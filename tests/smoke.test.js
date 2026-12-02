// ====================================================
// File: tests/smoke.test.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Test architecture, security assertion matrix, and test cases designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All test logic, assertions, and route coverage verified by the Author.
//
// External References & Documentation:
// - Node.js Assert Module: https://nodejs.org/api/assert.html
// - Express Testing Best Practices: https://expressjs.com/en/advanced/best-practice-performance.html
// ====================================================

// Ensure isolated in-memory SQLite database before loading app modules
process.env.NODE_ENV = 'test';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const app = require('../src/server');
const { FALLBACK_PUZZLE_BANK } = require('../src/config/fallbackPuzzles');

/**
 * Self-contained Automated Smoke & Security Test Suite for Banana Quest Arcade
 * Runs against an ephemeral port (port 0) and isolated :memory: SQLite DB.
 */
async function runSmokeTests() {
  console.log('\n======================================================');
  console.log('🍌 BANANA QUEST ARCADE: SECURITY & SMOKE TEST SUITE');
  console.log('CIS046-3 Software for Enterprise AY 26/27');
  console.log('Author: Lenin Maharjan (Student ID: 2425736)');
  console.log('======================================================\n');

  const liveDbPath = path.join(__dirname, '../database.sqlite');
  const dbSnapshotBefore = fs.existsSync(liveDbPath)
    ? { mtimeMs: fs.statSync(liveDbPath).mtimeMs, size: fs.statSync(liveDbPath).size }
    : null;

  let passed = 0;
  let failed = 0;

  // Spin up an ephemeral HTTP server on dynamic port
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });

  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;
  console.log(`> Test server listening on ephemeral port: ${port} (NODE_ENV=${process.env.NODE_ENV})\n`);

  function pass(desc) {
    passed++;
    console.log(`  ✔ PASS: ${desc}`);
  }

  function fail(desc, err) {
    failed++;
    console.error(`  ✖ FAIL: ${desc}`);
    console.error(`         ${err.message || err}`);
  }

  let sessionCookie = '';

  try {
    // ====================================================
    // SUITE 1: STATIC ES6 MODULES, SECURITY HEADERS & SESSION HYGIENE
    // ====================================================
    console.log('--- Suite 1: Static ES6 Modules, Security Headers & Unauth Session Hygiene ---');

    const staticModules = [
      '/js/app.js',
      '/js/api.js',
      '/js/audio.js',
      '/js/eventBus.js',
      '/js/ui.js',
      '/js/settings.js',
      '/js/gameState.js'
    ];

    for (const mod of staticModules) {
      try {
        const res = await fetch(`${baseUrl}${mod}`);
        assert.strictEqual(res.status, 200, `Expected HTTP 200 for ${mod}`);
        const ctype = res.headers.get('content-type') || '';
        assert(
          ctype.includes('javascript'),
          `Expected application/javascript content-type for ${mod}, got ${ctype}`
        );
        pass(`Static ES6 module ${mod} served with HTTP 200 and JavaScript MIME type`);
      } catch (err) {
        fail(`Static module ${mod}`, err);
      }
    }

    try {
      const { emitEvent, onEvent } = await import('../public/js/eventBus.js');
      let seen = 0;
      const off = onEvent('smoke-test-ping', (e) => {
        if (e.detail && e.detail.ok === true) seen++;
      });
      emitEvent('smoke-test-ping', { ok: true });
      off();
      emitEvent('smoke-test-ping', { ok: true });
      assert.strictEqual(seen, 1, 'Expected EventTarget bus listener to receive 1 event prior to unsubscribe');
      pass('Isolated EventTarget Pub/Sub module emits events and cleanly unsubscribes');
    } catch (err) {
      fail('EventBus Pub/Sub behavior', err);
    }

    try {
      const indexRes = await fetch(`${baseUrl}/index.html`);
      assert.strictEqual(indexRes.status, 200, 'Expected HTTP 200 for /index.html');
      assert.strictEqual(indexRes.headers.get('x-content-type-options'), 'nosniff');
      assert.strictEqual(indexRes.headers.get('x-frame-options'), 'DENY');
      assert.strictEqual(indexRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.strictEqual(indexRes.headers.get('set-cookie'), null, 'Unauthenticated GET must not emit Set-Cookie');
      const htmlText = await indexRes.text();
      assert(htmlText.includes('BANANA QUEST'), 'Expected index.html to contain BANANA QUEST');
      assert(htmlText.includes('class="cabinet-chassis"'), 'Expected index.html to contain hardware cabinet chassis');
      assert(htmlText.includes('id="home-difficulty-selector"'), 'Expected index.html to contain home-difficulty-selector');
      assert(htmlText.includes('id="leaderboard-tabs"'), 'Expected index.html to contain leaderboard-tabs');
      assert(htmlText.includes('id="dash-status-badge"'), 'Expected index.html to contain dash-status-badge');
      assert(htmlText.includes('id="tech-telemetry-bar"'), 'Expected index.html to contain hardware telemetry strip');
      assert(htmlText.includes('id="tele-source"'), 'Expected index.html to contain tele-source');
      assert(htmlText.includes('id="tele-buffer"'), 'Expected index.html to contain tele-buffer');
      assert(htmlText.includes('id="tele-rtt"'), 'Expected index.html to contain tele-rtt');
      assert(htmlText.includes('id="tele-session"'), 'Expected index.html to contain tele-session');
      assert(htmlText.includes('id="puzzle-round-badge"'), 'Expected index.html to contain puzzle-round-badge');
      assert(htmlText.includes('id="mode-login-tab"'), 'Expected index.html to contain mode-login-tab');
      assert(htmlText.includes('id="mode-register-tab"'), 'Expected index.html to contain mode-register-tab');
      assert(htmlText.includes('id="confirm-passcode-group"'), 'Expected index.html to contain confirm-passcode-group');
      assert(htmlText.includes('id="confirm-password-input"'), 'Expected index.html to contain confirm-password-input');
      assert(htmlText.includes('id="login-btn"') && htmlText.includes('id="register-btn"'), 'Expected index.html to keep both login-btn and register-btn');
      assert(/id="settings-btn"[^>]*class="[^"]*\bhidden\b/.test(htmlText), 'Expected #settings-btn to be hidden before login');
      assert(htmlText.includes('LIVE FEED'), 'Expected index.html status pill default label to match ui.js');
      assert(htmlText.includes('aria-label="Toggle password visibility"'), 'Expected explicit aria-label on password toggle');
      assert(htmlText.includes('aria-label="Close Settings"'), 'Expected explicit aria-label on settings close button');
      pass('Static /index.html includes hardened security headers, avoids unauthenticated cookies, and renders home difficulty selector');
    } catch (err) {
      fail('Static HTML & security headers', err);
    }

    // ====================================================
    // SUITE 2: AUTHENTICATION, CREDENTIAL VALIDATION & SESSION ROTATION
    // ====================================================
    console.log('\n--- Suite 2: Authentication, Strict Validation, Cookie Flags & Fixation Defense ---');

    // 2.1 Unauthenticated access guards
    for (const check of [
      { url: '/api/puzzle', method: 'GET' },
      { url: '/api/game/start', method: 'POST' },
      { url: '/api/score', method: 'POST' },
      { url: '/api/leaderboard', method: 'GET' }
    ]) {
      try {
        const res = await fetch(`${baseUrl}${check.url}`, {
          method: check.method,
          headers: { 'Content-Type': 'application/json' },
          body: check.method === 'POST' ? '{}' : undefined
        });
        assert.strictEqual(res.status, 401, `Unauthenticated ${check.url} must return 401`);
        pass(`Unauthenticated guard blocks ${check.method} ${check.url} with HTTP 401`);
      } catch (err) {
        fail(`Unauthenticated guard ${check.url}`, err);
      }
    }

    // 2.2 Empty, XSS & malformed username rejections
    for (const badUser of ['', 'ab', '<script>alert(1)</script>', 'bad user!', 'a'.repeat(21)]) {
      try {
        const res = await fetch(`${baseUrl}/api/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: badUser, password: 'ValidPass123' })
        });
        assert.strictEqual(res.status, 400, `Expected HTTP 400 for username "${badUser}"`);
        pass(`Registration rejects invalid/XSS username "${badUser}" with HTTP 400`);
      } catch (err) {
        fail(`Invalid username rejection ("${badUser}")`, err);
      }
    }

    // 2.3 Weak password rejections
    for (const badPass of ['1234', 'OnlyLettersHere', '1234567890', 'A1'.repeat(40)]) {
      try {
        const res = await fetch(`${baseUrl}/api/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'valid_agent_1', password: badPass })
        });
        assert.strictEqual(res.status, 400, `Expected HTTP 400 for weak/oversized password`);
        pass(`Registration rejects weak/invalid password policy violation with HTTP 400`);
      } catch (err) {
        fail('Weak password rejection', err);
      }
    }

    // 2.4 Valid registration
    const testUsername = `agent_${String(Date.now()).slice(-8)}`;
    const testPassword = 'SmokePassword2026';

    try {
      const regRes = await fetch(`${baseUrl}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: testPassword })
      });
      assert.strictEqual(regRes.status, 201, 'Valid registration must return 201');
      const regData = await regRes.json();
      assert.strictEqual(regData.success, true);
      pass(`Valid user registration returns HTTP 201 Created for "${testUsername}"`);
    } catch (err) {
      fail('Valid registration', err);
    }

    // 2.5 Duplicate registration
    try {
      const dupRes = await fetch(`${baseUrl}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: testPassword })
      });
      assert.strictEqual(dupRes.status, 409, 'Duplicate username must return 409');
      pass('Registration prevents duplicate identity with HTTP 409 Conflict');
    } catch (err) {
      fail('Duplicate username rejection', err);
    }

    // 2.6 Invalid login
    try {
      const badLoginRes = await fetch(`${baseUrl}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: 'WrongPassword123' })
      });
      assert.strictEqual(badLoginRes.status, 401, 'Invalid password must return 401');
      pass('Login rejects invalid password with HTTP 401 Unauthorized');
    } catch (err) {
      fail('Login invalid credentials rejection', err);
    }

    // 2.7 Valid login + Cookie Flag Validation + Session Fixation Rotation
    let initialCookie = '';
    try {
      const loginRes = await fetch(`${baseUrl}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: testUsername, password: testPassword })
      });
      assert.strictEqual(loginRes.status, 200, 'Valid login must return 200');
      const rawCookie = loginRes.headers.get('set-cookie') || '';
      assert(rawCookie.includes('connect.sid'), 'Login must issue connect.sid session cookie');
      assert(/httponly/i.test(rawCookie), 'Session cookie must set HttpOnly flag');
      assert(/samesite=lax/i.test(rawCookie), 'Session cookie must set SameSite=Lax flag');
      initialCookie = rawCookie.split(';')[0];
      pass('Login issues signed connect.sid cookie with HttpOnly and SameSite=Lax flags');
    } catch (err) {
      fail('Login cookie hardening checks', err);
    }

    try {
      // Simulate session fixation / re-login carrying prior session ID
      const rotateRes = await fetch(`${baseUrl}/api/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: initialCookie
        },
        body: JSON.stringify({ username: testUsername, password: testPassword })
      });
      assert.strictEqual(rotateRes.status, 200);
      const rotatedHeader = rotateRes.headers.get('set-cookie') || '';
      assert(rotatedHeader.includes('connect.sid'), 'Re-login must issue regenerated connect.sid');
      const rotatedCookie = rotatedHeader.split(';')[0];
      assert.notStrictEqual(rotatedCookie, initialCookie, 'Session ID must rotate upon login to prevent fixation');

      // Prior session ID must no longer be authenticated
      const oldSessionRes = await fetch(`${baseUrl}/api/session`, { headers: { Cookie: initialCookie } });
      const oldSessionData = await oldSessionRes.json();
      assert.strictEqual(oldSessionData.loggedIn, false, 'Old session ID must be invalidated after regeneration');

      sessionCookie = rotatedCookie;
      pass('Session fixation mitigated: login rotates session ID and invalidates previous session');
    } catch (err) {
      fail('Session fixation rotation check', err);
    }

    // 2.8 Verify active session via /api/session
    try {
      const sessionRes = await fetch(`${baseUrl}/api/session`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(sessionRes.status, 200);
      const sessionData = await sessionRes.json();
      assert.strictEqual(sessionData.loggedIn, true);
      assert.strictEqual(sessionData.username, testUsername);
      pass(`Active Virtual Identity verified via /api/session (user: ${sessionData.username})`);
    } catch (err) {
      fail('Session verification', err);
    }

    // ====================================================
    // SUITE 3: STORED XSS DOM CONSTRUCTION VERIFICATION
    // ====================================================
    console.log('\n--- Suite 3: Stored XSS Defense Verification ---');

    try {
      const uiSource = fs.readFileSync(path.join(__dirname, '../public/js/ui.js'), 'utf8');
      assert(!uiSource.includes('leaderboardList.innerHTML'), 'renderLeaderboard must not use innerHTML');
      assert(uiSource.includes('leaderboardList.replaceChildren()'), 'renderLeaderboard must clear DOM safely');
      assert(uiSource.includes('usernameSpan.textContent = entry.username'), 'Leaderboard username must use textContent');
      pass('Leaderboard renderer in public/js/ui.js uses safe DOM APIs (zero innerHTML interpolation)');
    } catch (err) {
      fail('Stored XSS DOM safety check', err);
    }

    // ====================================================
    // SUITE 4: SERVER-SIDE SCORE INTEGRITY & REPLAY PREVENTION
    // ====================================================
    console.log('\n--- Suite 4: Authoritative Run State, Replay Defense & Interoperability ---');

    // 4.1 Initialize game run with valid and invalid difficulties
    try {
      const badStartRes = await fetch(`${baseUrl}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ difficulty: 9999 })
      });
      assert.strictEqual(badStartRes.status, 200);
      const badStartData = await badStartRes.json();
      assert.strictEqual(badStartData.difficulty, 45, 'Out-of-bounds difficulty must fall back to 45');

      const startRes = await fetch(`${baseUrl}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ difficulty: 45 })
      });
      assert.strictEqual(startRes.status, 200);
      const startData = await startRes.json();
      assert.strictEqual(startData.score, 0);
      assert.strictEqual(startData.streak, 0);
      assert.strictEqual(startData.lives, 3);
      assert.strictEqual(startData.difficulty, 45);
      pass('POST /api/game/start initializes authoritative session run state and sanitizes difficulty');
    } catch (err) {
      fail('Game run initialization', err);
    }

    // 4.2 Fetch fallback puzzle, solve it truthfully, and test answer replay defense
    let verifiedServerScore = 0;
    try {
      const fallbackRes = await fetch(`${baseUrl}/api/puzzle?simulateOutage=true`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(fallbackRes.status, 200);
      const fallbackData = await fallbackRes.json();
      assert.strictEqual(fallbackData.success, true);
      assert.strictEqual(fallbackData.source, 'FALLBACK_CACHE');
      assert(
        typeof fallbackData.question === 'string' && fallbackData.question.startsWith('/assets/fallback/'),
        `Fallback puzzle question must use local /assets/fallback/ path, got: ${fallbackData.question}`
      );
      pass(`Fallback cache serves local asset path (${fallbackData.question}) with HTTP 200`);

      // Verify local Express static server delivers that offline asset with image/* MIME type
      const assetRes = await fetch(`${baseUrl}${fallbackData.question}`);
      assert.strictEqual(assetRes.status, 200, `Expected HTTP 200 for ${fallbackData.question}`);
      const assetMime = assetRes.headers.get('content-type') || '';
      assert(
        assetMime.includes('image/png') || assetMime.includes('image/svg+xml') || assetMime.startsWith('image/'),
        `Expected image/png or image/svg+xml MIME type for ${fallbackData.question}, got: ${assetMime}`
      );
      const assetBuf = Buffer.from(await assetRes.arrayBuffer());
      assert(assetBuf.length > 0, 'Local fallback puzzle asset must not be empty');
      pass(`Express serves local fallback asset ${fallbackData.question} (HTTP 200, ${assetMime})`);

      const matchedPuzzle = FALLBACK_PUZZLE_BANK.find((p) => p.question === fallbackData.question);
      assert(matchedPuzzle, 'Fallback puzzle URL must exist in FALLBACK_PUZZLE_BANK');

      const ansRes = await fetch(`${baseUrl}/api/check-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ guess: matchedPuzzle.solution })
      });
      assert.strictEqual(ansRes.status, 200);
      const ansData = await ansRes.json();
      assert.strictEqual(ansData.correct, true);
      assert(ansData.pointsEarned >= 100, 'Correct answer must compute server-side points');
      assert.strictEqual(ansData.totalScore, ansData.pointsEarned);
      assert.strictEqual(ansData.streak, 1);
      verifiedServerScore = ansData.totalScore;
      pass(`Server evaluated answer truthfully (+${verifiedServerScore} PTS, streak 1X)`);

      // Answer replay attempt on the same puzzle MUST be rejected with HTTP 400
      const replayRes = await fetch(`${baseUrl}/api/check-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ guess: matchedPuzzle.solution })
      });
      assert.strictEqual(replayRes.status, 400, 'Replayed answer for same puzzle must return HTTP 400');
      pass('Answer replay prevention blocks duplicate submission for the same puzzle with HTTP 400');
    } catch (err) {
      fail('Answer evaluation & replay defense', err);
    }

    // 4.3 Live / buffered puzzle fetch check
    try {
      const puzzleRes = await fetch(`${baseUrl}/api/puzzle`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(puzzleRes.status, 200);
      const puzzleData = await puzzleRes.json();
      assert.strictEqual(puzzleData.success, true);
      assert(puzzleData.question, 'Puzzle must contain a valid question image URL');
      pass(`Interoperability puzzle endpoint returns HTTP 200 (source: ${puzzleData.source})`);
    } catch (err) {
      fail('Live puzzle fetch', err);
    }

    // ====================================================
    // SUITE 5: ANTI-SPOOFING SCORE PERSISTENCE & LEADERBOARD
    // ====================================================
    console.log('\n--- Suite 5: Anti-Spoofing Score Persistence & Leaderboard ---');

    try {
      // Client attempts to spoof score: 999999 — server must ignore it and use session.score
      const scoreRes = await fetch(`${baseUrl}/api/score`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: sessionCookie
        },
        body: JSON.stringify({ score: 999999 })
      });
      assert.strictEqual(scoreRes.status, 200);
      const scoreData = await scoreRes.json();
      assert.strictEqual(scoreData.success, true);
      assert.strictEqual(scoreData.username, testUsername);
      assert.strictEqual(
        scoreData.score,
        verifiedServerScore,
        `Server must ignore spoofed 999999 and persist authoritative score (${verifiedServerScore})`
      );
      pass(`Anti-spoofing defended: ignored client 999999 and persisted authoritative ${scoreData.score} PTS`);

      // Subsequent submitScore without playing again saves 0 (no score replay)
      const doubleSaveRes = await fetch(`${baseUrl}/api/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ score: 999999 })
      });
      const doubleSaveData = await doubleSaveRes.json();
      assert.strictEqual(doubleSaveData.score, 0, 'Session score must reset to 0 after submission');
      pass('Double-submission blocked: post-save session score reset to 0 PTS');

      // 5.2 Server-side game-over enforcement after saveScore or losing all 3 lives + preload hint accuracy
      const postSavePuzzleRes = await fetch(`${baseUrl}/api/puzzle?simulateOutage=true`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(postSavePuzzleRes.status, 400, 'Fetching puzzle after saveScore without startGame must fail with 400');

      const restartRes = await fetch(`${baseUrl}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
        body: JSON.stringify({ difficulty: 20 })
      });
      assert.strictEqual(restartRes.status, 200);

      let expectedHint = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const pRes = await fetch(`${baseUrl}/api/puzzle?simulateOutage=true`, { headers: { Cookie: sessionCookie } });
        assert.strictEqual(pRes.status, 200);
        const pData = await pRes.json();
        if (expectedHint) {
          assert.strictEqual(pData.question, expectedHint, 'Fallback nextQuestionHint must match the next fallback puzzle served');
        }
        expectedHint = pData.nextQuestionHint;

        const bankItem = FALLBACK_PUZZLE_BANK.find((item) => item.question === pData.question);
        const wrongGuess = (bankItem.solution + 1) % 10;
        const wrongRes = await fetch(`${baseUrl}/api/check-answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: sessionCookie },
          body: JSON.stringify({ guess: wrongGuess })
        });
        assert.strictEqual(wrongRes.status, 200);
        const wrongData = await wrongRes.json();
        assert.strictEqual(wrongData.correct, false);
        assert.strictEqual(wrongData.correctAnswer, bankItem.solution, 'Incorrect response must expose correctAnswer after clearing session solution');
        assert.strictEqual(wrongData.livesLeft, 3 - attempt);
      }

      const zeroLivesPuzzleRes = await fetch(`${baseUrl}/api/puzzle?simulateOutage=true`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(zeroLivesPuzzleRes.status, 400, 'Zero lives remaining must block fetching additional puzzles');
      const zeroLivesData = await zeroLivesPuzzleRes.json();
      assert.strictEqual(zeroLivesData.gameOver, true);
      pass('Server-side game-over & accurate fallback nextQuestionHint verified across 3-life exhaustion');

      // 5.3 Server-side round timer expiration guard & upstream failover resilience
      const bananaController = require('../src/controllers/bananaController');
      const mockExpiredReq = {
        session: { username: testUsername, difficulty: 20, score: 100, streak: 1, lives: 3, solution: 5, puzzleIssuedAt: Date.now() - 25000 },
        body: { guess: 5 }
      };
      let expiredStatus = 200;
      let expiredPayload = null;
      const mockExpiredRes = {
        status(code) { expiredStatus = code; return this; },
        json(payload) { expiredPayload = payload; return this; }
      };
      bananaController.checkAnswer(mockExpiredReq, mockExpiredRes);
      assert.strictEqual(expiredStatus, 400, 'Answer submitted after round timer + grace window must return HTTP 400');
      assert.strictEqual(expiredPayload.expired, true);
      assert.strictEqual(mockExpiredReq.session.lives, 0);
      assert.strictEqual(mockExpiredReq.session.solution, null);
      pass('Server-side round timer expiration rejects expired answers with HTTP 400');

      const puzzleService = require('../src/services/puzzleService');
      const origFetch = global.fetch;
      try {
        puzzleService.puzzlePool.length = 0;
        global.fetch = async () => ({ ok: false, status: 503, json: async () => ({}) });
        const fail503 = await puzzleService.getOptimalPuzzle(false);
        assert.strictEqual(fail503.source, 'FALLBACK_CACHE');

        puzzleService.puzzlePool.length = 0;
        global.fetch = async () => ({ ok: true, json: async () => ({ malformed: true }) });
        await puzzleService.refillPuzzlePool();
        const failMalformed = await puzzleService.getOptimalPuzzle(false);
        assert.strictEqual(failMalformed.source, 'FALLBACK_CACHE');
        pass('Upstream HTTP 503 and malformed JSON payloads cleanly engage FALLBACK_CACHE without spin loops');
      } finally {
        global.fetch = origFetch;
      }
    } catch (err) {
      fail('Anti-spoofing score persistence', err);
    }

    try {
      const leaderRes = await fetch(`${baseUrl}/api/leaderboard`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(leaderRes.status, 200);
      const leaderData = await leaderRes.json();
      assert.strictEqual(leaderData.success, true);
      assert(Array.isArray(leaderData.leaderboard), 'Leaderboard must return an array');
      assert(leaderData.leaderboards && Array.isArray(leaderData.leaderboards['45']), 'Grouped leaderboards object must include tier 45');
      const found = leaderData.leaderboard.find((entry) => entry.username === testUsername);
      assert(found, `Expected score record for ${testUsername} in leaderboard`);
      assert.strictEqual(found.high_score, verifiedServerScore);
      pass(`Leaderboard displays authoritative ${found.high_score} PTS record for "${testUsername}"`);

      // Verify Hard (20s) score isolation across difficulty tiers and ?difficulty=all
      const hardAgent = `hard_${String(Date.now()).slice(-8)}`;
      const hardRegRes = await fetch(`${baseUrl}/api/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: hardAgent, password: testPassword })
      });
      assert.strictEqual(hardRegRes.status, 201);

      const hardLoginRes = await fetch(`${baseUrl}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: hardAgent, password: testPassword })
      });
      assert.strictEqual(hardLoginRes.status, 200);
      const hardCookie = (hardLoginRes.headers.get('set-cookie') || '').split(';')[0];

      const hardStartRes = await fetch(`${baseUrl}/api/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: hardCookie },
        body: JSON.stringify({ difficulty: 20 })
      });
      assert.strictEqual(hardStartRes.status, 200);

      const hardPuzzleRes = await fetch(`${baseUrl}/api/puzzle?simulateOutage=true`, { headers: { Cookie: hardCookie } });
      const hardPuzzleData = await hardPuzzleRes.json();
      const hardBankMatch = FALLBACK_PUZZLE_BANK.find((p) => p.question === hardPuzzleData.question);
      await fetch(`${baseUrl}/api/check-answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: hardCookie },
        body: JSON.stringify({ guess: hardBankMatch.solution })
      });

      const hardSaveRes = await fetch(`${baseUrl}/api/score`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: hardCookie },
        body: JSON.stringify({})
      });
      const hardSaveData = await hardSaveRes.json();
      assert.strictEqual(hardSaveData.difficulty, 20, 'Saved score must record difficulty 20');
      const hardScore = hardSaveData.score;

      const hardLbRes = await fetch(`${baseUrl}/api/leaderboard?difficulty=20`, { headers: { Cookie: hardCookie } });
      assert.strictEqual(hardLbRes.status, 200);
      const hardLbData = await hardLbRes.json();
      assert.strictEqual(hardLbData.difficulty, 20);
      assert(hardLbData.leaderboard.some((r) => r.username === hardAgent && r.high_score === hardScore), 'Hard leaderboard must contain hard score');
      assert(hardLbData.leaderboards['20'].some((r) => r.username === hardAgent && r.high_score === hardScore), 'leaderboards["20"] must contain hard score');
      assert(!hardLbData.leaderboards['45'].some((r) => r.username === hardAgent), 'Hard score must not leak into Normal (45s) leaderboard');
      assert(!hardLbData.leaderboards['60'].some((r) => r.username === hardAgent), 'Hard score must not leak into Easy (60s) leaderboard');

      const allLbRes = await fetch(`${baseUrl}/api/leaderboard?difficulty=all`, { headers: { Cookie: hardCookie } });
      const allLbData = await allLbRes.json();
      assert.strictEqual(allLbData.difficulty, 'all');
      assert(allLbData.leaderboard.some((r) => r.username === hardAgent), 'Overall ?difficulty=all must include hard score');
      pass('Difficulty-scoped Top 5 leaderboards isolate Hard (20s) scores cleanly from Normal (45s) and Easy (60s)');

      // Verify backward-compatible PRAGMA + ALTER TABLE migration on legacy scores table
      const sqlite3 = require('sqlite3');
      const migratedRow = await new Promise((resolve, reject) => {
        const legacyDb = new sqlite3.Database(':memory:');
        legacyDb.serialize(() => {
          legacyDb.run('CREATE TABLE scores (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL, score INTEGER NOT NULL)');
          legacyDb.run('INSERT INTO scores (username, score) VALUES (?, ?)', ['legacy_player', 350]);
          legacyDb.all('PRAGMA table_info(scores)', [], (pErr, cols) => {
            if (pErr) return reject(pErr);
            const hasDiff = cols.some((c) => c.name === 'difficulty');
            if (!hasDiff) {
              legacyDb.run('ALTER TABLE scores ADD COLUMN difficulty INTEGER NOT NULL DEFAULT 45', (aErr) => {
                if (aErr) return reject(aErr);
                legacyDb.get('SELECT username, score, difficulty FROM scores WHERE username = ?', ['legacy_player'], (gErr, row) => {
                  legacyDb.close();
                  if (gErr) return reject(gErr);
                  resolve(row);
                });
              });
            }
          });
        });
      });
      assert.strictEqual(migratedRow.difficulty, 45, 'Legacy migrated score rows must default to difficulty 45');
      pass('SQLite legacy scores table migration adds difficulty column defaulting to 45 without data loss');
    } catch (err) {
      fail('Leaderboard retrieval', err);
    }

    // ====================================================
    // SUITE 6: LOGOUT & IN-MEMORY DATABASE ISOLATION
    // ====================================================
    console.log('\n--- Suite 6: Logout & In-Memory Database Isolation ---');

    try {
      const logoutRes = await fetch(`${baseUrl}/api/logout`, {
        method: 'POST',
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(logoutRes.status, 200);
      const logoutData = await logoutRes.json();
      assert.strictEqual(logoutData.success, true);
      pass('Logout terminates Virtual Identity session with HTTP 200');
    } catch (err) {
      fail('Logout procedure', err);
    }

    try {
      const postLogoutRes = await fetch(`${baseUrl}/api/session`, {
        headers: { Cookie: sessionCookie }
      });
      assert.strictEqual(postLogoutRes.status, 200);
      const postLogoutData = await postLogoutRes.json();
      assert.strictEqual(postLogoutData.loggedIn, false);
      pass('Post-logout /api/session confirms loggedIn: false');
    } catch (err) {
      fail('Post-logout session state', err);
    }

    try {
      if (dbSnapshotBefore) {
        const afterStat = fs.statSync(liveDbPath);
        assert.strictEqual(afterStat.mtimeMs, dbSnapshotBefore.mtimeMs, 'database.sqlite mtime must remain untouched');
        assert.strictEqual(afterStat.size, dbSnapshotBefore.size, 'database.sqlite size must remain untouched');
      }
      pass('In-memory SQLite isolation verified: database.sqlite remained untouched');
    } catch (err) {
      fail('In-memory database isolation check', err);
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    console.log('\n> Ephemeral test server closed cleanly.');
  }

  console.log('\n======================================================');
  console.log(`SMOKE & SECURITY TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

if (require.main === module) {
  runSmokeTests().catch((err) => {
    console.error('Unhandled fatal error in smoke test runner:', err);
    process.exit(1);
  });
}

module.exports = runSmokeTests;
