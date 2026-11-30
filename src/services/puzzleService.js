// ====================================================
// File: src/services/puzzleService.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Pre-fetch queue producer-consumer pattern and failover strategy designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All network timeouts, queue synchronization, and fallback logic verified by the Author.
//
// External References & Documentation:
// - Marc Conrad's Banana API: https://marcconrad.com/uob/banana/doc.php
// - AbortSignal.timeout (Fetch API): https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/timeout_static
// ====================================================

const { FALLBACK_PUZZLE_BANK } = require('../config/fallbackPuzzles');

// ====================================================
// PRODUCER-CONSUMER PRE-FETCH QUEUE (INSTANT PUZZLES)
// ====================================================
const DEFAULT_BANANA_API_URL = 'https://marcconrad.com/uob/banana/api.php?out=json';
const TARGET_POOL_SIZE = 3;
const puzzlePool = [];
let isRefilling = false;

function getBananaApiUrl() {
  return process.env.BANANA_API_URL || DEFAULT_BANANA_API_URL;
}

// Asynchronous background worker to maintain a buffer of pre-fetched puzzles
async function refillPuzzlePool() {
  if (isRefilling || puzzlePool.length >= TARGET_POOL_SIZE) {
    return;
  }
  isRefilling = true;

  try {
    while (puzzlePool.length < TARGET_POOL_SIZE) {
      const response = await fetch(getBananaApiUrl(), { signal: AbortSignal.timeout(2500) });
      if (!response.ok) break;
      const data = await response.json();
      if (data && data.question && data.solution !== undefined) {
        puzzlePool.push({ question: data.question, solution: data.solution });
      } else {
        // Prevent tight spin loops if upstream returns HTTP 200 with malformed payload
        break;
      }
    }
  } catch (err) {
    // If external network fails or times out, stop gracefully without crashing
  } finally {
    isRefilling = false;
  }
}

// Skip eager import-time external requests during automated tests
if (process.env.NODE_ENV !== 'test') {
  refillPuzzlePool();
}

// Rotate through fallback bank avoiding consecutive duplicates while keeping accurate preload hints
let lastFallbackIndex = -1;
function pickNextFallbackIndex(excludeIndex = lastFallbackIndex) {
  if (FALLBACK_PUZZLE_BANK.length <= 1) return 0;
  let nextIndex;
  do {
    nextIndex = Math.floor(Math.random() * FALLBACK_PUZZLE_BANK.length);
  } while (nextIndex === excludeIndex);
  return nextIndex;
}

let queuedFallbackIndex = pickNextFallbackIndex(-1);

function consumeFallbackPuzzle() {
  const currentIndex = queuedFallbackIndex;
  lastFallbackIndex = currentIndex;
  queuedFallbackIndex = pickNextFallbackIndex(currentIndex);
  const current = FALLBACK_PUZZLE_BANK[currentIndex];
  const nextHint = FALLBACK_PUZZLE_BANK[queuedFallbackIndex].question;
  return { puzzle: current, nextHint };
}

function getRandomFallbackPuzzle() {
  return consumeFallbackPuzzle().puzzle;
}

/**
 * Retrieves the optimal puzzle for gameplay:
 * - Checks for simulated outage requests
 * - Consumes from instant pre-fetch buffer if available
 * - Falls back to live fetch with 2500ms timeout
 * - Automatically degrades gracefully to the offline bank upon failure
 * 
 * @param {boolean} simulateOutage
 * @returns {Promise<{ question: string, solution: number, source: string, prefetched: boolean, nextQuestionHint: string|null }>}
 */
async function getOptimalPuzzle(simulateOutage = false) {
  // 1. Simulated Outage Demonstration
  if (simulateOutage === true || simulateOutage === 'true') {
    const { puzzle, nextHint } = consumeFallbackPuzzle();
    return {
      question: puzzle.question,
      solution: puzzle.solution,
      source: 'FALLBACK_CACHE',
      prefetched: false,
      nextQuestionHint: nextHint
    };
  }

  // 2. Instant Pre-Fetch Pool Consumption (< 5ms response time)
  if (puzzlePool.length > 0) {
    const puzzle = puzzlePool.shift();

    // Asynchronously refill the pool in background (non-blocking)
    refillPuzzlePool();

    return {
      question: puzzle.question,
      solution: puzzle.solution,
      source: 'LIVE_MARCCONRAD',
      prefetched: true,
      nextQuestionHint: puzzlePool[0]?.question || null
    };
  }

  // 3. Pool Empty: Fetch Live with 2500ms Timeout
  try {
    const response = await fetch(getBananaApiUrl(), { signal: AbortSignal.timeout(2500) });

    if (!response.ok) {
      throw new Error(`External API returned non-200 HTTP status: ${response.status}`);
    }

    const data = await response.json();
    if (!data || !data.question || data.solution === undefined) {
      throw new Error('External API returned malformed JSON puzzle payload');
    }

    // Trigger background refill for subsequent rounds
    refillPuzzlePool();

    return {
      question: data.question,
      solution: data.solution,
      source: 'LIVE_MARCCONRAD',
      prefetched: false,
      nextQuestionHint: puzzlePool[0]?.question || null
    };
  } catch (error) {
    // GRACEFUL DEGRADATION: Log external network failure to server console
    console.warn('⚠️ Live API unreachable. Automatically engaging 10+ puzzle fallback bank...', error.message || error);

    const { puzzle, nextHint } = consumeFallbackPuzzle();
    refillPuzzlePool();

    return {
      question: puzzle.question,
      solution: puzzle.solution,
      source: 'FALLBACK_CACHE',
      prefetched: false,
      nextQuestionHint: nextHint
    };
  }
}

module.exports = {
  getOptimalPuzzle,
  getRandomFallbackPuzzle,
  refillPuzzlePool,
  puzzlePool,
  FALLBACK_PUZZLE_BANK
};
