// ====================================================
// File: public/js/app.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Architecture, event coordination, and client flow designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All logic manually reviewed, debugged, and verified by the Author.
//
// External References & Documentation:
// - EventTarget / CustomEvent (Pub/Sub): https://developer.mozilla.org/en-US/docs/Web/API/EventTarget
// - Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
// ====================================================

import * as audio from './audio.js';
import * as api from './api.js';
import * as ui from './ui.js';
import * as settings from './settings.js';
import * as gameState from './gameState.js';
import { emitEvent, onEvent } from './eventBus.js';

const on = (el, evt, fn) => el && el.addEventListener(evt, fn);
let lastApiSource = null;
let activeLeaderboardDifficulty = 45;
let leaderboardsByDifficulty = null;
let currentRound = 0;

const notifyApiModeToast = (isOffline) => {
  lastApiSource = isOffline ? 'FALLBACK_CACHE' : 'LIVE_MARCCONRAD';
  ui.showToast(isOffline ? 'OFFLINE CACHE ENGAGED — PLAYING LOCAL BACKUP' : 'CONNECTED TO LIVE BANANA API', isOffline ? 'warning' : 'info');
};

// --- Settings & UI Synchronization ---
function syncSettingsUI() {
  const cur = settings.getSettings();
  audio.setAudioMuted(!cur.sfxEnabled); audio.setSfxEnabled(cur.sfxEnabled); audio.setAudioVolume(cur.volume);
  ui.applySettingsToUI(cur, !cur.sfxEnabled, cur.simulateOutage);
}

const initSettings = () => { settings.loadSavedSettings(); activeLeaderboardDifficulty = settings.getTimerDifficulty(); syncSettingsUI(); };
const toggleSfx = () => { const sfx = settings.toggleSfxEnabled(); settings.saveSettingsToStorage(); syncSettingsUI(); return sfx; };

// --- Leaderboard & Session Management ---
function renderActiveLeaderboard(diff = activeLeaderboardDifficulty) {
  activeLeaderboardDifficulty = [20, 45, 60].includes(Number(diff)) ? Number(diff) : 45;
  ui.setActiveLeaderboardTab(activeLeaderboardDifficulty);
  if (leaderboardsByDifficulty) ui.renderLeaderboard(leaderboardsByDifficulty[String(activeLeaderboardDifficulty)] || [], activeLeaderboardDifficulty);
}

async function refreshLeaderboard() {
  try {
    const data = await api.fetchLeaderboard(activeLeaderboardDifficulty);
    if (!data.success) return;
    if (data.leaderboards) leaderboardsByDifficulty = data.leaderboards;
    ui.renderLeaderboard(data.leaderboards ? (data.leaderboards[String(activeLeaderboardDifficulty)] || []) : data.leaderboard, activeLeaderboardDifficulty);
  } catch (err) { console.error('Failed to fetch leaderboard:', err); }
}

async function checkExistingSession() {
  try {
    const res = await api.checkSession();
    if (res.loggedIn) emitEvent('auth-success', { username: res.username, reconnected: true });
    else {
      ui.switchView('login');
      ui.updateTelemetry({ source: 'STANDBY', prefetched: null, rttMs: null, sessionState: 'GUEST' });
    }
  } catch {
    ui.switchView('login');
    ui.updateTelemetry({ source: 'STANDBY', prefetched: null, rttMs: null, sessionState: 'GUEST' });
  }
}

function stopActiveRound() {
  gameState.clearAutoAdvance();
  gameState.stopTimerInterval();
  if (ui.puzzleImg) ui.puzzleImg.onload = ui.puzzleImg.onerror = null;
  ui.timerDisplay?.classList.remove('panic-pulse');
  ui.clearFeedbackBanner();
  ui.clearKeypadHighlights();
  ui.updateTelemetry({ source: 'STANDBY', prefetched: null });
}

function toggleOutageMode(onlyIfInGame = false) {
  gameState.clearAutoAdvance();
  const outage = settings.toggleSimulateOutage();
  settings.saveSettingsToStorage();
  syncSettingsUI();
  audio.playArcadeSound('click');
  notifyApiModeToast(outage);
  if (!onlyIfInGame || (ui.gameSection && !ui.gameSection.classList.contains('hidden'))) loadPuzzle();
}

async function performLogout() {
  audio.playArcadeSound('click');
  try { await api.logout(); } catch (err) { console.error('Logout error:', err); }
  stopActiveRound();
  emitEvent('auth-logout', { status: 'SESSION_DESTROYED' });
}

// --- Gameplay Flow ---
async function startArcadeRun(mode) {
  const difficulty = settings.getTimerDifficulty();
  gameState.resetRunState(difficulty);
  try { await api.startGame(difficulty); } catch (err) {
    if (err?.isAuthExpired) return;
    console.error('Failed to initialize server run state:', err);
    ui.showToast('SERVER ERROR STARTING RUN — PLEASE RETRY', 'error');
    ui.switchView('dashboard');
    return;
  }
  emitEvent('game-start', { mode, player: ui.dashUserSpan?.textContent || 'PLAYER_1', timestamp: Date.now() });
  loadPuzzle();
}

function startRoundTimer() {
  const maxSeconds = settings.getTimerDifficulty();
  ui.setGuessControlsDisabled(false);
  ui.updateTimerDisplay(maxSeconds, false, maxSeconds);
  gameState.startTimerInterval(
    maxSeconds,
    (sec) => emitEvent('timer-tick', { seconds: sec }),
    () => emitEvent('timer-expired', { status: 'TIMEOUT' })
  );
}

async function loadPuzzle() {
  gameState.clearAutoAdvance();
  if (gameState.isLoading()) return;
  gameState.setIsLoading(true);
  ui.setPuzzleLoading(true);
  const outage = settings.isSimulateOutage();
  ui.setFeedbackBanner(outage ? 'SIMULATING OUTAGE: ENGAGING BACKUP CACHE...' : 'FETCHING PUZZLE FROM FAST BUFFER...', 'info', false);

  try {
    const t0 = performance.now();
    const data = await api.fetchPuzzle(outage);
    const rttMs = Math.round(performance.now() - t0);
    if (data.nextQuestionHint) new Image().src = data.nextQuestionHint;
    emitEvent('puzzle-loaded', {
      imageUrl: data.question,
      source: data.source || 'LIVE_MARCCONRAD',
      prefetched: Boolean(data.prefetched),
      rttMs
    });
  } catch (err) {
    ui.setPuzzleLoading(false);
    if (!err?.isAuthExpired) ui.setFeedbackBanner('ERROR LOADING PUZZLE', 'miss', true);
  } finally { gameState.setIsLoading(false); }
}

function handleCorrectGuess(detail) {
  gameState.stopTimerInterval();
  ui.timerDisplay?.classList.remove('panic-pulse');
  audio.playArcadeSound('correct');
  const streak = gameState.setStreak(detail.streak ?? gameState.getStreak() + 1);
  const newScore = gameState.setScore(detail.totalScore ?? gameState.getScore());
  const pointsEarned = detail.pointsEarned ?? 100;
  const streakBonus = streak > 1 ? (streak - 1) * 50 : 0;
  const timeBonus = Math.max(0, pointsEarned - 100 - streakBonus);
  const mathBreakdown = pointsEarned >= 100 + streakBonus
    ? (streakBonus > 0 ? `100 BASE + ${timeBonus} TIME + ${streakBonus} STREAK` : `100 BASE + ${timeBonus} TIME`)
    : '100 BASE + TIME/STREAK BONUS';
  ui.updateStreakDisplay(streak);
  ui.updateScoreDisplay(newScore);
  ui.triggerScreenHeal(settings.isVfxEnabled());
  ui.highlightKeypadResult(null, detail.guess, 900);
  const bonus = streak > 1 ? `+${pointsEarned} PTS (${streak}X COMBO!)` : `+${pointsEarned} PTS!`;
  ui.showFloatingPoints(bonus);
  if (streak >= 2) audio.playArcadeSound('streak');
  emitEvent('streak-updated', { streak, totalScore: newScore });
  ui.setGuessControlsDisabled(true);

  let isFirstTick = true;
  gameState.scheduleAutoAdvance(() => loadPuzzle(), 1500, (sec) => {
    ui.setFeedbackBanner(`HIT! +${pointsEarned} PTS (${mathBreakdown}) · NEXT IN ${sec}S`, 'hit', isFirstTick);
    isFirstTick = false;
  });
}

function handleIncorrectGuess(detail) {
  audio.playArcadeSound('wrong');
  gameState.resetStreak();
  ui.updateStreakDisplay(0);
  ui.triggerScreenShake(settings.isVfxEnabled());
  ui.highlightKeypadResult(detail.guess, detail.correctAnswer, 1400);
  emitEvent('streak-updated', { streak: 0, reset: true });
  const livesLeft = gameState.setLives(detail.livesLeft ?? Math.max(0, gameState.getLives() - 1));
  if (detail.totalScore !== undefined) ui.updateScoreDisplay(gameState.setScore(detail.totalScore));
  ui.updateLivesDisplay(livesLeft);
  gameState.stopTimerInterval();
  ui.timerDisplay?.classList.remove('panic-pulse');
  ui.setGuessControlsDisabled(true);

  const hasAnswer = detail.correctAnswer !== undefined && detail.correctAnswer !== null;
  const correctAns = hasAnswer ? detail.correctAnswer : '?';
  const lifeWord = livesLeft === 1 ? 'LIFE' : 'LIVES';

  if (livesLeft > 0) {
    let isFirstTick = true;
    gameState.scheduleAutoAdvance(() => loadPuzzle(), 3000, (sec) => {
      ui.setFeedbackBanner(
        `MISS! ANSWER WAS ${correctAns} (${livesLeft} ${lifeWord} LEFT) · NEXT IN ${sec}S`,
        'miss',
        isFirstTick
      );
      isFirstTick = false;
    });
  } else {
    gameState.clearAutoAdvance();
    ui.setFeedbackBanner(
      hasAnswer
        ? `GAME OVER! ANSWER WAS ${correctAns} · ZERO LIVES REMAINING.`
        : 'GAME OVER! ZERO LIVES REMAINING.',
      'miss',
      true
    );
    emitEvent('game-over', { reason: 'OUT_OF_LIVES', finalScore: gameState.getScore(), timestamp: Date.now() });
  }
}

// --- Custom Event Subscribers (Isolated EventTarget Pub/Sub) ---
onEvent('timer-tick', (e) => {
  const isPanic = e.detail.seconds <= 10 && e.detail.seconds > 0;
  ui.updateTimerDisplay(e.detail.seconds, isPanic, settings.getTimerDifficulty());
  if (isPanic) audio.playArcadeSound('tick');
});

onEvent('timer-expired', () => {
  ui.updateTimerDisplay(0, false, settings.getTimerDifficulty());
  if (ui.timerDisplay) ui.timerDisplay.textContent = 'TIME EXPIRED!';
  gameState.setLives(0);
  gameState.resetStreak();
  ui.updateLivesDisplay(0);
  ui.updateStreakDisplay(0);
  ui.submitGuessBtn.disabled = ui.guessInput.disabled = true;
  ui.triggerScreenShake(settings.isVfxEnabled());
  emitEvent('game-over', { reason: 'TIME_EXPIRED', finalScore: gameState.getScore(), timestamp: Date.now() });
});

onEvent('auth-success', (e) => {
  ui.switchView('dashboard');
  refreshLeaderboard();
  ui.updateTelemetry({ source: 'STANDBY', prefetched: null, rttMs: null, sessionState: 'SID VERIFIED' });
  if (ui.dashUserSpan) ui.dashUserSpan.textContent = e.detail.username;
  if (ui.currentUserSpan) ui.currentUserSpan.textContent = e.detail.username;
  if (ui.authMessage) ui.authMessage.textContent = '';
});

function resetToLoginView() { stopActiveRound(); currentRound = 0; leaderboardsByDifficulty = null; ui.resetStageToLogin(); gameState.resetStreak(); ui.updateStreakDisplay(0); }

onEvent('auth-logout', resetToLoginView);
onEvent('auth-expired', () => { resetToLoginView(); ui.showToast('SESSION EXPIRED — PLEASE LOG IN AGAIN', 'warning'); });

onEvent('puzzle-loaded', (e) => {
  if (!ui.gameSection || ui.gameSection.classList.contains('hidden')) return;
  gameState.clearAutoAdvance();
  currentRound += 1;
  ui.updateRoundBadge(currentRound);
  ui.guessContainer?.classList.remove('hidden');
  ui.submitGuessBtn.disabled = ui.guessInput.disabled = false;
  ui.guessInput.value = '';
  ui.clearFeedbackBanner();
  ui.clearKeypadHighlights();
  ui.guessInput.focus();
  ui.timerDisplay?.classList.remove('panic-pulse');
  const maxSeconds = settings.getTimerDifficulty();
  ui.updateTimerDisplay(maxSeconds, false, maxSeconds);

  let roundStarted = false;
  if (ui.puzzleImg) {
    ui.puzzleImg.onload = () => {
      ui.setPuzzleLoading(false);
      ui.puzzleImg.classList.remove('hidden');
      if (!ui.gameSection || ui.gameSection.classList.contains('hidden')) return;
      if (!roundStarted) {
        roundStarted = true;
        startRoundTimer();
      }
    };
    ui.puzzleImg.onerror = () => {
      ui.setPuzzleLoading(false);
      ui.puzzleImg.classList.add('hidden');
      ui.setGuessControlsDisabled(false);
      ui.setFeedbackBanner('IMAGE LOAD FAILED — CLICK SKIP PUZZLE', 'miss');
    };
    ui.puzzleImg.src = e.detail.imageUrl;
  } else {
    startRoundTimer();
  }

  const source = e.detail.source || 'LIVE_MARCCONRAD';
  if (source === 'FALLBACK_CACHE' && lastApiSource !== 'FALLBACK_CACHE') notifyApiModeToast(true);
  else if (source !== 'FALLBACK_CACHE' && lastApiSource === 'FALLBACK_CACHE') notifyApiModeToast(false);
  else lastApiSource = source;
  ui.updateApiStatusPill(source, settings.isSimulateOutage());
  ui.updateTelemetry({
    source,
    prefetched: Boolean(e.detail.prefetched),
    rttMs: e.detail.rttMs,
    sessionState: 'SID VERIFIED'
  });
});

onEvent('guess-evaluated', (e) => (e.detail.correct ? handleCorrectGuess : handleIncorrectGuess)(e.detail));

onEvent('game-start', () => {
  currentRound = 0;
  ui.updateRoundBadge(1);
  gameState.resetRunState(settings.getTimerDifficulty());
  ui.updateLivesDisplay(gameState.getLives()); ui.updateScoreDisplay(gameState.getScore()); ui.updateStreakDisplay(gameState.getStreak());
  ui.timerDisplay?.classList.remove('panic-pulse');
});

onEvent('game-over', async (e) => {
  audio.playArcadeSound('gameover'); ui.timerDisplay?.classList.remove('panic-pulse');
  gameState.resetStreak(); ui.updateStreakDisplay(0);
  let finalScore = e.detail.finalScore ?? gameState.getScore();
  try {
    const data = await api.submitScore();
    if (data.success) {
      finalScore = data.score ?? finalScore;
      gameState.setScore(finalScore); ui.updateScoreDisplay(finalScore);
      emitEvent('score-saved', { score: finalScore, dbRecord: data.scoreId, username: data.username, difficulty: data.difficulty });
    }
  } catch (err) { console.error('Failed to persist score:', err); }
  ui.showGameOverModal(finalScore);
});

onEvent('score-saved', (e) => {
  leaderboardsByDifficulty = null;
  const saved = e.detail.score || 0;
  const high = parseInt(ui.marqueeHigh ? ui.marqueeHigh.textContent : '0', 10) || 0;
  if (saved > high && ui.marqueeHigh) ui.marqueeHigh.textContent = String(saved).padStart(6, '0');
});

// --- DOM Event Wiring ---
on(ui.sfxToggleBtn, 'click', () => { if (toggleSfx()) audio.playArcadeSound('coin'); });
on(ui.apiStatusPill, 'click', () => toggleOutageMode(false));
on(ui.settingsBtn, 'click', () => { audio.playArcadeSound('click'); syncSettingsUI(); ui.showSettingsModal(); });
on(ui.settingsCloseX, 'click', () => { audio.playArcadeSound('click'); ui.hideSettingsModal(); });
on(ui.settingsModal, 'click', (e) => e.target === ui.settingsModal && (audio.playArcadeSound('click'), ui.hideSettingsModal()));
on(ui.settingSfxToggle, 'click', () => { toggleSfx(); audio.playArcadeSound('click'); });
on(ui.settingVolumeSlider, 'input', (e) => { settings.updateSetting('volume', +e.target.value); audio.setAudioVolume(+e.target.value); syncSettingsUI(); });
on(ui.settingVolumeSlider, 'change', () => audio.playArcadeSound('click'));
function applyDifficultySelection(diff) { settings.updateSetting('timerDifficulty', diff); settings.saveSettingsToStorage(); syncSettingsUI(); audio.playArcadeSound('click'); emitEvent('settings-updated', { timerDifficulty: diff }); renderActiveLeaderboard(diff); }

on(ui.settingDifficultySelect, 'change', (e) => applyDifficultySelection(+e.target.value));
ui.homeDifficultyBtns?.forEach((btn) => on(btn, 'click', () => applyDifficultySelection(parseInt(btn.dataset.difficulty, 10))));
ui.leaderboardTabBtns?.forEach((btn) => on(btn, 'click', () => { audio.playArcadeSound('click'); renderActiveLeaderboard(parseInt(btn.dataset.lbDifficulty, 10)); if (!leaderboardsByDifficulty) refreshLeaderboard(); }));
on(ui.settingCrtToggle, 'click', () => { settings.toggleCrtEnabled(); syncSettingsUI(); audio.playArcadeSound('click'); });
on(ui.settingVfxToggle, 'click', () => { settings.toggleVfxEnabled(); syncSettingsUI(); audio.playArcadeSound('click'); });
on(ui.settingApiToggle, 'click', () => toggleOutageMode(true));
on(ui.settingsSaveBtn, 'click', () => { settings.saveSettingsToStorage(); ui.hideSettingsModal(); audio.playArcadeSound('coin'); });

on(ui.modalRetryBtn, 'click', () => { audio.playArcadeSound('coin'); ui.hideGameOverModal(); startArcadeRun('ARCADE_RETRY'); });
on(ui.modalMenuBtn, 'click', () => { audio.playArcadeSound('click'); ui.hideGameOverModal(); ui.updateTelemetry({ source: 'STANDBY', prefetched: null }); ui.switchView('dashboard'); refreshLeaderboard(); });

ui.keypadButtons?.forEach((btn) => on(btn, 'click', () => {
  if (ui.submitGuessBtn.disabled || gameState.isSubmittingGuess()) return;
  audio.playArcadeSound('click'); ui.guessInput.value = btn.dataset.val; ui.submitGuessBtn.click();
}));

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (ui.settingsModal && !ui.settingsModal.classList.contains('hidden')) return ui.hideSettingsModal();
    if (ui.gameOverModal && !ui.gameOverModal.classList.contains('hidden')) return ui.modalMenuBtn?.click();
    return;
  }
  const inGame = ui.gameSection && !ui.gameSection.classList.contains('hidden');
  const modalOpen = (ui.gameOverModal && !ui.gameOverModal.classList.contains('hidden')) || (ui.settingsModal && !ui.settingsModal.classList.contains('hidden'));
  if (!inGame || modalOpen) return;
  if (e.key >= '0' && e.key <= '9' && !ui.submitGuessBtn.disabled && !gameState.isSubmittingGuess()) {
    e.preventDefault();
    const keyBtn = document.querySelector(`.keypad-btn[data-val="${e.key}"]`);
    if (keyBtn) { keyBtn.classList.add('is-pressed'); setTimeout(() => keyBtn.classList.remove('is-pressed'), 140); }
    audio.playArcadeSound('click'); ui.guessInput.value = e.key; ui.submitGuessBtn.click();
  } else if (e.key.toLowerCase() === 'f') ui.apiStatusPill?.click();
});

on(ui.guessInput, 'input', (e) => {
  const s = e.target.value.replace(/[^0-9]/g, '');
  e.target.value = s.length > 0 ? s.slice(-1) : '';
  if (e.target.value && !ui.submitGuessBtn.disabled && !gameState.isSubmittingGuess()) { audio.playArcadeSound('click'); ui.submitGuessBtn.click(); }
});
on(ui.guessInput, 'keydown', (e) => e.key === 'Enter' && !ui.submitGuessBtn.disabled && !gameState.isSubmittingGuess() && (e.preventDefault(), ui.submitGuessBtn.click()));
on(ui.togglePasswordBtn, 'click', () => { audio.playArcadeSound('click'); ui.togglePasswordVisibility(); });
on(ui.modeLoginTab, 'click', () => { audio.playArcadeSound('click'); ui.setAuthMode('login'); });
on(ui.modeRegisterTab, 'click', () => { audio.playArcadeSound('click'); ui.setAuthMode('register'); ui.usernameInput?.focus(); });
on(ui.usernameInput, 'keydown', (e) => e.key === 'Enter' && (e.preventDefault(), ui.passwordInput?.focus()));
on(ui.passwordInput, 'keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (ui.confirmPasscodeGroup && !ui.confirmPasscodeGroup.classList.contains('hidden')) {
    ui.confirmPasswordInput?.focus();
  } else {
    ui.loginBtn?.click();
  }
});
on(ui.confirmPasswordInput, 'keydown', (e) => e.key === 'Enter' && (e.preventDefault(), ui.registerBtn?.click()));
async function submitAuth(isLogin) {
  const [u, p] = [ui.usernameInput.value.trim(), ui.passwordInput.value];
  if (!u || !p) return ui.setAuthFeedback('ENTER USERNAME & PASSWORD!');
  if (!isLogin) {
    const confirmPass = ui.confirmPasswordInput ? ui.confirmPasswordInput.value : '';
    if (confirmPass !== p) {
      return ui.setAuthFeedback('PASSCODES DO NOT MATCH!');
    }
  }
  try {
    const data = isLogin ? await api.login(u, p) : await api.register(u, p);
    ui.setAuthFeedback(data.message || (data.success ? (isLogin ? '' : 'REGISTERED') : 'FAILED'), data.success ? 'var(--arcade-green)' : 'var(--arcade-red)');
    if (data.success) {
      if (!isLogin) {
        const msg = data.message || 'REGISTRATION SUCCESSFUL! YOU MAY NOW LOG IN.';
        ui.setAuthMode('login');
        ui.setAuthFeedback(msg, 'var(--arcade-green)');
      }
      emitEvent(isLogin ? 'auth-success' : 'auth-register', { username: u, ...data });
    }
  } catch { ui.setAuthFeedback('NETWORK ERROR DURING AUTHENTICATION'); }
}

on(ui.registerBtn, 'click', () => { audio.playArcadeSound('click'); submitAuth(false); });
on(ui.loginBtn, 'click', () => { audio.playArcadeSound('coin'); submitAuth(true); });
on(ui.startGameBtn, 'click', () => { audio.playArcadeSound('coin'); ui.switchView('game'); startArcadeRun('ARCADE'); });
on(ui.backToDashBtn, 'click', () => { audio.playArcadeSound('click'); stopActiveRound(); ui.switchView('dashboard'); refreshLeaderboard(); });
[ui.logoutBtn, ui.dashLogoutBtn].forEach((btn) => on(btn, 'click', performLogout));
on(ui.fetchPuzzleBtn, 'click', () => { gameState.clearAutoAdvance(); audio.playArcadeSound('click'); loadPuzzle(); });
on(ui.submitGuessBtn, 'click', async () => {
  if (gameState.isSubmittingGuess() || ui.submitGuessBtn.disabled) return;
  const guess = ui.guessInput.value.trim();
  if (!guess) return ui.setFeedbackBanner('PLEASE ENTER OR CLICK A DIGIT 0-9', 'info', true);
  gameState.setIsSubmitting(true);
  ui.setGuessControlsDisabled(true);
  try {
    const t0 = performance.now();
    const res = await api.checkAnswer(guess);
    const rttMs = Math.round(performance.now() - t0);
    ui.updateTelemetry({ rttMs });
    emitEvent('guess-evaluated', { guess: parseInt(guess, 10), ...res, correctAnswer: res.correctAnswer, rttMs });
  } catch (err) {
    console.error('Answer check error:', err);
    if (err?.data?.gameOver || err?.data?.expired) {
      stopActiveRound();
      gameState.setLives(0);
      ui.updateLivesDisplay(0);
      return emitEvent('game-over', { reason: err.data.expired ? 'TIME_EXPIRED' : 'OUT_OF_LIVES', finalScore: err.data.totalScore ?? gameState.getScore(), timestamp: Date.now() });
    }
    if (!err?.isAuthExpired) ui.showToast('CONNECTION INTERRUPTED — PLEASE RETRY', 'error');
    ui.setGuessControlsDisabled(false);
  } finally { gameState.setIsSubmitting(false); }
});

window.addEventListener('online', () => syncSettingsUI());
window.addEventListener('offline', () => { syncSettingsUI(); ui.showToast('NETWORK OFFLINE — LOCAL BACKUP READY', 'warning'); });
initSettings();
checkExistingSession();
