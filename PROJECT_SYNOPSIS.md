# PROJECT SYNOPSIS

## 1. Project Title
**ProctorX: AI-Enhanced Secure Online Examination System**

---

## 2. Problem Statement
The rapid transition to online education has exposed a critical vulnerability in remote assessments: academic dishonesty. Traditional online examination platforms often lack the robust security measures found in physical examination halls. Educational institutions face several key challenges:
*   **Identity Fraud**: Impersonation of candidates during exams.
*   **Unauthorized Resources**: Students accessing external websites, notes, or using generative AI tools during the test.
*   **Lack of Supervision**: Inability to effectively monitor thousands of students simultaneously in real-time.
*   **Scalability Issues**: Manual proctoring is resource-intensive and not feasible for large-scale assessments.

There is a growing need for an automated, intelligent system that can guarantee the integrity of online exams without compromising user experience or requiring expensive hardware.

---

## 3. Objective of the Project
The primary objective of this project is to develop **ProctorX**, a comprehensive web-based examination platform that integrates Artificial Intelligence and advanced browser security protocols to create a cheat-proof assessment environment.

**Specific Objectives:**
1.  **Ensure Exam Integrity**: Implement multi-layered security including full-screen enforcement, tab-switching detection, and AI-based face monitoring.
2.  **Automate Proctoring**: Reduce the burden on human invigilators by automatically flagging suspicious behavior (e.g., looking away, multiple faces detected, background noise).
3.  **Real-Time Monitoring**: Provide a live dashboard for instructors to view active sessions, integrity scores, and violation logs in real-time.
4.  **Seamless User Experience**: Create an intuitive interface for both students and teachers, facilitating easy exam creation, scheduling, and attempt.
5.  **Comprehensive Analytics**: Generate detailed reports post-exam, including integrity scores, performance analytics, and question-level breakdowns.

---

## 4. Proposed Solution
**ProctorX** offers a robust solution by combining a secure frontend browser environment with a powerful backend monitoring engine. The system operates on three core pillars:

1.  **Security Layer**:
    *   **Browser Lockdown**: Forces the exam into full-screen mode and detects if the user attempts to exit, switch tabs, or open developer tools.
    *   **AI Surveillance**: Utilizes the user's webcam to continuously analyze video feeds for rule violations such as the absence of the candidate or the presence of unauthorized individuals.
    *   **Clipboard & Context Security**: Disables copy-paste functionality and right-click context menus to prevent content theft or external pasting.

2.  **Management Layer**:
    *   **Dynamic Exam Builder**: Allows teachers to create exams with diverse question types (Multiple Choice, Coding challenges) and set strict time limits.
    *   **Role-Based Access Control**: Secure authentication and authorization for Students, Teachers, and Administrators.

3.  **Analytics Layer**:
    *   **Integrity Scoring**: An algorithm that calculates a trust score for every session based on the frequency and severity of flagged violations.
    *   **Auto-Grading**: Instant evaluation of objective answers and leaderboard generation.

---

## 5. Scope of the Project
The project scope is defined by the following modules:

### A. User Module
*   **Registration/Login**: Secure JWT-based authentication.
*   **Profile Management**: Dashboard for viewing history and stats.

### B. Exam Management (Teacher)
*   **CRUD Operations**: Create, Read, Update, and Delete exams.
*   **Question Bank**: Manage a repository of questions with support for code snippets and images.
*   **Live Dashboard**: View all active students and their live integrity status.

### C. Assessment Engine (Student)
*   **Pre-Check**: Verification of system compatibility (Camera, Network).
*   **Secure Environment**: The actual test-taking interface with active proctoring.
*   **Submission**: Auto-save and final submission logic.

### D. Proctoring Engine
*   **Event Listeners**: Detects `blur`, `resize`, `visibilitychange` events on the browser.
*   **Computer Vision**: Periodic snapshot analysis for face detection.

---

## 6. System Requirements

### Hardware Requirements
*   **Server**:
    *   Processor: Quad-core (2.5 GHz or higher).
    *   RAM: 8 GB minimum (16 GB recommended for high concurrency).
    *   Storage: 50 GB SSD (for database and logs).
*   **Client (Student/Teacher)**:
    *   Device: Laptop or Desktop computer.
    *   Peripherals: Functional Webcam and Microphone.
    *   RAM: 4 GB minimum.
    *   Network: Stable Internet connection (1 Mbps upload speed).

### Software Requirements
*   **Operating System**: Windows 10/11, Linux (Ubuntu), or macOS.
*   **Web Browser**: Google Chrome (v90+), Microsoft Edge, or Firefox.
*   **Development Tools**: VS Code, IntelliJ IDEA / Eclipse.
*   **Database Management**: MySQL Workbench.
*   **Runtime**: Java Development Kit (JDK) 17+, Node.js 18+.

---

## 7. Technology Stack

### Frontend
*   **Library**: **React.js** (Vite) - For building a fast, interactive user interface.
*   **Styling**: **CSS3 / Styled Components** - Implementing a modern "Glassmorphism" aesthetic.
*   **State Management**: React Hooks & Context API.
*   **HTTP Client**: Axios.

### Backend
*   **Framework**: **Spring Boot 3.2** (Java) - For robust REST API development.
*   **Security**: **Spring Security + JWT** - Stateless authentication.
*   **ORM**: **Hibernate / Spring Data JPA** - Efficient database interaction.

### Database
*   **RDBMS**: **MySQL 8.0** - For storing user data, exams, questions, and logs.

### Tools & Collaboration
*   **Version Control**: Git & GitHub.
*   **Build Tools**: Maven (Backend), NPM (Frontend).
*   **API Testing**: Postman.
*   **AI/CV**: JavaCV / OpenCV (for image processing).

---

## 8. Proposed Methodology / Workflow

The project follows an Agile development approach, with iterative cycles of development, testing, and feedback.

### A. High-Level Workflow
1.  **Auth**: User logs in and is directed to the appropriate dashboard (Student/Teacher).
2.  **Setup**: Teacher creates an exam, sets a schedule, and adds questions.
3.  **Verification**: Student selects an exam. System performs a "System Check" for webcam/microphone access.
4.  **Examination**:
    *   Student enters Fullscreen Mode.
    *   Questions are fetched.
    *   Proctoring Service starts monitoring background events.
    *   Webcam snapshots are sent periodically to the server for Face Analysis.
5.  **Submission**:
    *   Student submits or time expires.
    *   Backend calculates score and applying "Integrity Penalties" if violations occurred.
6.  **Reporting**: Results are published; Teacher reviews the "Proctor Log".

### B. Entity-Relationship (ER) Diagram Description
The database is structured around the following key entities:

*   **Users**: Stores credentials and roles (`STUDENT`, `TEACHER`).
*   **Exams**: Represents an assessment event, linked to the Creator (User).
*   **Questions**: Individual items (`MCQ`, `CODING`) linked to an Exam.
*   **Submissions**: Represents a student's attempt, storing the final score and timestamp.
*   **ProctorLogs**: Detailed audit trail of every violation (Tab switch, No face detected) linked to a Student and Exam.
*   **PreAuth**: Tracks the status of the pre-exam verification process.

*(See Diagram Below)*

```mermaid
erDiagram
    USERS ||--o{ EXAMS : creates
    USERS ||--o{ SUBMISSIONS : attempts
    USERS ||--o{ PROCTOR_LOGS : generates
    EXAMS ||--|{ QUESTIONS : contains
    EXAMS ||--o{ SUBMISSIONS : has
    EXAMS ||--o{ PROCTOR_LOGS : has
    
    USERS {
        Long id
        String email
        String password
        String role
        String name
    }

    EXAMS {
        Long id
        String title
        Integer duration
        DateTime scheduled_start
    }

    QUESTIONS {
        Long id
        String content
        String type
        String optionA
        String optionB
        String correctOption
        Integer maxScore
    }

    SUBMISSIONS {
        Long id
        Double score
        Integer violation_count
        Double penalty_percent
        Double adjusted_score
    }
    
    PROCTOR_LOGS {
        Long id
        String activity
        DateTime timestamp
        String evidence_url
    }
```

### C. System Architecture Flow
```mermaid
graph TD
    Client[Client Browser (React)] -->|REST API Requests| Gateway[API Gateway / Load Balancer]
    Gateway -->|Auth & Data| Backend[Spring Boot Server]
    Backend -->|Read/Write| DB[(MySQL Database)]
    Backend -->|Store Images| Storage[File Storage]
    
    subgraph "Proctoring Service"
    Backend -->|Analyze| AI_Engine[Face Detection Service]
    AI_Engine -->|Result| Backend
    end
```

---

## 9. Expected Outcomes
The successful implementation of ProctorX is expected to yield the following results:
1.  **Reduction in Malpractice**: A significant decrease in cheating incidents due to strict browser locking and AI monitoring.
2.  **Operational Efficiency**: Teachers save time on grading and invigilation, allowing them to focus on curriculum quality.
3.  **Data-Driven Insights**: The "Integrity Score" provides a quantifiable metric for student reliability, aiding in fairer grading.
4.  **Scalability**: The system will support concurrent users, making it suitable for institution-wide deployment.

---

## 10. Future Enhancements
*   **Mobile Application**: Developing a native Android/iOS app with utilizing mobile camera features for dual-camera proctoring (360-degree view).
*   **Advanced Biometrics**: Integration of voice recognition and keystroke dynamics to prevent impersonation by "exam takers" who might be off-camera.
*   **AI Question Generation**: Integration with Large Language Models (LLMs) to automatically generate questions from uploaded lecture notes or PDFs.
*   **Offline Mode**: Secure encrypted local storage to allow exam taking in areas with unstable internet, syncing data once connectivity is restored.
