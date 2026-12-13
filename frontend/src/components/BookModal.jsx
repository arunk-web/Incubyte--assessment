import { useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import { formatPrice } from "../utils";

export default function BookModal({ event, onClose, onBooked }) {
  const { token } = useAuth();
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const count = Number(tickets);
  const valid = Number.isInteger(count) && count >= 1 && count <= event.seats_available;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const booking = await api(`/events/${event.id}/book`, { method: "POST", token, body: { tickets: count } });
      onBooked(`Booked ${booking.tickets} ticket(s) for ${event.name}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
      >
        <h2 className="text-xl font-bold text-slate-900">Book tickets</h2>
        <p className="mt-1 text-sm text-slate-500">
          {event.name} · {event.venue}
        </p>

        <label className="mt-5 block text-sm font-medium text-slate-700" htmlFor="tickets">
          Number of tickets (max {event.seats_available})
        </label>
        <input
          id="tickets"
          type="number"
          min={1}
          max={event.seats_available}
          value={tickets}
          onChange={(e) => setTickets(e.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-2.5 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />

        <div className="mt-5 flex items-center justify-between rounded-xl bg-indigo-50 px-4 py-3">
          <span className="text-sm text-indigo-700">Total</span>
          <span className="text-lg font-bold text-indigo-800">
            {valid ? formatPrice(event.ticket_price * count) : "—"}
          </span>
        </div>

        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-xl px-4 py-2 text-slate-600 hover:bg-slate-100">
            Cancel
          </button>
          <button
            type="submit"
            disabled={!valid || submitting}
            className="rounded-xl bg-indigo-600 px-5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:bg-slate-300"
          >
            {submitting ? "Booking..." : "Confirm booking"}
          </button>
        </div>
      </form>
    </div>
  );
}
