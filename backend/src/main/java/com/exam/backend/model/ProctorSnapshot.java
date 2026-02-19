package com.exam.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Entity
@Table(name = "proctor_snapshots")
@Data
public class ProctorSnapshot {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long studentId;
    private Long examId;

    @Column(columnDefinition = "LONGTEXT")
    private String imageData; // Base64

    private String reason;
    private LocalDateTime time;
}
