package com.exam.backend.controller;

import com.exam.backend.model.Question;
import com.exam.backend.repository.QuestionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/question")
@CrossOrigin(origins = "*")
public class QuestionController {

    @Autowired
    private QuestionRepository questionRepo;

    @PostMapping("/add")
    public Question add(@RequestBody Question question) {
        return questionRepo.save(question);
    }

    @GetMapping("/exam/{examId}")
    public List<Question> getByExam(@PathVariable Long examId) {
        return questionRepo.findByExamId(examId);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) {
        questionRepo.deleteById(id);
    }
}
