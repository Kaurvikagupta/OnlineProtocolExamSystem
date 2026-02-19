package com.exam.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {

    @Autowired(required = false)
    private JavaMailSender mailSender;

    @Value("${spring.mail.username:proctorx@example.com}")
    private String fromEmail;

    @Value("${proctorx.notifications.enabled:false}")
    private boolean notificationsEnabled;

    @Async
    public void sendViolationAlert(String teacherEmail, Long studentId, Long examId, String violationType,
            int currentScore) {
        if (!notificationsEnabled || mailSender == null) {
            System.out.println(
                    "[EmailService] Notifications disabled or mail not configured. Would send to: " + teacherEmail);
            System.out.println("[EmailService] Violation: " + violationType + " | Student: " + studentId + " | Score: "
                    + currentScore);
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(teacherEmail);
            message.setSubject("🚨 ProctorX Alert: Violation Detected in Exam #" + examId);
            message.setText(buildAlertBody(studentId, examId, violationType, currentScore));

            mailSender.send(message);
            System.out.println("[EmailService] Alert sent to: " + teacherEmail);
        } catch (Exception e) {
            System.err.println("[EmailService] Failed to send email: " + e.getMessage());
        }
    }

    @Async
    public void sendCriticalAlert(String teacherEmail, Long studentId, Long examId, int finalScore) {
        if (!notificationsEnabled || mailSender == null) {
            System.out.println("[EmailService] CRITICAL ALERT - Auto-submit triggered for Student: " + studentId);
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromEmail);
            message.setTo(teacherEmail);
            message.setSubject("🚨🚨 CRITICAL: Exam Auto-Submitted for Student #" + studentId);
            message.setText(
                    "CRITICAL SECURITY ALERT\n\n" +
                            "A student's exam has been automatically submitted due to excessive violations.\n\n" +
                            "Details:\n" +
                            "- Student ID: " + studentId + "\n" +
                            "- Exam ID: " + examId + "\n" +
                            "- Final Violation Score: " + finalScore + " points\n\n" +
                            "The exam was auto-submitted because the violation threshold (50 points) was exceeded.\n\n"
                            +
                            "Please review the proctoring report immediately.\n\n" +
                            "-- ProctorX Security System");

            mailSender.send(message);
        } catch (Exception e) {
            System.err.println("[EmailService] Failed to send critical alert: " + e.getMessage());
        }
    }

    private String buildAlertBody(Long studentId, Long examId, String violationType, int currentScore) {
        return "ProctorX Violation Alert\n\n" +
                "A security violation has been detected during an active exam session.\n\n" +
                "Details:\n" +
                "- Student ID: " + studentId + "\n" +
                "- Exam ID: " + examId + "\n" +
                "- Violation Type: " + violationType + "\n" +
                "- Current Score: " + currentScore + " / 50 points\n\n" +
                (currentScore >= 40 ? "⚠️ WARNING: Student is close to auto-submit threshold!\n\n" : "") +
                "Log in to your dashboard to view the live session.\n\n" +
                "-- ProctorX Security System";
    }
}
