import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Navbar from "./components/Navbar";
import Admin from "./pages/Admin";
import Events from "./pages/Events";
import Login from "./pages/Login";
import MyBookings from "./pages/MyBookings";

/** Redirects to /login when logged out, and to / when a non-admin visits an admin page. */
function Protected({ children, adminOnly = false }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== "admin") return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <div className="min-h-screen">
        {user && <Navbar />}
        <main className="mx-auto max-w-6xl px-4 py-8">
          <Routes>
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
            <Route path="/" element={<Protected><Events /></Protected>} />
            <Route path="/bookings" element={<Protected><MyBookings /></Protected>} />
            <Route path="/admin" element={<Protected adminOnly><Admin /></Protected>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
