import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import EventForm from "../components/EventForm";
import { formatDateTime, formatPrice } from "../utils";

export default function Admin() {
  const { token } = useAuth();
  const [events, setEvents] = useState([]);
  const [editing, setEditing] = useState(null); // null | "new" | event object
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setEvents(await api("/events", { token }));
    } catch (err) {
      setError(err.message);
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(event) {
    if (!window.confirm(`Delete "${event.name}"? This cannot be undone.`)) return;
    setError("");
    try {
      await api(`/events/${event.id}`, { method: "DELETE", token });
      setNotice(`Deleted ${event.name}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddSeats(event) {
    const seats = Number(window.prompt(`How many seats to add to "${event.name}"?`));
    if (!Number.isInteger(seats) || seats < 1) return;
    setError("");
    try {
      await api(`/events/${event.id}/add-seats`, { method: "POST", token, body: { seats } });
      setNotice(`Added ${seats} seat(s) to ${event.name}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Admin dashboard</h1>
          <p className="text-slate-500">Manage upcoming events and seat inventory.</p>
        </div>
        {editing === null && (
          <button onClick={() => setEditing("new")} className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
            + New event
          </button>
        )}
      </section>

      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-700">✅ {notice}</p>}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-600">{error}</p>}

      {editing !== null && (
        <EventForm
          token={token}
          initial={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice("Event saved.");
            load();
          }}
        />
      )}

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {events.map((ev) => (
              <tr key={ev.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs">{ev.code}</td>
                <td className="px-4 py-3 font-medium text-slate-900">{ev.name}</td>
                <td className="px-4 py-3 text-slate-600">{formatDateTime(ev.starts_at)}</td>
                <td className="px-4 py-3">{formatPrice(ev.ticket_price)}</td>
                <td className="px-4 py-3">{ev.seats_available}</td>
                <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => setEditing(ev)} className="rounded-lg px-3 py-1.5 text-indigo-600 hover:bg-indigo-50">Edit</button>
                  <button onClick={() => handleAddSeats(ev)} className="rounded-lg px-3 py-1.5 text-emerald-600 hover:bg-emerald-50">+ Seats</button>
                  <button onClick={() => handleDelete(ev)} className="rounded-lg px-3 py-1.5 text-red-600 hover:bg-red-50">Delete</button>
                </td>
              </tr>
            ))}
            {events.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No upcoming events yet.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
