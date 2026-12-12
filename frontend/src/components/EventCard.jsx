import { formatMoney } from "../lib/booking";
import { getSeatStatus } from "../lib/seats";
import Barcode from "./Barcode";
import CategoryArtwork from "./CategoryArtwork";

function formatStubParts(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return { day: "--", month: "---", time: "--:--" };
  }
  return {
    day: date.toLocaleDateString(undefined, { day: "2-digit" }),
    month: date
      .toLocaleDateString(undefined, { month: "short" })
      .toUpperCase(),
    time: date.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    }),
  };
}

export default function EventCard({ event, onBook }) {
  const startsMs = new Date(event.starts_at).getTime();
  const isStarted = !Number.isNaN(startsMs) && startsMs <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const stub = formatStubParts(event.starts_at);
  const seatStatus = getSeatStatus(event.seats_available);

  let buttonLabel = "Book";
  let disabledReason = "";
  if (isStarted) {
    buttonLabel = "Started";
    disabledReason = "Event has already started";
  } else if (isSoldOut) {
    buttonLabel = "Sold out";
    disabledReason = "No seats remaining";
  }
  const isDisabled = isStarted || isSoldOut;

  return (
    <article className="ticket-card flex flex-col bg-white border border-[#d9ece4] rounded-[18px] overflow-hidden">
      {/* Category Artwork Header */}
      <CategoryArtwork category={event.category} className="h-[156px] shrink-0">
        <div className="p-3.5 h-full flex items-start justify-between">
          <div className="bg-white rounded-xl px-3 py-1.5 text-center shadow-sm min-w-[54px]">
            <span className="block text-xl font-extrabold leading-none text-[#0d2622]">
              {stub.day}
            </span>
            <span className="block text-[10px] font-extrabold tracking-widest text-[#e8502f] mt-0.5">
              {stub.month}
            </span>
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold capitalize text-white bg-white/18 backdrop-blur-md border border-white/25">
            {event.category}
          </span>
        </div>

        {isSoldOut && (
          <div className="absolute inset-0 bg-[#042f2e]/70 flex items-center justify-center z-20">
            <span className="px-4 py-1.5 rounded-full bg-white/95 text-[#0d2622] text-xs font-extrabold uppercase tracking-widest shadow-sm">
              Sold out
            </span>
          </div>
        )}
      </CategoryArtwork>

      {/* Main Ticket Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div>
          <p className="font-mono-num text-[11px] font-bold tracking-[0.14em] uppercase text-[#5f7a73]">
            {event.event_code}
          </p>
          <h2 className="text-[20px] font-extrabold leading-snug tracking-tight text-[#0d2622] mt-1 break-words">
            {event.name}
          </h2>
          <p className="text-sm text-[#33524c] mt-1">
            {event.venue} · {stub.time}
          </p>
        </div>

        {/* Seats Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className={`font-semibold ${seatStatus.textClass}`}>
              {seatStatus.label}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#e7f3ee] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${seatStatus.barClass}`}
              style={{ width: `${seatStatus.percent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Perforated Divider + Stub Row */}
      <div className="ticket-perforation-x px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 bg-[#fafdfb]">
        <div className="min-w-0 overflow-hidden">
          <Barcode eventCode={event.event_code} height={26} />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-wider font-semibold text-[#5f7a73]">
              Ticket
            </span>
            <span className="font-mono-num text-lg font-extrabold text-[#0d2622]">
              ₹{formatMoney(event.ticket_price)}
            </span>
          </div>

          <button
            type="button"
            disabled={isDisabled}
            title={disabledReason || undefined}
            onClick={() => onBook(event)}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-bold transition-colors ${
              isDisabled
                ? "bg-[#e7f3ee] text-[#33524c] cursor-not-allowed"
                : "bg-[#ff6b4a] hover:bg-[#e8502f] text-white cursor-pointer shadow-xs"
            }`}
          >
            {buttonLabel}
          </button>
        </div>
      </div>
    </article>
  );
}
