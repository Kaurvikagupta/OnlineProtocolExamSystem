package com.exam.backend.repository;

import com.exam.backend.model.ProctorLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProctorLogRepository extends JpaRepository<ProctorLog, Long> {
	java.util.List<ProctorLog> findByExamIdAndStudentId(Long examId, Long studentId);
	java.util.List<ProctorLog> findByExamIdAndStudentIdAndTimeBetween(Long examId, Long studentId, java.time.LocalDateTime start, java.time.LocalDateTime end);
}
