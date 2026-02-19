package com.exam.backend.controller;

import com.exam.backend.model.ProctorLog;
import com.exam.backend.service.ProctoringService;
import com.exam.backend.service.EmailNotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/proctor")
@CrossOrigin(origins = "*")
public class ProctorController {

    @Autowired
    private ProctoringService proctorService;

    @Autowired
    private com.exam.backend.repository.ProctorSnapshotRepository snapshotRepo;

    @Autowired
    private EmailNotificationService emailService;

    @Autowired
    private com.exam.backend.repository.ViolationScoreRepository scoreRepo;

    // Live session tracking
    private static final Map<String, LiveSession> liveSessions = new ConcurrentHashMap<>();

    @PostMapping("/log")
    public ResponseEntity<?> log(@RequestBody ProctorLog log) {
        ProctorLog saved = proctorService.logViolation(log);
        int currentScore = proctorService.getScore(log.getStudentId(), log.getExamId());
        boolean autoSubmit = proctorService.shouldAutoSubmit(log.getStudentId(), log.getExamId());

        // Update live session
        String sessionKey = log.getStudentId() + "-" + log.getExamId();
        liveSessions.compute(sessionKey, (k, session) -> {
            if (session == null) {
                session = new LiveSession(log.getStudentId(), log.getExamId());
            }
            session.addViolation(log.getActivity());
            session.setCurrentScore(currentScore);
            session.setLastActivity(new Date());
            return session;
        });

        // Send email alert for high-severity violations
        if (Arrays.asList("NO_FACE", "MULTIPLE_FACE", "DEVTOOLS_DETECTED", "TAB_SWITCH").contains(log.getActivity())) {
            // In production, fetch teacher email from exam/course
            emailService.sendViolationAlert("teacher@test.com", log.getStudentId(), log.getExamId(),
                    log.getActivity(), currentScore);
        }

        // Send critical alert on auto-submit
        if (autoSubmit) {
            emailService.sendCriticalAlert("teacher@test.com", log.getStudentId(), log.getExamId(), currentScore);
        }

        return ResponseEntity.ok(Map.of(
                "log", saved,
                "currentScore", currentScore,
                "autoSubmit", autoSubmit));
    }

    @Autowired
    private com.exam.backend.service.FaceDetectionService faceDetectionService;

    @PostMapping("/snapshot")
    public ResponseEntity<?> uploadSnapshot(@RequestBody com.exam.backend.model.ProctorSnapshot snapshot) {
        snapshot.setTime(java.time.LocalDateTime.now());
        com.exam.backend.model.ProctorSnapshot saved = snapshotRepo.save(snapshot);

        // Run AI Analysis
        int faces = faceDetectionService.detectFaces(snapshot.getImageData());
        if (faces == 0) {
            ProctorLog log = new ProctorLog();
            log.setStudentId(snapshot.getStudentId());
            log.setExamId(snapshot.getExamId());
            log.setActivity("NO_FACE");
            proctorService.logViolation(log);
        } else if (faces > 1) {
            ProctorLog log = new ProctorLog();
            log.setStudentId(snapshot.getStudentId());
            log.setExamId(snapshot.getExamId());
            log.setActivity("MULTIPLE_FACE");
            proctorService.logViolation(log);
        }

        return ResponseEntity.ok(Map.of(
                "snapshot", saved,
                "faceCount", faces,
                "autoSubmit", proctorService.shouldAutoSubmit(snapshot.getStudentId(), snapshot.getExamId())));
    }

    @GetMapping("/snapshots/{studentId}/{examId}")
    public ResponseEntity<?> getSnapshots(@PathVariable Long studentId, @PathVariable Long examId) {
        return ResponseEntity.ok(snapshotRepo.findByExamIdAndStudentId(examId, studentId));
    }

    @Autowired
    private com.exam.backend.repository.ProctorLogRepository proctorLogRepo;

    @GetMapping("/log/list/{studentId}/{examId}")
    public ResponseEntity<?> getLogs(@PathVariable Long studentId, @PathVariable Long examId) {
        return ResponseEntity.ok(proctorLogRepo.findByExamIdAndStudentId(examId, studentId));
    }

    @GetMapping("/score/{studentId}/{examId}")
    public ResponseEntity<Integer> getScore(@PathVariable Long studentId, @PathVariable Long examId) {
        return ResponseEntity.ok(proctorService.getScore(studentId, examId));
    }

    // ============ LIVE MONITORING ENDPOINTS ============

    @GetMapping("/live/sessions/{examId}")
    public ResponseEntity<?> getLiveSessions(@PathVariable Long examId) {
        List<LiveSession> examSessions = new ArrayList<>();
        liveSessions.values().forEach(session -> {
            if (examId.equals(session.getExamId())) {
                examSessions.add(session);
            }
        });
        return ResponseEntity.ok(examSessions);
    }

    @GetMapping("/live/all")
    public ResponseEntity<?> getAllLiveSessions() {
        return ResponseEntity.ok(new ArrayList<>(liveSessions.values()));
    }

    @PostMapping("/live/start")
    public ResponseEntity<?> startSession(@RequestBody Map<String, Long> request) {
        Long studentId = request.get("studentId");
        Long examId = request.get("examId");
        String sessionKey = studentId + "-" + examId;

        LiveSession session = new LiveSession(studentId, examId);
        liveSessions.put(sessionKey, session);

        return ResponseEntity.ok(Map.of("status", "started", "sessionKey", sessionKey));
    }

    @PostMapping("/live/end")
    public ResponseEntity<?> endSession(@RequestBody Map<String, Long> request) {
        Long studentId = request.get("studentId");
        Long examId = request.get("examId");
        String sessionKey = studentId + "-" + examId;

        liveSessions.remove(sessionKey);

        return ResponseEntity.ok(Map.of("status", "ended"));
    }

    @GetMapping("/stats/{examId}")
    public ResponseEntity<?> getExamStats(@PathVariable Long examId) {
        List<com.exam.backend.model.ViolationScore> scores = scoreRepo.findByExamId(examId);

        int totalViolations = scores.stream().mapToInt(s -> s.getScore()).sum();
        int activeStudents = (int) liveSessions.values().stream()
                .filter(s -> s.getExamId().equals(examId)).count();
        int flaggedStudents = (int) scores.stream().filter(s -> s.getScore() >= 30).count();

        Map<String, Integer> violationBreakdown = new HashMap<>();
        liveSessions.values().stream()
                .filter(s -> s.getExamId().equals(examId))
                .forEach(s -> s.getViolationTypes()
                        .forEach((type, count) -> violationBreakdown.merge(type, count, Integer::sum)));

        return ResponseEntity.ok(Map.of(
                "totalViolations", totalViolations,
                "activeStudents", activeStudents,
                "flaggedStudents", flaggedStudents,
                "violationBreakdown", violationBreakdown));
    }

    // Inner class for live session tracking
    public static class LiveSession {
        private Long studentId;
        private Long examId;
        private Date startTime;
        private Date lastActivity;
        private int currentScore;
        private Map<String, Integer> violationTypes = new HashMap<>();
        private List<String> recentViolations = new ArrayList<>();

        public LiveSession(Long studentId, Long examId) {
            this.studentId = studentId;
            this.examId = examId;
            this.startTime = new Date();
            this.lastActivity = new Date();
            this.currentScore = 0;
        }

        public void addViolation(String type) {
            violationTypes.merge(type, 1, Integer::sum);
            recentViolations.add(type);
            if (recentViolations.size() > 10) {
                recentViolations.remove(0);
            }
        }

        // Getters and Setters
        public Long getStudentId() {
            return studentId;
        }

        public Long getExamId() {
            return examId;
        }

        public Date getStartTime() {
            return startTime;
        }

        public Date getLastActivity() {
            return lastActivity;
        }

        public void setLastActivity(Date lastActivity) {
            this.lastActivity = lastActivity;
        }

        public int getCurrentScore() {
            return currentScore;
        }

        public void setCurrentScore(int currentScore) {
            this.currentScore = currentScore;
        }

        public Map<String, Integer> getViolationTypes() {
            return violationTypes;
        }

        public List<String> getRecentViolations() {
            return recentViolations;
        }
    }
}
