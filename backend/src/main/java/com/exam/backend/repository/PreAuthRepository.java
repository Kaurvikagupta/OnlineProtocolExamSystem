package com.exam.backend.repository;

import com.exam.backend.model.PreAuth;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;

@Repository
public interface PreAuthRepository extends JpaRepository<PreAuth, Long> {
    Optional<PreAuth> findByExamIdAndStudentId(Long examId, Long studentId);

    List<PreAuth> findByExamId(Long examId);

    Optional<PreAuth> findByStudentIdAndExamIdIsNull(Long studentId);
}
