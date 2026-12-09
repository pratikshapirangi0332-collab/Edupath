const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const config = require('../config/env');

const DB_PATH = path.join(config.dataDir, 'db.json');

function ensureDirs() {
  fs.mkdirSync(config.dataDir, { recursive: true });
  fs.mkdirSync(path.join(config.uploadsDir, 'notes'), { recursive: true });
  fs.mkdirSync(path.join(config.uploadsDir, 'avatars'), { recursive: true });
}

function createSeedData() {
  const now = new Date().toISOString();
  const demoStudentPasswordHash = bcrypt.hashSync('EduPath123', 10);
  const demoAdminPasswordHash = bcrypt.hashSync('Admin123', 10);

  return {
    users: [
      {
        _id: 'demo-student-1',
        name: 'Aarav Sharma',
        email: 'student@edupath.app',
        passwordHash: demoStudentPasswordHash,
        usn: '1EP23CS001',
        phone: '+91 9876543210',
        branch: 'CSE',
        college: 'Engineering Institute of Technology',
        semester: 5,
        graduationYear: 2027,
        profilePhoto: '',
        role: 'student',
        skills: ['Python', 'JavaScript', 'React', 'DSA', 'SQL'],
        learningStreak: 5,
        totalPoints: 420,
        bio: 'Computer Science undergraduate building full-stack projects and practicing DSA.',
        preferences: {
          profilePublic: true,
          scoresPublic: true,
          leaderboard: true,
          emailNotifs: true,
        },
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: 'demo-admin-1',
        name: 'EduPath Admin',
        email: 'admin@edupath.app',
        passwordHash: demoAdminPasswordHash,
        usn: 'ADMIN001',
        phone: '',
        branch: 'CSE',
        college: 'EduPath Platform',
        semester: 8,
        graduationYear: 2026,
        profilePhoto: '',
        role: 'admin',
        skills: ['Mentorship', 'Curriculum Design'],
        learningStreak: 12,
        totalPoints: 1200,
        bio: 'Platform administrator and academic coordinator.',
        preferences: {
          profilePublic: true,
          scoresPublic: false,
          leaderboard: false,
          emailNotifs: true,
        },
        createdAt: now,
        updatedAt: now,
      },
    ],
    userProgress: {
      'demo-student-1': {
        enrolledCourses: ['python-beginners', 'dsa-java'],
        completedLessons: {
          'python-beginners': ['py-l1', 'py-l2'],
          'dsa-java': ['dsa-l1'],
        },
        quizAttempts: [],
        solvedProblems: [],
        codingSubmissions: [],
        savedOpportunities: [],
        savedCourses: ['python-beginners'],
        savedNotes: [],
        timetable: [
          { id: 'tt-1', day: 1, subject: 'Data Structures & Algorithms', startTime: '09:00', endTime: '10:00', location: 'Room 301', type: 'class' },
          { id: 'tt-2', day: 2, subject: 'Database Management Systems Lab', startTime: '14:00', endTime: '16:00', location: 'CS Lab 2', type: 'lab' },
          { id: 'tt-3', day: 4, subject: 'Coding Arena Practice', startTime: '19:00', endTime: '20:30', location: 'Self Study', type: 'study' },
        ],
        tasks: [
          { id: 'task-1', title: 'Complete Python OOP Module', dueDate: '2026-12-12', priority: 'high', type: 'project', isCompleted: false },
          { id: 'task-2', title: 'Solve 5 Array Problems in Coding Arena', dueDate: '2026-12-10', priority: 'medium', type: 'quiz', isCompleted: false },
        ],
        learningGoals: [
          { id: 'goal-1', title: 'Finish DSA Arrays & Strings track', target: 10, current: 3, unit: 'problems' },
          { id: 'goal-2', title: 'Complete 3 courses this semester', target: 3, current: 1, unit: 'courses' },
        ],
      },
    },
    notes: [],
    vtuCalendar: [
      { id: 'vtu-cal-1', event: 'CIE-1 (Internal Assessment) — Sample', date: '2026-10-28 to 2026-11-01', type: 'exam', isSample: true },
      { id: 'vtu-cal-2', event: 'Mid-Semester Break — Sample', date: '2026-11-10 to 2026-11-12', type: 'holiday', isSample: true },
      { id: 'vtu-cal-3', event: 'Project Progress Review — Sample', date: '2026-11-15', type: 'review', isSample: true },
      { id: 'vtu-cal-4', event: 'CIE-2 (Internal Assessment) — Sample', date: '2026-12-08 to 2026-12-12', type: 'exam', isSample: true },
      { id: 'vtu-cal-5', event: 'End-Semester Theory Exam (SEE) — Sample', date: '2027-01-15 onwards', type: 'exam', isSample: true },
    ],
    contactMessages: [],
  };
}

function readDb() {
  ensureDirs();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    const seed = createSeedData();
    fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
    return seed;
  }
}

function writeDb(data) {
  ensureDirs();
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safeUser } = user;
  return safeUser;
}

function generateId(prefix = '') {
  return prefix ? `${prefix}-${uuidv4().slice(0, 8)}` : uuidv4();
}

module.exports = {
  readDb,
  writeDb,
  sanitizeUser,
  generateId,
  ensureDirs,
};
