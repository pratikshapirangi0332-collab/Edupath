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

router.get('/me', protect, (req, res) => {
  return res.json({ success: true, data: req.user });
});

module.exports = router;
