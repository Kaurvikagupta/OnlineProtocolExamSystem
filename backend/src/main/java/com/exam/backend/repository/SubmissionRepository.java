package com.exam.backend.repository;

import com.exam.backend.model.Submission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SubmissionRepository extends JpaRepository<Submission, Long> {
    List<Submission> findByExamId(Long examId);
    List<Submission> findByExamIdOrderByScoreDescTimeTakenSecondsAsc(Long examId);
    List<Submission> findByExamIdAndStudentId(Long examId, Long studentId);
}
