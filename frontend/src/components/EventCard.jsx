import { formatDateTime, formatPrice, parseUtc } from "../utils";

export default function EventCard({ event, onBook }) {
  const started = parseUtc(event.starts_at) <= new Date();
  const soldOut = event.seats_available <= 0;
  const disabled = started || soldOut;
  const label = started ? "Started" : soldOut ? "Sold out" : "Book";

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
          {event.category}
        </span>
        <span className="text-xs text-slate-400">{event.code}</span>
      </div>

      <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>
      <p className="text-sm text-slate-500">📍 {event.venue}</p>
      <p className="text-sm text-slate-500">🗓️ {formatDateTime(event.starts_at)}</p>

      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-xl font-bold text-indigo-700">{formatPrice(event.ticket_price)}</p>
          <p className="text-xs text-slate-400">{event.seats_available} seats left</p>
        </div>
        <button
          disabled={disabled}
          onClick={() => onBook(event)}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {label}
        </button>
      </div>
    </article>
  );
}
