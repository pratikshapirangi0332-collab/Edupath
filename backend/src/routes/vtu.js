const express = require('express');
const { readDb, writeDb, generateId } = require('../store/jsonStore');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/calendar', (_req, res) => {
  const db = readDb();
  return res.json({ success: true, data: db.vtuCalendar || [] });
});

router.post('/calendar', protect, requireAdmin, (req, res) => {
  const { event, date, type = 'exam', isSample = false } = req.body || {};
  if (!event || !date) {
    return res.status(400).json({ success: false, message: 'Event name and date are required.' });
  }

  const db = readDb();
  const newEvent = {
    id: generateId('vtu-cal'),
    event: String(event).trim(),
    date: String(date).trim(),
    type: String(type).trim(),
    isSample: Boolean(isSample),
  };
  db.vtuCalendar.push(newEvent);
  writeDb(db);
  return res.status(201).json({ success: true, data: newEvent });
});

router.put('/calendar/:id', protect, requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.vtuCalendar.findIndex((item) => item.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Calendar event not found.' });
  }
  db.vtuCalendar[idx] = { ...db.vtuCalendar[idx], ...req.body, id: req.params.id };
  writeDb(db);
  return res.json({ success: true, data: db.vtuCalendar[idx] });
});

router.delete('/calendar/:id', protect, requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.vtuCalendar.findIndex((item) => item.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Calendar event not found.' });
  }
  db.vtuCalendar.splice(idx, 1);
  writeDb(db);
  return res.json({ success: true, message: 'Calendar event removed.' });
});

module.exports = router;
