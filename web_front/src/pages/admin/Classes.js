import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../APIs/api";

export default function Classes() {
  const emptyForm = {
    course_id: "",
    teacher_user_id: "",
    section_code: "",
    campus: "",
    days: "",
    room: "",
    start_time: "",
    end_time: "",
  };

  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [classRes, courseRes, userRes] = await Promise.all([
        api.get("/admin/classes"),
        api.get("/admin/courses"),
        api.get("/admin/users"),
      ]);
      setClasses(classRes.data);
      setCourses(courseRes.data);
      setTeachers(userRes.data.filter((u) => u.role === "teacher"));
    } catch {
      setError("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!form.course_id || !form.teacher_user_id || !form.section_code) {
      setError("Course, teacher, and section are required");
      return;
    }
    try {
      if (editingId) {
        await api.put(`/admin/classes/${editingId}`, form);
      } else {
        await api.post("/admin/classes", form);
      }
      setForm(emptyForm);
      setEditingId(null);
      setOpen(false);
      load();
    } catch {
      setError("Failed to save class");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this class?")) return;
    try {
      await api.delete(`/admin/classes/${id}`);
      load();
    } catch {
      setError("Failed to delete class");
    }
  };

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setOpen(true);
    setError("");
  };

  const openEdit = (cls) => {
    setForm({
      course_id: cls.course_id,
      teacher_user_id: cls.teacher_user_id,
      section_code: cls.section_code,
      campus: cls.campus,
      days: cls.days,
      room: cls.room,
      start_time: cls.start_time,
      end_time: cls.end_time,
    });
    setEditingId(cls.class_id);
    setOpen(true);
    setError("");
  };

  const courseLabel = (id) =>
    courses.find((c) => c.course_id === id)?.course_name || id;

  const teacherLabel = (id) =>
    teachers.find((t) => t.user_id === id)?.full_name || id;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Classes</h1>
          <p className="text-sm text-slate-500">
            Manage sections, schedules, and assignments.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
        >
          Add Class
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 px-4 py-2 rounded">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading ? (
          <div className="p-4 text-slate-500">Loading...</div>
        ) : (
          <table className="min-w-full">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Section
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Course
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Teacher
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Days
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Time
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Campus/Room
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {classes.map((cls) => (
                <tr key={cls.class_id} className="border-b last:border-none">
                  <td className="px-4 py-2">{cls.section_code}</td>
                  <td className="px-4 py-2">
                    {cls.course_name || courseLabel(cls.course_id)}
                  </td>
                  <td className="px-4 py-2">
                    {cls.teacher_name || teacherLabel(cls.teacher_user_id)}
                  </td>
                  <td className="px-4 py-2">{cls.days}</td>
                  <td className="px-4 py-2">
                    {cls.start_time} - {cls.end_time}
                  </td>
                  <td className="px-4 py-2">
                    {cls.campus} / {cls.room}
                  </td>
                  <td className="px-4 py-2 space-x-2">
                    <Link
                      to={`/admin/classes/${cls.class_id}/weekly`}
                      className="inline-flex items-center px-2 py-1 rounded bg-sky-50 text-sky-700 hover:bg-sky-100"
                    >
                      Weekly Analysis
                    </Link>
                    <button
                      onClick={() => openEdit(cls)}
                      className="text-indigo-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(cls.class_id)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-2xl space-y-4">
            <h3 className="text-lg font-semibold">
              {editingId ? "Edit Class" : "Add Class"}
            </h3>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Course
                </label>
                <select
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.course_id}
                  onChange={(e) =>
                    setForm({ ...form, course_id: e.target.value })
                  }
                >
                  <option value="">Select course</option>
                  {courses.map((c) => (
                    <option key={c.course_id} value={c.course_id}>
                      {c.course_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Teacher
                </label>
                <select
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.teacher_user_id}
                  onChange={(e) =>
                    setForm({ ...form, teacher_user_id: e.target.value })
                  }
                >
                  <option value="">Select teacher</option>
                  {teachers.map((t) => (
                    <option key={t.user_id} value={t.user_id}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Section code
                </label>
                <input
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="e.g. A"
                  value={form.section_code}
                  onChange={(e) =>
                    setForm({ ...form, section_code: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Campus
                </label>
                <input
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Campus"
                  value={form.campus}
                  onChange={(e) =>
                    setForm({ ...form, campus: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Days
                </label>
                <input
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="MW / TTh"
                  value={form.days}
                  onChange={(e) =>
                    setForm({ ...form, days: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Room
                </label>
                <input
                  className="w-full border rounded-lg px-3 py-2"
                  placeholder="Room"
                  value={form.room}
                  onChange={(e) =>
                    setForm({ ...form, room: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  Start time
                </label>
                <input
                  type="time"
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.start_time}
                  onChange={(e) =>
                    setForm({ ...form, start_time: e.target.value })
                  }
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1">
                  End time
                </label>
                <input
                  type="time"
                  className="w-full border rounded-lg px-3 py-2"
                  value={form.end_time}
                  onChange={(e) =>
                    setForm({ ...form, end_time: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setOpen(false);
                  setEditingId(null);
                  setForm(emptyForm);
                }}
                className="px-4 py-2 rounded-lg border"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
