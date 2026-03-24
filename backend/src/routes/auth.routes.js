const express = require('express');
const jwt = require('jsonwebtoken');
const { google } = require('googleapis');
const pool = require('../config/db');

const router = express.Router();

const oauth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_REDIRECT_URI
);

router.get('/google', (req, res) => {
  const url = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/calendar',
      'https://www.googleapis.com/auth/userinfo.email'
    ]
  });
  res.redirect(url);
});

router.get('/google/callback', async (req, res) => {
  const { tokens } = await oauth2Client.getToken(req.query.code);
  const jwtToken = jwt.sign(tokens, process.env.JWT_SECRET);
  res.redirect(`ifcdcbarbers://login?token=${jwtToken}`);
});

router.post('/google/mobile', async (req, res) => {
  try {
    const { idToken, accessToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: 'idToken is required' });
    }

    const mobileOauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID);
    const ticket = await mobileOauth2Client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.sub) {
      return res.status(400).json({ message: 'Invalid token payload' });
    }

    const googleId = payload.sub;
    const email = payload.email;

    let result = await pool.query('SELECT * FROM users WHERE google_id = $1', [googleId]);
    let user = result.rows[0];

    if (!user) {
      result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
      user = result.rows[0];

      if (user) {
        await pool.query(
          'UPDATE users SET google_access_token = $1 WHERE id = $2',
          [accessToken, user.id]
        );
      } else {
        const id = require('crypto').randomUUID();
        result = await pool.query(
          'INSERT INTO users (id, email, google_id, username, google_access_token) VALUES ($1, $2, $3, $4, $5) RETURNING *',
          [id, email, googleId, payload.name || email.split('@')[0], accessToken]
        );
        user = result.rows[0];
      }
    } else {
      await pool.query(
        'UPDATE users SET google_access_token = $1 WHERE id = $2',
        [accessToken, user.id]
      );
    }

    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET environment variable is required');
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, googleAccessToken: accessToken },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({ user, token });
  } catch (err) {
    console.error('Mobile auth error:', err);
    res.status(401).json({ message: 'Invalid token' });
  }
});

router.get('/me', (req, res) => {
  if (req.user) {
    res.json(req.user);
  } else {
    res.status(401).json({ message: 'Unauthorized' });
  }
});

module.exports = router;
