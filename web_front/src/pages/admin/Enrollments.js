import { useEffect, useState } from "react";
import api from "../../APIs/api";

export default function Enrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [form, setForm] = useState({
    student_user_id: "",
    class_id: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAll = async () => {
    setLoading(true);
    setError("");
    try {
      const [enRes, usersRes, classRes] = await Promise.all([
        api.get("/admin/enrollments"),
        api.get("/admin/users"),
        api.get("/admin/classes"),
      ]);
      setEnrollments(enRes.data);
      setStudents(usersRes.data.filter((u) => u.role === "student"));
      setClasses(classRes.data);
    } catch {
      setError("Failed to load enrollments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAdd = async () => {
    if (!form.student_user_id || !form.class_id) {
      setError("Student and class are required");
      return;
    }
    try {
      await api.post("/admin/enrollments", form);
      setForm({ student_user_id: "", class_id: "" });
      loadAll();
    } catch {
      setError("Failed to enroll student");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this enrollment?")) return;
    try {
      await api.delete(`/admin/enrollments/${id}`);
      loadAll();
    } catch {
      setError("Failed to remove enrollment");
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 pt-20 px-4 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end gap-3 bg-white shadow rounded-xl p-4">
          <div className="flex-1">
            <label className="block text-sm text-slate-600 mb-1">
              Student
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2"
              value={form.student_user_id}
              onChange={(e) =>
                setForm({ ...form, student_user_id: e.target.value })
              }
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.user_id} value={s.user_id}>
                  {s.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-sm text-slate-600 mb-1">
              Class
            </label>
            <select
              className="w-full border rounded-lg px-3 py-2"
              value={form.class_id}
              onChange={(e) =>
                setForm({ ...form, class_id: e.target.value })
              }
            >
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.class_id} value={c.class_id}>
                  {c.course_name ? `${c.course_name} - ${c.section_code}` : `${c.course_id} - ${c.section_code}`}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleAdd}
            className="bg-indigo-600 text-white px-4 py-2 rounded-lg w-full sm:w-auto"
          >
            Enroll
          </button>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 px-4 py-2 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-white shadow rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b text-slate-700 font-semibold">
            Enrollments
          </div>
          {loading ? (
            <div className="p-4 text-slate-500">Loading...</div>
          ) : (
            <table className="min-w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2 text-left text-sm text-slate-600">
                    Student
                  </th>
                  <th className="px-4 py-2 text-left text-sm text-slate-600">
                    Course
                  </th>
                  <th className="px-4 py-2 text-left text-sm text-slate-600">
                    Section
                  </th>
                  <th className="px-4 py-2 text-left text-sm text-slate-600">
                    Actions
                  </th>
                </tr>
              </thead>
            <tbody>
              {enrollments.map((e) => (
                <tr
                  key={e.enrollment_id}
                  className="border-b last:border-none"
                >
                  <td className="px-4 py-2">{e.student_name}</td>
                  <td className="px-4 py-2">
                    {e.course_name || e.class_id}
                  </td>
                  <td className="px-4 py-2">{e.section_code}</td>
                  <td className="px-4 py-2">
                    <button
                      onClick={() => handleDelete(e.enrollment_id)}
                      className="text-red-600 hover:underline"
                    >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
