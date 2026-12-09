const express = require('express');
const { readDb, writeDb, generateId } = require('../store/jsonStore');

const router = express.Router();

router.post('/', (req, res) => {
  const { name, email, subject, message } = req.body || {};
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(String(email))) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  const db = readDb();
  const entry = {
    id: generateId('msg'),
    name: String(name).trim(),
    email: String(email).trim(),
    subject: String(subject).trim(),
    message: String(message).trim(),
    createdAt: new Date().toISOString(),
  };

  db.contactMessages = [entry, ...(db.contactMessages || [])];
  writeDb(db);

  return res.status(201).json({
    success: true,
    data: { id: entry.id, createdAt: entry.createdAt },
    message: 'Your inquiry has been recorded by the EduPath backend.',
  });
});

module.exports = router;
