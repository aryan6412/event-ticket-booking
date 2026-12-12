import { useCallback, useEffect, useState } from "react";
import BookingModal from "../components/BookingModal";
import CategoryArtwork from "../components/CategoryArtwork";
import EmptyStageState from "../components/EmptyStageState";
import EventCard from "../components/EventCard";
import {
  bookEvent,
  fetchUpcomingEvents,
  searchEvents,
} from "../lib/api";
import { formatMoney } from "../lib/booking";
import { formatCountdown } from "../lib/countdown";
import {
  buildSearchQuery,
  DEFAULT_FILTERS,
  hasActiveFilters,
} from "../lib/search";

const DATE_CHIPS = [
  { id: "all", label: "All dates" },
  { id: "today", label: "Today" },
  { id: "weekend", label: "This weekend" },
];

const CATEGORY_PILLS = [
  { id: "", label: "All", dotClass: "" },
  { id: "concert", label: "Concert", dotClass: "bg-[#0f766e]" },
  { id: "conference", label: "Conference", dotClass: "bg-[#ea580c]" },
  { id: "sports", label: "Sports", dotClass: "bg-[#15803d]" },
  { id: "theatre", label: "Theatre", dotClass: "bg-[#0369a1]" },
];

function formatHeroMeta(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { date: "", time: "" };
  }
  return {
    date: date.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    time: date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

function HeroSpotlight({ event, onBook }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [event.id]);

  const countdown = formatCountdown(event.starts_at, nowMs);
  const meta = formatHeroMeta(event.starts_at);
  const isSoldOut = event.seats_available <= 0;

  return (
    <section aria-label="Featured upcoming event">
      <CategoryArtwork
        category={event.category}
        beams
        glyphSize="hero"
        className="rounded-[26px] shadow-[0_24px_46px_-16px_rgba(6,60,52,0.34)]"
      >
        <div className="p-6 sm:p-8 lg:p-10 text-white flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold capitalize text-white bg-white/18 backdrop-blur-md border border-white/25">
              <span>★</span>
              <span>Featured · {event.category}</span>
            </span>

            <h1 className="text-[28px] sm:text-[38px] lg:text-[46px] font-extrabold leading-[1.06] tracking-tight">
              {event.name}
            </h1>

            <p className="text-sm sm:text-base text-white/90 font-medium">
              {event.venue} · {meta.date} · {meta.time}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => onBook(event)}
                className="min-h-[46px] px-6 rounded-xl bg-white text-[#0d2622] hover:bg-[#f3faf7] text-sm font-extrabold shadow-sm disabled:bg-white/60 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {isSoldOut ? "Sold out" : "Book tickets"}
              </button>
              <span className="font-mono-num text-sm sm:text-base font-bold text-white/95">
                from ₹{formatMoney(event.ticket_price)}
              </span>
            </div>
          </div>

          {countdown && (
            <div
              aria-label="Countdown to event start"
              className="flex flex-wrap items-center gap-2 sm:gap-2.5"
            >
              {[
                { label: "Days", value: countdown.days },
                { label: "Hrs", value: countdown.hours },
                { label: "Min", value: countdown.minutes },
                { label: "Sec", value: countdown.seconds },
              ].map((unit) => (
                <div
                  key={unit.label}
                  className="min-w-[60px] rounded-xl bg-white/14 backdrop-blur-md border border-white/20 px-3 py-2 text-center"
                >
                  <span className="block font-mono-num text-xl sm:text-2xl font-extrabold leading-none">
                    {unit.value}
                  </span>
                  <span className="block text-[10px] uppercase tracking-wider text-white/80 mt-1 font-semibold">
                    {unit.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </CategoryArtwork>
    </section>
  );
}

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
  const heroEvent = !filtersActive && events.length > 0 ? events[0] : null;
  const emptyTitle = filters.q.trim()
    ? `No events match “${filters.q.trim()}”`
    : filtersActive
      ? "No events match these filters"
      : "No upcoming events right now";

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {heroEvent && (
        <HeroSpotlight
          event={heroEvent}
          onBook={(target) => setSelectedEvent(target)}
        />
      )}

      <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0d2622]">
            Upcoming events
          </h2>
          <p className="text-sm text-[#5f7a73]">
            Soonest first · live seat availability across every venue
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <section
        aria-label="Search and filter events"
        className="bg-white border border-[#d9ece4] rounded-[18px] p-3.5 sm:p-4 space-y-3 shadow-[0_1px_2px_rgba(6,60,52,0.05),0_10px_30px_-12px_rgba(6,60,52,0.14)]"
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3">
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
              className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
            />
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
                  className={`min-h-[40px] px-3 rounded-full text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0d2622] text-white border-[#0d2622]"
                      : "bg-[#f3faf7] text-[#33524c] border-[#d9ece4] hover:border-[#0f766e]"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <div className="w-full md:w-32">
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
              className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
            />
          </div>

          <button
            type="button"
            onClick={clearFilters}
            disabled={!filtersActive}
            className="min-h-[44px] px-4 rounded-[14px] bg-white border border-[#d9ece4] text-sm font-semibold text-[#0d2622] hover:border-[#0f766e] disabled:bg-[#f3faf7] disabled:text-[#5f7a73] disabled:cursor-not-allowed cursor-pointer shrink-0"
          >
            Clear filters
          </button>
        </div>

        {/* Category Pills */}
        <div
          role="group"
          aria-label="Category filters"
          className="flex items-center gap-2 overflow-x-auto pb-0.5"
        >
          {CATEGORY_PILLS.map((pill) => {
            const active = filters.category === pill.id;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, category: pill.id }))
                }
                className={`inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-semibold border whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  active
                    ? "bg-[#0d2622] text-white border-[#0d2622]"
                    : "bg-[#f3faf7] text-[#33524c] border-[#d9ece4] hover:border-[#0f766e]"
                }`}
              >
                {pill.dotClass && (
                  <span
                    aria-hidden="true"
                    className={`w-2 h-2 rounded-full ${pill.dotClass}`}
                  />
                )}
                <span>{pill.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {error && (
        <p
          role="alert"
          className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-4 py-3 text-sm text-[#b3261e]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((slot) => (
            <div
              key={slot}
              className="rounded-[18px] bg-white border border-[#d9ece4] overflow-hidden shadow-[0_10px_30px_-12px_rgba(6,60,52,0.12)]"
            >
              <div className="h-[156px] skeleton-shimmer" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-24 rounded skeleton-shimmer" />
                <div className="h-5 w-2/3 rounded skeleton-shimmer" />
                <div className="h-3 w-1/2 rounded skeleton-shimmer" />
                <div className="h-2 w-full rounded-full skeleton-shimmer mt-2" />
              </div>
              <div className="ticket-perforation-x px-5 py-4 flex items-center justify-between">
                <div className="h-6 w-28 rounded skeleton-shimmer" />
                <div className="h-10 w-24 rounded-xl skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyStageState
          title={emptyTitle}
          description={
            filtersActive
              ? "Try broadening your search, category, date range, or maximum price."
              : "Check back soon for newly announced live events."
          }
          actionLabel={filtersActive ? "Clear filters" : undefined}
          onAction={filtersActive ? clearFilters : undefined}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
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
