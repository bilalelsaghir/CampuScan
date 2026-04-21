import { Outlet } from "react-router-dom";
import AdminNavbar from "../components/AdminNavbar";

function AdminLayout() {
  return (
    <div className="bg-slate-100 min-h-screen">
      <AdminNavbar />
      <main className="pt-20 px-4 lg:px-10 pb-10">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
