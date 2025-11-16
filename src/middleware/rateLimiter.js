const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 300, // max 300 requests per IP
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = limiter;
