const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config/env');
const { readDb, writeDb, sanitizeUser, generateId, ensureDirs } = require('../store/jsonStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureDirs();
    cb(null, path.join(config.uploadsDir, 'avatars'));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.png';
    cb(null, `${generateId('avatar')}${ext}`);
  },
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WebP, or GIF images are allowed.'));
  },
});

router.get('/me', protect, (req, res) => {
  return res.json({ success: true, data: req.user });
});

router.put('/profile', protect, (req, res) => {
  const db = readDb();
  const idx = db.users.findIndex((u) => u._id === req.user._id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  const allowedFields = ['name', 'phone', 'branch', 'college', 'semester', 'graduationYear', 'bio', 'skills', 'preferences'];
  const current = db.users[idx];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      if (field === 'semester' || field === 'graduationYear') {
        current[field] = Number(req.body[field]);
      } else {
        current[field] = req.body[field];
      }
    }
  }
  current.updatedAt = new Date().toISOString();
  db.users[idx] = current;
  writeDb(db);

  return res.json({ success: true, data: sanitizeUser(current) });
});

router.post('/avatar', protect, (req, res) => {
  uploadAvatar.single('avatar')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided.' });
    }
    const db = readDb();
    const idx = db.users.findIndex((u) => u._id === req.user._id);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const oldPhoto = db.users[idx].profilePhoto;
    if (oldPhoto && oldPhoto.startsWith('/uploads/avatars/')) {
      const oldPath = path.join(config.uploadsDir, 'avatars', path.basename(oldPhoto));
      if (fs.existsSync(oldPath)) {
        try { fs.unlinkSync(oldPath); } catch { /* ignore */ }
      }
    }

    const photoUrl = `/uploads/avatars/${req.file.filename}`;
    db.users[idx].profilePhoto = photoUrl;
    db.users[idx].updatedAt = new Date().toISOString();
    writeDb(db);

    return res.json({ success: true, data: sanitizeUser(db.users[idx]) });
  });
});

router.get('/progress', protect, (req, res) => {
  const db = readDb();
  const progress = db.userProgress[req.user._id] || {
    enrolledCourses: [],
    completedLessons: {},
    quizAttempts: [],
    solvedProblems: [],
    codingSubmissions: [],
    savedOpportunities: [],
    savedCourses: [],
    savedNotes: [],
    timetable: [],
    tasks: [],
    learningGoals: [],
  };
  return res.json({ success: true, data: progress });
});

router.put('/progress', protect, (req, res) => {
  const db = readDb();
  const existing = db.userProgress[req.user._id] || {};
  db.userProgress[req.user._id] = {
    ...existing,
    ...req.body,
  };
  writeDb(db);
  return res.json({ success: true, data: db.userProgress[req.user._id] });
});

module.exports = router;
