const express = require("express");
const { pool } = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

/* ===============================
   STUDENT PROFILE
================================ */
router.get("/profile", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [[student]] = await pool.query(
    "SELECT user_id, full_name, email FROM users WHERE user_id = ?",
    [studentId]
  );

  res.json(student);
});

/* ===============================
   STUDENT CLASSES
================================ */
router.get("/classes", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        c.class_id,
        c.section_code,
        c.days,
        c.room,
        c.start_time,
        c.end_time,
        cr.course_name,
        u.full_name AS teacher_name
     FROM enrollments e
     JOIN classes c ON e.class_id = c.class_id
     JOIN courses cr ON c.course_id = cr.course_id
     JOIN users u ON c.teacher_user_id = u.user_id
     WHERE e.student_user_id = ?`,
    [studentId]
  );

  res.json(rows);
});

/* ===============================
   STUDENT ATTENDANCE
================================ */
router.get("/attendance", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        a.attendance_id,
        a.check_in,
        a.check_out,
        a.status,
        c.section_code,
        cr.course_name
     FROM attendance a
     JOIN classes c ON a.class_id = c.class_id
     JOIN courses cr ON c.course_id = cr.course_id
     WHERE a.user_id = ?
     ORDER BY a.check_in DESC`,
    [studentId]
  );

  res.json(rows);
});

/* ===============================
   STUDENT ANALYTICS
================================ */
router.get("/analytics", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [[stats]] = await pool.query(
    `SELECT 
        COUNT(*) AS total_sessions,
        SUM(status = 'present') AS present_count,
        SUM(status = 'late') AS late_count,
        SUM(status = 'absent') AS absent_count
     FROM attendance
     WHERE user_id = ?`,
    [studentId]
  );

  res.json(stats);
});

/* ===============================
   STUDENT WEEKLY ANALYTICS
================================ */
router.get("/weekly", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        class_id,
        week_start,
        week_end,
        attended_minutes_total,
        expected_minutes_total,
        attendance_percent,
        late_minutes_total,
        early_leave_minutes_total
     FROM student_weekly_analytics
     WHERE student_user_id = ?
     ORDER BY week_start DESC, class_id`,
    [studentId]
  );

  res.json(rows);
});

/* ===============================
   STUDENT NOTIFICATIONS
================================ */
router.get("/notifications", auth(["student"]), async (req, res) => {
  const studentId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT notification_id, type, message, is_read, sent_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY sent_at DESC`,
    [studentId]
  );

  res.json(rows);
});

module.exports = router;
