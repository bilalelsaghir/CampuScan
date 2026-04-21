import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../APIs/api";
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

export default function AdminUserWeekly() {
  const { id } = useParams();

  const [user, setUser] = useState(null);
  const [weeklyStudent, setWeeklyStudent] = useState([]);
  const [weeklyTeacher, setWeeklyTeacher] = useState([]);
  const [avg, setAvg] = useState({
    avg_late_minutes: 0,
    avg_early_leave_minutes: 0,
    late_records: 0,
    early_leave_records: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const usersRes = await api.get("/admin/users");
        const found = usersRes.data.find((u) => String(u.user_id) === id);
        setUser(found || null);

        const avgRes = await api.get(`/admin/users/${id}/late-early-avg`);
        setAvg(avgRes.data);

        if (found?.role === "teacher") {
          const teacherWeeklyRes = await api.get(
            "/admin/analytics/teachers-weekly"
          );
          setWeeklyTeacher(
            teacherWeeklyRes.data.filter(
              (row) => String(row.teacher_user_id) === id
            )
          );
        } else if (found?.role === "student") {
          const studentWeeklyRes = await api.get(
            "/admin/analytics/students-weekly"
          );
          setWeeklyStudent(
            studentWeeklyRes.data.filter(
              (row) => String(row.student_user_id) === id
            )
          );
        } else {
          setWeeklyStudent([]);
          setWeeklyTeacher([]);
        }
      } catch {
        setError("Failed to load user analytics");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const avgChart = useMemo(
    () => ({
      labels: ["Avg Late Minutes", "Avg Early Leave Minutes"],
      datasets: [
        {
          label: "Minutes",
          data: [
            Number(avg.avg_late_minutes || 0),
            Number(avg.avg_early_leave_minutes || 0),
          ],
          backgroundColor: ["#f59e0b", "#ef4444"],
        },
      ],
    }),
    [avg]
  );

  const avgPie = useMemo(
    () => ({
      labels: ["Late Records", "Early Leave Records"],
      datasets: [
        {
          data: [avg.late_records || 0, avg.early_leave_records || 0],
          backgroundColor: ["#eab308", "#ef4444"],
        },
      ],
    }),
    [avg]
  );

  const role = user?.role || "user";
  const titleName = user?.full_name ? `${user.full_name}` : `User ${id}`;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Weekly Analytics
          </h1>
          <p className="text-sm text-slate-500 capitalize">
            {role}: {titleName}
          </p>
        </div>
        <Link to="/admin/users" className="text-indigo-600 hover:underline">
          ← Back to users
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-2 rounded">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-semibold text-slate-800">
            Average Late/Early Leave
          </h3>
          <p className="text-sm text-slate-500 mb-3">
            Averages are calculated from the attendance records for this user.
          </p>
          <Bar data={avgChart} />
        </div>
        <div className="bg-white rounded-xl shadow p-4">
          <h3 className="font-semibold text-slate-800">Record Counts</h3>
          <p className="text-sm text-slate-500 mb-3">
            Number of sessions with late/early leave.
          </p>
          <div className="max-w-xs">
            <Pie data={avgPie} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading ? (
          <div className="p-4 text-slate-500">Loading...</div>
        ) : role === "teacher" ? (
          weeklyTeacher.length === 0 ? (
            <div className="p-4 text-slate-500">No weekly data.</div>
          ) : (
            <table className="min-w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Week
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Taught mins
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Scheduled mins
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Punctuality %
                  </th>
                </tr>
              </thead>
              <tbody>
                {weeklyTeacher.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-none">
                    <td className="px-4 py-2">
                      {row.week_start} → {row.week_end}
                    </td>
                    <td className="px-4 py-2">{row.taught_minutes_total}</td>
                    <td className="px-4 py-2">
                      {row.scheduled_minutes_total}
                    </td>
                    <td className="px-4 py-2">
                      {Number(row.punctuality_percent || 0).toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : role === "student" ? (
          weeklyStudent.length === 0 ? (
            <div className="p-4 text-slate-500">No weekly data.</div>
          ) : (
            <table className="min-w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Week
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Class
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Attendance %
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Attended / Expected
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Late mins
                  </th>
                  <th className="text-left px-4 py-2 text-sm text-slate-600">
                    Early leave mins
                  </th>
                </tr>
              </thead>
              <tbody>
                {weeklyStudent.map((row, idx) => (
                  <tr key={idx} className="border-b last:border-none">
                    <td className="px-4 py-2">
                      {row.week_start} → {row.week_end}
                    </td>
                    <td className="px-4 py-2">
                      {row.section_code || row.class_id}
                    </td>
                    <td className="px-4 py-2">
                      {Number(row.attendance_percent || 0).toFixed(1)}%
                    </td>
                    <td className="px-4 py-2">
                      {row.attended_minutes_total} /{" "}
                      {row.expected_minutes_total}
                    </td>
                    <td className="px-4 py-2">{row.late_minutes_total}</td>
                    <td className="px-4 py-2">
                      {row.early_leave_minutes_total}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        ) : (
          <div className="p-4 text-slate-500">
            Weekly analytics are not available for this role.
          </div>
        )}
      </div>
    </div>
  );
}
