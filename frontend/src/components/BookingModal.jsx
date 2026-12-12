import { useState } from "react";
import {
  clampTicketCount,
  formatBookingEquation,
  formatMoney,
} from "../lib/booking";
import CategoryArtwork from "./CategoryArtwork";

const CONFETTI_PARTICLES = [
  { tx: "-85px", ty: "-70px", color: "#0f766e", delay: "0ms" },
  { tx: "-55px", ty: "-95px", color: "#ff6b4a", delay: "40ms" },
  { tx: "-25px", ty: "-105px", color: "#f59e0b", delay: "80ms" },
  { tx: "15px", ty: "-108px", color: "#14b8a6", delay: "20ms" },
  { tx: "50px", ty: "-94px", color: "#ff6b4a", delay: "60ms" },
  { tx: "82px", ty: "-74px", color: "#0f766e", delay: "90ms" },
  { tx: "-92px", ty: "-25px", color: "#f59e0b", delay: "50ms" },
  { tx: "-40px", ty: "-50px", color: "#14b8a6", delay: "110ms" },
  { tx: "40px", ty: "-52px", color: "#f59e0b", delay: "70ms" },
  { tx: "95px", ty: "-28px", color: "#ff6b4a", delay: "30ms" },
  { tx: "-68px", ty: "24px", color: "#0f766e", delay: "100ms" },
  { tx: "70px", ty: "26px", color: "#14b8a6", delay: "120ms" },
];

function formatModalDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#042f2e]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative w-full max-w-md rounded-[24px] bg-white border border-[#d9ece4] overflow-hidden shadow-2xl">
        {/* Artwork Header Strip */}
        <CategoryArtwork category={event.category} className="h-[118px]">
          <div className="p-4 flex items-start justify-between">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize text-white bg-white/18 backdrop-blur-md border border-white/25">
              {event.category}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white/90 text-[#0d2622] hover:bg-white text-sm font-bold cursor-pointer shadow-xs"
            >
              ✕
            </button>
          </div>
        </CategoryArtwork>

        <div className="p-5 sm:p-6">
          <div>
            <p className="font-mono-num text-[11px] font-bold tracking-[0.14em] uppercase text-[#5f7a73]">
              {event.event_code} · {event.category}
            </p>
            <h2
              id="booking-modal-title"
              className="text-xl font-extrabold text-[#0d2622] mt-1"
            >
              {event.name}
            </h2>
            <p className="text-sm text-[#33524c] mt-1">
              {event.venue} · {formatModalDateTime(event.starts_at)}
            </p>
          </div>

          {confirmation ? (
            <div className="relative mt-5 space-y-4">
              {/* Confetti burst */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-6 z-20"
              >
                {CONFETTI_PARTICLES.map((particle, idx) => (
                  <span
                    key={idx}
                    className="confetti-piece"
                    style={{
                      backgroundColor: particle.color,
                      "--tx": particle.tx,
                      "--ty": particle.ty,
                      animationDelay: particle.delay,
                    }}
                  />
                ))}
              </div>

              <div className="relative rounded-[18px] bg-[#dcf2ec]/65 border border-[#0f766e]/25 p-4 text-[#0d2622]">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="booked-stamp text-sm">BOOKED</span>
                  <span className="font-mono-num text-xs font-bold text-[#115e59]">
                    Booking #{confirmation.booking.id}
                  </span>
                </div>

                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#33524c]">Tickets</dt>
                    <dd className="font-mono-num font-bold">
                      {confirmation.booking.tickets}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#33524c]">Total paid</dt>
                    <dd className="font-mono-num font-bold">
                      ₹{formatMoney(confirmation.booking.total_price)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#33524c]">Seats remaining</dt>
                    <dd className="font-mono-num font-bold">
                      {confirmation.remaining_seats}
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[46px] rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-sm font-bold cursor-pointer transition-colors"
              >
                Booked ✓
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="flex items-center justify-between rounded-[14px] bg-[#dcf2ec]/65 border border-[#d9ece4] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#0d2622]">
                    Select tickets
                  </p>
                  <p className="text-xs text-[#33524c]">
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
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#d9ece4] bg-white text-lg font-bold text-[#0d2622] disabled:bg-[#e7f3ee] disabled:text-[#5f7a73] disabled:cursor-not-allowed cursor-pointer"
                  >
                    −
                  </button>
                  <span
                    data-testid="ticket-count"
                    className="font-mono-num w-8 text-center text-base font-extrabold text-[#0d2622]"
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
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#d9ece4] bg-white text-lg font-bold text-[#0d2622] disabled:bg-[#e7f3ee] disabled:text-[#5f7a73] disabled:cursor-not-allowed cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-[14px] border border-dashed border-[#d9ece4] bg-[#f3faf7] px-4 py-3 flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider font-bold text-[#5f7a73]">
                  Total
                </span>
                <span className="font-mono-num text-base font-extrabold text-[#0d2622]">
                  {formatBookingEquation(event.ticket_price, tickets)}
                </span>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-[14px] bg-[#ffe9e2] border border-[#b3261e]/25 px-3.5 py-2.5 text-sm text-[#b3261e]"
                >
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="flex-1 min-h-[46px] rounded-xl bg-white border border-[#d9ece4] text-sm font-semibold text-[#0d2622] hover:border-[#0f766e] disabled:opacity-60 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting || maxSeats < 1}
                  className="flex-1 min-h-[46px] rounded-xl bg-[#ff6b4a] hover:bg-[#e8502f] text-white text-sm font-bold disabled:bg-[#d9ece4] disabled:text-[#33524c] disabled:cursor-not-allowed cursor-pointer"
                >
                  {submitting ? "Booking..." : "Confirm booking"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
