import { useCallback, useEffect, useState } from "react";
import Barcode from "../components/Barcode";
import CategoryArtwork from "../components/CategoryArtwork";
import EmptyStageState from "../components/EmptyStageState";
import { cancelBooking, fetchMyBookings } from "../lib/api";
import { formatMoney } from "../lib/booking";

function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function inferCategoryFromCode(eventCode) {
  const upper = String(eventCode || "").toUpperCase();
  if (upper.includes("CONF")) return "conference";
  if (upper.includes("SPORT")) return "sports";
  if (upper.includes("THEATRE") || upper.includes("THEATER")) return "theatre";
  return "concert";
}

export default function MyBookingsPage({ onNavigate }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmingId, setConfirmingId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchMyBookings();
      setBookings(data);
    } catch (err) {
      setError(err?.message || "Could not load your bookings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleConfirmCancel(bookingId) {
    if (cancellingId === bookingId) {
      return;
    }
    setCancellingId(bookingId);
    setError("");
    try {
      await cancelBooking(bookingId);
      setConfirmingId(null);
      await loadBookings();
    } catch (err) {
      setError(err?.message || "Could not cancel booking.");
      setConfirmingId(null);
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0d2622]">
          My Bookings
        </h1>
        <p className="text-sm text-[#5f7a73] mt-1">
          Your confirmed passes and cancelled orders.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-4 py-3 text-sm text-[#b3261e]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="rounded-[18px] bg-white border border-[#d9ece4] overflow-hidden flex flex-col md:flex-row h-auto md:h-36"
            >
              <div className="h-24 md:h-auto md:w-36 skeleton-shimmer" />
              <div className="flex-1 p-5 space-y-3">
                <div className="h-4 w-24 rounded-full skeleton-shimmer" />
                <div className="h-5 w-1/2 rounded skeleton-shimmer" />
                <div className="h-3 w-2/3 rounded skeleton-shimmer" />
              </div>
            </div>
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <EmptyStageState
          title="No bookings yet"
          description="Find an upcoming show, conference, match, or play and claim your pass."
          actionLabel="Browse events"
          onAction={() => onNavigate("/events")}
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === "cancelled";
            const eventStarted =
              new Date(booking.event.starts_at).getTime() <= Date.now();
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;
            const unitPrice =
              booking.tickets > 0
                ? Number(booking.total_price) / booking.tickets
                : 0;
            const category = inferCategoryFromCode(booking.event.event_code);

            return (
              <article
                key={booking.id}
                className="ticket-card bg-white border border-[#d9ece4] rounded-[18px] overflow-hidden flex flex-col md:flex-row"
              >
                {/* Left Artwork Thumb */}
                <CategoryArtwork
                  category={category}
                  greyed={isCancelled}
                  glyphSize="thumb"
                  className="h-24 md:h-auto md:w-36 shrink-0"
                >
                  <div className="p-3 h-full flex items-start">
                    <span className="font-mono-num text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-[#0d2622]">
                      #{booking.id}
                    </span>
                  </div>
                </CategoryArtwork>

                {/* Main Details */}
                <div className="flex-1 p-4 sm:p-5 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold capitalize ${
                        isCancelled
                          ? "bg-[#ffe9e2] text-[#b3261e]"
                          : "bg-[#dcf2ec] text-[#115e59]"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono-num text-xs text-[#5f7a73]">
                      {formatDateTime(booking.event.starts_at)} ·{" "}
                      {booking.event.event_code}
                    </span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-extrabold text-[#0d2622] break-words">
                    {booking.event.name}
                  </h2>
                  <p className="text-sm text-[#33524c]">
                    {booking.event.venue}
                  </p>
                  <p className="font-mono-num text-xs font-semibold text-[#5f7a73]">
                    {booking.tickets}{" "}
                    {booking.tickets === 1 ? "ticket" : "tickets"} × ₹
                    {formatMoney(unitPrice)}
                  </p>
                </div>

                {/* Right Stub after Perforation */}
                <div className="ticket-perforation-y md:w-64 shrink-0 bg-[#fafdfb] p-4 sm:p-5 flex flex-row md:flex-col items-center md:items-end justify-between gap-3">
                  <div className="md:text-right space-y-1.5">
                    <span className="block text-[10px] uppercase tracking-wider font-bold text-[#5f7a73]">
                      Total paid
                    </span>
                    <span className="block font-mono-num text-xl font-extrabold text-[#0d2622]">
                      ₹{formatMoney(booking.total_price)}
                    </span>
                    <div className="pt-1 hidden sm:block">
                      <Barcode
                        eventCode={booking.event.event_code}
                        height={22}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5">
                    {isCancelled ? (
                      <>
                        <button
                          type="button"
                          disabled
                          className="min-h-[40px] px-4 rounded-xl bg-[#e7f3ee] text-[#5f7a73] text-xs font-bold cursor-not-allowed"
                        >
                          Cancelled
                        </button>
                        <span className="text-[11px] font-medium text-[#5f7a73]">
                          seats returned
                        </span>
                      </>
                    ) : !eventStarted ? (
                      isConfirming ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleConfirmCancel(booking.id)}
                            className="min-h-[42px] px-3.5 rounded-xl bg-[#b3261e] hover:bg-[#931f18] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                          >
                            {isCancelling ? "Cancelling..." : "Confirm cancel"}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmingId(null)}
                            className="min-h-[42px] px-3 rounded-xl bg-white border border-[#d9ece4] text-xs font-semibold text-[#0d2622] cursor-pointer"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="min-h-[42px] px-4 rounded-xl bg-white border border-[#b3261e]/35 text-xs font-bold text-[#b3261e] hover:bg-[#ffe9e2] cursor-pointer transition-colors"
                        >
                          Cancel booking
                        </button>
                      )
                    ) : (
                      <span className="text-xs font-semibold text-[#5f7a73]">
                        Event started
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
