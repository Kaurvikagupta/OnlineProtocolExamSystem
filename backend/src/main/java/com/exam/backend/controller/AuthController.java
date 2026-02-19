package com.exam.backend.controller;

import com.exam.backend.model.User;
import com.exam.backend.repository.UserRepository;
import com.exam.backend.security.JwtUtils;
import com.exam.backend.security.CustomUserDetailsService;
import com.exam.backend.repository.PreAuthRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;

import java.util.HashMap;
import java.util.Map;
import jakarta.servlet.http.HttpServletRequest;

@RestController
@RequestMapping("/auth")
@CrossOrigin(origins = { "http://localhost:5173", "http://localhost:5174" }, allowCredentials = "true")
public class AuthController {

    private static final Logger logger = LoggerFactory.getLogger(AuthController.class);

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private CustomUserDetailsService userDetailsService;

    @Autowired
    private PreAuthRepository preAuthRepo;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User user) {
        logger.info("Registration attempt for email={}", user.getEmail());
        try {
            if (!userRepo.findAllByEmail(user.getEmail()).isEmpty()) {
                logger.warn("Registration failed: Email {} already exists", user.getEmail());
                return ResponseEntity.badRequest().body(Map.of("error", "Email already registered"));
            }
            user.setPassword(passwordEncoder.encode(user.getPassword()));
            User saved = userRepo.save(user);
            logger.info("Registration successful for email={}", saved.getEmail());
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            logger.error("Registration error for email={}: {}", user.getEmail(), e.getMessage(), e);
            return ResponseEntity.internalServerError().body(Map.of("error", "Registration failed: " + e.getMessage()));
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody User user) {
        logger.info("Login attempt for email={}", user.getEmail());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getEmail(), user.getPassword()));
        final UserDetails userDetails = userDetailsService.loadUserByUsername(user.getEmail());
        final String jwt = jwtUtils.generateToken(userDetails);

        User dbUser = userRepo.findAllByEmail(user.getEmail()).get(0);
        Map<String, String> response = new HashMap<>();
        response.put("token", jwt);
        response.put("role", dbUser.getRole());
        response.put("email", dbUser.getEmail());
        response.put("id", String.valueOf(dbUser.getId()));

        if ("STUDENT".equalsIgnoreCase(dbUser.getRole())) {
            try {
                com.exam.backend.model.PreAuth pa = preAuthRepo.findByStudentIdAndExamIdIsNull(dbUser.getId())
                        .orElse(new com.exam.backend.model.PreAuth());
                pa.setStudentId(dbUser.getId());
                pa.setExamId(null);
                pa.setStatus("PENDING");
                pa.setStartedAt(java.time.LocalDateTime.now());
                pa.setCompletedAt(null);
                preAuthRepo.save(pa);
            } catch (Exception e) {
                logger.error("Failed to reset preauth for user {}: {}", dbUser.getId(), e.getMessage());
            }
        }

        return ResponseEntity.ok(response);
    }

    @ExceptionHandler(org.springframework.security.core.AuthenticationException.class)
    @ResponseStatus(org.springframework.http.HttpStatus.UNAUTHORIZED)
    public Map<String, String> handleAuthException(org.springframework.security.core.AuthenticationException e) {
        logger.warn("Authentication failed: {}", e.getMessage());
        Map<String, String> response = new HashMap<>();
        response.put("error", "Invalid credentials");
        return response;
    }

    @GetMapping("/ping")
    public Map<String, String> ping() {
        return Map.of("status", "ok");
    }

    // Dev-only helper: return a JWT for an existing user when called from
    // localhost.
    @GetMapping("/debugToken")
    public Map<String, String> debugToken(@RequestParam String email, HttpServletRequest request) {
        String remote = request.getRemoteAddr();
        if (!("127.0.0.1".equals(remote) || "0:0:0:0:0:0:0:1".equals(remote) || "::1".equals(remote))) {
            return Map.of("error", "debugToken only allowed from localhost");
        }
        java.util.List<User> users = userRepo.findAllByEmail(email);
        if (users.isEmpty())
            return Map.of("error", "user not found");
        User dbUser = users.get(0);
        final org.springframework.security.core.userdetails.UserDetails userDetails = userDetailsService
                .loadUserByUsername(email);
        final String jwt = jwtUtils.generateToken(userDetails);
        return Map.of("token", jwt, "email", dbUser.getEmail(), "role", dbUser.getRole());
    }

    @DeleteMapping("/clear-email")
    public ResponseEntity<?> clearEmail(@RequestParam String email, HttpServletRequest request) {
        String remote = request.getRemoteAddr();
        if (!("127.0.0.1".equals(remote) || "0:0:0:0:0:0:0:1".equals(remote) || "::1".equals(remote))) {
            return ResponseEntity.status(403).body(Map.of("error", "Only localhost can clear emails"));
        }
        java.util.List<User> users = userRepo.findAllByEmail(email);
        if (users.isEmpty()) {
            return ResponseEntity.status(404).body(Map.of("error", "User not found"));
        }
        userRepo.deleteAll(users);
        logger.info("Cleared {} accounts for email={}", users.size(), email);
        return ResponseEntity.ok(Map.of("message", "Deleted " + users.size() + " records for " + email));
    }
}
