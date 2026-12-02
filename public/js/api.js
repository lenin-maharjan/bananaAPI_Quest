// ====================================================
// File: public/js/api.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - REST client service layer and asynchronous error handling designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All API contracts and request/response payloads verified by the Author.
//
// External References & Documentation:
// - Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
// ====================================================

import { emitEvent } from './eventBus.js';

/**
 * Shared protected fetch wrapper: detects HTTP 401 session expiration,
 * emits 'auth-expired' on eventBus before throwing, and parses JSON safely.
 * @param {string} url
 * @param {RequestInit} [options]
 * @param {string} [fallbackError='Request failed']
 * @returns {Promise<any>}
 */
async function protectedFetchJson(url, options, fallbackError = 'Request failed') {
  const res = await fetch(url, options);
  if (res.status === 401) {
    emitEvent('auth-expired', { endpoint: url, status: 401 });
    const authErr = new Error(`HTTP 401: Session expired (${url})`);
    authErr.isAuthExpired = true;
    throw authErr;
  }
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const err = new Error(errorData.message || `HTTP ${res.status}: ${fallbackError}`);
    err.status = res.status;
    err.data = errorData;
    throw err;
  }
  return await res.json();
}

/**
 * Checks for an active server-side virtual identity session
 * @returns {Promise<{ loggedIn: boolean, username?: string }>}
 */
export async function checkSession() {
  const res = await fetch('/api/session');
  return await res.json();
}

/**
 * Registers a new user account with bcrypt password hashing
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{ success: boolean, message: string }>}
 */
export async function register(username, password) {
  const res = await fetch('/api/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  return await res.json();
}

/**
 * Authenticates user credentials and establishes server session
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{ success: boolean, message?: string, username?: string }>}
 */
export async function login(username, password) {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  });
  return await res.json();
}

/**
 * Destroys current session cookie and revokes authentication
 * @returns {Promise<{ success: boolean, message?: string }>}
 */
export async function logout() {
  const res = await fetch('/api/logout', { method: 'POST' });
  return await res.json();
}

/**
 * Initializes authoritative server-side game state (score, streak, lives, difficulty)
 * @param {number} [difficulty=45]
 * @returns {Promise<{ success: boolean, score: number, streak: number, lives: number, difficulty: number }>}
 */
export async function startGame(difficulty = 45) {
  return protectedFetchJson('/api/game/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ difficulty })
  }, 'Failed to start game');
}

/**
 * Fetches a banana puzzle from backend pre-fetch queue or fallback bank
 * @param {boolean} [simulateOutage=false]
 * @returns {Promise<{ question: string, source: string, prefetched: boolean, nextQuestionHint?: string }>}
 */
export async function fetchPuzzle(simulateOutage = false) {
  const query = simulateOutage ? '?simulateOutage=true' : '';
  return protectedFetchJson('/api/puzzle' + query, undefined, 'Failed to fetch puzzle');
}

/**
 * Validates player's guess against session solution on backend
 * @param {number|string} guess
 * @returns {Promise<{ correct: boolean, message: string, pointsEarned?: number, totalScore?: number, streak?: number, livesLeft?: number }>}
 */
export async function checkAnswer(guess) {
  return protectedFetchJson('/api/check-answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guess })
  }, 'Failed to check answer');
}

/**
 * Persists server-verified player final score into SQLite database
 * @returns {Promise<{ success: boolean, message?: string, scoreId?: number, username?: string, score?: number }>}
 */
export async function submitScore() {
  return protectedFetchJson('/api/score', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  }, 'Failed to save score');
}

/**
 * Queries top 5 high scores per player from SQLite database (optionally filtered by difficulty)
 * @param {number|string|null} [difficulty=null]
 * @returns {Promise<{ success: boolean, difficulty?: number|string, leaderboard: Array<{ username: string, high_score: number, difficulty?: number }>, leaderboards?: Record<string, Array<{ username: string, high_score: number, difficulty: number }>> }>}
 */
export async function fetchLeaderboard(difficulty = null) {
  const query = difficulty !== null && difficulty !== undefined
    ? `?difficulty=${encodeURIComponent(difficulty)}`
    : '';
  return protectedFetchJson(`/api/leaderboard${query}`, undefined, 'Failed to fetch leaderboard');
}
