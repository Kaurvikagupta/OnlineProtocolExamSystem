package com.exam.backend.controller;

import com.exam.backend.model.Exam;
import com.exam.backend.model.Submission;
import com.exam.backend.model.PreAuth;
import com.exam.backend.model.CodeSubmission;
import com.exam.backend.repository.ExamRepository;
import com.exam.backend.repository.SubmissionRepository;
import com.exam.backend.repository.PreAuthRepository;
import com.exam.backend.repository.CodeSubmissionRepository;
import com.exam.backend.repository.ProctorLogRepository;
import com.exam.backend.service.ProctoringService;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@RestController
@RequestMapping("/exam")
@CrossOrigin(origins = "*")
public class ExamController {

    private static final Logger log = LoggerFactory.getLogger(ExamController.class);

    @Autowired
    private ExamRepository examRepo;

    @Autowired
    private SubmissionRepository submissionRepo;

    @Autowired
    private PreAuthRepository preAuthRepo;

    @Autowired
    private CodeSubmissionRepository codeSubmissionRepo;

    @Autowired
    private ProctorLogRepository proctorRepo;

    @Autowired
    private ProctoringService proctorService;

    @Value("${preauth.buffer.minutes:30}")
    private long preauthBufferMinutes;

    @PostMapping("/create")
    public Exam create(@RequestBody Exam exam) {
        return examRepo.save(exam);
    }

    @GetMapping("/list")
    public List<Exam> list() {
        return examRepo.findAll();
    }

    @PostMapping("/{examId}/submit")
    public Submission submit(@PathVariable Long examId, @RequestBody Submission submission) {
        submission.setExamId(examId);
        Exam exam = examRepo.findById(examId).orElse(null);
        if (exam != null && exam.getScheduledStart() != null) {
            Long studentId = submission.getStudentId();
            var preOpt = preAuthRepo.findByExamIdAndStudentId(examId, studentId);
            if (preOpt.isEmpty()) {
                log.warn("Submission rejected: missing pre-auth");
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN, "Pre-auth required");
            }
            PreAuth pre = preOpt.get();
            if (!"PASSED".equalsIgnoreCase(pre.getStatus())) {
                throw new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.FORBIDDEN, "Pre-auth not passed");
            }
        }
        double score = 0.0;
        if (submission.getTotalQuestions() > 0) {
            score = (submission.getCorrectCount() * 100.0) / submission.getTotalQuestions();
            score = Math.round(score * 100.0) / 100.0;
            submission.setScore(score);
        }
        if (submission.getSubmittedAt() == null) {
            submission.setSubmittedAt(java.time.LocalDateTime.now());
        }

        try {
            int currentViolationScore = proctorService.getScore(submission.getStudentId(), examId);
            submission.setViolationCount(currentViolationScore);
            double penaltyPercent = Math.min(currentViolationScore * 2.0, 100.0);
            submission.setPenaltyPercent(penaltyPercent);
            double adjusted = Math.max(0.0, score * (1.0 - penaltyPercent / 100.0));
            submission.setAdjustedScore(Math.round(adjusted * 100.0) / 100.0);
        } catch (Exception e) {
            submission.setViolationCount(0);
            submission.setPenaltyPercent(0.0);
            submission.setAdjustedScore(submission.getScore());
        }

        return submissionRepo.save(submission);
    }

    @PostMapping("/{examId}/preauth/start")
    public PreAuth startPreAuth(@PathVariable Long examId, @RequestBody PreAuth req) {
        var existing = preAuthRepo.findByExamIdAndStudentId(examId, req.getStudentId());
        PreAuth rec = existing.orElse(new PreAuth());
        rec.setExamId(examId);
        rec.setStudentId(req.getStudentId());
        rec.setStatus("PENDING");
        rec.setStartedAt(java.time.LocalDateTime.now());
        rec.setCompletedAt(null);
        return preAuthRepo.save(rec);
    }

    @PostMapping("/{examId}/preauth/complete")
    public PreAuth completePreAuth(@PathVariable Long examId, @RequestBody PreAuth req) {
        var existing = preAuthRepo.findByExamIdAndStudentId(examId, req.getStudentId());
        PreAuth rec = existing.orElse(new PreAuth());
        rec.setExamId(examId);
        rec.setStudentId(req.getStudentId());
        rec.setStatus(req.getStatus());
        rec.setCompletedAt(java.time.LocalDateTime.now());
        return preAuthRepo.save(rec);
    }

    @GetMapping("/{examId}/preauth/status")
    public ResponseEntity<PreAuth> preauthStatus(@PathVariable Long examId, @RequestParam Long studentId) {
        return preAuthRepo.findByExamIdAndStudentId(examId, studentId)
                .map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/{examId}/submissions")
    public List<Submission> listSubmissions(@PathVariable Long examId) {
        return submissionRepo.findByExamId(examId);
    }

    @GetMapping("/{examId}/results")
    public ResponseEntity<List<Submission>> results(@PathVariable Long examId, @RequestParam Long studentId) {
        List<Submission> res = submissionRepo.findByExamIdAndStudentId(examId, studentId);
        return res.isEmpty() ? ResponseEntity.notFound().build() : ResponseEntity.ok(res);
    }

    @PostMapping("/{examId}/code/submit")
    public CodeSubmission submitCode(@PathVariable Long examId, @RequestBody CodeSubmission req) {
        req.setExamId(examId);
        req.setSubmittedAt(java.time.LocalDateTime.now());
        return codeSubmissionRepo.save(req);
    }

    @GetMapping("/{examId}/code/list")
    public List<CodeSubmission> listCode(@PathVariable Long examId, @RequestParam Long studentId) {
        return codeSubmissionRepo.findByExamIdAndStudentId(examId, studentId);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        examRepo.deleteById(id);
    }

    @PutMapping("/{id}")
    public Exam update(@PathVariable Long id, @RequestBody Exam exam) {
        return examRepo.findById(id).map(e -> {
            e.setTitle(exam.getTitle());
            e.setDuration(exam.getDuration());
            e.setScheduledStart(exam.getScheduledStart());
            return examRepo.save(e);
        }).orElseThrow(() -> new RuntimeException("Exam not found"));
    }

    @GetMapping("/{examId}/leaderboard")
    public List<Submission> leaderboard(@PathVariable Long examId) {
        List<Submission> all = submissionRepo.findByExamId(examId);
        try {
            all.sort((a, b) -> Double.compare(b.getAdjustedScore(), a.getAdjustedScore()));
        } catch (Exception e) {
            // fallback if null scores
        }
        return all;
    }
}
