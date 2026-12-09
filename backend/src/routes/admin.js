const express = require('express');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { readDb, sanitizeUser } = require('../store/jsonStore');

const router = express.Router();

router.post('/login', (req, res) => {
  const { password } = req.body || {};
  const expectedPassword = process.env.ADMIN_PASSWORD || 'admin@123';
  if (!password || String(password) !== expectedPassword) {
    return res.status(401).json({ success: false, message: 'Invalid administrator credentials.' });
  }

  const adminUser = {
    _id: 'admin-1',
    name: 'EduPath Admin',
    email: 'admin@edupath.app',
    college: 'EduPath',
    usn: 'ADMIN',
    branch: 'CSE',
    semester: 8,
    graduationYear: new Date().getFullYear(),
    phone: '',
    bio: '',
    skills: [],
    profilePhoto: '',
    role: 'admin',
    isEmailVerified: true,
    theme: 'dark',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const token = jwt.sign({ id: adminUser._id, role: 'admin' }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });

  return res.json({
    success: true,
    data: { token, user: adminUser },
  });
});

router.get('/overview', (req, res) => {
  const db = readDb();
  const students = (db.users || []).map(sanitizeUser);
  return res.json({
    success: true,
    data: {
      stats: {
        studentsCount: students.length,
        vtuResourcesCount: (db.vtuResources || []).length,
        pendingNotesCount: 0,
        certificatesCount: (db.certificates || []).length,
        quotesCount: (db.quotes || []).length,
      },
      students,
      vtuResources: db.vtuResources || [],
      certificates: db.certificates || [],
      quotes: db.quotes || [],
      auditLogs: [],
    },
  });
});

module.exports = router;
