// ====================================================
// File: src/server.js
// Author: Lenin Maharjan (Student ID: 2425736)
// Module: CIS046-3 Software for Enterprise AY 26/27
//
// Authorship & AI Assistance Disclosure:
// - Server architecture, middleware pipeline, and modular routing designed by the Author.
// - Implementation drafted and refactored with generative AI assistance
//   (Gemini / Google Antigravity IDE).
// - All code manually reviewed, debugged, and verified by the Author.
//
// External References & Documentation:
// - Express Framework: https://expressjs.com/
// - express-session (Session Cookies): https://github.com/expressjs/session
// ====================================================

// Import path module to resolve filesystem directories reliably
const path = require('path');

// Import the core Express framework
const express = require('express');

// Import express-session for Virtual Identity cookie handling
const session = require('express-session');

// Import modular authentication routes
const authRoutes = require('./routes/authRoutes');

// Import modular banana game and interoperability routes
const bananaRoutes = require('./routes/bananaRoutes');

// Create the main Express application instance
const app = express();

// Define server port from environment or default to 3000
const PORT = Number(process.env.PORT) || 3000;

// Load cryptographic session secret from environment with safe development-only fallback
const DEV_FALLBACK_SECRET = 'dev-only-banana-quest-fallback-secret-change-in-prod';
const SESSION_SECRET = process.env.SESSION_SECRET || DEV_FALLBACK_SECRET;
if (!process.env.SESSION_SECRET && process.env.NODE_ENV !== 'test') {
  console.warn(
    '⚠️  SECURITY WARNING: SESSION_SECRET environment variable is missing. Using development-only fallback secret.'
  );
}

// Middleware: Set HTTP security headers to mitigate MIME sniffing, clickjacking, and referrer leakage
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware: Parse incoming JSON request payloads
app.use(express.json());

// Middleware: Configure hardened Virtual Identity session cookies
app.use(session({
  // Cryptographic secret key used to sign session cookies
  secret: SESSION_SECRET,
  // Do not resave unmodified sessions
  resave: false,
  // Prevent issuing empty session cookies to unauthenticated visitors
  saveUninitialized: false,
  // Reset cookie expiration window on active authenticated requests (sliding 10-minute timeout)
  rolling: true,
  // Configure hardened browser cookie options
  cookie: {
    // Session expiration after 10 minutes of inactivity
    maxAge: 600000,
    // Protect against Cross-Site Scripting (XSS) cookie theft
    httpOnly: true,
    // Protect against Cross-Site Request Forgery (CSRF) on cross-site requests
    sameSite: 'lax',
    // Enforce HTTPS-only cookies in production deployments
    secure: process.env.NODE_ENV === 'production'
  }
}));

// Middleware: Serve static frontend files from '../public' directory relative to src/
app.use(express.static(path.join(__dirname, '../public')));

// Mount modular authentication routes under '/api' prefix
app.use('/api', authRoutes);

// Mount modular banana game routes under '/api' prefix
app.use('/api', bananaRoutes);

// Global Error Handling Middleware: Sanitizes unhandled exceptions and prevents stack trace leakage
app.use((err, req, res, next) => {
  console.error('Unhandled server exception caught by global middleware:', err.message);
  res.status(500).json({
    success: false,
    message: 'An unexpected internal server error occurred'
  });
});

// Start the HTTP server on the configured port when executed directly
if (require.main === module) {
  app.listen(PORT, () => {
    // Output confirmation to console
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

// Export Express app instance for automated testing
module.exports = app;
