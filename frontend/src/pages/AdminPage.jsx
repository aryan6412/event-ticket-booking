import { useCallback, useEffect, useState } from "react";
import CategoryArtwork from "../components/CategoryArtwork";
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchUpcomingEvents,
  updateEvent,
} from "../lib/api";
import { formatMoney } from "../lib/booking";

const EMPTY_FORM = {
  event_code: "",
  name: "",
  venue: "",
  category: "concert",
  starts_at: "",
  ticket_price: "",
  seats_available: "",
};

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

const CATEGORY_BADGE_MAP = {
  concert: "bg-[#dcf2ec] text-[#115e59]",
  conference: "bg-[#fef3c7] text-[#92400e]",
  sports: "bg-[#dcfce7] text-[#166534]",
  theatre: "bg-[#e0f2fe] text-[#075985]",
};

function toLocalInputValue(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatTableDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function formatShortDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export default function AdminPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [pageNotice, setPageNotice] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [seatTargetId, setSeatTargetId] = useState(null);
  const [seatAmount, setSeatAmount] = useState("25");
  const [addingSeats, setAddingSeats] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setPageError("");
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data);
    } catch (err) {
      setPageError(err?.message || "Could not load events.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError("");
    setShowForm(true);
  }

  function openEditForm(evt) {
    setEditingId(evt.id);
    setForm({
      event_code: evt.event_code,
      name: evt.name,
      venue: evt.venue,
      category: evt.category,
      starts_at: toLocalInputValue(evt.starts_at),
      ticket_price: formatMoney(evt.ticket_price),
      seats_available: String(evt.seats_available),
    });
    setFormError("");
    setShowForm(true);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (saving) {
      return;
    }
    setFormError("");
    setPageNotice("");

    const parsedDate = new Date(form.starts_at);
    if (Number.isNaN(parsedDate.getTime())) {
      setFormError("Please enter a valid start date and time.");
      return;
    }

    const payload = {
      event_code: form.event_code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      starts_at: parsedDate.toISOString(),
      ticket_price: form.ticket_price.trim(),
      seats_available: Number(form.seats_available),
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateEvent(editingId, payload);
        setPageNotice(`Updated event ${payload.event_code}.`);
      } else {
        await createEvent(payload);
        setPageNotice(`Created event ${payload.event_code}.`);
      }
      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadEvents();
    } catch (err) {
      setFormError(err?.message || "Could not save event.");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddSeats(eventId) {
    if (addingSeats) {
      return;
    }
    setPageError("");
    setPageNotice("");
    const seats = Number(seatAmount);
    if (!Number.isInteger(seats) || seats < 1) {
      setPageError("Seats to add must be a whole number of at least 1.");
      return;
    }
    setAddingSeats(true);
    try {
      const updated = await addEventSeats(eventId, seats);
      setSeatTargetId(null);
      setSeatAmount("25");
      setPageNotice(
        `Added ${seats} seats to ${updated.event_code} (now ${updated.seats_available} available).`
      );
      await loadEvents();
    } catch (err) {
      setPageError(err?.message || "Could not add seats.");
    } finally {
      setAddingSeats(false);
    }
  }

  async function handleDelete(eventId) {
    if (deletingId === eventId) {
      return;
    }
    setPageError("");
    setPageNotice("");
    setDeletingId(eventId);
    try {
      await deleteEvent(eventId);
      setDeleteTargetId(null);
      setPageNotice("Event deleted.");
      await loadEvents();
    } catch (err) {
      setPageError(err?.message || "Could not delete event.");
      setDeleteTargetId(null);
    } finally {
      setDeletingId(null);
    }
  }

  const totalSeats = events.reduce(
    (sum, evt) => sum + Number(evt.seats_available || 0),
    0
  );
  const nextEvent = events[0] || null;
  const avgTicket =
    events.length > 0
      ? events.reduce((sum, evt) => sum + Number(evt.ticket_price || 0), 0) /
        events.length
      : 0;

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0d2622]">
            Admin — Manage Events
          </h1>
          <p className="text-sm text-[#5f7a73] mt-1">
            Create, edit, restock seats, or remove unbooked events.
          </p>
        </div>

        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openCreateForm}
          className="min-h-[44px] px-5 rounded-xl bg-[#ff6b4a] hover:bg-[#e8502f] text-white text-sm font-bold cursor-pointer transition-colors"
        >
          {showForm ? "Close form" : "+ Add event"}
        </button>
      </div>

      {/* Stat Row */}
      <section
        aria-label="Event summary statistics"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        <div className="bg-white border border-[#d9ece4] rounded-[18px] p-4 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5f7a73]">
            Total events
          </p>
          <p className="font-mono-num text-2xl font-extrabold text-[#0d2622] mt-1">
            {events.length}
          </p>
        </div>

        <div className="bg-white border border-[#d9ece4] rounded-[18px] p-4 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5f7a73]">
            Seats available
          </p>
          <p className="font-mono-num text-2xl font-extrabold text-[#0f766e] mt-1">
            {totalSeats}
          </p>
        </div>

        <div className="bg-white border border-[#d9ece4] rounded-[18px] p-4 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5f7a73]">
            Next event
          </p>
          <p className="text-sm font-bold text-[#0d2622] mt-1.5 truncate">
            {nextEvent
              ? `${formatShortDate(nextEvent.starts_at)} · ${nextEvent.name}`
              : "None"}
          </p>
        </div>

        <div className="bg-white border border-[#d9ece4] rounded-[18px] p-4 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.12)]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5f7a73]">
            Avg. ticket
          </p>
          <p className="font-mono-num text-2xl font-extrabold text-[#0d2622] mt-1">
            ₹{formatMoney(avgTicket)}
          </p>
        </div>
      </section>

      {pageNotice && (
        <p className="rounded-[14px] bg-[#dcf2ec] border border-[#0f766e]/25 px-4 py-3 text-sm font-medium text-[#115e59]">
          {pageNotice}
        </p>
      )}

      {pageError && (
        <p
          role="alert"
          className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-4 py-3 text-sm text-[#b3261e]"
        >
          {pageError}
        </p>
      )}

      {showForm && (
        <section className="bg-white border border-[#d9ece4] rounded-[18px] p-5 sm:p-6 space-y-4 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.18)]">
          <h2 className="text-lg font-extrabold text-[#0d2622]">
            {editingId ? "Edit event" : "Create new event"}
          </h2>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="evt-code"
                  className="block text-xs font-bold text-[#33524c] mb-1.5"
                >
                  Event code
                </label>
                <input
                  id="evt-code"
                  type="text"
                  required
                  value={form.event_code}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, event_code: e.target.value }))
                  }
                  placeholder="EVT-CONCERT-002"
                  className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-name"
                  className="block text-xs font-bold text-[#33524c] mb-1.5"
                >
                  Name
                </label>
                <input
                  id="evt-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Acoustic Night"
                  className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-venue"
                  className="block text-xs font-bold text-[#33524c] mb-1.5"
                >
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, venue: e.target.value }))
                  }
                  placeholder="City Amphitheatre"
                  className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-category"
                  className="block text-xs font-bold text-[#33524c] mb-1.5"
                >
                  Category
                </label>
                <select
                  id="evt-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm capitalize text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="evt-starts"
                  className="block text-xs font-bold text-[#33524c] mb-1.5"
                >
                  Starts at
                </label>
                <input
                  id="evt-starts"
                  type="datetime-local"
                  required
                  value={form.starts_at}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, starts_at: e.target.value }))
                  }
                  className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-price"
                    className="block text-xs font-bold text-[#33524c] mb-1.5"
                  >
                    Price (₹)
                  </label>
                  <input
                    id="evt-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.ticket_price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        ticket_price: e.target.value,
                      }))
                    }
                    placeholder="49.00"
                    className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="evt-seats"
                    className="block text-xs font-bold text-[#33524c] mb-1.5"
                  >
                    Seats
                  </label>
                  <input
                    id="evt-seats"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.seats_available}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        seats_available: e.target.value,
                      }))
                    }
                    placeholder="100"
                    className="w-full min-h-[44px] rounded-[14px] border border-[#d9ece4] bg-[#f3faf7] px-3.5 text-sm text-[#0d2622] focus:outline-none focus:border-[#0f766e]"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-3.5 py-2.5 text-sm text-[#b3261e]"
              >
                {formError}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[44px] px-5 rounded-xl bg-[#ff6b4a] hover:bg-[#e8502f] text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Create event"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-white border border-[#d9ece4] text-sm font-semibold text-[#0d2622] hover:border-[#0f766e] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Dense Admin Table */}
      <section className="bg-white border border-[#d9ece4] rounded-[18px] overflow-hidden shadow-[0_10px_30px_-12px_rgba(6,60,52,0.16)]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#f3faf7] border-b border-[#d9ece4] text-[11px] uppercase tracking-wider text-[#5f7a73]">
                <th className="py-3.5 px-4 font-bold">Event</th>
                <th className="py-3.5 px-4 font-bold">Code</th>
                <th className="py-3.5 px-4 font-bold">Category</th>
                <th className="py-3.5 px-4 font-bold">Starts</th>
                <th className="py-3.5 px-4 font-bold text-right">Price</th>
                <th className="py-3.5 px-4 font-bold text-right">Seats</th>
                <th className="py-3.5 px-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d9ece4]/65">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-[#5f7a73]"
                  >
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 px-4 text-center text-[#5f7a73]"
                  >
                    No upcoming events found.
                  </td>
                </tr>
              ) : (
                events.map((evt) => {
                  const badgeClass =
                    CATEGORY_BADGE_MAP[String(evt.category || "").toLowerCase()] ||
                    "bg-[#dcf2ec] text-[#115e59]";

                  return (
                    <tr key={evt.id} className="hover:bg-[#f3faf7]/65">
                      <td className="py-3 px-4 min-w-[230px]">
                        <div className="flex items-center gap-3">
                          <CategoryArtwork
                            category={evt.category}
                            glyphSize="thumb"
                            className="w-[52px] h-[52px] rounded-xl shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[#0d2622] truncate">
                              {evt.name}
                            </div>
                            <div className="text-xs text-[#5f7a73] truncate">
                              {evt.venue}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono-num text-xs font-bold text-[#5f7a73] whitespace-nowrap">
                        {evt.event_code}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${badgeClass}`}
                        >
                          {evt.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#33524c] whitespace-nowrap">
                        {formatTableDate(evt.starts_at)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right font-bold text-[#0d2622] whitespace-nowrap">
                        ₹{formatMoney(evt.ticket_price)}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-right font-bold text-[#0d2622] whitespace-nowrap">
                        {evt.seats_available}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {seatTargetId === evt.id ? (
                            <span className="inline-flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                step="1"
                                aria-label={`Seats to add for ${evt.event_code}`}
                                value={seatAmount}
                                onChange={(e) => setSeatAmount(e.target.value)}
                                className="w-16 min-h-[34px] rounded-lg border border-[#d9ece4] bg-[#f3faf7] px-2 text-xs font-mono-num"
                              />
                              <button
                                type="button"
                                disabled={addingSeats}
                                onClick={() => handleAddSeats(evt.id)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-[#0f766e] text-white text-xs font-bold cursor-pointer"
                              >
                                Add
                              </button>
                              <button
                                type="button"
                                onClick={() => setSeatTargetId(null)}
                                className="min-h-[34px] px-2 rounded-lg border border-[#d9ece4] text-xs cursor-pointer"
                              >
                                ✕
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSeatTargetId(evt.id);
                                setSeatAmount("25");
                              }}
                              className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#d9ece4] text-xs font-semibold text-[#0d2622] hover:border-[#0f766e] cursor-pointer"
                            >
                              + Seats
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditForm(evt)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#d9ece4] text-xs font-semibold text-[#0d2622] hover:border-[#0f766e] cursor-pointer"
                          >
                            Edit
                          </button>

                          {deleteTargetId === evt.id ? (
                            <span className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingId === evt.id}
                                onClick={() => handleDelete(evt.id)}
                                className="min-h-[34px] px-2.5 rounded-lg bg-[#b3261e] text-white text-xs font-bold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTargetId(null)}
                                className="min-h-[34px] px-2 rounded-lg border border-[#d9ece4] text-xs cursor-pointer"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(evt.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-white border border-[#b3261e]/35 text-xs font-semibold text-[#b3261e] hover:bg-[#ffe9e2] cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
