const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const config = require('../config/env');
const { readDb, writeDb, generateId, ensureDirs } = require('../store/jsonStore');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

const noteStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureDirs();
    cb(null, path.join(config.uploadsDir, 'notes'));
  },
  filename: (_req, file, cb) => {
    const safeBase = path.basename(file.originalname, path.extname(file.originalname))
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);
    cb(null, `${generateId('note')}-${safeBase}.pdf`);
  },
});

const uploadPdf = multer({
  storage: noteStorage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (file.mimetype === 'application/pdf' || ext === '.pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files (.pdf) up to 10 MB are allowed.'));
    }
  },
});

router.get('/', optionalAuth, (req, res) => {
  const { branch, semester, subject, scheme, docType, search } = req.query;
  const db = readDb();

  let notes = db.notes.filter((note) => {
    if (note.isShared) return true;
    return req.user && (note.uploaderId === req.user._id || req.user.role === 'admin');
  });

  if (branch) notes = notes.filter((n) => n.branch === branch);
  if (semester) notes = notes.filter((n) => Number(n.semester) === Number(semester));
  if (subject) notes = notes.filter((n) => n.subject.toLowerCase().includes(String(subject).toLowerCase()));
  if (scheme) notes = notes.filter((n) => n.scheme === scheme);
  if (docType) notes = notes.filter((n) => n.docType === docType);
  if (search) {
    const q = String(search).toLowerCase();
    notes = notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q)
    );
  }

  notes.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
  return res.json({ success: true, data: notes });
});

router.post('/', protect, (req, res) => {
  uploadPdf.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a PDF file.' });
    }

    const { title, description = '', branch, semester, subject, scheme = '2022 Scheme', docType = 'note', year = '', isShared = 'true' } = req.body || {};
    if (!title || !branch || !semester || !subject) {
      try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
      return res.status(400).json({ success: false, message: 'Title, branch, semester, and subject are required.' });
    }

    const db = readDb();
    const noteRecord = {
      _id: generateId('note'),
      title: String(title).trim(),
      description: String(description).trim(),
      branch: String(branch).trim(),
      semester: Number(semester),
      subject: String(subject).trim(),
      scheme: String(scheme).trim(),
      docType: docType === 'pyq' ? 'pyq' : 'note',
      year: String(year).trim(),
      isShared: isShared === true || isShared === 'true',
      fileName: req.file.originalname,
      storedFileName: req.file.filename,
      fileSize: req.file.size,
      uploaderId: req.user._id,
      uploaderName: req.user.name,
      uploadDate: new Date().toISOString(),
      downloads: 0,
    };

    db.notes.unshift(noteRecord);
    writeDb(db);

    return res.status(201).json({ success: true, data: noteRecord });
  });
});

router.get('/:id/file', optionalAuth, (req, res) => {
  const db = readDb();
  const note = db.notes.find((n) => n._id === req.params.id);
  if (!note) {
    return res.status(404).json({ success: false, message: 'Note not found.' });
  }

  if (!note.isShared && (!req.user || (note.uploaderId !== req.user._id && req.user.role !== 'admin'))) {
    return res.status(403).json({ success: false, message: 'You do not have permission to access this private note.' });
  }

  const filePath = path.join(config.uploadsDir, 'notes', note.storedFileName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Uploaded PDF file is missing on server.' });
  }

  const isDownload = req.query.download === '1';
  if (isDownload) {
    note.downloads = (note.downloads || 0) + 1;
    writeDb(db);
  }

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${isDownload ? 'attachment' : 'inline'}; filename="${note.fileName.replace(/"/g, '')}"`
  );
  return res.sendFile(filePath);
});

router.delete('/:id', protect, (req, res) => {
  const db = readDb();
  const idx = db.notes.findIndex((n) => n._id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ success: false, message: 'Note not found.' });
  }

  const note = db.notes[idx];
  if (note.uploaderId !== req.user._id && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'You can only delete your own uploaded notes.' });
  }

  const filePath = path.join(config.uploadsDir, 'notes', note.storedFileName);
  if (fs.existsSync(filePath)) {
    try { fs.unlinkSync(filePath); } catch { /* ignore */ }
  }

  db.notes.splice(idx, 1);
  writeDb(db);
  return res.json({ success: true, message: 'Note deleted successfully.' });
});

module.exports = router;
