// ====================================================
// File: src/controllers/authController.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Authentication workflows, session binding, and credential security designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All cryptographic flows and security policies verified by the Author.
//
// External References & Documentation:
// - bcryptjs (Password Hashing): https://github.com/dcodeIO/bcrypt.js
// - express-session Virtual Identity: https://expressjs.com/en/resources/middleware/session.html
// ====================================================

// Import bcryptjs library for secure one-way password hashing
const bcrypt = require('bcryptjs');

// Import SQLite database instance from our model layer
const db = require('../models/db');

// Cost factor for bcrypt key derivation (determines hashing complexity)
const SALT_ROUNDS = 10;

// Strict credential policy patterns for XSS defense and bcrypt compatibility
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const PASSWORD_HAS_LETTER = /[a-zA-Z]/;
const PASSWORD_HAS_NUMBER = /[0-9]/;

// Controller method to register a new user in the persistent database
exports.register = async (req, res) => {
  // Extract proposed username and plaintext password from request body
  const { username, password } = req.body || {};

  // Validate that both username and password are valid non-empty strings
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Username and password must be valid text values'
    });
  }

  const cleanUsername = username.trim();

  // Enforce strict username format to prevent XSS payloads, whitespace, and malformed handles
  if (!USERNAME_REGEX.test(cleanUsername)) {
    return res.status(400).json({
      success: false,
      message: 'Username must be 3-20 characters (letters, numbers, and underscores only)'
    });
  }

  // Enforce password length bounds (8 chars minimum; 72 bytes maximum per bcrypt limit)
  if (password.length < 8 || password.length > 72 || Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({
      success: false,
      message: 'Password must be between 8 and 72 characters'
    });
  }

  // Enforce complexity: at least one letter and one number
  if (!PASSWORD_HAS_LETTER.test(password) || !PASSWORD_HAS_NUMBER.test(password)) {
    return res.status(400).json({
      success: false,
      message: 'Password must contain at least one letter and one number'
    });
  }

  try {
    // Generate salt and hash plaintext password asynchronously using bcrypt
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // SQL query using parameterized placeholders (?) to prevent SQL injection attacks
    const sql = 'INSERT INTO users (username, password_hash) VALUES (?, ?)';

    // Execute INSERT query against SQLite database with bound parameters
    db.run(sql, [cleanUsername, passwordHash], function (err) {
      // Check if error occurred during database insertion
      if (err) {
        // Check if error was caused by UNIQUE constraint violation (duplicate user)
        if (err.message.includes('UNIQUE')) {
          // Return HTTP 409 Conflict if username already exists in database
          return res.status(409).json({ success: false, message: 'Username is already taken' });
        }
        // Return HTTP 500 Internal Server Error for other database failures
        return res.status(500).json({ success: false, message: 'Database error during registration' });
      }

      // Return HTTP 201 Created on successful user registration
      return res.status(201).json({ success: true, message: 'Registration successful! You may now log in.' });
    });
  } catch (error) {
    // Handle unexpected cryptographic hashing errors
    return res.status(500).json({ success: false, message: 'Cryptographic hashing failed' });
  }
};

// Controller method to authenticate user and establish virtual identity session
exports.login = (req, res) => {
  // Extract submitted username and plaintext password from request body
  const { username, password } = req.body || {};

  // Validate that both fields are non-empty strings
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    // Return HTTP 400 Bad Request if missing fields
    return res.status(400).json({ success: false, message: 'Username and password are required' });
  }

  const cleanUsername = username.trim();

  // Parameterized SQL query to look up user record by username
  const sql = 'SELECT * FROM users WHERE username = ?';

  // Execute single-row SELECT query against SQLite database
  db.get(sql, [cleanUsername], async (err, user) => {
    // Check for database read errors
    if (err) {
      // Return HTTP 500 if database query failed
      return res.status(500).json({ success: false, message: 'Database query error' });
    }

    // Check if user was not found in the database
    if (!user) {
      // Return HTTP 401 Unauthorized for unknown username
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    // Securely compare submitted plaintext password against stored bcrypt hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    // Check if password verification failed
    if (!isPasswordValid) {
      // Return HTTP 401 Unauthorized for incorrect password
      return res.status(401).json({ success: false, message: 'Invalid username or password' });
    }

    // Prevent Session Fixation by regenerating the session ID upon successful authentication
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        console.error('Session regeneration failed:', regenErr);
        return res.status(500).json({ success: false, message: 'Session initialization failed' });
      }

      // Bind authenticated username to server-side session tied to new cookie ID
      req.session.username = user.username;

      // Explicitly persist regenerated session before returning JSON response
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error('Session save failed:', saveErr);
          return res.status(500).json({ success: false, message: 'Session persistence failed' });
        }

        return res.json({ success: true, message: 'Login successful!', username: user.username });
      });
    });
  });
};

// Controller method to inspect current virtual identity session status
exports.checkSession = (req, res) => {
  // Check if session contains an authenticated username
  if (req.session && req.session.username) {
    // Return active logged-in state and current username
    return res.json({ loggedIn: true, username: req.session.username });
  }
  // Return logged-out state if no valid session cookie exists
  return res.json({ loggedIn: false });
};

// Controller method to destroy session and revoke virtual identity
exports.logout = (req, res) => {
  // Destroy session data in server-side session store
  req.session.destroy((err) => {
    // Clear session cookie from client browser using matching security flags
    res.clearCookie('connect.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    });
    if (err) {
      return res.status(500).json({ success: false, message: 'Failed to terminate session' });
    }
    // Return confirmation of session termination
    return res.json({ success: true, message: 'Logged out successfully' });
  });
};
