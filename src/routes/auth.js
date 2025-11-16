const express = require('express');
const router = express.Router();
const db = require('../db');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

// ---------------------------
// POST /api/auth/register
// ---------------------------
// Register a new app and generate an API key
router.post('/register', async (req, res) => {
  const { name, owner_email } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });

  try {
    // Create a new app entry
    const appRes = await db.query(
      'INSERT INTO apps (name, owner_email) VALUES ($1,$2) RETURNING id',
      [name, owner_email]
    );
    const appId = appRes.rows[0].id;

    // Generate API key and hash
    const rawApiKey = uuidv4() + '-' + Math.random().toString(36).slice(2);
    const hash = bcrypt.hashSync(rawApiKey, 10);

    // Store API key hash in DB
    await db.query(
      'INSERT INTO api_keys (app_id, key_hash, is_active) VALUES ($1,$2,true)',
      [appId, hash]
    );

    res.json({ app_id: appId, api_key: rawApiKey });
  } catch (err) {
    console.error('Error registering app:', err);
    res.status(500).json({ error: 'internal' });
  }
});

// ---------------------------
// GET /api/auth/api-key
// ---------------------------
// Get all API keys for an app
router.get('/api-key', async (req, res) => {
  const { app_id } = req.query;
  if (!app_id) return res.status(400).json({ error: 'app_id required' });

  try {
    const { rows } = await db.query(
      'SELECT id, is_active, expires_at, created_at FROM api_keys WHERE app_id=$1',
      [app_id]
    );
    res.json({ keys: rows });
  } catch (err) {
    console.error('Error fetching API keys:', err);
    res.status(500).json({ error: 'internal' });
  }
});

// ---------------------------
// POST /api/auth/revoke
// ---------------------------
// Revoke an API key
router.post('/revoke', async (req, res) => {
  const { api_key_id } = req.body;
  if (!api_key_id) return res.status(400).json({ error: 'api_key_id required' });

  try {
    await db.query('UPDATE api_keys SET is_active=false WHERE id=$1', [api_key_id]);
    await db.query('INSERT INTO api_key_revocations(api_key_id) VALUES($1)', [api_key_id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error revoking API key:', err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
