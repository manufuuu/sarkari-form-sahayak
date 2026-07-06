const express = require('express');
const router = express.Router();
const db = require('../services/db');

/**
 * POST /api/users/sync
 * Sync/upsert a user profile authenticated with Firebase.
 */
router.post('/sync', (req, res) => {
  const { uid, name, mobile, email } = req.body;

  if (!uid) {
    return res.status(400).json({ 
      error: true, 
      message: 'User ID (uid) hona zaroori hai.' 
    });
  }

  if (!name) {
    return res.status(400).json({ 
      error: true, 
      message: 'Naam (name) hona zaroori hai.' 
    });
  }

  try {
    const userProfile = db.upsertUser(uid, { name, mobile, email });
    return res.json({ 
      success: true, 
      message: 'Profile sync ho gaya!', 
      user: userProfile 
    });
  } catch (err) {
    console.error('User Sync Router Error:', err.message);
    return res.status(500).json({ 
      error: true, 
      message: 'User profile sync karne mein problem aa gayi.' 
    });
  }
});

/**
 * GET /api/users/:uid
 * Retrieve a user profile from database.
 */
router.get('/:uid', (req, res) => {
  const { uid } = req.params;

  try {
    const user = db.getUser(uid);
    if (!user) {
      return res.status(404).json({ 
        error: true, 
        message: 'User nahi mila.' 
      });
    }
    return res.json(user);
  } catch (err) {
    console.error('User Get Router Error:', err.message);
    return res.status(500).json({ 
      error: true, 
      message: 'User fetch karne mein technical issue aaya.' 
    });
  }
});

module.exports = router;
