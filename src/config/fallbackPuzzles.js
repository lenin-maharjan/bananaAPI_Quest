// ====================================================
// File: src/config/fallbackPuzzles.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Curated offline fallback cache bank and high-availability failover strategy designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All local fallback puzzle assets and verified solutions reviewed by the Author.
//
// External References & Documentation:
// - Marc Conrad's Banana API Dataset (Puzzle Assets & Original Solutions):
//   https://marcconrad.com/uob/banana/doc.php
// ====================================================

// Diverse locally cached offline fallback bank (12 unique puzzles covering solutions 0 through 9)
// Served locally via Express static middleware (/assets/fallback/...) for zero-internet resilience
const FALLBACK_PUZZLE_BANK = [
  { question: '/assets/fallback/puzzle_0.png', solution: 0 },
  { question: '/assets/fallback/puzzle_1.png', solution: 1 },
  { question: '/assets/fallback/puzzle_2.png', solution: 2 },
  { question: '/assets/fallback/puzzle_3.png', solution: 3 },
  { question: '/assets/fallback/puzzle_4.png', solution: 4 },
  { question: '/assets/fallback/puzzle_5.png', solution: 5 },
  { question: '/assets/fallback/puzzle_6.png', solution: 6 },
  { question: '/assets/fallback/puzzle_7.png', solution: 7 },
  { question: '/assets/fallback/puzzle_8.png', solution: 8 },
  { question: '/assets/fallback/puzzle_9.png', solution: 9 },
  { question: '/assets/fallback/puzzle_10.png', solution: 6 },
  { question: '/assets/fallback/puzzle_11.png', solution: 3 }
];

module.exports = {
  FALLBACK_PUZZLE_BANK
};
