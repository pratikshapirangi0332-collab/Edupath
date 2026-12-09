const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { readDb, writeDb, sanitizeUser, generateId } = require('../store/jsonStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

function signToken(userId) {
  return jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, usn, phone = '', branch, college, semester, graduationYear } = req.body || {};

    if (!name || !email || !password || !usn || !branch || !college) {
      return res.status(400).json({ success: false, message: 'Please fill in all required registration fields.' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const db = readDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    const normalizedUsn = String(usn).trim().toUpperCase();

    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    if (db.users.some((u) => u.usn.toUpperCase() === normalizedUsn)) {
      return res.status(409).json({ success: false, message: 'An account with this USN already exists.' });
    }

    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(String(password), 10);
    const newUser = {
      _id: generateId('user'),
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      usn: normalizedUsn,
      phone: String(phone).trim(),
      branch: String(branch).trim(),
      college: String(college).trim(),
      semester: Number(semester) || 1,
      graduationYear: Number(graduationYear) || new Date().getFullYear() + 1,
      profilePhoto: '',
      role: 'student',
      skills: [],
      learningStreak: 1,
      totalPoints: 0,
      bio: '',
      preferences: {
        profilePublic: true,
        scoresPublic: true,
        leaderboard: true,
        emailNotifs: true,
      },
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(newUser);
    db.userProgress[newUser._id] = {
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
    writeDb(db);

    const token = signToken(newUser._id);
    return res.status(201).json({
      success: true,
      data: { token, user: sanitizeUser(newUser) },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const db = readDb();
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(String(password), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const token = signToken(user._id);
    return res.json({
      success: true,
      data: { token, user: sanitizeUser(user) },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Sign in failed. Please try again.' });
  }
});

router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body || {};
    if (!idToken) {
      return res.status(400).json({ success: false, message: 'Missing Google ID token.' });
    }

    const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(String(idToken))}`);
    if (!verifyRes.ok) {
      return res.status(401).json({ success: false, message: 'Invalid or expired Google token.' });
    }
    const claims = await verifyRes.json();

    const expectedClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (expectedClientId && claims.aud !== expectedClientId) {
      return res.status(401).json({ success: false, message: 'Google token audience mismatch.' });
    }
    if (claims.email_verified !== 'true' && claims.email_verified !== true) {
      return res.status(401).json({ success: false, message: 'Google email is not verified.' });
    }

    const email = String(claims.email || '').trim().toLowerCase();
    const name = String(claims.name || email.split('@')[0] || 'Student').trim();
    const picture = String(claims.picture || '').trim();
    if (!email) {
      return res.status(400).json({ success: false, message: 'Google account email missing.' });
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      const now = new Date().toISOString();
      user = {
        _id: randomUUID(),
        name,
        email,
        passwordHash: '',
        college: '',
        usn: `GOOG${String(db.users.length + 1).padStart(6, '0')}`,
        branch: 'CSE',
        semester: 1,
        graduationYear: new Date().getFullYear() + 1,
        phone: '',
        bio: '',
        skills: [],
        profilePhoto: picture,
        role: 'student',
        isEmailVerified: true,
        theme: 'light',
        createdAt: now,
        updatedAt: now,
      };
      db.users.push(user);
      writeDb(db);
    } else if (!user.profilePhoto && picture) {
      user.profilePhoto = picture;
      user.updatedAt = new Date().toISOString();
      writeDb(db);
    }

    const token = signToken(user._id);
    return res.json({
      success: true,
      data: { token, user: sanitizeUser(user) },
    });
  } catch {
    return res.status(500).json({ success: false, message: 'Google sign-in failed. Please try again.' });
  }
});

router.get('/me', protect, (req, res) => {
  return res.json({ success: true, data: req.user });
});

module.exports = router;
