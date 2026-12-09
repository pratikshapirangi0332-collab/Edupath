-- EduPath MySQL 8+ Relational Schema (Version 1.0)
-- Execute: mysql -u root -p < backend/php/database/schema.sql

CREATE DATABASE IF NOT EXISTS edupath CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE edupath;

-- 1. Users (Students & Admins)
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NULL,
  google_sub VARCHAR(128) NULL UNIQUE,
  auth_provider ENUM('email', 'google', 'both') NOT NULL DEFAULT 'email',
  role ENUM('STUDENT', 'ADMIN') NOT NULL DEFAULT 'STUDENT',
  email_verified_at DATETIME NULL,
  profile_photo VARCHAR(512) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. Student Profiles
CREATE TABLE IF NOT EXISTS student_profiles (
  user_id BIGINT UNSIGNED PRIMARY KEY,
  usn VARCHAR(32) NOT NULL UNIQUE,
  college VARCHAR(200) NOT NULL,
  branch VARCHAR(32) NOT NULL,
  semester TINYINT UNSIGNED NOT NULL DEFAULT 1,
  graduation_year SMALLINT UNSIGNED NOT NULL DEFAULT 2027,
  phone VARCHAR(30) NULL,
  bio TEXT NULL,
  skills_json JSON NULL,
  theme_preference ENUM('light', 'dark') NOT NULL DEFAULT 'dark',
  notify_email TINYINT(1) NOT NULL DEFAULT 1,
  notify_in_app TINYINT(1) NOT NULL DEFAULT 1,
  learning_streak INT UNSIGNED NOT NULL DEFAULT 1,
  total_points INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_profile_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Email Verifications (OTP & Token)
CREATE TABLE IF NOT EXISTS email_verifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  otp_hash VARCHAR(255) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ev_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ev_user (user_id)
) ENGINE=InnoDB;

-- 4. Password Resets
CREATE TABLE IF NOT EXISTS password_resets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pr_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Auth Sessions
CREATE TABLE IF NOT EXISTS auth_sessions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  user_agent VARCHAR(255) NULL,
  ip_address VARCHAR(64) NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_sess_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_sess_user (user_id)
) ENGINE=InnoDB;

-- 5b. Login Rate Limits
CREATE TABLE IF NOT EXISTS login_rate_limits (
  rate_key CHAR(64) PRIMARY KEY,
  attempts INT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Courses
CREATE TABLE IF NOT EXISTS courses (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(100) NOT NULL,
  level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  description TEXT NOT NULL,
  estimated_hours SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  is_trending TINYINT(1) NOT NULL DEFAULT 0,
  resource_url VARCHAR(512) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. Course Modules
CREATE TABLE IF NOT EXISTS course_modules (
  id VARCHAR(64) PRIMARY KEY,
  course_id VARCHAR(64) NOT NULL,
  title VARCHAR(180) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  CONSTRAINT fk_mod_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Lessons
CREATE TABLE IF NOT EXISTS lessons (
  id VARCHAR(64) PRIMARY KEY,
  module_id VARCHAR(64) NOT NULL,
  title VARCHAR(180) NOT NULL,
  explanation TEXT NOT NULL,
  examples_text TEXT NULL,
  notes_text TEXT NULL,
  practice_tasks TEXT NULL,
  youtube_url VARCHAR(255) NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  CONSTRAINT fk_lesson_mod FOREIGN KEY (module_id) REFERENCES course_modules(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Lesson Progress
CREATE TABLE IF NOT EXISTS lesson_progress (
  user_id BIGINT UNSIGNED NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  lesson_id VARCHAR(64) NOT NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, course_id, lesson_id),
  CONSTRAINT fk_lp_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Quizzes & Questions
CREATE TABLE IF NOT EXISTS quizzes (
  id VARCHAR(64) PRIMARY KEY,
  course_id VARCHAR(64) NULL,
  title VARCHAR(180) NOT NULL,
  category VARCHAR(100) NOT NULL,
  level ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL,
  passing_score TINYINT UNSIGNED NOT NULL DEFAULT 60,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS questions (
  id VARCHAR(64) PRIMARY KEY,
  quiz_id VARCHAR(64) NOT NULL,
  question_text TEXT NOT NULL,
  options_json JSON NOT NULL,
  correct_index TINYINT UNSIGNED NOT NULL,
  explanation TEXT NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL,
  CONSTRAINT fk_q_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  quiz_id VARCHAR(64) NOT NULL,
  score INT UNSIGNED NOT NULL,
  total_questions INT UNSIGNED NOT NULL,
  percentage TINYINT UNSIGNED NOT NULL,
  passed TINYINT(1) NOT NULL,
  served_question_ids JSON NULL,
  completed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_qa_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_qa_user (user_id)
) ENGINE=InnoDB;

-- 11. Coding Challenges & Submissions
CREATE TABLE IF NOT EXISTS coding_challenges (
  id VARCHAR(64) PRIMARY KEY,
  challenge_number SMALLINT UNSIGNED NOT NULL UNIQUE,
  title VARCHAR(180) NOT NULL,
  track ENUM('beginner', 'intermediate', 'advanced') NOT NULL,
  difficulty ENUM('easy', 'medium', 'hard') NOT NULL,
  topic VARCHAR(120) NOT NULL,
  description TEXT NOT NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS coding_submissions (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  challenge_id VARCHAR(64) NOT NULL,
  language VARCHAR(24) NOT NULL,
  source_code MEDIUMTEXT NOT NULL,
  status VARCHAR(64) NOT NULL,
  execution_mode ENUM('judge0', 'js_sandbox') NOT NULL DEFAULT 'judge0',
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_cs_user (user_id, challenge_id)
) ENGINE=InnoDB;

-- 12. Certificates
CREATE TABLE IF NOT EXISTS certificates (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  certificate_code VARCHAR(64) NOT NULL UNIQUE,
  user_id BIGINT UNSIGNED NOT NULL,
  course_id VARCHAR(64) NOT NULL,
  course_title VARCHAR(180) NOT NULL,
  student_name VARCHAR(120) NOT NULL,
  issued_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_course_cert (user_id, course_id),
  CONSTRAINT fk_cert_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 13. VTU Resources & Personal Notes
CREATE TABLE IF NOT EXISTS vtu_resources (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  branch VARCHAR(32) NOT NULL,
  semester TINYINT UNSIGNED NOT NULL,
  scheme VARCHAR(32) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  resource_type ENUM('Notes', 'PYQ', 'Model Paper', 'Important Questions', 'Syllabus', 'Lab Manual') NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  stored_path VARCHAR(512) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  uploaded_by BIGINT UNSIGNED NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vtu_filter (branch, semester, scheme, resource_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS personal_notes (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  source_type ENUM('device_upload', 'vtu_import') NOT NULL,
  vtu_resource_id BIGINT UNSIGNED NULL,
  title VARCHAR(200) NOT NULL,
  subject VARCHAR(150) NOT NULL,
  branch VARCHAR(32) NOT NULL,
  semester TINYINT UNSIGNED NOT NULL,
  description TEXT NULL,
  file_name VARCHAR(255) NULL,
  stored_path VARCHAR(512) NULL,
  file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pn_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_pn_vtu FOREIGN KEY (vtu_resource_id) REFERENCES vtu_resources(id) ON DELETE SET NULL,
  INDEX idx_pn_user (user_id)
) ENGINE=InnoDB;

-- 14. Notifications, Motivational Quotes, University Rankings
CREATE TABLE IF NOT EXISTS notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS motivational_quotes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quote_text TEXT NOT NULL,
  author VARCHAR(120) NOT NULL DEFAULT 'EduPath',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS university_rankings (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  university_name VARCHAR(180) NOT NULL,
  ranking_body VARCHAR(80) NOT NULL DEFAULT 'NIRF',
  ranking_year SMALLINT UNSIGNED NOT NULL,
  category VARCHAR(120) NOT NULL,
  rank_position VARCHAR(64) NULL,
  source_url VARCHAR(512) NOT NULL,
  notes TEXT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
