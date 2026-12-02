// ====================================================
// File: public/js/ui.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - UI state transitions, DOM manipulation methods, and screen effects designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All DOM bindings and view switching logic verified by the Author.
//
// External References & Documentation:
// - DOM Manipulation: https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model
// ====================================================

// Cache DOM element references for all 3 view sections
export const loginSection = document.getElementById('login-section');
export const dashboardSection = document.getElementById('dashboard-section');
export const gameSection = document.getElementById('game-section');

// Cache authentication inputs and buttons
export const modeLoginTab = document.getElementById('mode-login-tab');
export const modeRegisterTab = document.getElementById('mode-register-tab');
export const usernameInput = document.getElementById('username');
export const passwordInput = document.getElementById('password');
export const confirmPasscodeGroup = document.getElementById('confirm-passcode-group');
export const confirmPasswordInput = document.getElementById('confirm-password-input');
export const togglePasswordBtn = document.getElementById('toggle-password-btn');
export const loginBtn = document.getElementById('login-btn');
export const registerBtn = document.getElementById('register-btn');
export const authMessage = document.getElementById('auth-message');

// Cache marquee elements
export const marquee1Up = document.getElementById('marquee-1up');
export const marqueeHigh = document.getElementById('marquee-high');

// Cache dashboard elements
export const dashUserSpan = document.getElementById('dash-user');
export const dashStatusBadge = document.getElementById('dash-status-badge');
export const homeDifficultyBtns = document.querySelectorAll('.diff-pill-btn');
export const startGameBtn = document.getElementById('start-game-btn');
export const dashLogoutBtn = document.getElementById('dash-logout-btn');
export const leaderboardTabBtns = document.querySelectorAll('.lb-tab-btn');
export const leaderboardList = document.getElementById('leaderboard-list');

// Cache gameplay HUD elements
export const currentUserSpan = document.getElementById('current-user');
export const scoreDisplay = document.getElementById('score-display');
export const timerDisplay = document.getElementById('timer-display');
export const timerBarFill = document.getElementById('timer-bar-fill');
export const livesDisplay = document.getElementById('lives-display');
export const puzzleImg = document.getElementById('puzzle-img');
export const puzzleRoundBadge = document.getElementById('puzzle-round-badge');
export const puzzleLoadingIndicator = document.getElementById('puzzle-loading-indicator');
export const fetchPuzzleBtn = document.getElementById('fetch-puzzle-btn');
export const guessContainer = document.getElementById('guess-container');
export const guessInput = document.getElementById('guess-input');
export const submitGuessBtn = document.getElementById('submit-guess-btn');
export const messageBox = document.getElementById('message-box');
export const backToDashBtn = document.getElementById('back-to-dash-btn');
export const logoutBtn = document.getElementById('logout-btn');
export const keypadButtons = document.querySelectorAll('.keypad-btn');

// Cache Game Juice & Presentation Elements
export const sfxToggleBtn = document.getElementById('sfx-toggle-btn');
export const settingsBtn = document.getElementById('settings-btn');
export const apiStatusPill = document.getElementById('api-status-pill');
export const streakDisplay = document.getElementById('streak-display');
export const floatingScoreContainer = document.getElementById('floating-score-container');

// Cache Settings DIP Switches Modal Elements
export const settingsModal = document.getElementById('settings-modal');
export const settingsCloseX = document.getElementById('settings-close-x');
export const settingSfxToggle = document.getElementById('setting-sfx-toggle');
export const settingVolumeSlider = document.getElementById('setting-volume-slider');
export const settingVolumeVal = document.getElementById('setting-volume-val');
export const settingDifficultySelect = document.getElementById('setting-difficulty-select');
export const settingCrtToggle = document.getElementById('setting-crt-toggle');
export const settingVfxToggle = document.getElementById('setting-vfx-toggle');
export const settingApiToggle = document.getElementById('setting-api-toggle');
export const settingsSaveBtn = document.getElementById('settings-save-btn');

// Cache Game Over Modal elements
export const gameOverModal = document.getElementById('game-over-modal');
export const modalScoreText = document.getElementById('modal-score-text');
export const modalRetryBtn = document.getElementById('modal-retry-btn');
export const modalMenuBtn = document.getElementById('modal-menu-btn');

// Cache Hardware Telemetry Bezel Elements
export const techTelemetryBar = document.getElementById('tech-telemetry-bar');
export const teleSource = document.getElementById('tele-source');
export const teleBuffer = document.getElementById('tele-buffer');
export const teleRtt = document.getElementById('tele-rtt');
export const teleSession = document.getElementById('tele-session');

/**
 * Transitions between the 3 distinct application views (login, dashboard, game)
 * @param {'login'|'dashboard'|'game'} targetView
 */
export function switchView(targetView) {
  if (loginSection) loginSection.classList.toggle('hidden', targetView !== 'login');
  if (dashboardSection) dashboardSection.classList.toggle('hidden', targetView !== 'dashboard');
  if (gameSection) gameSection.classList.toggle('hidden', targetView !== 'game');
  if (targetView === 'login') {
    if (settingsBtn) settingsBtn.classList.add('hidden');
    hideSettingsModal();
  } else if (targetView === 'dashboard' || targetView === 'game') {
    if (settingsBtn) settingsBtn.classList.remove('hidden');
  }
}

const BANNER_VARIANTS = ['hit', 'miss', 'info'];
let keypadHighlightTimeout = null;

export function clearFeedbackBanner() {
  if (!messageBox) return;
  messageBox.classList.remove('msg-hit', 'msg-miss', 'msg-info', 'banner-pop');
  messageBox.style.color = '';
  messageBox.textContent = '';
}

/**
 * Updates `#message-box` with semantic variant styling and optional 16-bit entrance pop.
 * @param {string} text
 * @param {'hit'|'miss'|'info'} [variant='info']
 * @param {boolean} [animate=true]
 */
export function setFeedbackBanner(text, variant = 'info', animate = true) {
  if (!messageBox) return;
  const nextText = text ?? '';
  if (!nextText) {
    clearFeedbackBanner();
    return;
  }

  const safeVariant = BANNER_VARIANTS.includes(variant) ? variant : 'info';
  messageBox.style.color = '';
  messageBox.classList.remove('msg-hit', 'msg-miss', 'msg-info');
  messageBox.classList.add(`msg-${safeVariant}`);
  messageBox.textContent = nextText;

  if (animate) {
    messageBox.classList.remove('banner-pop');
    void messageBox.offsetWidth; // Force reflow so arrival triggers @keyframes bannerPop
    messageBox.classList.add('banner-pop');
  }
}

export function setGameMessage(text, color = 'var(--arcade-cyan)') {
  if (!messageBox) return;
  if (!text) {
    clearFeedbackBanner();
    return;
  }
  const variant = color === 'var(--arcade-green)' ? 'hit' : color === 'var(--arcade-red)' ? 'miss' : 'info';
  setFeedbackBanner(text, variant, true);
  if (color && variant === 'info') messageBox.style.color = color;
}

export function clearKeypadHighlights() {
  if (keypadHighlightTimeout) {
    clearTimeout(keypadHighlightTimeout);
    keypadHighlightTimeout = null;
  }
  keypadButtons?.forEach((btn) => btn.classList.remove('key-wrong', 'key-correct'));
}

/**
 * Briefly highlights the guessed wrong keycap and/or the correct keycap on the 0-9 deck.
 * @param {number|string|null|undefined} guess
 * @param {number|string|null|undefined} correctAnswer
 * @param {number} [durationMs=1400]
 */
export function highlightKeypadResult(guess, correctAnswer, durationMs = 1400) {
  clearKeypadHighlights();
  const hasGuess = guess !== undefined && guess !== null && guess !== '';
  const hasAnswer = correctAnswer !== undefined && correctAnswer !== null && correctAnswer !== '';

  if (hasGuess && (!hasAnswer || String(guess) !== String(correctAnswer))) {
    const wrongBtn = document.querySelector(`.keypad-btn[data-val="${String(guess)}"]`);
    wrongBtn?.classList.add('key-wrong');
  }
  if (hasAnswer) {
    const rightBtn = document.querySelector(`.keypad-btn[data-val="${String(correctAnswer)}"]`);
    rightBtn?.classList.add('key-correct');
  }

  if (hasGuess || hasAnswer) {
    keypadHighlightTimeout = setTimeout(() => {
      keypadHighlightTimeout = null;
      keypadButtons?.forEach((btn) => btn.classList.remove('key-wrong', 'key-correct'));
    }, durationMs);
  }
}

export function setAuthFeedback(text, color = 'var(--arcade-red)') {
  if (!authMessage) return;
  authMessage.style.color = color;
  authMessage.textContent = text;
}

/**
 * Toggles the Title / Player Select form between Login and Register modes.
 * @param {'login'|'register'} mode
 */
export function setAuthMode(mode) {
  const isRegister = mode === 'register';
  modeLoginTab?.classList.toggle('active', !isRegister);
  modeRegisterTab?.classList.toggle('active', isRegister);
  modeLoginTab?.setAttribute('aria-selected', String(!isRegister));
  modeRegisterTab?.setAttribute('aria-selected', String(isRegister));

  confirmPasscodeGroup?.classList.toggle('hidden', !isRegister);
  loginBtn?.classList.toggle('hidden', isRegister);
  registerBtn?.classList.toggle('hidden', !isRegister);

  if (passwordInput) {
    passwordInput.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
  }
  if (!isRegister && confirmPasswordInput) {
    confirmPasswordInput.value = '';
    confirmPasswordInput.type = passwordInput ? passwordInput.type : 'password';
  }
  setAuthFeedback('');
}

export function setGuessControlsDisabled(disabled) {
  if (submitGuessBtn) submitGuessBtn.disabled = disabled;
  if (guessInput) guessInput.disabled = disabled;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function buildPixelSvg(rects, size = 16, extraClass = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('class', extraClass ? `pixel-icon ${extraClass}` : 'pixel-icon');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  for (const [x, y, width, height, fill] of rects) {
    const rect = document.createElementNS(SVG_NS, 'rect');
    rect.setAttribute('x', String(x));
    rect.setAttribute('y', String(y));
    rect.setAttribute('width', String(width));
    rect.setAttribute('height', String(height));
    rect.setAttribute('fill', fill);
    svg.appendChild(rect);
  }
  return svg;
}

const EYE_RECTS = [
  [4, 4, 8, 2, '#f4f1de'],
  [2, 6, 12, 4, '#f4f1de'],
  [4, 10, 8, 2, '#f4f1de'],
  [6, 6, 4, 4, '#2ec4b6'],
  [7, 7, 2, 2, '#070912']
];

const LOCK_RECTS = [
  [5, 2, 6, 2, '#b8bfd6'],
  [5, 4, 2, 3, '#b8bfd6'],
  [9, 4, 2, 3, '#b8bfd6'],
  [3, 7, 10, 7, '#f5b700'],
  [7, 9, 2, 3, '#070912']
];

const SPEAKER_ON_RECTS = [
  [2, 6, 3, 4, 'currentColor'],
  [5, 4, 2, 8, 'currentColor'],
  [7, 2, 2, 12, 'currentColor'],
  [11, 5, 1, 6, 'currentColor'],
  [13, 3, 1, 10, 'currentColor']
];

const SPEAKER_OFF_RECTS = [
  [2, 6, 3, 4, 'currentColor'],
  [5, 4, 2, 8, 'currentColor'],
  [7, 2, 2, 12, 'currentColor'],
  [11, 5, 1, 2, '#e63946'],
  [13, 5, 1, 2, '#e63946'],
  [12, 7, 1, 2, '#e63946'],
  [11, 9, 1, 2, '#e63946'],
  [13, 9, 1, 2, '#e63946']
];

const FLAME_RECTS = [
  [8, 1, 3, 3, '#f5b700'],
  [6, 4, 5, 3, '#f5b700'],
  [4, 7, 8, 3, '#f59e0b'],
  [5, 10, 6, 4, '#e63946']
];

const CROWN_RECTS = [
  [2, 4, 2, 7, '#f5b700'],
  [7, 2, 2, 9, '#f5b700'],
  [12, 4, 2, 7, '#f5b700'],
  [2, 8, 12, 4, '#f5b700'],
  [2, 12, 12, 2, '#b87d00']
];

function createTrophyRects(color) {
  return [
    [4, 2, 8, 6, color],
    [2, 3, 2, 3, color],
    [12, 3, 2, 3, color],
    [6, 8, 4, 3, color],
    [4, 11, 8, 3, color]
  ];
}

function createHeartRects(filled) {
  const main = filled ? '#e63946' : '#2b3558';
  const rects = [
    [2, 3, 4, 3, main],
    [10, 3, 4, 3, main],
    [1, 4, 14, 4, main],
    [3, 8, 10, 3, main],
    [5, 11, 6, 2, main],
    [7, 13, 2, 1, main]
  ];
  if (filled) rects.push([3, 4, 2, 2, '#f4f1de']);
  return rects;
}

export function togglePasswordVisibility() {
  if (!passwordInput || !togglePasswordBtn) return;
  const isPwd = passwordInput.type === 'password';
  const nextType = isPwd ? 'text' : 'password';
  passwordInput.type = nextType;
  if (confirmPasswordInput) confirmPasswordInput.type = nextType;
  togglePasswordBtn.replaceChildren(buildPixelSvg(isPwd ? LOCK_RECTS : EYE_RECTS, 16));
}

export function resetStageToLogin() {
  hideGameOverModal();
  hideSettingsModal();
  switchView('login');
  setAuthMode('login');
  puzzleImg?.classList.add('hidden');
  guessContainer?.classList.add('hidden');
  clearFeedbackBanner();
  clearKeypadHighlights();
  updateRoundBadge(1);
  updateTelemetry({ source: 'STANDBY', prefetched: null, rttMs: null, sessionState: 'GUEST' });
  timerDisplay?.classList.remove('panic-pulse');
}

/**
 * Updates the lives counter display in the HUD using pixel hearts
 * @param {number} lives
 */
export function updateLivesDisplay(lives) {
  if (!livesDisplay) return;
  const clamped = Math.max(0, Math.min(3, Number(lives) || 0));
  const label = document.createElement('span');
  label.textContent = 'LIVES:';
  const hearts = document.createElement('span');
  hearts.className = 'pixel-hearts-wrap';
  for (let i = 0; i < 3; i++) {
    hearts.appendChild(buildPixelSvg(createHeartRects(i < clamped), 14, 'pixel-heart'));
  }
  livesDisplay.replaceChildren(label, hearts);
}

/**
 * Updates the score display in both HUD and marquee 1UP
 * @param {number} currentScore
 */
export function updateScoreDisplay(currentScore) {
  const formatted = String(currentScore).padStart(4, '0');
  if (scoreDisplay) scoreDisplay.textContent = `SCORE: ${formatted}`;
  if (marquee1Up) marquee1Up.textContent = String(currentScore).padStart(6, '0');
}

/**
 * Updates the timer badge and pixel progress bar in the HUD with dynamic color stages
 * @param {number} seconds
 * @param {boolean} [isPanic=false]
 * @param {number} [maxSeconds=45]
 */
export function updateTimerDisplay(seconds, isPanic = false, maxSeconds = 45) {
  if (timerDisplay) {
    timerDisplay.textContent = `TIME: ${seconds}s`;
    timerDisplay.classList.remove('panic-pulse', 'timer-safe', 'timer-warn');
    if (isPanic) {
      timerDisplay.classList.add('panic-pulse');
    } else if (seconds > 20) {
      timerDisplay.classList.add('timer-safe');
    } else {
      timerDisplay.classList.add('timer-warn');
    }
  }

  if (timerBarFill) {
    const safeMax = Math.max(1, Number(maxSeconds) || 45);
    const pct = Math.max(0, Math.min(100, (seconds / safeMax) * 100));
    timerBarFill.style.width = `${pct}%`;
    timerBarFill.classList.remove('timer-bar-green', 'timer-bar-yellow', 'timer-bar-red');
    if (pct > 50) {
      timerBarFill.classList.add('timer-bar-green');
    } else if (pct >= 25) {
      timerBarFill.classList.add('timer-bar-yellow');
    } else {
      timerBarFill.classList.add('timer-bar-red');
    }
  }
}

/**
 * Updates the streak combo badge in the HUD
 * @param {number} streak
 */
export function updateStreakDisplay(streak) {
  if (!streakDisplay) return;
  const textSpan = document.createElement('span');
  textSpan.textContent = `COMBO: ${streak}X`;
  streakDisplay.replaceChildren(buildPixelSvg(FLAME_RECTS, 14), textSpan);
  streakDisplay.classList.remove('streak-active', 'streak-fire');
  if (streak >= 3) {
    streakDisplay.classList.add('streak-fire');
  } else if (streak >= 1) {
    streakDisplay.classList.add('streak-active');
  }
}

/**
 * Triggers camera shake and red damage flash on viewport
 * @param {boolean} [vfxEnabled=true]
 */
export function triggerScreenShake(vfxEnabled = true) {
  if (!gameSection || !vfxEnabled) return;
  gameSection.classList.remove('screen-shake', 'damage-flash');
  void gameSection.offsetWidth; // Force DOM reflow to re-trigger CSS animation
  gameSection.classList.add('screen-shake', 'damage-flash');
  setTimeout(() => {
    gameSection.classList.remove('screen-shake', 'damage-flash');
  }, 400);
}

/**
 * Triggers green CRT victory pulse
 * @param {boolean} [vfxEnabled=true]
 */
export function triggerScreenHeal(vfxEnabled = true) {
  if (!gameSection || !vfxEnabled) return;
  gameSection.classList.remove('heal-flash');
  void gameSection.offsetWidth;
  gameSection.classList.add('heal-flash');
  setTimeout(() => {
    gameSection.classList.remove('heal-flash');
  }, 450);
}

/**
 * Renders floating "+PTS" popup animation over cabinet
 * @param {string} text
 */
export function showFloatingPoints(text) {
  if (!floatingScoreContainer) return;
  const popup = document.createElement('div');
  popup.className = 'floating-points';
  popup.textContent = text;
  floatingScoreContainer.appendChild(popup);
  setTimeout(() => {
    if (popup.parentNode) popup.parentNode.removeChild(popup);
  }, 1400);
}

/**
 * Updates the lobby server-link badge between ONLINE and OFFLINE
 * @param {boolean} isOffline
 */
export function updateConnectionStatus(isOffline) {
  if (!dashStatusBadge) return;
  const offline = Boolean(isOffline) || (typeof navigator !== 'undefined' && navigator.onLine === false);
  dashStatusBadge.textContent = offline ? 'OFFLINE' : 'ONLINE';
  dashStatusBadge.classList.toggle('offline', offline);
}

/**
 * Updates the status badge pill for Interoperability
 * @param {string} source - e.g. 'FALLBACK_CACHE' or 'LIVE_MARCCONRAD'
 * @param {boolean} simulateOutage
 */
export function updateApiStatusPill(source, simulateOutage = false) {
  const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const isOffline = Boolean(simulateOutage) || source === 'FALLBACK_CACHE' || browserOffline;
  updateConnectionStatus(isOffline);

  if (!apiStatusPill) return;
  apiStatusPill.className = isOffline ? 'api-status-pill api-fallback' : 'api-status-pill api-live';
  const textSpan = apiStatusPill.querySelector('.pill-text');
  const label = isOffline ? 'LOCAL CACHE' : 'LIVE FEED';
  if (textSpan) {
    textSpan.textContent = label;
  } else {
    apiStatusPill.textContent = label;
  }
}

/**
 * Updates the corner round counter badge inside the puzzle CRT monitor frame.
 * @param {number} roundNumber
 */
export function updateRoundBadge(roundNumber) {
  if (!puzzleRoundBadge) return;
  const safeRound = Math.max(1, parseInt(roundNumber, 10) || 1);
  puzzleRoundBadge.textContent = `ROUND ${String(safeRound).padStart(2, '0')}`;
}

/**
 * Updates the live hardware telemetry strip badges (`LINK`, `BUFFER`, `RTT`, `IDENTITY`).
 * @param {object} [metrics]
 * @param {string|null} [metrics.source]
 * @param {boolean|null} [metrics.prefetched]
 * @param {number|string|null} [metrics.rttMs]
 * @param {string|boolean|null} [metrics.sessionState]
 */
export function updateTelemetry({ source, prefetched, rttMs, sessionState } = {}) {
  if (source !== undefined && teleSource) {
    teleSource.classList.remove('is-live', 'is-cache');
    if (source === 'STANDBY' || source === null) {
      teleSource.textContent = 'STANDBY';
    } else if (source === 'FALLBACK_CACHE' || source === 'LOCAL PNG CACHE') {
      teleSource.textContent = 'LOCAL PNG CACHE';
      teleSource.classList.add('is-cache');
    } else {
      teleSource.textContent = 'HTTPS PROXY';
      teleSource.classList.add('is-live');
    }
  }

  if (prefetched !== undefined && teleBuffer) {
    teleBuffer.classList.remove('is-hit', 'is-direct');
    if (prefetched === null || prefetched === '--') {
      teleBuffer.textContent = '--';
    } else if (prefetched === true) {
      teleBuffer.textContent = 'PRE-FETCH HIT';
      teleBuffer.classList.add('is-hit');
    } else {
      teleBuffer.textContent = 'DIRECT FETCH';
      teleBuffer.classList.add('is-direct');
    }
  }

  if (rttMs !== undefined && teleRtt) {
    if (rttMs === null || rttMs === '--' || Number.isNaN(Number(rttMs))) {
      teleRtt.textContent = '-- ms';
    } else {
      teleRtt.textContent = `${Math.max(0, Math.round(Number(rttMs)))} ms`;
    }
  }

  if (sessionState !== undefined && teleSession) {
    const isVerified =
      sessionState === true || sessionState === 'SID VERIFIED' || sessionState === 'AUTHENTICATED';
    teleSession.textContent = isVerified ? 'SID VERIFIED' : 'GUEST';
    teleSession.classList.toggle('is-verified', isVerified);
  }
}

/**
 * Shows or hides the loading state in the puzzle monitor
 * @param {boolean} isLoading
 */
export function setPuzzleLoading(isLoading) {
  if (puzzleLoadingIndicator) {
    puzzleLoadingIndicator.classList.toggle('hidden', !isLoading);
  }
  if (puzzleImg && isLoading) {
    puzzleImg.classList.add('hidden');
  }
}

/**
 * Updates active styling and ARIA selection state across dashboard leaderboard tabs
 * @param {number|string} difficulty
 */
export function setActiveLeaderboardTab(difficulty) {
  if (!leaderboardTabBtns || leaderboardTabBtns.length === 0) return;
  leaderboardTabBtns.forEach((btn) => {
    const isActive = Number(btn.dataset.lbDifficulty) === Number(difficulty);
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });
}

/**
 * Renders the top 5 scores for the selected difficulty tier into the leaderboard and marquee
 * @param {Array<{ username: string, high_score?: number, best_score?: number }>} leaderboard
 * @param {number} [difficulty=45]
 */
export function renderLeaderboard(leaderboard, difficulty = 45) {
  if (!leaderboardList) return;

  setActiveLeaderboardTab(difficulty);

  // Clear existing nodes safely without HTML parsing
  leaderboardList.replaceChildren();

  if (leaderboard && leaderboard.length > 0) {
    const topScore = leaderboard[0].high_score || leaderboard[0].best_score || 0;
    if (marqueeHigh) {
      marqueeHigh.textContent = String(topScore).padStart(6, '0');
    }

    const RANK_LABELS = ['1ST', '2ND', '3RD', '4TH', '5TH'];
    leaderboard.forEach((entry, index) => {
      const rankBadge = RANK_LABELS[index] || `${index + 1}TH`;
      const rankClass = index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : index === 2 ? 'rank-3' : 'rank-default';
      const score = entry.high_score || entry.best_score || 0;

      const row = document.createElement('div');
      row.className = 'leaderboard-row';

      const rankSpan = document.createElement('span');
      rankSpan.className = `lb-rank-cell ${rankClass}`;
      if (index === 0) {
        rankSpan.appendChild(buildPixelSvg(CROWN_RECTS, 14));
      } else if (index === 1) {
        rankSpan.appendChild(buildPixelSvg(createTrophyRects('#e2e8f0'), 14));
      } else if (index === 2) {
        rankSpan.appendChild(buildPixelSvg(createTrophyRects('#f59e0b'), 14));
      }
      const rankNum = document.createElement('span');
      rankNum.textContent = rankBadge;
      rankSpan.appendChild(rankNum);

      const usernameSpan = document.createElement('span');
      usernameSpan.className = `lb-user-cell ${rankClass}`;
      usernameSpan.textContent = entry.username;

      const leaderDots = document.createElement('span');
      leaderDots.className = 'lb-leader-dots';
      leaderDots.setAttribute('aria-hidden', 'true');

      const scoreSpan = document.createElement('span');
      scoreSpan.className = 'lb-score-cell score-gold';
      scoreSpan.textContent = `${String(score).padStart(4, '0')} PTS`;

      row.append(rankSpan, usernameSpan, leaderDots, scoreSpan);
      leaderboardList.appendChild(row);
    });
  } else {
    if (marqueeHigh) {
      marqueeHigh.textContent = '000000';
    }
    const tierLabels = { 60: 'EASY 60S', 45: 'NORMAL 45S', 20: 'HARD 20S' };
    const tierLabel = tierLabels[Number(difficulty)] || 'NORMAL 45S';
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'lb-loading-row';
    emptyMsg.textContent = `NO ${tierLabel} SCORES YET - CLAIM #1!`;
    leaderboardList.appendChild(emptyMsg);
  }
}

/**
 * Synchronizes application settings to DIP switch inputs and UI indicators
 * @param {object} settings
 * @param {boolean} isMuted
 * @param {boolean} simulateOutage
 */
export function applySettingsToUI(settings, isMuted, simulateOutage) {
  // 1. Audio Mute State
  if (sfxToggleBtn) {
    const labelSpan = document.createElement('span');
    labelSpan.className = 'btn-label';
    labelSpan.textContent = isMuted ? 'SFX OFF' : 'SFX';
    sfxToggleBtn.replaceChildren(
      buildPixelSvg(isMuted ? SPEAKER_OFF_RECTS : SPEAKER_ON_RECTS, 14),
      labelSpan
    );
    sfxToggleBtn.classList.toggle('muted', isMuted);
  }
  if (settingSfxToggle) {
    settingSfxToggle.textContent = settings.sfxEnabled ? 'ON' : 'OFF';
    settingSfxToggle.classList.toggle('active-off', !settings.sfxEnabled);
  }

  // 2. Master Volume
  if (settingVolumeSlider) settingVolumeSlider.value = settings.volume;
  if (settingVolumeVal) settingVolumeVal.textContent = settings.volume + '%';

  // 3. Timer Difficulty (Two-way sync: Settings select + Home panel pills)
  if (settingDifficultySelect) {
    settingDifficultySelect.value = String(settings.timerDifficulty);
  }
  if (homeDifficultyBtns && homeDifficultyBtns.length > 0) {
    homeDifficultyBtns.forEach((btn) => {
      const isActive = Number(btn.dataset.difficulty) === Number(settings.timerDifficulty);
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  // 4. CRT Scanlines
  document.body.classList.toggle('no-scanlines', !settings.crtEnabled);
  if (settingCrtToggle) {
    settingCrtToggle.textContent = settings.crtEnabled ? 'ON' : 'OFF';
    settingCrtToggle.classList.toggle('active-off', !settings.crtEnabled);
  }

  // 5. Screen Shake / Damage VFX
  if (settingVfxToggle) {
    settingVfxToggle.textContent = settings.vfxEnabled ? 'ON' : 'OFF';
    settingVfxToggle.classList.toggle('active-off', !settings.vfxEnabled);
  }

  // 6. Outage Simulation & Lobby Status Badge
  if (settingApiToggle) {
    settingApiToggle.textContent = simulateOutage ? 'LOCAL CACHE' : 'LIVE FEED';
    settingApiToggle.classList.toggle('active-off', simulateOutage);
  }
  const browserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  updateConnectionStatus(Boolean(simulateOutage) || browserOffline);
  updateApiStatusPill(simulateOutage ? 'FALLBACK_CACHE' : 'LIVE_MARCCONRAD', simulateOutage);
}

/**
 * Shows the Game Over modal with formatted score
 * @param {number} finalScore
 */
export function showGameOverModal(finalScore) {
  if (modalScoreText) {
    modalScoreText.textContent = `FINAL SCORE: ${String(finalScore).padStart(4, '0')} PTS`;
  }
  if (gameOverModal) {
    gameOverModal.classList.remove('hidden');
  }
}

/**
 * Hides the Game Over modal
 */
export function hideGameOverModal() {
  if (gameOverModal) {
    gameOverModal.classList.add('hidden');
  }
}

/**
 * Shows the Settings DIP Switches modal
 */
export function showSettingsModal() {
  if (settingsModal) {
    settingsModal.classList.remove('hidden');
  }
}

/**
 * Hides the Settings DIP Switches modal
 */
export function hideSettingsModal() {
  if (settingsModal) {
    settingsModal.classList.add('hidden');
  }
}

/**
 * Displays an auto-dismissing arcade toast banner without exposing internal logs.
 * @param {string} message
 * @param {'info'|'warning'|'error'} [variant='info']
 */
export function showToast(message, variant = 'info') {
  let container = document.getElementById('arcade-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'arcade-toast-container';
    container.className = 'arcade-toast-container';
    document.body.appendChild(container);
  }

  const allowedVariants = ['info', 'warning', 'error'];
  const safeVariant = allowedVariants.includes(variant) ? variant : 'info';

  const toast = document.createElement('div');
  toast.className = `arcade-toast arcade-toast-${safeVariant}`;
  toast.setAttribute('role', 'status');
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('arcade-toast-hide');
    setTimeout(() => {
      if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300);
  }, 3200);
}
