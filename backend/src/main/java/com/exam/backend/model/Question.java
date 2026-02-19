package com.exam.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "questions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Question {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String content;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String correctOption;

    // type: MCQ or CODING
    private String type;
    // difficulty: BASIC, INTERMEDIATE, ADVANCED
    private String difficulty;
    // for coding questions
    private String sampleInput;
    private String sampleOutput;
    private Integer maxScore;

    @ManyToOne
    @JoinColumn(name = "exam_id")
    private Exam exam;
}
