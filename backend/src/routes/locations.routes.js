const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM locations');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, address, description, isEnabled } = req.body;
    const id = require('crypto').randomUUID();
    const result = await pool.query(
      'INSERT INTO locations (id, name, address, description, is_enabled) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [id, name, address, description, isEnabled !== false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

router.put('/:id', requireAuth, async (req, res) => {
  try {
    const { name, address, description, isEnabled } = req.body;
    const result = await pool.query(
      'UPDATE locations SET name = COALESCE($1, name), address = COALESCE($2, address), description = COALESCE($3, description), is_enabled = COALESCE($4, is_enabled) WHERE id = $5 RETURNING *',
      [name, address, description, isEnabled, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Location not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Internal Server Error' });
  }
});

module.exports = router;
