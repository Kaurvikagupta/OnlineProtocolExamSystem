package com.exam.backend.repository;

import com.exam.backend.model.ProctorSnapshot;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProctorSnapshotRepository extends JpaRepository<ProctorSnapshot, Long> {
    List<ProctorSnapshot> findByExamIdAndStudentId(Long examId, Long studentId);
}
