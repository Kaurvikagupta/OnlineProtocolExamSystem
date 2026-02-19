package com.exam.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "pre_auths")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PreAuth {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long examId;
    private Long studentId;

    private String status; // PENDING, PASSED, FAILED
    private LocalDateTime startedAt;
    private LocalDateTime completedAt;
    private String notes;
}
