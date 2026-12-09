// User types
export interface User {
  _id: string;
  name: string;
  email: string;
  usn: string;
  phone?: string;
  branch: string;
  college: string;
  semester: number;
  graduationYear: number;
  profilePhoto?: string;
  role: 'student' | 'admin';
  skills: string[];
  learningStreak: number;
  totalPoints: number;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Course types
export interface Course {
  _id: string;
  title: string;
  description: string;
  thumbnail: string;
  category: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  instructor: string;
  duration: number; // in hours
  totalLessons: number;
  enrolledCount: number;
  rating: number;
  tags: string[];
  objectives: string[];
  isPublished: boolean;
  price: number; // 0 = free
  createdAt: string;
}

export interface Lesson {
  _id: string;
  courseId: string;
  title: string;
  description: string;
  videoUrl?: string;
  content?: string;
  duration: number; // in minutes
  order: number;
  isPreview: boolean;
  resources: Resource[];
}

export interface Enrollment {
  _id: string;
  userId: string;
  courseId: Course;
  progress: number;
  completedLessons: string[];
  isCompleted: boolean;
  startedAt: string;
  completedAt?: string;
  lastAccessedAt: string;
}

// Quiz types
export interface Question {
  _id: string;
  category: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  tags: string[];
}

export interface Quiz {
  _id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: Question[];
  timeLimit: number; // minutes
  passingScore: number;
  isPublished: boolean;
}

export interface QuizAttempt {
  _id: string;
  userId: string;
  quizId: string;
  answers: { questionId: string; selectedAnswer: number }[];
  score: number;
  totalQuestions: number;
  timeTaken: number;
  passed: boolean;
  completedAt: string;
}

// Poll types
export interface Poll {
  _id: string;
  question: string;
  options: { text: string; votes: number }[];
  isActive: boolean;
  totalVotes: number;
  createdAt: string;
  expiresAt?: string;
}

// Resource types
export interface Resource {
  _id: string;
  title: string;
  description: string;
  fileUrl: string;
  fileType: 'pdf' | 'ppt' | 'doc' | 'image' | 'link' | 'video';
  subject: string;
  branch: string;
  semester: number;
  unit?: string;
  uploadedBy: User;
  uploadDate: string;
  downloads: number;
  isApproved: boolean;
  fileSize?: number;
}

// Opportunity types
export interface Opportunity {
  _id: string;
  title: string;
  organization: string;
  type: string;
  location: string;
  isRemote: boolean;
  eligibility: string;
  requiredSkills: string[];
  stipend?: string;
  duration: string;
  deadline: string;
  applicationUrl: string;
  category: string;
  description: string;
  isVerified: boolean;
  isExpired: boolean;
  postedAt: string;
}

// Timetable types
export interface TimetableEntry {
  _id: string;
  userId: string;
  day: number; // 0-6 (Sun-Sat)
  subject: string;
  startTime: string;
  endTime: string;
  location?: string;
  faculty?: string;
  type: 'class' | 'lab' | 'exam' | 'study' | 'break';
  color?: string;
}

export interface StudyTask {
  _id: string;
  userId: string;
  title: string;
  description?: string;
  dueDate: string;
  isCompleted: boolean;
  priority: 'low' | 'medium' | 'high';
  type: 'assignment' | 'exam' | 'quiz' | 'project' | 'other';
  createdAt: string;
}

// Certificate types
export interface Certificate {
  _id: string;
  userId: User;
  courseId: Course;
  certificateId: string;
  issuedAt: string;
  isRevoked: boolean;
}

// Notification types
export interface Notification {
  _id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'deadline' | 'quiz' | 'certificate';
  isRead: boolean;
  link?: string;
  createdAt: string;
}

// Announcement types
export interface Announcement {
  _id: string;
  title: string;
  content: string;
  category: string;
  isPinned: boolean;
  isPublished: boolean;
  createdBy: User;
  createdAt: string;
}

// API response types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sort?: string;
}
