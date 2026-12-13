import { useState } from "react";
import { api } from "../api";
import { fromLocalInputValue, toLocalInputValue } from "../utils";

const EMPTY = { code: "", name: "", venue: "", category: "concert", starts_at: "", ticket_price: 0, seats_available: 0 };

/** Create (initial = null) or update (initial = event) an event. Admin only. */
export default function EventForm({ token, initial, onSaved, onCancel }) {
  const [form, setForm] = useState(() =>
    initial
      ? { ...initial, starts_at: toLocalInputValue(initial.starts_at) }
      : EMPTY
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    const body = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category,
      starts_at: fromLocalInputValue(form.starts_at),
      ticket_price: Number(form.ticket_price),
      seats_available: Number(form.seats_available),
    };
    try {
      if (initial) await api(`/events/${initial.id}`, { method: "PUT", token, body });
      else await api("/events", { method: "POST", token, body });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const input = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold text-slate-900">{initial ? "Edit event" : "Create new event"}</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700">Event code
          <input className={input} required value={form.code} onChange={set("code")} />
        </label>
        <label className="text-sm font-medium text-slate-700">Name
          <input className={input} required value={form.name} onChange={set("name")} />
        </label>
        <label className="text-sm font-medium text-slate-700">Venue
          <input className={input} required value={form.venue} onChange={set("venue")} />
        </label>
        <label className="text-sm font-medium text-slate-700">Category
          <select className={input} value={form.category} onChange={set("category")}>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700">Date & time
          <input type="datetime-local" className={input} required value={form.starts_at} onChange={set("starts_at")} />
        </label>
        <label className="text-sm font-medium text-slate-700">Ticket price (₹)
          <input type="number" min={0} step="0.01" className={input} required value={form.ticket_price} onChange={set("ticket_price")} />
        </label>
        <label className="text-sm font-medium text-slate-700">Seats available
          <input type="number" min={0} className={input} required value={form.seats_available} onChange={set("seats_available")} />
        </label>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="mt-6 flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="rounded-xl px-4 py-2 text-slate-600 hover:bg-slate-100">
          Cancel
        </button>
        <button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300">
          {saving ? "Saving..." : initial ? "Save changes" : "Create event"}
        </button>
      </div>
    </form>
  );
}
