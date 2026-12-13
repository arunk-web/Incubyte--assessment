import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth";
import BookModal from "../components/BookModal";
import EventCard from "../components/EventCard";

const EMPTY_FILTERS = { name: "", venue: "", category: "", dateFrom: "", dateTo: "", minPrice: "", maxPrice: "" };

/** Turns the UI filter state into query-string params for GET /api/events/search. */
function toQueryString(filters) {
  const params = new URLSearchParams();
  if (filters.name) params.set("name", filters.name);
  if (filters.venue) params.set("venue", filters.venue);
  if (filters.category) params.set("category", filters.category);
  if (filters.dateFrom) params.set("date_from", new Date(`${filters.dateFrom}T00:00:00`).toISOString());
  if (filters.dateTo) params.set("date_to", new Date(`${filters.dateTo}T23:59:59`).toISOString());
  if (filters.minPrice) params.set("min_price", filters.minPrice);
  if (filters.maxPrice) params.set("max_price", filters.maxPrice);
  return params.toString();
}

export default function Events() {
  const { token } = useAuth();
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (filters) => {
      setLoading(true);
      setError("");
      try {
        const query = toQueryString(filters);
        setEvents(await api(`/events/search${query ? `?${query}` : ""}`, { token }));
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    load(applied);
  }, [applied, load]);

  function handleSearch(e) {
    e.preventDefault();
    setApplied(draft);
  }

  function handleReset() {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
  }

  const field = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200";
  const set = (key) => (e) => setDraft((d) => ({ ...d, [key]: e.target.value }));

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-3xl font-extrabold text-slate-900">Upcoming events</h1>
        <p className="text-slate-500">Find something worth attending and grab your seats.</p>
      </section>

      <form onSubmit={handleSearch} className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Name
          <input className={field} value={draft.name} onChange={set("name")} placeholder="e.g. Jazz" />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Venue
          <input className={field} value={draft.venue} onChange={set("venue")} placeholder="e.g. Main Hall" />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Category
          <select className={field} value={draft.category} onChange={set("category")}>
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
            <option value="other">Other</option>
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Min ₹
            <input type="number" min={0} className={field} value={draft.minPrice} onChange={set("minPrice")} />
          </label>
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Max ₹
            <input type="number" min={0} className={field} value={draft.maxPrice} onChange={set("maxPrice")} />
          </label>
        </div>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">From date
          <input type="date" className={field} value={draft.dateFrom} onChange={set("dateFrom")} />
        </label>
        <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">To date
          <input type="date" className={field} value={draft.dateTo} onChange={set("dateTo")} />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
          <button type="submit" className="flex-1 rounded-xl bg-indigo-600 py-2.5 font-semibold text-white hover:bg-indigo-700">
            Search
          </button>
          <button type="button" onClick={handleReset} className="rounded-xl px-4 py-2.5 text-slate-600 hover:bg-slate-100">
            Reset
          </button>
        </div>
      </form>

      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-700">✅ {notice}</p>}
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-red-600">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">
          No events match your filters.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelected} />
          ))}
        </div>
      )}

      {selected && (
        <BookModal
          event={selected}
          onClose={() => setSelected(null)}
          onBooked={(message) => {
            setSelected(null);
            setNotice(message);
            load(applied);
          }}
        />
      )}
    </div>
  );
}
