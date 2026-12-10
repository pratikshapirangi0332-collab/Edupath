const express = require('express');
const { readDb, writeDb, generateId } = require('../store/jsonStore');

const router = express.Router();

const CATALOG = [
  {
    id: 'google-swe',
    title: 'Google – Software Engineering Intern',
    company: 'Google',
    category: 'Software Engineering',
    duration: '10–12 Weeks',
    mode: 'Hybrid / Bengaluru & Hyderabad',
    registrationUrl: 'https://buildyourfuture.withgoogle.com/internships',
  },
  {
    id: 'microsoft-swe',
    title: 'Microsoft – Software Engineering Intern',
    company: 'Microsoft',
    category: 'Software Engineering',
    duration: '8–12 Weeks',
    mode: 'Hybrid / Hyderabad & Noida',
    registrationUrl: 'https://careers.microsoft.com/students/us/en',
  },
  {
    id: 'ibm-ai-cloud',
    title: 'IBM – AI / Cloud Internship',
    company: 'IBM',
    category: 'AI & Cloud Computing',
    duration: '8–16 Weeks',
    mode: 'Remote / Bengaluru',
    registrationUrl: 'https://www.ibm.com/careers/internships',
  },
  {
    id: 'cisco-net-sec',
    title: 'Cisco – Networking / Cybersecurity Intern',
    company: 'Cisco',
    category: 'Networking & Cybersecurity',
    duration: '12 Weeks',
    mode: 'Hybrid / Bengaluru',
    registrationUrl: 'https://www.cisco.com/c/en/us/about/careers/working-at-cisco/students-and-new-graduate-programs.html',
  },
  {
    id: 'internshala-web',
    title: 'Internshala – Web Development Intern',
    company: 'Internshala',
    category: 'Web Development',
    duration: '6–8 Weeks',
    mode: 'Remote',
    registrationUrl: 'https://internshala.com/internships/web-development-internship',
  },
  {
    id: 'aicte-student',
    title: 'AICTE – Student Internship',
    company: 'AICTE',
    category: 'Engineering & Core Tech',
    duration: '4–12 Weeks',
    mode: 'Pan-India / Remote & On-site',
    registrationUrl: 'https://internship.aicte-india.org/',
  },
];

router.get('/', (req, res) => {
  return res.json({ success: true, data: CATALOG });
});

router.post('/request', (req, res) => {
  const {
    internshipId = '',
    internshipTitle = '',
    company = 'Partner',
    registrationUrl = '',
    studentName = 'Guest Student',
    studentEmail = '',
  } = req.body || {};

  const id = String(internshipId).trim();
  const catalogItem = CATALOG.find((c) => c.id === id);
  const selected = catalogItem || {
    id,
    title: String(internshipTitle).trim() || id,
    company: String(company).trim(),
    category: 'Internship',
    duration: '',
    mode: '',
    registrationUrl: String(registrationUrl).trim(),
  };

  if (!selected.id || !selected.title) {
    return res.status(400).json({ success: false, message: 'Internship ID and title are required.' });
  }

  const db = readDb();
  if (!Array.isArray(db.internshipRequests)) db.internshipRequests = [];

  const emailNorm = String(studentEmail).trim().toLowerCase();
  const existing = db.internshipRequests.find(
    (r) => r.internship_id === selected.id && (emailNorm ? r.student_email === emailNorm : true)
  );
  if (existing) {
    return res.json({
      success: true,
      data: {
        requestId: existing.id,
        internship: selected,
        status: existing.status,
        adminNote: existing.admin_note || null,
      },
    });
  }

  const record = {
    id: generateId(),
    internship_id: selected.id,
    internship_title: selected.title,
    student_name: String(studentName || 'Guest Student').trim(),
    student_email: emailNorm,
    status: 'PENDING_APPROVAL',
    admin_note: null,
    created_at: new Date().toISOString(),
  };

  db.internshipRequests.unshift(record);
  writeDb(db);

  return res.status(201).json({
    success: true,
    data: {
      requestId: record.id,
      internship: selected,
      status: 'PENDING_APPROVAL',
      adminNote: null,
    },
    message: 'Internship request sent for admin approval.',
  });
});

module.exports = router;
