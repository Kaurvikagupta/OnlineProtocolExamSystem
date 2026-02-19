package com.exam.backend.config;

import com.exam.backend.model.Exam;
import com.exam.backend.model.Question;
import com.exam.backend.model.User;
import com.exam.backend.repository.ExamRepository;
import com.exam.backend.repository.QuestionRepository;
import com.exam.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class DataInitializer {

        @Autowired
        private PasswordEncoder passwordEncoder;

        @Bean
        CommandLineRunner initDatabase(ExamRepository repository, UserRepository userRepo,
                        QuestionRepository questionRepo) {
                return args -> {
                        if (userRepo.count() == 0) {
                                userRepo.save(new User(null, "Test User", "test@example.com",
                                                passwordEncoder.encode("password"), "STUDENT"));
                                userRepo.save(new User(null, "Teacher User", "teacher@example.com",
                                                passwordEncoder.encode("password"), "TEACHER"));
                                System.out.println("Mock users seeded!");
                        }
                        if (repository.count() == 0) {
                                repository.save(new Exam(null, "Java Fundamentals Certification", 60, "Java", null));
                                repository.save(new Exam(null, "React & Frontend Architecture", 45, "Frontend", null));
                                repository.save(new Exam(null, "Spring Boot Advanced Concepts", 90, "Java", null));
                                repository.save(new Exam(null, "Operating Systems Basics", 60, "OS", null));
                                repository.save(new Exam(null, "Database Management Systems", 60, "DBMS", null));
                                repository.save(new Exam(null, "Computer Networks Fundamentals", 60, "Networks", null));
                                repository.save(new Exam(null, "System Design Interview Prep", 120, "SystemDesign", null));
                                System.out.println("Mock exams seeded!");
                        }

                        if (questionRepo.count() == 0) {
                                java.util.List<Exam> exams = repository.findAll();
                                for (Exam exam : exams) {
                                        if ("Java".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("Java")) {
                                                // MCQs for basic Java
                                                questionRepo.save(new Question(null, "What is the size of int in Java?",
                                                                "16-bit", "32-bit", "64-bit", "8-bit", "B",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                questionRepo.save(new Question(null,
                                                                "Which keyword is used to inherit a class?",
                                                                "implements", "inherits", "extends", "super", "C",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                // Advanced Java MCQ
                                                questionRepo.save(new Question(null,
                                                                "Which Java feature allows multiple threads to access shared resources safely?",
                                                                "Synchronized blocks", "Generics", "Annotations", "Streams", "A",
                                                                "MCQ", "ADVANCED", null, null, 1, exam));
                                                // DSA coding example for Java exam
                                                questionRepo.save(new Question(null,
                                                                "Given an array of integers, return the index of the first pair that sums to target (or -1 if none).",
                                                                null, null, null, null, null,
                                                                "CODING", "INTERMEDIATE",
                                                                "arr=[2,7,11,15], target=9",
                                                                "indexPair=[0,1]",
                                                                50,
                                                                exam));
                                        } else if ("Frontend".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("React")) {
                                                questionRepo.save(new Question(null,
                                                                "What hook is used for side effects in React?",
                                                                "useState", "useContext", "useReducer", "useEffect",
                                                                "D",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                questionRepo.save(new Question(null,
                                                                "Which of the following is used to pass data to components?",
                                                                "state", "props", "context", "refs", "B",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                        } else if ("OS".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("Operating Systems")) {
                                                // OS MCQs
                                                questionRepo.save(new Question(null, "Which scheduling algorithm is preemptive?",
                                                                "FCFS", "SJF (non-preemptive)", "Round Robin", "None", "C",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                questionRepo.save(new Question(null, "What does virtual memory use to extend RAM?",
                                                                "Stack", "Heap", "Disk (Swap)", "Registers", "C",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                        } else if ("DBMS".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("Database")) {
                                                questionRepo.save(new Question(null,
                                                                "Which SQL clause is used to filter rows after aggregation?",
                                                                "WHERE", "GROUP BY", "HAVING", "ORDER BY", "C",
                                                                "MCQ", "INTERMEDIATE", null, null, 1, exam));
                                                questionRepo.save(new Question(null,
                                                                "What is normalization primarily used for?",
                                                                "Performance", "Removing redundancy", "Security", "Indexing", "B",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                        } else if ("Networks".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("Networks")) {
                                                questionRepo.save(new Question(null,
                                                                "Which layer of the OSI model does TCP operate in?",
                                                                "Network", "Transport", "Application", "Data Link", "B",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                questionRepo.save(new Question(null,
                                                                "What does DNS resolve?",
                                                                "IP to MAC", "Domain name to IP address", "Port to service", "Protocol to port", "B",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                        } else if ("SystemDesign".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("System Design")) {
                                                questionRepo.save(new Question(null,
                                                                "Which database would you choose for storing highly relational data?",
                                                                "NoSQL document DB", "In-memory store", "Relational DB (RDBMS)", "Key-value store", "C",
                                                                "MCQ", "INTERMEDIATE", null, null, 1, exam));
                                                questionRepo.save(new Question(null,
                                                                "What design principle helps scale reads across many servers?",
                                                                "Vertical scaling", "Caching & replication", "Using a single master", "Monolithic design", "B",
                                                                "MCQ", "INTERMEDIATE", null, null, 1, exam));
                                        } else if ("Spring".equalsIgnoreCase(exam.getPanel()) || exam.getTitle().contains("Spring")) {
                                                questionRepo.save(new Question(null,
                                                                "Which annotation is used to mark a class as a Spring Boot application?",
                                                                "@SpringBootApplication", "@Service", "@Controller",
                                                                "@Configuration", "A",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                questionRepo.save(new Question(null, "What is Dependency Injection?",
                                                                "A design pattern", "A testing tool", "A database type",
                                                                "A frontend framework", "A",
                                                                "MCQ", "BASIC", null, null, 1, exam));
                                                // Add DSA coding question under Spring exam as an example
                                                questionRepo.save(new Question(null,
                                                                "Implement a function to reverse a linked list.",
                                                                null, null, null, null, null,
                                                                "CODING", "BASIC",
                                                                "1->2->3->null",
                                                                "3->2->1->null",
                                                                50,
                                                                exam));
                                        }
                                }
                                System.out.println("Mock questions seeded!");
                        }
                };
        }
}
