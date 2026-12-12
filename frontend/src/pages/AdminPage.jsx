import { useCallback, useEffect, useState } from "react";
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

  return (
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1A17]">
            Admin — Manage Events
          </h1>
          <p className="text-sm text-[#524B42] mt-1">
            Create, edit, restock seats, or remove unbooked events.
          </p>
        </div>

        <button
          type="button"
          onClick={showForm ? () => setShowForm(false) : openCreateForm}
          className="min-h-[44px] px-4 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold cursor-pointer"
        >
          {showForm ? "Close form" : "+ Add event"}
        </button>
      </div>

      {pageNotice && (
        <p className="rounded-xl bg-[#E5F2EA] border border-[#BBDAC6] px-4 py-3 text-sm text-[#164A2D]">
          {pageNotice}
        </p>
      )}

      {pageError && (
        <p
          role="alert"
          className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-4 py-3 text-sm text-[#8F2A14]"
        >
          {pageError}
        </p>
      )}

      {showForm && (
        <section className="bg-white border border-[#E5DED3] rounded-2xl p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#1C1A17]">
            {editingId ? "Edit event" : "Create new event"}
          </h2>

          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="evt-code"
                  className="block text-xs font-semibold text-[#524B42] mb-1"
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
                  className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-name"
                  className="block text-xs font-semibold text-[#524B42] mb-1"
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
                  className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-venue"
                  className="block text-xs font-semibold text-[#524B42] mb-1"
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
                  className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-category"
                  className="block text-xs font-semibold text-[#524B42] mb-1"
                >
                  Category
                </label>
                <select
                  id="evt-category"
                  value={form.category}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm capitalize"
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
                  className="block text-xs font-semibold text-[#524B42] mb-1"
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
                  className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-price"
                    className="block text-xs font-semibold text-[#524B42] mb-1"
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
                    className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="evt-seats"
                    className="block text-xs font-semibold text-[#524B42] mb-1"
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
                    className="w-full min-h-[42px] rounded-xl border border-[#D4C7B4] bg-[#FAF6EF] px-3 text-sm"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-3.5 py-2.5 text-sm text-[#8F2A14]"
              >
                {formError}
              </p>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 rounded-xl bg-[#1C1A17] hover:bg-[#332F2A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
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
                className="min-h-[42px] px-4 rounded-xl border border-[#D4C7B4] text-sm font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Dense Admin Table */}
      <section className="bg-white border border-[#E5DED3] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F5EFE5] border-b border-[#E5DED3] text-xs uppercase tracking-wider text-[#524B42]">
                <th className="py-3 px-4 font-semibold">Code</th>
                <th className="py-3 px-4 font-semibold">Event</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Starts</th>
                <th className="py-3 px-4 font-semibold text-right">Price</th>
                <th className="py-3 px-4 font-semibold text-right">Seats</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE9DF]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-[#524B42]">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 px-4 text-center text-[#524B42]">
                    No upcoming events found.
                  </td>
                </tr>
              ) : (
                events.map((evt) => (
                  <tr key={evt.id} className="hover:bg-[#FAF6EF]/60">
                    <td className="py-3 px-4 font-mono-num text-xs font-semibold text-[#524B42] whitespace-nowrap">
                      {evt.event_code}
                    </td>
                    <td className="py-3 px-4 min-w-[180px]">
                      <div className="font-semibold text-[#1C1A17]">
                        {evt.name}
                      </div>
                      <div className="text-xs text-[#6B6257]">{evt.venue}</div>
                    </td>
                    <td className="py-3 px-4 capitalize text-[#524B42] whitespace-nowrap">
                      {evt.category}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#524B42] whitespace-nowrap">
                      {formatTableDate(evt.starts_at)}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right font-semibold whitespace-nowrap">
                      ₹{formatMoney(evt.ticket_price)}
                    </td>
                    <td className="py-3 px-4 font-mono-num text-right font-semibold whitespace-nowrap">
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
                              className="w-16 min-h-[34px] rounded-lg border border-[#D4C7B4] bg-[#FAF6EF] px-2 text-xs font-mono-num"
                            />
                            <button
                              type="button"
                              disabled={addingSeats}
                              onClick={() => handleAddSeats(evt.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-[#1C1A17] text-white text-xs font-semibold cursor-pointer"
                            >
                              Add
                            </button>
                            <button
                              type="button"
                              onClick={() => setSeatTargetId(null)}
                              className="min-h-[34px] px-2 rounded-lg border border-[#D4C7B4] text-xs cursor-pointer"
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
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C7B4] text-xs font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] cursor-pointer"
                          >
                            + Seats
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => openEditForm(evt)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#D4C7B4] text-xs font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] cursor-pointer"
                        >
                          Edit
                        </button>

                        {deleteTargetId === evt.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === evt.id}
                              onClick={() => handleDelete(evt.id)}
                              className="min-h-[34px] px-2.5 rounded-lg bg-[#B3261E] text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(null)}
                              className="min-h-[34px] px-2 rounded-lg border border-[#D4C7B4] text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteTargetId(evt.id)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-[#F2C3B8] text-xs font-semibold text-[#8F2A14] hover:bg-[#FCEAE6] cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
