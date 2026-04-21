const express = require("express");
const { pool } = require("../db");
const bcrypt = require("bcryptjs");
const auth = require("../middleware/auth");

const router = express.Router();

/* ===============================
   USERS
================================ */

// GET all users
router.get("/users", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(
    "SELECT user_id, full_name, email, role FROM users"
  );
  res.json(rows);
});

// CREATE user
router.post("/users", auth(["admin"]), async (req, res) => {
  try {
    const { full_name, email, role, password } = req.body;

    const password_hash = await bcrypt.hash(password, 10);

    await pool.query(
      `INSERT INTO users (full_name, email, role, password_hash)
       VALUES (?, ?, ?, ?)`,
      [full_name, email, role, password_hash]
    );

    res.json({ message: "User created" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create user" });
  }
});

// UPDATE user
router.put("/users/:id", auth(["admin"]), async (req, res) => {
  try {
    const { full_name, email, role, password } = req.body;
    const userId = req.params.id;

    if (password) {
      const password_hash = await bcrypt.hash(password, 10);
      await pool.query(
        `UPDATE users
         SET full_name=?, email=?, role=?, password_hash=?
         WHERE user_id=?`,
        [full_name, email, role, password_hash, userId]
      );
    } else {
      await pool.query(
        `UPDATE users
         SET full_name=?, email=?, role=?
         WHERE user_id=?`,
        [full_name, email, role, userId]
      );
    }

    res.json({ message: "User updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update user" });
  }
});

// DELETE user
router.delete("/users/:id", auth(["admin"]), async (req, res) => {
  const userId = req.params.id;

  await pool.query(
    "DELETE FROM users WHERE user_id = ?",
    [userId]
  );

  res.json({ message: "User deleted" });
});

// USER attendance average (late/early leave)
router.get("/users/:id/late-early-avg", auth(["admin"]), async (req, res) => {
  const userId = req.params.id;

  const [[row]] = await pool.query(
    `SELECT
        AVG(CASE WHEN late_minutes > 0 THEN late_minutes END) AS avg_late_minutes,
        AVG(CASE WHEN early_leave_minutes > 0 THEN early_leave_minutes END) AS avg_early_leave_minutes,
        SUM(late_minutes > 0) AS late_records,
        SUM(early_leave_minutes > 0) AS early_leave_records
     FROM attendance
     WHERE user_id = ?`,
    [userId]
  );

  res.json({
    avg_late_minutes: Number(row?.avg_late_minutes || 0),
    avg_early_leave_minutes: Number(row?.avg_early_leave_minutes || 0),
    late_records: Number(row?.late_records || 0),
    early_leave_records: Number(row?.early_leave_records || 0),
  });
});

/* ===============================
   COURSES
================================ */

router.get("/courses", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM courses");
  res.json(rows);
});

router.post("/courses", auth(["admin"]), async (req, res) => {
  const { course_code, course_name, credits, department } = req.body;

  await pool.query(
    `INSERT INTO courses (course_code, course_name, credits, department)
     VALUES (?, ?, ?, ?)`,
    [course_code, course_name, credits, department]
  );

  res.json({ message: "Course added" });
});

// UPDATE course
router.put("/courses/:id", auth(["admin"]), async (req, res) => {
  const { course_code, course_name, credits, department } = req.body;
  const courseId = req.params.id;

  await pool.query(
    `UPDATE courses
     SET course_code=?, course_name=?, credits=?, department=?
     WHERE course_id=?`,
    [course_code, course_name, credits, department, courseId]
  );

  res.json({ message: "Course updated" });
});

// DELETE course
router.delete("/courses/:id", auth(["admin"]), async (req, res) => {
  const courseId = req.params.id;

  await pool.query(
    "DELETE FROM courses WHERE course_id = ?",
    [courseId]
  );

  res.json({ message: "Course deleted" });
});

/* ===============================
   CLASSES
================================ */

router.get("/classes", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT c.*, u.full_name AS teacher_name, cr.course_name, cr.course_code
    FROM classes c
    JOIN users u ON c.teacher_user_id = u.user_id
    JOIN courses cr ON c.course_id = cr.course_id
  `);
  res.json(rows);
});

router.post("/classes", auth(["admin"]), async (req, res) => {
  const {
    course_id,
    teacher_user_id,
    section_code,
    campus,
    days,
    room,
    start_time,
    end_time,
  } = req.body;

  await pool.query(
    `INSERT INTO classes
     (course_id, teacher_user_id, section_code, campus, days, room, start_time, end_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      course_id,
      teacher_user_id,
      section_code,
      campus,
      days,
      room,
      start_time,
      end_time,
    ]
  );

  res.json({ message: "Class created" });
});

// UPDATE class
router.put("/classes/:id", auth(["admin"]), async (req, res) => {
  const {
    course_id,
    teacher_user_id,
    section_code,
    campus,
    days,
    room,
    start_time,
    end_time,
  } = req.body;

  const classId = req.params.id;

  await pool.query(
    `UPDATE classes
     SET course_id=?, teacher_user_id=?, section_code=?,
         campus=?, days=?, room=?, start_time=?, end_time=?
     WHERE class_id=?`,
    [
      course_id,
      teacher_user_id,
      section_code,
      campus,
      days,
      room,
      start_time,
      end_time,
      classId,
    ]
  );

  res.json({ message: "Class updated" });
});

// DELETE class
router.delete("/classes/:id", auth(["admin"]), async (req, res) => {
  const classId = req.params.id;

  await pool.query(
    "DELETE FROM classes WHERE class_id = ?",
    [classId]
  );

  res.json({ message: "Class deleted" });
});

/* ===============================
   ENROLLMENTS
================================ */

router.get("/enrollments", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT 
      e.enrollment_id,
      u.full_name AS student_name,
      u.user_id AS student_id,
      cr.course_name,
      c.section_code,
      c.class_id
    FROM enrollments e
    JOIN users u ON e.student_user_id = u.user_id
    JOIN classes c ON e.class_id = c.class_id
    JOIN courses cr ON c.course_id = cr.course_id
    ORDER BY u.full_name
  `);

  res.json(rows);
});

router.post("/enrollments", auth(["admin"]), async (req, res) => {
  const { student_user_id, class_id } = req.body;

  await pool.query(
    `INSERT INTO enrollments (student_user_id, class_id)
     VALUES (?, ?)`,
    [student_user_id, class_id]
  );

  res.json({ message: "Enrollment added" });
});

// DELETE enrollment
router.delete("/enrollments/:id", auth(["admin"]), async (req, res) => {
  const enrollmentId = req.params.id;

  await pool.query(
    "DELETE FROM enrollments WHERE enrollment_id = ?",
    [enrollmentId]
  );

  res.json({ message: "Enrollment removed" });
});

/* ===============================
   ANALYTICS
================================ */

router.get("/analytics/overview", auth(["admin"]), async (req, res) => {
  const [[users]] = await pool.query("SELECT COUNT(*) AS total FROM users");
  const [[courses]] = await pool.query("SELECT COUNT(*) AS total FROM courses");
  const [[classes]] = await pool.query("SELECT COUNT(*) AS total FROM classes");
  const [[enrollments]] = await pool.query("SELECT COUNT(*) AS total FROM enrollments");

  res.json({
    users: users.total,
    courses: courses.total,
    classes: classes.total,
    enrollments: enrollments.total,
  });
});

router.get("/analytics/users", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT role, COUNT(*) AS count
    FROM users GROUP BY role
  `);
  res.json(rows);
});

router.get("/analytics/attendance", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT status, COUNT(*) AS count
    FROM attendance
    GROUP BY status
  `);
  res.json(rows);
});

router.get("/analytics/classes-weekly", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      cwa.class_id,
      c.section_code,
      cwa.week_start,
      cwa.week_end,
      cwa.attended_minutes_sum,
      cwa.expected_minutes_sum,
      cwa.attendance_percent
    FROM class_weekly_analytics cwa
    JOIN classes c ON c.class_id = cwa.class_id
    ORDER BY cwa.week_start DESC
  `);
  res.json(rows);
});

router.get("/analytics/teachers-weekly", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      twa.teacher_user_id,
      u.full_name AS teacher_name,
      twa.week_start,
      twa.week_end,
      twa.taught_minutes_total,
      twa.scheduled_minutes_total,
      twa.punctuality_percent
    FROM teacher_weekly_analytics twa
    JOIN users u ON u.user_id = twa.teacher_user_id
    ORDER BY twa.week_start DESC
  `);
  res.json(rows);
});

router.get("/analytics/students-weekly", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      swa.student_user_id,
      u.full_name AS student_name,
      swa.class_id,
      c.section_code,
      swa.week_start,
      swa.week_end,
      swa.attended_minutes_total,
      swa.expected_minutes_total,
      swa.attendance_percent,
      swa.late_minutes_total,
      swa.early_leave_minutes_total
    FROM student_weekly_analytics swa
    JOIN users u ON u.user_id = swa.student_user_id
    JOIN classes c ON c.class_id = swa.class_id
    ORDER BY swa.week_start DESC
  `);
  res.json(rows);
});

router.get("/analytics/top-late-students", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      u.user_id,
      u.full_name,
      SUM(COALESCE(a.late_minutes, 0)) AS total_late_minutes,
      SUM(a.late_minutes > 0) AS late_sessions
    FROM attendance a
    JOIN users u ON u.user_id = a.user_id
    WHERE u.role = 'student'
    GROUP BY u.user_id
    ORDER BY total_late_minutes DESC
    LIMIT 3
  `);
  res.json(rows);
});

router.get("/analytics/top-late-teachers", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      u.user_id,
      u.full_name,
      SUM(COALESCE(a.late_minutes, 0)) AS total_late_minutes,
      SUM(a.late_minutes > 0) AS late_sessions
    FROM attendance a
    JOIN users u ON u.user_id = a.user_id
    WHERE u.role = 'teacher'
    GROUP BY u.user_id
    ORDER BY total_late_minutes DESC
    LIMIT 3
  `);
  res.json(rows);
});

router.get("/analytics/top-on-time", auth(["admin"]), async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      u.user_id,
      u.full_name,
      COUNT(*) AS on_time_sessions
    FROM attendance a
    JOIN users u ON u.user_id = a.user_id
    WHERE a.status = 'present' AND COALESCE(a.late_minutes, 0) = 0
    GROUP BY u.user_id
    ORDER BY on_time_sessions DESC
    LIMIT 3
  `);
  res.json(rows);
});

module.exports = router;
