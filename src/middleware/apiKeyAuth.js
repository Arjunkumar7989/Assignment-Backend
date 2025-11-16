const db = require('../db');
const bcrypt = require('bcrypt');

module.exports = async function apiKeyAuth(req, res, next) {
  const apiKey = req.header('x-api-key');
  if (!apiKey) return res.status(401).json({ error: 'API key required' });

  try {
    const { rows } = await db.query('SELECT id, app_id, key_hash, is_active, expires_at FROM api_keys WHERE is_active = true');
    const match = rows.find(r => bcrypt.compareSync(apiKey, r.key_hash));

    if (!match) return res.status(401).json({ error: 'Invalid API key' });

    if (match.expires_at && new Date(match.expires_at) < new Date()) {
      return res.status(401).json({ error: 'API key expired' });
    }

    req.app_id = match.app_id;
    req.api_key_id = match.id;
    next();
  } catch (err) {
    console.error('API key auth error', err);
    res.status(500).json({ error: 'internal' });
  }
};
