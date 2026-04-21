import { useEffect, useMemo, useState } from "react";
import api from "../../APIs/api";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar, Pie, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

function StatCard({ title, value, accent = "indigo" }) {
  const colors = {
    indigo: "bg-indigo-100 text-indigo-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    sky: "bg-sky-100 text-sky-700",
  };
  return (
    <div className="bg-white rounded-xl shadow border border-slate-100 p-4">
      <div className="text-sm text-slate-500">{title}</div>
      <div className="text-3xl font-bold text-slate-800">{value}</div>
      <div className={`mt-2 inline-flex px-2 py-1 text-xs rounded ${colors[accent]}`}>
        Live
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    users: 0,
    courses: 0,
    classes: 0,
    enrollments: 0,
  });
  const [usersByRole, setUsersByRole] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState([]);
  const [classesWeekly, setClassesWeekly] = useState([]);
  const [teachersWeekly, setTeachersWeekly] = useState([]);
  const [topLateStudents, setTopLateStudents] = useState([]);
  const [topLateTeachers, setTopLateTeachers] = useState([]);
  const [topOnTime, setTopOnTime] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [
          overview,
          byRole,
          attendance,
          classW,
          teacherW,
          topLateS,
          topLateT,
          topOnTimeRes,
        ] = await Promise.all([
          api.get("/admin/analytics/overview"),
          api.get("/admin/analytics/users"),
          api.get("/admin/analytics/attendance"),
          api.get("/admin/analytics/classes-weekly"),
          api.get("/admin/analytics/teachers-weekly"),
          api.get("/admin/analytics/top-late-students"),
          api.get("/admin/analytics/top-late-teachers"),
          api.get("/admin/analytics/top-on-time"),
        ]);

        setStats(overview.data);
        setUsersByRole(byRole.data);
        setAttendanceStats(attendance.data);
        setClassesWeekly(classW.data.slice(0, 10));
        setTeachersWeekly(teacherW.data.slice(0, 10));
        setTopLateStudents(topLateS.data || []);
        setTopLateTeachers(topLateT.data || []);
        setTopOnTime(topOnTimeRes.data || []);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const usersChart = useMemo(
    () => ({
      labels: usersByRole.map((u) => u.role),
      datasets: [
        {
          label: "Users",
          data: usersByRole.map((u) => u.count),
          backgroundColor: ["#6366f1", "#22c55e", "#f97316"],
        },
      ],
    }),
    [usersByRole]
  );

  const attendanceChart = useMemo(
    () => ({
      labels: attendanceStats.map((a) => a.status),
      datasets: [
        {
          label: "Attendance",
          data: attendanceStats.map((a) => a.count),
          backgroundColor: ["#22c55e", "#eab308", "#ef4444", "#f59e0b"],
        },
      ],
    }),
    [attendanceStats]
  );

  const classWeeklyChart = useMemo(
    () => ({
      labels: classesWeekly.map(
        (c) => `${c.section_code} (${c.week_start})`
      ),
      datasets: [
        {
          label: "Attendance %",
          data: classesWeekly.map((c) => c.attendance_percent || 0),
          backgroundColor: "#0ea5e9",
        },
      ],
    }),
    [classesWeekly]
  );

  const teacherWeeklyChart = useMemo(
    () => ({
      labels: teachersWeekly.map(
        (t) => `${t.teacher_name} (${t.week_start})`
      ),
      datasets: [
        {
          label: "Punctuality %",
          data: teachersWeekly.map((t) => t.punctuality_percent || 0),
          borderColor: "#22c55e",
          backgroundColor: "rgba(34,197,94,0.25)",
          tension: 0.25,
        },
      ],
    }),
    [teachersWeekly]
  );

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500">
            Overview of users, classes, and attendance analytics.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Users" value={stats.users} />
        <StatCard title="Courses" value={stats.courses} accent="emerald" />
        <StatCard title="Classes" value={stats.classes} accent="amber" />
        <StatCard title="Enrollments" value={stats.enrollments} accent="sky" />
      </div>

      {loading ? (
        <div className="bg-white rounded-xl shadow p-6 text-slate-500">
          Loading analytics...
        </div>
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-4">
            <TopList
              title="Top 3 Late Students"
              rows={topLateStudents}
              valueKey="total_late_minutes"
              valueLabel="mins"
            />
            <TopList
              title="Top 3 Late Teachers"
              rows={topLateTeachers}
              valueKey="total_late_minutes"
              valueLabel="mins"
            />
            <TopList
              title="Top 3 On-time Users"
              rows={topOnTime}
              valueKey="on_time_sessions"
              valueLabel="sessions"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow p-4">
              <h3 className="text-lg font-semibold mb-2 text-slate-700">
                Users by Role
              </h3>
              <Bar data={usersChart} />
            </div>

            <div className="bg-white rounded-xl shadow p-4">
              <h3 className="text-lg font-semibold mb-2 text-slate-700">
                Attendance Status
              </h3>
              <Pie data={attendanceChart} />
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-xl shadow p-4">
              <h3 className="text-lg font-semibold mb-2 text-slate-700">
                Class Weekly Attendance %
              </h3>
              <Bar data={classWeeklyChart} />
            </div>

            <div className="bg-white rounded-xl shadow p-4">
              <h3 className="text-lg font-semibold mb-2 text-slate-700">
                Teacher Punctuality %
              </h3>
              <Line data={teacherWeeklyChart} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function TopList({ title, rows, valueKey, valueLabel }) {
  return (
    <div className="bg-white rounded-xl shadow p-4 border border-slate-100">
      <h3 className="text-lg font-semibold mb-2 text-slate-700">
        {title}
      </h3>
      {rows.length === 0 ? (
        <div className="text-sm text-slate-500">No data.</div>
      ) : (
        <ol className="space-y-2">
          {rows.map((r) => (
            <li
              key={r.user_id}
              className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2"
            >
              <span className="text-slate-800">{r.full_name}</span>
              <span className="text-sm text-slate-600">
                {Number(r[valueKey] || 0)} {valueLabel}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
