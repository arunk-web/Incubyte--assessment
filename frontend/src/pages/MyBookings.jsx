import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { formatDateTime, formatPrice, parseUtc } from "../utils";

export default function MyBookings() {
  const { token } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setBookings(await api("/bookings/me", { token }));
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCancel(booking) {
    if (!window.confirm(`Cancel ${booking.tickets} ticket(s) for ${booking.event.name}?`)) return;
    setError("");
    try {
      await api(`/bookings/${booking.id}/cancel`, { method: "POST", token });
      setNotice("Booking cancelled and seats released.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const canCancel = (b) => b.status === "confirmed" && parseUtc(b.event.starts_at) > new Date();

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-3xl font-extrabold text-slate-900">My bookings</h1>
        <p className="text-slate-500">Everything you have booked, in one place.</p>
      </section>

      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-700">✅ {notice}</p>}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-600">{error}</p>}

      {bookings.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          You have no bookings yet. Go grab some tickets!
        </p>
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => (
            <li key={b.id} className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">{b.event.name}</h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${b.status === "confirmed" ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                    {b.status}
                  </span>
                </div>
                <p className="text-sm text-slate-500">📍 {b.event.venue} · 🗓️ {formatDateTime(b.event.starts_at)}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {b.tickets} ticket(s) · Total <span className="font-semibold">{formatPrice(b.total_price)}</span>
                </p>
              </div>
              {canCancel(b) && (
                <button
                  onClick={() => handleCancel(b)}
                  className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Cancel booking
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
