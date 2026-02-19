package com.exam.backend.service;

import com.exam.backend.model.ProctorLog;
import com.exam.backend.model.ViolationScore;
import com.exam.backend.repository.ProctorLogRepository;
import com.exam.backend.repository.ViolationScoreRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

@Service
public class ProctoringService {

    @Autowired
    private ProctorLogRepository logRepo;

    @Autowired
    private ViolationScoreRepository scoreRepo;

    private static final Map<String, Integer> POINT_MAP = Map.of(
            "TAB_SWITCH", 20,
            "EXIT_FULLSCREEN", 20,
            "NO_FACE", 20,
            "MULTIPLE_FACE", 40,
            "WINDOW_LOST_FOCUS", 15,
            "DEVTOOLS_DETECTED", 40);

    private static final int AUTO_SUBMIT_THRESHOLD = 40;

    public ProctorLog logViolation(ProctorLog log) {
        log.setTime(LocalDateTime.now());
        logRepo.save(log);

        // Update score
        ViolationScore vs = scoreRepo.findByStudentIdAndExamId(log.getStudentId(), log.getExamId())
                .orElse(new ViolationScore(null, log.getStudentId(), log.getExamId(), 0));

        int points = POINT_MAP.getOrDefault(log.getActivity(), 5);
        vs.setScore(vs.getScore() + points);
        scoreRepo.save(vs);

        return log;
    }

    public boolean shouldAutoSubmit(Long studentId, Long examId) {
        return scoreRepo.findByStudentIdAndExamId(studentId, examId)
                .map(vs -> vs.getScore() >= AUTO_SUBMIT_THRESHOLD)
                .orElse(false);
    }

    public int getScore(Long studentId, Long examId) {
        return scoreRepo.findByStudentIdAndExamId(studentId, examId)
                .map(ViolationScore::getScore)
                .orElse(0);
    }
}
