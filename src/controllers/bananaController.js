// ====================================================
// File: src/controllers/bananaController.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Controller orchestration, solution validation, and scoring integration designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All validation rules and leaderboard SQL logic verified by the Author.
//
// External References & Documentation:
// - Express Response JSON API: https://expressjs.com/en/4x/api.html#res.json
// ====================================================

// Import SQLite database instance for leaderboard persistence
const db = require('../models/db');

// Import puzzle service encapsulating pre-fetch buffer, live API, and fallback bank
const puzzleService = require('../services/puzzleService');

const ALLOWED_DIFFICULTIES = [20, 45, 60];
const DEFAULT_DIFFICULTY = 45;
const INITIAL_LIVES = 3;
const ROUND_TIMEOUT_GRACE_SECONDS = 2;

function initGameSessionState(session, requestedDifficulty) {
  const parsedDifficulty = Number(requestedDifficulty);
  session.difficulty = ALLOWED_DIFFICULTIES.includes(parsedDifficulty)
    ? parsedDifficulty
    : DEFAULT_DIFFICULTY;
  session.score = 0;
  session.streak = 0;
  session.lives = INITIAL_LIVES;
  session.solution = null;
  session.puzzleIssuedAt = null;
}

function ensureGameSessionState(session) {
  if (typeof session.score !== 'number') session.score = 0;
  if (typeof session.streak !== 'number') session.streak = 0;
  if (typeof session.lives !== 'number') session.lives = INITIAL_LIVES;
  if (!ALLOWED_DIFFICULTIES.includes(session.difficulty)) {
    session.difficulty = DEFAULT_DIFFICULTY;
  }
}

/**
 * Controller method to initialize authoritative server-side game state
 */
exports.startGame = (req, res) => {
  const { difficulty } = req.body || {};
  initGameSessionState(req.session, difficulty);

  return res.json({
    success: true,
    score: req.session.score,
    streak: req.session.streak,
    lives: req.session.lives,
    difficulty: req.session.difficulty
  });
};

/**
 * Controller method to fetch puzzle:
 * Delegates business logic to puzzleService and binds solution + issue timestamp into session
 */
exports.getPuzzle = async (req, res) => {
  try {
    ensureGameSessionState(req.session);
    if (req.session.lives <= 0) {
      return res.status(400).json({
        success: false,
        gameOver: true,
        message: 'Game over: zero lives remaining. Start a new run to continue.'
      });
    }

    const simulateOutage = req.query.simulateOutage === 'true';
    const puzzle = await puzzleService.getOptimalPuzzle(simulateOutage);

    // Bind solution and timestamp into user's server-side session for authoritative scoring
    req.session.solution = puzzle.solution;
    req.session.puzzleIssuedAt = Date.now();

    // Return puzzle question asset, provenance source, and queue hints
    return res.json({
      success: true,
      question: puzzle.question,
      source: puzzle.source,
      prefetched: puzzle.prefetched,
      nextQuestionHint: puzzle.nextQuestionHint
    });
  } catch (error) {
    console.error('Controller error in getPuzzle:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve puzzle'
    });
  }
};

/**
 * Controller method to validate player's guess against session solution (single-use consumption)
 */
exports.checkAnswer = (req, res) => {
  // Edge-case guard: Verify that an active puzzle solution exists in the user's session
  if (req.session.solution === undefined || req.session.solution === null) {
    return res.status(400).json({
      success: false,
      message: 'No active puzzle. Please fetch a puzzle before submitting an answer.'
    });
  }

  // Read stored solution and timestamp locally, then clear immediately to prevent answer replay
  const solution = Number(req.session.solution);
  const issuedAt = typeof req.session.puzzleIssuedAt === 'number'
    ? req.session.puzzleIssuedAt
    : Date.now();
  req.session.solution = null;
  req.session.puzzleIssuedAt = null;

  ensureGameSessionState(req.session);

  if (req.session.lives <= 0) {
    return res.status(400).json({
      success: false,
      gameOver: true,
      livesLeft: 0,
      totalScore: req.session.score,
      message: 'Game over: zero lives remaining. Start a new run to continue.'
    });
  }

  const difficulty = req.session.difficulty;
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - issuedAt) / 1000));
  if (elapsedSeconds > difficulty + ROUND_TIMEOUT_GRACE_SECONDS) {
    req.session.streak = 0;
    req.session.lives = 0;
    return res.status(400).json({
      success: false,
      expired: true,
      gameOver: true,
      livesLeft: 0,
      totalScore: req.session.score,
      message: 'Round timer expired before answer was received.'
    });
  }

  const { guess } = req.body || {};
  const parsedGuess = parseInt(guess, 10);

  if (!Number.isNaN(parsedGuess) && parsedGuess === solution) {
    const remainingSeconds = Math.max(0, difficulty - elapsedSeconds);

    req.session.streak += 1;
    const streakBonus = req.session.streak > 1 ? (req.session.streak - 1) * 50 : 0;
    const pointsEarned = 100 + (remainingSeconds * 2) + streakBonus;
    req.session.score += pointsEarned;

    return res.json({
      correct: true,
      message: 'Correct! Well done!',
      pointsEarned,
      totalScore: req.session.score,
      streak: req.session.streak
    });
  }

  req.session.streak = 0;
  req.session.lives = Math.max(0, (req.session.lives ?? INITIAL_LIVES) - 1);

  return res.json({
    correct: false,
    correctAnswer: solution,
    message: `Incorrect! The correct answer was ${solution}`,
    livesLeft: req.session.lives,
    totalScore: req.session.score
  });
};

function queryAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

/**
 * Controller method to save authoritative server-verified score tied to authenticated user
 */
exports.saveScore = (req, res) => {
  // Retrieve authenticated username directly from server-side session (Virtual Identity)
  const username = req.session.username;

  // Strictly read score and validated difficulty from server session and ignore any client-supplied score
  const verifiedScore = Math.max(0, parseInt(req.session.score, 10) || 0);
  const difficulty = ALLOWED_DIFFICULTIES.includes(Number(req.session.difficulty))
    ? Number(req.session.difficulty)
    : DEFAULT_DIFFICULTY;

  // Reset run state immediately to prevent double-submission or post-submit play without startGame
  req.session.score = 0;
  req.session.streak = 0;
  req.session.lives = 0;
  req.session.solution = null;
  req.session.puzzleIssuedAt = null;

  // Parameterized SQL INSERT statement to prevent SQL injection
  const sql = 'INSERT INTO scores (username, score, difficulty) VALUES (?, ?, ?)';

  // Insert verified score record into SQLite database
  db.run(sql, [username, verifiedScore, difficulty], function (err) {
    if (err) {
      console.error('Error saving score to database:', err.message);
      return res.status(500).json({ success: false, message: 'Database error saving score' });
    }

    return res.json({
      success: true,
      message: 'Score successfully recorded on leaderboard!',
      scoreId: this.lastID,
      username,
      score: verifiedScore,
      difficulty
    });
  });
};

/**
 * Controller method to fetch difficulty-scoped Top 5 high scores aggregated by player
 */
exports.getLeaderboard = async (req, res) => {
  const tierSql = `
    SELECT username, MAX(score) AS high_score, difficulty
    FROM scores
    WHERE difficulty = ?
    GROUP BY username
    ORDER BY high_score DESC
    LIMIT 5
  `;
  const overallSql = `
    SELECT username, MAX(score) AS high_score
    FROM scores
    GROUP BY username
    ORDER BY high_score DESC
    LIMIT 5
  `;

  const isAllMode = String(req.query.difficulty || '').toLowerCase() === 'all';
  const selectedDiff = ALLOWED_DIFFICULTIES.includes(Number(req.query.difficulty))
    ? Number(req.query.difficulty)
    : DEFAULT_DIFFICULTY;

  try {
    const [easyRows, normalRows, hardRows, allRows] = await Promise.all([
      queryAll(tierSql, [60]),
      queryAll(tierSql, [45]),
      queryAll(tierSql, [20]),
      isAllMode ? queryAll(overallSql) : Promise.resolve(null)
    ]);

    const leaderboards = {
      '60': easyRows,
      '45': normalRows,
      '20': hardRows
    };
    const leaderboard = isAllMode ? allRows : leaderboards[String(selectedDiff)];

    return res.json({
      success: true,
      difficulty: isAllMode ? 'all' : selectedDiff,
      leaderboard,
      leaderboards
    });
  } catch (err) {
    console.error('Error fetching leaderboard:', err.message);
    return res.status(500).json({ success: false, message: 'Database error fetching leaderboard' });
  }
};

// Re-export fallback puzzle bank for backward compatibility and test verification
exports.FALLBACK_PUZZLE_BANK = puzzleService.FALLBACK_PUZZLE_BANK;
