import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `rounded-full px-4 py-2 text-sm font-medium transition ${
      isActive ? "bg-white text-indigo-700 shadow" : "text-indigo-100 hover:bg-white/10"
    }`;

  return (
    <header className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white shadow-lg">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link to="/" className="text-xl font-extrabold tracking-tight">🎟️ TicketBook</Link>

        <nav className="flex items-center gap-2">
          <NavLink to="/" end className={linkClass}>Events</NavLink>
          <NavLink to="/bookings" className={linkClass}>My Bookings</NavLink>
          {user.role === "admin" && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
        </nav>

        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline">Hi, {user.name}</span>
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="rounded-full bg-white/20 px-3 py-1.5 hover:bg-white/30"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
