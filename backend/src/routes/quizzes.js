const express = require('express');
const { readDb, writeDb, generateId } = require('../store/jsonStore');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.get('/leaderboard', (_req, res) => {
  const db = readDb();
  const realEntries = db.users
    .filter((u) => u.role === 'student' && u.preferences?.leaderboard !== false && (u.totalPoints > 0 || (db.userProgress[u._id]?.quizAttempts?.length || 0) > 0))
    .sort((a, b) => (b.totalPoints || 0) - (a.totalPoints || 0))
    .slice(0, 10)
    .map((u, idx) => ({
      rank: idx + 1,
      name: u.name,
      branch: u.branch,
      points: u.totalPoints || 0,
      streak: u.learningStreak || 1,
      isReal: true,
    }));

  return res.json({
    success: true,
    data: {
      entries: realEntries,
      hasRealData: realEntries.length > 0,
    },
  });
});

router.post('/attempts', protect, (req, res) => {
  const { quizId, quizTitle, category, score, totalQuestions, percentage, timeTakenSeconds, passed } = req.body || {};
  if (!quizId || typeof percentage !== 'number') {
    return res.status(400).json({ success: false, message: 'Invalid quiz attempt payload.' });
  }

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

  const attempt = {
    _id: generateId('attempt'),
    quizId,
    quizTitle: quizTitle || quizId,
    category: category || 'General',
    score: Number(score) || 0,
    totalQuestions: Number(totalQuestions) || 0,
    percentage: Number(percentage),
    timeTakenSeconds: Number(timeTakenSeconds) || 0,
    passed: Boolean(passed),
    completedAt: new Date().toISOString(),
  };

  progress.quizAttempts = [attempt, ...(progress.quizAttempts || [])].slice(0, 100);
  db.userProgress[req.user._id] = progress;

  const userIdx = db.users.findIndex((u) => u._id === req.user._id);
  if (userIdx !== -1) {
    const earnedPoints = Math.round(attempt.percentage * 0.5) + (attempt.passed ? 25 : 5);
    db.users[userIdx].totalPoints = (db.users[userIdx].totalPoints || 0) + earnedPoints;
    db.users[userIdx].updatedAt = new Date().toISOString();
  }

  writeDb(db);
  return res.status(201).json({ success: true, data: attempt });
});

module.exports = router;
