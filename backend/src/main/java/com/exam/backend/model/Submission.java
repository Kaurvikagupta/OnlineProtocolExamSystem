package com.exam.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "submissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Submission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long examId;
    private Long studentId;

    private int correctCount;
    private int totalQuestions;
    private double score; // percentage 0-100
    private int timeTakenSeconds; // time taken in seconds
    private int violationCount;
    private double penaltyPercent; // 0-100
    private double adjustedScore; // score after penalty

    private LocalDateTime submittedAt;
}
