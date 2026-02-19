# Online Exam & Proctoring System

A modern, secure, and beautiful online examination system built with Spring Boot and React.

## Features
- **Authentication**: JWT-ready secure login and registration.
- **Proctoring**: 
    - Real-time Webcam monitoring.
    - Tab switch detection (logs and warns students if they leave the exam page).
    - Window blur detection (logs if user loses focus on the exam window).
- **Exam Management**: List available exams and start timed sessions.
- **Premium UI**: Dark-themed glassmorphic design using the Outfit font.

## Tech Stack
- **Backend**: Spring Boot 3.2, Spring Security, JPA, MySQL.
- **Frontend**: React (Vite), Axios, React Router.
- **Database**: MySQL.

## Getting Started

### Prerequisites
- Java 17+
- Node.js & npm
- MySQL Server

### 1. Setup Database
Create a database named `exam_db` in MySQL or update `backend/src/main/resources/application.properties` with your credentials.

### 2. Run Backend
```bash
cd backend
mvn spring-boot:run
```
*The app will seed a default user (`test@example.com` / `password`) on startup.*

### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```

## Security & Proctoring
The system automatically logs any suspicious activity to the `proctor_logs` table.
- **Tab Switching**: Detected via the `visibilitychange` API.
- **Webcam**: Requires user permission to access the camera feed displayed in the sidebar.
