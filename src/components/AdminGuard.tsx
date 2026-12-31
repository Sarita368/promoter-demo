import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";

/** Everything under /admin sits behind this. The real protection is the database (RLS);
 *  this just stops people seeing empty admin screens. */
export default function AdminGuard() {
  const { session, isAdmin, loading, signOut } = useAuth();

  if (loading) return <p className="muted">Checking your login…</p>;
  if (!session) return <Navigate to="/admin/login" replace />;

  if (!isAdmin) {
    return (
      <section className="narrow">
        <h1>No access</h1>
        <p className="lead">
          You're signed in, but this account isn't set up as an admin.
        </p>
        <button className="btn btn-outline" onClick={signOut}>
          Sign out
        </button>
      </section>
    );
  }

  return <Outlet />;
}
