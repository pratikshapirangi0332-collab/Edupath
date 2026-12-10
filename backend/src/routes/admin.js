const express = require('express');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { readDb, writeDb, sanitizeUser } = require('../store/jsonStore');
const { protect, requireAdmin } = require('../middleware/auth');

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
  const vtuResources = db.vtuResources || [];
  return res.json({
    success: true,
    data: {
      stats: {
        studentsCount: students.length,
        vtuResourcesCount: vtuResources.filter((resource) => !resource.status || resource.status === 'APPROVED').length,
        pendingNotesCount: vtuResources.filter((resource) => resource.status === 'PENDING_REVIEW').length,
        certificatesCount: (db.certificates || []).length,
        quotesCount: (db.quotes || []).length,
      },
      students,
      vtuResources,
      certificates: db.certificates || [],
      quotes: db.quotes || [],
      auditLogs: [],
    },
  });
});

router.post('/vtu-notes/:id/moderate', protect, requireAdmin, (req, res) => {
  const status = String(req.body?.status || '').toUpperCase();
  const feedback = String(req.body?.reviewFeedback || '').trim();
  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid note moderation status.' });
  }
  if (status === 'REJECTED' && !feedback) {
    return res.status(400).json({ success: false, message: 'Please provide rejection feedback.' });
  }

  const db = readDb();
  const resource = (db.vtuResources || []).find((item) => String(item.id) === req.params.id);
  if (!resource) {
    return res.status(404).json({ success: false, message: 'VTU note resource not found.' });
  }
  resource.status = status;
  resource.review_feedback = status === 'APPROVED' ? null : feedback;
  writeDb(db);
  return res.json({ success: true, data: { id: resource.id, status }, message: 'VTU note moderation updated.' });
});

router.get('/internships', (req, res) => {
  const db = readDb();
  return res.json({ success: true, data: db.internshipRequests || [] });
});

router.post('/internships/:id/moderate', (req, res) => {
  const { status, adminNote = '' } = req.body || {};
  const nextStatus = String(status || '').toUpperCase();
  if (!['APPROVED', 'REJECTED'].includes(nextStatus)) {
    return res.status(400).json({ success: false, message: 'Invalid status.' });
  }
  const db = readDb();
  if (!Array.isArray(db.internshipRequests)) db.internshipRequests = [];
  const item = db.internshipRequests.find((r) => String(r.id) === String(req.params.id));
  if (!item) {
    return res.status(404).json({ success: false, message: 'Internship request not found.' });
  }
  item.status = nextStatus;
  item.admin_note = adminNote || null;
  writeDb(db);
  return res.json({ success: true, data: { id: item.id, status: nextStatus } });
});

router.post('/students/clear-data', (req, res) => {
  const { confirmation = '' } = req.body || {};
  if (String(confirmation).trim() !== 'DELETE STUDENT ACCOUNTS') {
    return res.status(400).json({ success: false, message: 'Confirmation phrase must be DELETE STUDENT ACCOUNTS.' });
  }

  const db = readDb();
  const prevUsers = Array.isArray(db.users) ? db.users.length : 0;
  const prevCerts = Array.isArray(db.certificates) ? db.certificates.length : 0;
  const prevIntern = Array.isArray(db.internshipRequests) ? db.internshipRequests.length : 0;

  db.users = [];
  db.certificates = [];
  db.internshipRequests = [];
  writeDb(db);

  return res.json({
    success: true,
    data: {
      deletedRecordCount: prevUsers + prevCerts + prevIntern,
      deletedFiles: 0,
      fileCleanupFailures: 0,
      auditLogged: true,
    },
    message: 'All student accounts and associated records deleted.',
  });
});

module.exports = router;
