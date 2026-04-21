const express = require("express");
const { pool } = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

/* ===============================
   TEACHER PROFILE
================================ */
router.get("/profile", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [[teacher]] = await pool.query(
    "SELECT user_id, full_name, email FROM users WHERE user_id = ?",
    [teacherId]
  );

  res.json(teacher);
});

/* ===============================
   TEACHER CLASSES
================================ */
router.get("/classes", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        c.class_id,
        c.section_code,
        c.days,
        c.room,
        c.start_time,
        c.end_time,
        cr.course_name
     FROM classes c
     JOIN courses cr ON c.course_id = cr.course_id
     WHERE c.teacher_user_id = ?`,
    [teacherId]
  );

  res.json(rows);
});

/* ===============================
   CLASS ATTENDANCE
================================ */
router.get(
  "/classes/:classId/attendance",
  auth(["teacher"]),
  async (req, res) => {
    const teacherId = req.user.user_id;
    const classId = req.params.classId;

    // تأكد أن الصف للأستاذ
    const [[cls]] = await pool.query(
      "SELECT * FROM classes WHERE class_id = ? AND teacher_user_id = ?",
      [classId, teacherId]
    );

    if (!cls)
      return res.status(403).json({ message: "Access denied" });

    const [rows] = await pool.query(
      `SELECT 
          a.attendance_id,
          u.full_name AS student_name,
          a.check_in,
          a.check_out,
          a.status
       FROM attendance a
       JOIN users u ON a.user_id = u.user_id
       WHERE a.class_id = ?
       ORDER BY a.check_in DESC`,
      [classId]
    );

    res.json(rows);
  }
);

/* ===============================
   TEACHER ANALYTICS
================================ */
router.get("/analytics", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        c.section_code,
        COUNT(a.attendance_id) AS total_records,
        SUM(a.status = 'present') AS present_count,
        SUM(a.status = 'late') AS late_count,
        SUM(a.status = 'absent') AS absent_count
     FROM classes c
     LEFT JOIN attendance a ON a.class_id = c.class_id
     WHERE c.teacher_user_id = ?
     GROUP BY c.class_id`,
    [teacherId]
  );

  res.json(rows);
});

/* ===============================
   TEACHER OWN ATTENDANCE
================================ */
router.get("/attendance", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        a.check_in,
        a.check_out,
        a.status,
        c.section_code
     FROM attendance a
     JOIN classes c ON a.class_id = c.class_id
     WHERE a.user_id = ?
     ORDER BY a.check_in DESC`,
    [teacherId]
  );

  res.json(rows);
});

/* ===============================
   TEACHER WEEKLY ANALYTICS
================================ */
router.get("/weekly", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT 
        week_start,
        week_end,
        taught_minutes_total,
        scheduled_minutes_total,
        punctuality_percent
     FROM teacher_weekly_analytics
     WHERE teacher_user_id = ?
     ORDER BY week_start DESC`,
    [teacherId]
  );

  res.json(rows);
});

/* ===============================
   CLASS WEEKLY ANALYTICS
================================ */
router.get(
  "/classes/:classId/weekly",
  auth(["teacher"]),
  async (req, res) => {
    const teacherId = req.user.user_id;
    const classId = req.params.classId;

    const [[cls]] = await pool.query(
      "SELECT * FROM classes WHERE class_id = ? AND teacher_user_id = ?",
      [classId, teacherId]
    );

    if (!cls)
      return res.status(403).json({ message: "Access denied" });

    const [rows] = await pool.query(
      `SELECT week_start, week_end, attended_minutes_sum,
              expected_minutes_sum, attendance_percent
       FROM class_weekly_analytics
       WHERE class_id = ?
       ORDER BY week_start DESC`,
      [classId]
    );

    res.json(rows);
  }
);

/* ===============================
   TEACHER NOTIFICATIONS
================================ */
router.get("/notifications", auth(["teacher"]), async (req, res) => {
  const teacherId = req.user.user_id;

  const [rows] = await pool.query(
    `SELECT notification_id, type, message, is_read, sent_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY sent_at DESC`,
    [teacherId]
  );

  res.json(rows);
});

module.exports = router;
