import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import Layout from "./components/Layout";
import AdminGuard from "./components/AdminGuard";
import AdminLayout from "./components/AdminLayout";
import Landing from "./pages/Landing";
import Browse from "./pages/Browse";
import Cities from "./pages/Cities";
import City from "./pages/City";
import EventPage from "./pages/EventPage";
import Organiser from "./pages/Organiser";
import Signup from "./pages/Signup";
import Confirmation from "./pages/Confirmation";
import Privacy from "./pages/Privacy";
import AdminLogin from "./pages/admin/Login";
import Dashboard from "./pages/admin/Dashboard";
import Guests from "./pages/admin/Guests";
import Events from "./pages/admin/Events";
import EventGuests from "./pages/admin/EventGuests";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/events" element={<Browse />} />
          <Route path="/event/:id" element={<EventPage />} />
          <Route path="/cities" element={<Cities />} />
          <Route path="/city/:slug" element={<City />} />
          <Route path="/organiser/:slug" element={<Organiser />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/confirmed" element={<Confirmation />} />
          <Route path="/privacy" element={<Privacy />} />

          {/* Private: login required */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminGuard />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />
              <Route path="guests" element={<Guests />} />
              <Route path="events" element={<Events />} />
              <Route path="events/:id" element={<EventGuests />} />
            </Route>
          </Route>

          <Route path="*" element={<Landing />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
