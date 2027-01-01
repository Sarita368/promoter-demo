import { NavLink, Outlet } from "react-router-dom";
import { brand } from "../brand";
import { useAuth } from "../lib/auth";

export default function AdminLayout() {
  const { session, signOut } = useAuth();
  const tab = ({ isActive }: { isActive: boolean }) => `tab ${isActive ? "tab-on" : ""}`;

  return (
    <div>
      <div className="admin-bar">
        <nav className="tabs" aria-label="Admin sections">
          <NavLink to="/admin" end className={tab}>
            Dashboard
          </NavLink>
          <NavLink to="/admin/guests" className={tab}>
            Guests
          </NavLink>
          <NavLink to="/admin/events" className={tab}>
            Events
          </NavLink>
        </nav>
        <div className="admin-user">
          <span className="muted small">{brand.demo.enabled ? "Demo admin" : session?.user.email}</span>
          <button className="btn btn-outline btn-small" onClick={signOut}>
            Sign out
          </button>
        </div>
      </div>
      <Outlet />
    </div>
  );
}
