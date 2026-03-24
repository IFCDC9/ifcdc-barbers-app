const router = require('express').Router();
const db = require('../config/db');

router.get('/', async (_, res) => {
  const { rows } = await db.query('SELECT * FROM services ORDER BY id');
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { name, duration_minutes, price } = req.body;
  await db.query(
    'INSERT INTO services(name,duration_minutes,price) VALUES($1,$2,$3)',
    [name, duration_minutes, price]
  );
  res.sendStatus(201);
});

module.exports = router;
