package com.exam.backend.controller;

import com.exam.backend.model.PreAuth;
import com.exam.backend.repository.PreAuthRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/auth/preauth")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" }, allowCredentials = "true")
public class PreAuthController {

    @Autowired
    private PreAuthRepository preAuthRepository;

    @PostMapping("/start")
    public PreAuth start(@RequestBody PreAuth req) {
        PreAuth p;
        if (req.getExamId() == null) {
            p = preAuthRepository.findByStudentIdAndExamIdIsNull(req.getStudentId())
                    .orElse(new PreAuth());
        } else {
            p = preAuthRepository.findByExamIdAndStudentId(req.getExamId(), req.getStudentId())
                    .orElse(new PreAuth());
        }
        p.setExamId(null);
        p.setStudentId(req.getStudentId());
        p.setStatus("PENDING");
        p.setStartedAt(LocalDateTime.now());
        p.setCompletedAt(null); // Reset completion on restart
        return preAuthRepository.save(p);
    }

    @PostMapping("/complete")
    public ResponseEntity<PreAuth> complete(@RequestBody PreAuth req) {
        if (req.getStudentId() == null)
            return ResponseEntity.badRequest().build();
        PreAuth p = preAuthRepository.findByExamIdAndStudentId(null, req.getStudentId())
                .orElse(new PreAuth());
        p.setExamId(null);
        p.setStudentId(req.getStudentId());
        p.setStatus(req.getStatus());
        p.setCompletedAt(LocalDateTime.now());
        return ResponseEntity.ok(preAuthRepository.save(p));
    }

    @GetMapping("/status")
    public ResponseEntity<PreAuth> status(@RequestParam Long studentId) {
        return preAuthRepository.findByExamIdAndStudentId(null, studentId).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
