package com.exam.backend.repository;

import com.exam.backend.model.CodeSubmission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CodeSubmissionRepository extends JpaRepository<CodeSubmission, Long> {
    List<CodeSubmission> findByExamIdAndStudentId(Long examId, Long studentId);
    List<CodeSubmission> findByQuestionId(Long questionId);
}
