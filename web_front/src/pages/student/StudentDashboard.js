import { useEffect, useState } from "react";
import api from "../../APIs/api";
import "../../styles/dashboard.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

function StudentDashboard() {
  const [profile, setProfile] = useState(null);
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, cRes, attRes, anRes, wRes, nRes] = await Promise.all([
          api.get("/student/profile"),
          api.get("/student/classes"),
          api.get("/student/attendance"),
          api.get("/student/analytics"),
          api.get("/student/weekly"),
          api.get("/student/notifications"),
        ]);

        setProfile(pRes.data);
        setClasses(cRes.data);
        setAttendance(attRes.data);
        setAnalytics(anRes.data);
        setWeekly(wRes.data);
        setNotifications(nRes.data);
      } catch {
        setError("Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const statusClass = (status) => {
    if (!status) return "";
    return status.replace("left_early", "left_early");
  };

  const classLabel = (id) => {
    const cls = classes.find((c) => c.class_id === id);
    return cls ? `${cls.section_code} (${cls.course_name})` : id;
  };

  const attendanceCounts = analytics
    ? [
        { label: "present", value: analytics.present_count },
        { label: "late", value: analytics.late_count },
        { label: "absent", value: analytics.absent_count },
      ]
    : [];

  const attendancePie = {
    labels: attendanceCounts.map((a) => a.label),
    datasets: [
      {
        data: attendanceCounts.map((a) => a.value),
        backgroundColor: ["#22c55e", "#eab308", "#ef4444"],
      },
    ],
  };

  const weeklyBar = {
    labels: weekly.map((w) => `${w.week_start}`),
    datasets: [
      {
        label: "Attendance %",
        data: weekly.map((w) => w.attendance_percent || 0),
        backgroundColor: "#3b82f6",
      },
    ],
  };

  if (loading) {
    return (
      <div className="dashboard-shell">
        <div className="dash-card">Loading...</div>
      </div>
    );
  }

  return (
    <div className="dashboard-shell">
      <div className="dashboard-top">
        <h1>Student Dashboard</h1>
        <div className="flex-gap">
          {profile && (
            <span className="small-card">
              Hello, <strong>{profile.full_name}</strong>
            </span>
          )}
          <button onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {error && (
        <div className="dash-card" style={{ color: "#ef4444" }}>
          {error}
        </div>
      )}

      {/* Stats */}
      {analytics && (
        <div className="dashboard-grid">
          <div className="dash-card">
            <h3>Total Sessions</h3>
            <div className="stat-value">{analytics.total_sessions}</div>
          </div>
          <div className="dash-card">
            <h3>Present</h3>
            <div className="stat-value">{analytics.present_count}</div>
          </div>
          <div className="dash-card">
            <h3>Late</h3>
            <div className="stat-value">{analytics.late_count}</div>
          </div>
          <div className="dash-card">
            <h3>Absent</h3>
            <div className="stat-value">{analytics.absent_count}</div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Attendance Breakdown</h3>
        </div>
        {attendanceCounts.length ? (
          <div className="max-w-xs">
            <Pie data={attendancePie} />
          </div>
        ) : (
          <p className="muted">No data yet.</p>
        )}
      </div>

      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Weekly Attendance %</h3>
        </div>
        {weekly.length ? (
          <Bar data={weeklyBar} />
        ) : (
          <p className="muted">No weekly analytics yet.</p>
        )}
      </div>

      {/* Weekly analytics table */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Weekly Analytics</h3>
        </div>
        {weekly.length === 0 ? (
          <p className="muted">No weekly analytics yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Class</th>
                <th>Attendance %</th>
                <th>Attended / Expected</th>
                <th>Late Minutes</th>
                <th>Early Leave</th>
              </tr>
            </thead>
            <tbody>
              {weekly.map((row, idx) => (
                <tr key={idx}>
                  <td>
                    {row.week_start} → {row.week_end}
                  </td>
                  <td>{classLabel(row.class_id)}</td>
                  <td>
                    {Number(row.attendance_percent || 0).toFixed(1)}%
                  </td>
                  <td>
                    {row.attended_minutes_total} /{" "}
                    {row.expected_minutes_total} mins
                  </td>
                  <td>{row.late_minutes_total}</td>
                  <td>{row.early_leave_minutes_total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Classes */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">My Classes</h3>
        </div>
        {classes.length === 0 ? (
          <p className="muted">No classes enrolled.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Section</th>
                <th>Course</th>
                <th>Teacher</th>
                <th>Days</th>
                <th>Time</th>
                <th>Room</th>
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => (
                <tr key={cls.class_id}>
                  <td>{cls.section_code}</td>
                  <td>{cls.course_name}</td>
                  <td>{cls.teacher_name}</td>
                  <td>{cls.days}</td>
                  <td>
                    {cls.start_time} - {cls.end_time}
                  </td>
                  <td>{cls.room}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Attendance */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Attendance</h3>
        </div>
        {attendance.length === 0 ? (
          <p className="muted">No attendance records yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Section</th>
                <th>Course</th>
                <th>Status</th>
                <th>Check-in</th>
                <th>Check-out</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((row) => (
                <tr key={row.attendance_id}>
                  <td>{row.section_code}</td>
                  <td>{row.course_name}</td>
                  <td>
                    <span className={`pill ${statusClass(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>{row.check_in}</td>
                  <td>{row.check_out || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Notifications */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Notifications</h3>
        </div>
        {notifications.length === 0 ? (
          <p className="muted">No notifications.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Message</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {notifications.map((n) => (
                <tr key={n.notification_id}>
                  <td>{n.type}</td>
                  <td>{n.message}</td>
                  <td>{n.sent_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Profile */}
      {profile && (
        <div className="section">
          <div className="section-header">
            <h3 className="section-title">Profile</h3>
          </div>
          <div className="dashboard-grid">
            <div className="small-card">
              <strong>Name:</strong> {profile.full_name}
            </div>
            <div className="small-card">
              <strong>Email:</strong> {profile.email}
            </div>
            <div className="small-card">
              <strong>ID:</strong> {profile.user_id}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default StudentDashboard;
