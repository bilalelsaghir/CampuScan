import { Link, useLocation } from "react-router-dom";

const links = [
  { to: "/admin", label: "Dashboard" },
  { to: "/admin/users", label: "Users" },
  { to: "/admin/courses", label: "Courses" },
  { to: "/admin/classes", label: "Classes" },
  { to: "/admin/enrollments", label: "Enrollments" },
];

function AdminNavbar() {
  const location = useLocation();

  const handleLogout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <nav className="fixed top-0 inset-x-0 h-16 bg-slate-900 text-white flex items-center justify-between px-4 lg:px-8 shadow z-50">
      <div className="flex items-center gap-2">
        <div className="h-9 w-9 bg-indigo-500 rounded-lg flex items-center justify-center font-bold">
          CS
        </div>
        <div className="font-semibold text-lg">CampuScan Admin</div>
      </div>

      <div className="hidden md:flex items-center gap-4">
        {links.map((link) => {
          const active = location.pathname.startsWith(link.to);
          return (
            <Link
              key={link.to}
              to={link.to}
              className={`px-3 py-2 rounded-md text-sm ${
                active
                  ? "bg-slate-800 text-white"
                  : "text-slate-200 hover:bg-slate-800"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-3 text-sm">
        <span className="hidden sm:inline text-slate-200">
          {localStorage.getItem("full_name") || "Admin"}
        </span>
        <button
          onClick={handleLogout}
          className="bg-red-500 hover:bg-red-600 text-white px-3 py-1.5 rounded-md"
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

export default AdminNavbar;
