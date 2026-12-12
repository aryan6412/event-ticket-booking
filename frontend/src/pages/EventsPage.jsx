import { useCallback, useEffect, useState } from "react";
import BookingModal from "../components/BookingModal";
import EventCard from "../components/EventCard";
import {
  bookEvent,
  fetchUpcomingEvents,
  searchEvents,
} from "../lib/api";
import {
  buildSearchQuery,
  DEFAULT_FILTERS,
  hasActiveFilters,
} from "../lib/search";

const DATE_CHIPS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "weekend", label: "This weekend" },
];

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

export default function EventsPage() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const loadEvents = useCallback(async (activeFilters) => {
    setLoading(true);
    setError("");
    try {
      const data = hasActiveFilters(activeFilters)
        ? await searchEvents(buildSearchQuery(activeFilters))
        : await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setError(err?.message || "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadEvents(filters);
    }, 150);
    return () => clearTimeout(timer);
  }, [filters, loadEvents]);

  async function handleBook(eventId, tickets) {
    try {
      const result = await bookEvent(eventId, tickets);
      await loadEvents(filters);
      return result;
    } catch (err) {
      await loadEvents(filters);
      throw err;
    }
  }

  function clearFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  const filtersActive = hasActiveFilters(filters);

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1A17]">
            Upcoming Events
          </h1>
          <p className="text-sm text-[#524B42] mt-1">
            Browse live shows, conferences, sports, and theatre — soonest first.
          </p>
        </div>
      </div>

      {/* Single-row search & filter bar (wraps cleanly on mobile) */}
      <section
        aria-label="Search and filter events"
        className="bg-white border border-[#E5DED3] rounded-2xl p-3 sm:p-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-0">
            <label htmlFor="search-q" className="sr-only">
              Search by event name or venue
            </label>
            <input
              id="search-q"
              type="search"
              value={filters.q}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, q: e.target.value }))
              }
              placeholder="Search event or venue..."
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3.5 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <div className="sm:w-40">
            <label htmlFor="search-category" className="sr-only">
              Category
            </label>
            <select
              id="search-category"
              value={filters.category}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, category: e.target.value }))
              }
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm text-[#1C1A17] capitalize focus:outline-none focus:border-[#C85A32]"
            >
              <option value="">All categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Date filters"
            className="flex items-center gap-1.5 flex-wrap"
          >
            {DATE_CHIPS.map((chip) => {
              const active = filters.datePreset === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() =>
                    setFilters((prev) => ({ ...prev, datePreset: chip.id }))
                  }
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#1C1A17] text-white border-[#1C1A17]"
                      : "bg-[#FAF6EF] text-[#524B42] border-[#D4C7B4] hover:border-[#9E9281]"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="sm:w-32">
            <label htmlFor="search-max-price" className="sr-only">
              Max price
            </label>
            <input
              id="search-max-price"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))
              }
              placeholder="Max ₹"
              className="w-full min-h-[44px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm text-[#1C1A17] focus:outline-none focus:border-[#C85A32]"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!filtersActive}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#D4C7B4] text-sm font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] disabled:bg-[#EFE9DF] disabled:text-[#6B6257] disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            Clear filters
          </button>
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-4 py-3 text-sm text-[#8F2A14]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="h-44 rounded-2xl bg-white border border-[#E5DED3] animate-pulse"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-[#E5DED3] rounded-2xl p-8 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-[#1C1A17]">
            {filtersActive
              ? "No events matched your filters"
              : "No upcoming events right now"}
          </h2>
          <p className="text-sm text-[#524B42]">
            {filtersActive
              ? "Try broadening your search, date range, or max price."
              : "Check back soon for new announcements."}
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-2 min-h-[44px] px-5 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {events.map((evt) => (
            <EventCard
              key={evt.id}
              event={evt}
              onBook={(target) => setSelectedEvent(target)}
            />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onBook={handleBook}
        />
      )}
    </main>
  );
}
