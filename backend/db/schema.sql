-- Schema for OnlineProtocolExamSystem

CREATE DATABASE IF NOT EXISTS exam_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE exam_db;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200),
  email VARCHAR(200) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('STUDENT','TEACHER','ADMIN') NOT NULL DEFAULT 'STUDENT',
  active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS exams (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  duration_minutes INT NOT NULL DEFAULT 60,
  scheduled_start DATETIME NULL,
  panel VARCHAR(100),
  created_by BIGINT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS questions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  exam_id BIGINT NOT NULL,
  content TEXT NOT NULL,
  type ENUM('MCQ','CODING') NOT NULL DEFAULT 'MCQ',
  difficulty ENUM('BASIC','INTERMEDIATE','ADVANCED') DEFAULT 'BASIC',
  option_a VARCHAR(1000),
  option_b VARCHAR(1000),
  option_c VARCHAR(1000),
  option_d VARCHAR(1000),
  correct_option CHAR(1),
  sample_input TEXT,
  sample_output TEXT,
  max_score INT DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  INDEX (exam_id),
  INDEX (type),
  INDEX (difficulty)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS proctor_logs (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  exam_id BIGINT NULL,
  student_id BIGINT NULL,
  activity VARCHAR(255) NOT NULL,
  details TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE SET NULL,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX (exam_id, student_id),
  INDEX (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS submissions (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  exam_id BIGINT NOT NULL,
  student_id BIGINT NOT NULL,
  correct_count INT DEFAULT 0,
  total_questions INT DEFAULT 0,
  score DOUBLE DEFAULT 0,
  time_taken_seconds INT DEFAULT 0,
  violation_count INT DEFAULT 0,
  penalty_percent DOUBLE DEFAULT 0,
  adjusted_score DOUBLE DEFAULT 0,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX (exam_id),
  INDEX (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS violation_scores (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  activity_key VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(255),
  penalty_points DOUBLE NOT NULL DEFAULT 0,
  severity ENUM('LOW','MEDIUM','HIGH') DEFAULT 'LOW',
  active TINYINT(1) NOT NULL DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (activity_key),
  INDEX (severity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
