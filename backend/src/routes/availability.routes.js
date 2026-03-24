const router = require('express').Router();
const { getCalendarClient } = require('../config/google');

router.get('/', async (req, res) => {
  const { date } = req.query;
  // placeholder: return static slots
  res.json([
    `${date}T10:00`,
    `${date}T11:00`,
    `${date}T12:00`
  ]);
});

module.exports = router;
