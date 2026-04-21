import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";

// Admin
import AdminLayout from "./layouts/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminCourses from "./pages/admin/Courses";
import AdminClasses from "./pages/admin/Classes";
import AdminEnrollments from "./pages/admin/Enrollments";
import AdminUserWeekly from "./pages/admin/AdminUserWeekly";
import AdminClassWeekly from "./pages/admin/AdminClassWeekly";


// Teacher
import TeacherDashboard from "./pages/teacher/TeacherDashboard";

// Student
import StudentDashboard from "./pages/student/StudentDashboard";

function App() {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  return (
    <Router>
      <Routes>

        {/* ================= LOGIN ================= */}
        <Route
          path="/login"
          element={!token ? <Login /> : <Navigate to={`/${role}`} />}
        />

        {/* ================= ADMIN ================= */}
        <Route
  path="/admin"
  element={
    token && role === "admin"
      ? <AdminLayout />
      : <Navigate to="/login" />
  }
>
  <Route index element={<AdminDashboard />} />
  <Route path="dashboard" element={<AdminDashboard />} />
  <Route path="users" element={<AdminUsers />} />
  <Route path="user/:id" element={<AdminUserWeekly />} />
  <Route path="courses" element={<AdminCourses />} />
  <Route path="classes" element={<AdminClasses />} />
  <Route path="classes/:id/weekly" element={<AdminClassWeekly />} />
  <Route path="enrollments" element={<AdminEnrollments />} />
</Route>


        {/* ================= TEACHER ================= */}
        <Route
          path="/teacher"
          element={
            token && role === "teacher"
              ? <TeacherDashboard />
              : <Navigate to="/login" />
          }
        />

        {/* ================= STUDENT ================= */}
        <Route
          path="/student"
          element={
            token && role === "student"
              ? <StudentDashboard />
              : <Navigate to="/login" />
          }
        />

        {/* ================= FALLBACK ================= */}
        <Route path="*" element={<Navigate to="/login" />} />

      </Routes>
    </Router>
  );
}

export default App;
