import { useEffect, useState } from "react";
import api from "../../APIs/api";

export default function AdminUsers() {
  const emptyForm = {
    full_name: "",
    email: "",
    role: "student",
    password: "",
  };

  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/users");
      setUsers(res.data);
    } catch {
      setError("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async () => {
    if (!form.full_name || !form.email || !form.role) {
      setError("Name, email, and role are required");
      return;
    }
    try {
      if (editingId) {
        await api.put(`/admin/users/${editingId}`, form);
      } else {
        await api.post("/admin/users", form);
      }
      setForm(emptyForm);
      setEditingId(null);
      setOpen(false);
      load();
    } catch {
      setError("Failed to save user");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;
    try {
      await api.delete(`/admin/users/${id}`);
      load();
    } catch {
      setError("Failed to delete user");
    }
  };

  const openAdd = () => {
    setForm(emptyForm);
    setEditingId(null);
    setOpen(true);
    setError("");
  };

  const openEdit = (user) => {
    setForm({
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      password: "",
    });
    setEditingId(user.user_id);
    setOpen(true);
    setError("");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="text-sm text-slate-500">
            Manage all users and roles.
          </p>
        </div>
        <button
          onClick={openAdd}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
        >
          Add User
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
                  Name
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Email
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Role
                </th>
                <th className="text-left px-4 py-2 text-sm text-slate-600">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.user_id} className="border-b last:border-none">
                  <td className="px-4 py-2">{u.full_name}</td>
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2 capitalize">{u.role}</td>
                  <td className="px-4 py-2 space-x-2">
                    <button
                      onClick={() => openEdit(u)}
                      className="text-indigo-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => (window.location.href = `/admin/user/${u.user_id}`)}
                      className="text-emerald-600 hover:underline"
                    >
                      Weekly
                    </button>
                    <button
                      onClick={() => handleDelete(u.user_id)}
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
              {editingId ? "Edit User" : "Add User"}
            </h3>

            <div className="space-y-3">
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Full name"
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
              />
              <input
                className="w-full border rounded-lg px-3 py-2"
                placeholder="Email"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />
              <select
                className="w-full border rounded-lg px-3 py-2"
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value })
                }
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>
              <input
                className="w-full border rounded-lg px-3 py-2"
                type="password"
                placeholder={
                  editingId
                    ? "New password (optional)"
                    : "Password"
                }
                value={form.password}
                onChange={(e) =>
                  setForm({ ...form, password: e.target.value })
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
