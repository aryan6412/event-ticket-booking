import { useState } from "react";
import {
  clampTicketCount,
  formatBookingEquation,
  formatMoney,
} from "../lib/booking";

export default function BookingModal({ event, onClose, onBook }) {
  const [tickets, setTickets] = useState(() =>
    clampTicketCount(1, event.seats_available)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  const maxSeats = Math.max(0, event.seats_available);

  async function handleConfirm() {
    if (submitting || tickets < 1) {
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const result = await onBook(event.id, tickets);
      setConfirmation(result);
    } catch (err) {
      setError(err?.message || "Could not complete booking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E5DED3] p-5 sm:p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-num text-xs text-[#6B6257]">
              {event.event_code}
            </p>
            <h2
              id="booking-modal-title"
              className="font-display text-xl font-bold text-[#1C1A17] mt-0.5"
            >
              {event.name}
            </h2>
            <p className="text-sm text-[#524B42] mt-1">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E5DED3] text-[#524B42] hover:bg-[#FAF6EF] text-sm font-semibold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {confirmation ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-[#E5F2EA] border border-[#BBDAC6] p-4 text-[#164A2D]">
              <p className="font-display font-bold text-base">
                Booking confirmed
              </p>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt>Booking ID</dt>
                  <dd className="font-mono-num font-semibold">
                    #{confirmation.booking.id}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Tickets</dt>
                  <dd className="font-mono-num font-semibold">
                    {confirmation.booking.tickets}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Total paid</dt>
                  <dd className="font-mono-num font-semibold">
                    ₹{formatMoney(confirmation.booking.total_price)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt>Seats remaining</dt>
                  <dd className="font-mono-num font-semibold">
                    {confirmation.remaining_seats}
                  </dd>
                </div>
              </dl>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] rounded-xl bg-[#1C1A17] text-white text-sm font-semibold hover:bg-[#332F2A] cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <div className="flex items-center justify-between rounded-xl bg-[#FAF6EF] border border-[#E5DED3] px-4 py-3">
              <div>
                <p className="text-xs font-medium text-[#6B6257]">
                  Select tickets
                </p>
                <p className="text-xs text-[#524B42]">
                  {maxSeats} seats available
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={submitting || tickets <= 1}
                  onClick={() =>
                    setTickets((prev) => clampTicketCount(prev - 1, maxSeats))
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#D4C7B4] bg-white text-lg font-bold text-[#1C1A17] disabled:bg-[#E5DED3] disabled:text-[#524B42] disabled:cursor-not-allowed cursor-pointer"
                >
                  −
                </button>
                <span
                  data-testid="ticket-count"
                  className="font-mono-num w-8 text-center text-base font-bold"
                >
                  {tickets}
                </span>
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={submitting || tickets >= maxSeats}
                  onClick={() =>
                    setTickets((prev) => clampTicketCount(prev + 1, maxSeats))
                  }
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-[#D4C7B4] bg-white text-lg font-bold text-[#1C1A17] disabled:bg-[#E5DED3] disabled:text-[#524B42] disabled:cursor-not-allowed cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-[#CFC2AE] px-4 py-3 flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider font-semibold text-[#6B6257]">
                Total
              </span>
              <span className="font-mono-num text-base font-bold text-[#1C1A17]">
                {formatBookingEquation(event.ticket_price, tickets)}
              </span>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#FCEAE6] border border-[#F2C3B8] px-3.5 py-2.5 text-sm text-[#8F2A14]"
              >
                {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="flex-1 min-h-[44px] rounded-xl border border-[#D4C7B4] text-sm font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] disabled:opacity-60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={submitting || maxSeats < 1}
                className="flex-1 min-h-[44px] rounded-xl bg-[#C85A32] hover:bg-[#B24C27] text-white text-sm font-semibold disabled:bg-[#E5DED3] disabled:text-[#4B443B] disabled:cursor-not-allowed cursor-pointer"
              >
                {submitting ? "Booking..." : "Confirm booking"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
