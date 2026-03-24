const router = require('express').Router();
const db = require('../config/db');

router.post('/', async (req, res) => {
  const { service_id, start_time, end_time } = req.body;
  await db.query(
    `INSERT INTO appointments(service_id,start_time,end_time,status)
     VALUES($1,$2,$3,'confirmed')`,
    [service_id, start_time, end_time]
  );
  res.sendStatus(201);
});

router.get('/', async (_, res) => {
  const { rows } = await db.query('SELECT * FROM appointments');
  res.json(rows);
});

module.exports = router;
