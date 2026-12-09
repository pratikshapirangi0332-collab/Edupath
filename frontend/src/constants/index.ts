// API base URL
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

// App config
export const APP_NAME = 'EduPath';
export const APP_TAGLINE = 'Learn. Practice. Grow. Achieve.';
export const APP_DESCRIPTION = 'Your Journey. Your Skills. Your Future.';

// Auth
export const TOKEN_KEY = 'edupath_token';
export const USER_KEY = 'edupath_user';

// Branches
export const BRANCHES = [
  { value: 'CSE', label: 'Computer Science and Engineering (CSE)' },
  { value: 'ISE', label: 'Information Science and Engineering (ISE)' },
  { value: 'ECE', label: 'Electronics and Communication Engineering (ECE)' },
  { value: 'EEE', label: 'Electrical and Electronics Engineering (EEE)' },
  { value: 'ME', label: 'Mechanical Engineering' },
  { value: 'CE', label: 'Civil Engineering' },
  { value: 'AIML', label: 'Artificial Intelligence and Machine Learning (AI & ML)' },
  { value: 'DS', label: 'Data Science' },
  { value: 'BT', label: 'Biotechnology' },
  { value: 'CH', label: 'Chemical Engineering' },
  { value: 'OTHER', label: 'Other Engineering Branches' },
];

// Semesters
export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

// Difficulty levels
export const DIFFICULTY_LEVELS = [
  { value: 'beginner', label: 'Beginner', color: 'badge-success' },
  { value: 'intermediate', label: 'Intermediate', color: 'badge-warning' },
  { value: 'advanced', label: 'Advanced', color: 'badge-danger' },
];

// Trending Engineering Course Categories (13 categories)
export const COURSE_CATEGORIES = [
  'Artificial Intelligence and Generative AI',
  'Machine Learning',
  'Data Science and Analytics',
  'Python Programming',
  'Full-Stack Web Development',
  'Java Development',
  'Cloud Computing',
  'Cybersecurity',
  'Data Structures and Algorithms',
  'DevOps and GitHub',
  'Internet of Things',
  'Blockchain Fundamentals',
  'Database Management and SQL',
];

// Quiz categories (11 categories)
export const QUIZ_CATEGORIES = [
  'Python',
  'Java',
  'HTML & CSS',
  'JavaScript',
  'C Programming',
  'DBMS',
  'DSA',
  'Computer Networks',
  'Operating Systems',
  'Aptitude',
  'Technical Interview',
];

// Opportunity categories
export const OPPORTUNITY_CATEGORIES = [
  'Internship',
  'Workshop',
  'Hackathon',
  'Certification',
  'Free Courses',
  'Paid Opportunities',
  'Remote',
  'Onsite',
];

// VTU official links
export const VTU_LINKS = {
  official: 'https://vtu.ac.in/',
  results: 'https://results.vtu.ac.in/',
  examCell: 'https://exam.vtu.ac.in/',
  helpdesk: 'https://helpdesk.vtu.ac.in/',
};

export const VTU_SCHEMES = ['2022 Scheme', '2021 Scheme', '2018 Scheme'];

// Graduation years
export const GRADUATION_YEARS = Array.from(
  { length: 8 },
  (_, i) => new Date().getFullYear() + i - 2
);
