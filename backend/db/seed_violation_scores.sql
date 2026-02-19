USE exam_db;

INSERT INTO violation_scores (activity_key, display_name, penalty_points, severity, active, notes) VALUES
('TAB_SWITCHED', 'Tab switch / focus lost', 5, 'MEDIUM', 1, 'Student switched tab or minimized window.'),
('WINDOW_LOST_FOCUS', 'Window lost focus', 3, 'LOW', 1, 'Browser window lost focus.'),
('WEBCAM_STOPPED', 'Webcam stopped', 40, 'HIGH', 1, 'Webcam stopped or stream ended.'),
('COPY_PASTE', 'Copy or Paste detected', 15, 'HIGH', 1, 'Copy/paste operation detected during exam.'),
('CONTEXT_MENU', 'Context menu opened', 5, 'LOW', 1, 'Right-click/context menu opened.'),
('OTHER', 'Other violation', 2, 'LOW', 1, 'Miscellaneous minor violation');
