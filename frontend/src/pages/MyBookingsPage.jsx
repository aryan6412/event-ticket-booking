import { useCallback, useEffect, useState } from "react";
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
    <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1C1A17]">
          My Bookings
        </h1>
        <p className="text-sm text-[#524B42] mt-1">
          View your confirmed and cancelled ticket orders.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-4 py-3 text-sm text-[#8F2A14]"
        >
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((slot) => (
            <div
              key={slot}
              className="h-32 rounded-2xl bg-white border border-[#E5DED3] animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-[#E5DED3] rounded-2xl p-8 text-center space-y-3">
          <h2 className="font-display text-lg font-bold text-[#1C1A17]">
            No bookings yet
          </h2>
          <p className="text-sm text-[#524B42]">
            Find an upcoming event and reserve your seats.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("/events")}
            className="mt-2 min-h-[44px] px-5 rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold cursor-pointer"
          >
            Browse events
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isCancelled = booking.status === "cancelled";
            const eventStarted =
              new Date(booking.event.starts_at).getTime() <= Date.now();
            const isConfirming = confirmingId === booking.id;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className={`bg-white border rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  isCancelled ? "border-[#E5DED3] opacity-85" : "border-[#D4C7B4]"
                }`}
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        isCancelled
                          ? "bg-[#EFE9DF] text-[#524B42]"
                          : "bg-[#E5F2EA] text-[#1D5E3A]"
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono-num text-xs text-[#6B6257]">
                      Booking #{booking.id} · {booking.event.event_code}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#1C1A17] break-words">
                    {booking.event.name}
                  </h2>
                  <p className="text-sm text-[#524B42]">
                    {booking.event.venue} ·{" "}
                    {formatDateTime(booking.event.starts_at)}
                  </p>
                  <p className="text-xs text-[#6B6257]">
                    Booked on {formatDateTime(booking.booked_at)}
                  </p>
                </div>

                <div className="flex flex-col sm:items-end gap-3 shrink-0">
                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between gap-2">
                    <span className="text-sm font-medium text-[#524B42]">
                      {booking.tickets}{" "}
                      {booking.tickets === 1 ? "ticket" : "tickets"}
                    </span>
                    <span className="font-mono-num text-xl font-bold text-[#1C1A17]">
                      ₹{formatMoney(booking.total_price)}
                    </span>
                  </div>

                  {!isCancelled && !eventStarted && (
                    <div className="flex items-center gap-2">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => handleConfirmCancel(booking.id)}
                            className="min-h-[44px] px-4 rounded-xl bg-[#B3261E] hover:bg-[#931F18] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {isCancelling ? "Cancelling..." : "Confirm cancel"}
                          </button>
                          <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setConfirmingId(null)}
                            className="min-h-[44px] px-3.5 rounded-xl border border-[#D4C7B4] text-sm font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] cursor-pointer"
                          >
                            Keep
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(booking.id)}
                          className="min-h-[44px] px-4 rounded-xl border border-[#D4C7B4] text-sm font-semibold text-[#8F2A14] hover:bg-[#FCEAE6] hover:border-[#F2C3B8] cursor-pointer"
                        >
                          Cancel booking
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
