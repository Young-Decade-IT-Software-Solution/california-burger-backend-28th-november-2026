/**
 * Production Cross-Origin Resource Sharing (CORS) Configuration
 * The California Burger (Saudi Arabia)
 *
 * Implements a strict, configurable allowlist to replace wildcard ('*') origins.
 * Supports:
 *  - Deployed React Admin Panel (Render)
 *  - Local development environments (Vite, React, Flutter Web)
 *  - Native Flutter mobile applications (Android / iOS) via headerless/null origin allowance
 *  - Dynamic runtime origins via ADMIN_CORS_ORIGIN and CORS_ALLOWED_ORIGINS environment variables
 */

const DEFAULT_ALLOWED_ORIGINS = [
  // Deployed Admin Panel on Render
  'https://california-burger-admin.onrender.com',
  'https://the-california-burger-admin.onrender.com',

  // Local development Vite / React / Web
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5000',
  'http://127.0.0.1:5000',

  // Local Flutter Web & Emulator environments
  'http://localhost:8080',
  'http://127.0.0.1:8080'
];

/**
 * Returns the consolidated, deduplicated array of permitted origins.
 */
function getAllowedOrigins() {
  const envOrigins = [
    process.env.ADMIN_CORS_ORIGIN,
    process.env.CORS_ALLOWED_ORIGINS,
    process.env.ALLOWED_ORIGINS
  ]
    .filter(Boolean)
    .flatMap(origin => origin.split(',').map(o => o.trim()))
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...envOrigins]));
}

/**
 * Validates whether an incoming request Origin is permitted.
 * Requests without an Origin header (e.g. Flutter mobile apps, cURL, server-to-server)
 * are permitted to allow native mobile client API interaction.
 */
function isOriginAllowed(origin) {
  if (!origin) {
    return true;
  }
  const allowed = getAllowedOrigins();
  return allowed.includes(origin);
}

/**
 * Production CORS Options configuration for Express and Socket.IO
 */
const corsOptions = {
  origin: function (origin, callback) {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    const corsError = new Error(`Origin '${origin}' is not allowed by California Burger CORS policy.`);
    corsError.statusCode = 403;
    corsError.status = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
};

module.exports = {
  DEFAULT_ALLOWED_ORIGINS,
  getAllowedOrigins,
  isOriginAllowed,
  corsOptions
};
