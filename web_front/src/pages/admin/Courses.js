import { useEffect, useState } from "react";
import api from "../../APIs/api";

export default function Courses() {
  const emptyForm = {
    course_code: "",
    course_name: "",
    credits: "",
    department: "",
  };

  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/courses");
      setCourses(res.data);
    } catch {
      setError("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!form.course_code || !form.course_name) {
      setError("Code and name are required");
      return;
    }
    try {
      if (editingId) {
        await api.put(`/admin/courses/${editingId}`, form);
      } else {
        await api.post("/admin/courses", form);
      }
      setForm(emptyForm);
      setEditingId(null);
      setOpen(false);
      load();
    } catch {
      setError("Failed to save course");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this course?")) return;
    try {
      await api.delete(`/admin/courses/${id}`);
      load();
    } catch {
      setError("Failed to delete course");
    }
  };

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setOpen(true);
    setError("");
  };

  const openEdit = (course) => {
    setForm({
      course_code: course.course_code,
      course_name: course.course_name,
      credits: course.credits,
      department: course.department,
    });
    setEditingId(course.course_id);
    setOpen(true);
    setError("");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
          <p className="text-sm text-slate-500">
            Manage course catalog.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
        >
          Add Course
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
                  Code
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Name
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Credits
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Department
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.course_id} className="border-b last:border-none">
                  <td className="px-4 py-2">{c.course_code}</td>
                  <td className="px-4 py-2">{c.course_name}</td>
                  <td className="px-4 py-2">{c.credits}</td>
                  <td className="px-4 py-2">{c.department}</td>
                  <td className="px-4 py-2 space-x-2">
                    <button
                      onClick={() => openEdit(c)}
                      className="text-indigo-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(c.course_id)}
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
          <div className="bg-white rounded-xl shadow-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-semibold mb-4">
              {editingId ? "Edit Course" : "Add Course"}
            </h3>

            <div className="space-y-3">
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Course code"
                value={form.course_code}
                onChange={(e) =>
                  setForm({ ...form, course_code: e.target.value })
                }
              />
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Course name"
                value={form.course_name}
                onChange={(e) =>
                  setForm({ ...form, course_name: e.target.value })
                }
              />
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Credits"
                value={form.credits}
                onChange={(e) =>
                  setForm({ ...form, credits: e.target.value })
                }
              />
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Department"
                value={form.department}
                onChange={(e) =>
                  setForm({ ...form, department: e.target.value })
                }
              />
            </div>

            <div className="flex justify-end gap-3 mt-5">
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
