const express = require('express');
const { protect } = require('../middleware/auth');
const { readDb, writeDb, generateId } = require('../store/jsonStore');

const router = express.Router();

router.get('/', protect, (req, res) => {
  const db = readDb();
  const certs = (db.certificates || []).filter((c) => c.user_id === req.user._id);
  return res.json({ success: true, data: certs });
});

router.post('/issue', protect, (req, res) => {
  const {
    courseId = '',
    courseTitle = '',
    certificateType = 'course',
    quizScore = 0,
  } = req.body || {};

  const cid = String(courseId).trim();
  const title = String(courseTitle).trim();
  if (!cid || !title) {
    return res.status(400).json({ success: false, message: 'courseId and courseTitle are required.' });
  }

  const db = readDb();
  if (!Array.isArray(db.certificates)) db.certificates = [];

  const existing = db.certificates.find((c) => c.user_id === req.user._id && c.course_id === cid);
  if (existing) {
    return res.json({ success: true, data: existing, message: 'Certificate already issued.' });
  }

  const cert = {
    id: generateId(),
    certificate_code: `EDUPATH-${generateId().slice(0, 8).toUpperCase()}`,
    user_id: req.user._id,
    student_name: req.user.name,
    course_id: cid,
    course_title: title,
    certificate_type: certificateType,
    quiz_score: Number(quizScore) || 0,
    issued_at: new Date().toISOString(),
  };

  db.certificates.unshift(cert);
  writeDb(db);
  return res.status(201).json({ success: true, data: cert, message: 'Certificate issued!' });
});

router.get('/verify/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const db = readDb();
  const cert = (db.certificates || []).find((c) => String(c.certificate_code).toUpperCase() === code);
  if (!cert) {
    return res.status(404).json({ success: false, message: 'Certificate not found.' });
  }
  return res.json({ success: true, data: cert });
});

module.exports = router;
