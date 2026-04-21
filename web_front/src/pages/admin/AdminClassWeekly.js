import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../../APIs/api";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function AdminClassWeekly() {
  const { id } = useParams();

  const [classInfo, setClassInfo] = useState(null);
  const [weekly, setWeekly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [classesRes, weeklyRes] = await Promise.all([
          api.get("/admin/classes"),
          api.get("/admin/analytics/classes-weekly"),
        ]);

        const found = classesRes.data.find(
          (c) => String(c.class_id) === String(id)
        );
        setClassInfo(found || null);

        const filtered = weeklyRes.data
          .filter((row) => String(row.class_id) === String(id))
          .slice()
          .sort((a, b) => String(a.week_start).localeCompare(String(b.week_start)));
        setWeekly(filtered);
      } catch {
        setError("Failed to load class weekly analytics");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id]);

  const chart = useMemo(
    () => ({
      labels: weekly.map((w) => w.week_start),
      datasets: [
        {
          label: "Attendance %",
          data: weekly.map((w) => Number(w.attendance_percent || 0)),
          backgroundColor: "#0ea5e9",
        },
      ],
    }),
    [weekly]
  );

  const title = classInfo
    ? `${classInfo.course_code || ""} ${classInfo.course_name || ""} - ${
        classInfo.section_code || classInfo.class_id
      }`.trim()
    : `Class ${id}`;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Weekly Analysis</h1>
          <p className="text-sm text-slate-500">
            {title}
            {classInfo?.teacher_name ? ` • ${classInfo.teacher_name}` : ""}
          </p>
        </div>
        <Link to="/admin/classes" className="text-indigo-600 hover:underline">
          Back to classes
        </Link>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-2 rounded">{error}</div>
      )}

      <div className="bg-white rounded-xl shadow p-4">
        {loading ? (
          <div className="text-slate-500">Loading...</div>
        ) : weekly.length === 0 ? (
          <div className="text-slate-500">No weekly data for this class.</div>
        ) : (
          <Bar data={chart} />
        )}
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading ? (
          <div className="p-4 text-slate-500">Loading...</div>
        ) : weekly.length === 0 ? (
          <div className="p-4 text-slate-500">No weekly data.</div>
        ) : (
          <table className="min-w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Week
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Attendance %
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Attended / Expected
                </th>
              </tr>
            </thead>
            <tbody>
              {weekly.map((row, idx) => (
                <tr key={idx} className="border-b last:border-none">
                  <td className="px-4 py-2">
                    {row.week_start} - {row.week_end}
                  </td>
                  <td className="px-4 py-2">
                    {Number(row.attendance_percent || 0).toFixed(1)}%
                  </td>
                  <td className="px-4 py-2">
                    {row.attended_minutes_sum} / {row.expected_minutes_sum}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

