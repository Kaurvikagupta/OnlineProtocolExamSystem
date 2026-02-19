package com.exam.backend.repository;

import com.exam.backend.model.ViolationScore;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ViolationScoreRepository extends JpaRepository<ViolationScore, Long> {
    Optional<ViolationScore> findByStudentIdAndExamId(Long studentId, Long examId);

    List<ViolationScore> findByExamId(Long examId);
}
