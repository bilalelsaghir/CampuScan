import { useEffect, useState } from "react";
import api from "../../APIs/api";
import "../../styles/dashboard.css";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Line, Pie } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend
);

function TeacherDashboard() {
  const [profile, setProfile] = useState(null);
  const [classes, setClasses] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [teacherWeekly, setTeacherWeekly] = useState([]);
  const [classWeekly, setClassWeekly] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState("");
  const [classAttendance, setClassAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, cRes, aRes, attRes, wRes, nRes] = await Promise.all([
          api.get("/teacher/profile"),
          api.get("/teacher/classes"),
          api.get("/teacher/analytics"),
          api.get("/teacher/attendance"),
          api.get("/teacher/weekly"),
          api.get("/teacher/notifications"),
        ]);

        setProfile(pRes.data);
        setClasses(cRes.data);
        setAnalytics(aRes.data);
        setAttendance(attRes.data);
        setTeacherWeekly(wRes.data);
        setNotifications(nRes.data);
        if (cRes.data.length) {
          setSelectedClassId(cRes.data[0].class_id);
        }
      } catch {
        setError("Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  useEffect(() => {
    const fetchClassData = async () => {
      if (!selectedClassId) {
        setClassAttendance([]);
        setClassWeekly([]);
        return;
      }
      try {
        const [attRes, weeklyRes] = await Promise.all([
          api.get(`/teacher/classes/${selectedClassId}/attendance`),
          api.get(`/teacher/classes/${selectedClassId}/weekly`),
        ]);
        setClassAttendance(attRes.data);
        setClassWeekly(weeklyRes.data);
      } catch {
        setError("Failed to load class data");
      }
    };

    fetchClassData();
  }, [selectedClassId]);

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  const latestWeekly = teacherWeekly[0];

  const statusClass = (status) => {
    if (!status) return "";
    return status.replace("left_early", "left_early");
  };

  const statusCounts = classAttendance.reduce(
    (acc, row) => {
      acc[row.status] = (acc[row.status] || 0) + 1;
      return acc;
    },
    {}
  );

  const classWeeklyChart = {
    labels: classWeekly.map((c) => `${c.week_start}`),
    datasets: [
      {
        label: "Attendance %",
        data: classWeekly.map((c) => c.attendance_percent || 0),
        backgroundColor: "#3b82f6",
      },
    ],
  };

  const teacherWeeklyChart = {
    labels: teacherWeekly.map((w) => w.week_start),
    datasets: [
      {
        label: "Punctuality %",
        data: teacherWeekly.map((w) => w.punctuality_percent || 0),
        borderColor: "#22c55e",
        backgroundColor: "rgba(34,197,94,0.3)",
      },
    ],
  };

  const classStatusChart = {
    labels: Object.keys(statusCounts),
    datasets: [
      {
        label: "Count",
        data: Object.values(statusCounts),
        backgroundColor: ["#22c55e", "#eab308", "#ef4444", "#f59e0b"],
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
        <h2>Teacher Dashboard</h2>
        <div className="flex-gap">
          {profile && (
            <span className="small-card">
              Welcome, <strong>{profile.full_name}</strong>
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

      {/* Teacher weekly summary */}
      {latestWeekly && (
        <div className="dashboard-grid">
          <div className="dash-card">
            <h3>Week</h3>
            <div className="stat-value">
              {latestWeekly.week_start} → {latestWeekly.week_end}
            </div>
          </div>
          <div className="dash-card">
            <h3>Taught Minutes</h3>
            <div className="stat-value">
              {latestWeekly.taught_minutes_total}
            </div>
            <p className="muted">
              Scheduled: {latestWeekly.scheduled_minutes_total}
            </p>
          </div>
          <div className="dash-card">
            <h3>Punctuality %</h3>
            <div className="stat-value">
              {Number(latestWeekly.punctuality_percent || 0).toFixed(1)}%
            </div>
          </div>
        </div>
      )}

      {/* Classes quick view */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">My Classes</h3>
        </div>
        {classes.length === 0 ? (
          <p className="muted">No classes assigned.</p>
        ) : (
          <div className="dashboard-grid">
            {classes.map((cls) => (
              <div key={cls.class_id} className="dash-card">
                <h3>{cls.section_code}</h3>
                <p className="muted">{cls.course_name}</p>
                <p className="muted">
                  {cls.days} | {cls.room}
                </p>
                <p className="muted">
                  {cls.start_time} - {cls.end_time}
                </p>
                <button
                  className="primary-btn"
                  onClick={() => setSelectedClassId(cls.class_id)}
                >
                  View Class
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Class weekly analytics */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Class Weekly Analytics</h3>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            style={{ padding: "8px", borderRadius: "8px" }}
          >
            {classes.map((cls) => (
              <option key={cls.class_id} value={cls.class_id}>
                {cls.section_code}
              </option>
            ))}
          </select>
        </div>
        {classWeekly.length === 0 ? (
          <p className="muted">No weekly data for this class.</p>
        ) : (
          <>
            <Bar data={classWeeklyChart} />
            <table className="data-table mt-4">
              <thead>
                <tr>
                  <th>Week</th>
                  <th>Attended Minutes</th>
                  <th>Expected Minutes</th>
                  <th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {classWeekly.map((row, idx) => (
                  <tr key={idx}>
                    <td>
                      {row.week_start} → {row.week_end}
                    </td>
                    <td>{row.attended_minutes_sum}</td>
                    <td>{row.expected_minutes_sum}</td>
                    <td>
                      {Number(row.attendance_percent || 0).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Class attendance */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Class Attendance</h3>
        </div>
        {classAttendance.length === 0 ? (
          <p className="muted">No attendance records for this class.</p>
        ) : (
          <>
            <div className="max-w-sm mb-4">
              <Pie data={classStatusChart} />
            </div>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Status</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                </tr>
              </thead>
              <tbody>
                {classAttendance.map((row) => (
                  <tr key={row.attendance_id}>
                    <td>{row.student_name}</td>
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
          </>
        )}
      </div>

      {/* Analytics */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">Analytics by Class</h3>
        </div>
        {analytics.length === 0 ? (
          <p className="muted">No analytics available.</p>
        ) : (
          <>
            <Line data={teacherWeeklyChart} />
            <table className="data-table mt-4">
              <thead>
                <tr>
                  <th>Section</th>
                  <th>Total</th>
                  <th>Present</th>
                  <th>Late</th>
                  <th>Absent</th>
                </tr>
              </thead>
              <tbody>
                {analytics.map((a) => (
                  <tr key={a.section_code}>
                    <td>{a.section_code}</td>
                    <td>{a.total_records}</td>
                    <td>{a.present_count}</td>
                    <td>{a.late_count}</td>
                    <td>{a.absent_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* Teacher attendance */}
      <div className="section">
        <div className="section-header">
          <h3 className="section-title">My Attendance</h3>
        </div>
        {attendance.length === 0 ? (
          <p className="muted">No records yet.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Section</th>
                <th>Status</th>
                <th>Check-in</th>
                <th>Check-out</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((row, idx) => (
                <tr key={idx}>
                  <td>{row.section_code}</td>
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
    </div>
  );
}

export default TeacherDashboard;
