import { formatMoney } from "../lib/booking";

const CATEGORY_STYLES = {
  concert: "bg-[#F9E7DF] text-[#9A3B1B]",
  conference: "bg-[#E6EEF6] text-[#1E4B7A]",
  sports: "bg-[#E5F2EA] text-[#1D5E3A]",
  theatre: "bg-[#F2EAF6] text-[#5B2E7A]",
};

function formatStubDate(isoString) {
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
  const isLowSeats = event.seats_available > 0 && event.seats_available <= 10;
  const stub = formatStubDate(event.starts_at);
  const categoryKey = String(event.category || "").toLowerCase();
  const categoryStyle =
    CATEGORY_STYLES[categoryKey] || "bg-[#EFE9DF] text-[#3E3830]";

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

  const seatFillPercent = Math.min(
    100,
    Math.max(0, Math.round((event.seats_available / 100) * 100))
  );

  return (
    <article className="relative flex flex-col sm:flex-row bg-white border border-[#E5DED3] rounded-2xl overflow-hidden transition-colors hover:border-[#D4C7B4]">
      {/* Left Ticket Stub Date Block */}
      <div className="relative sm:w-32 shrink-0 bg-[#F5EFE5] px-4 py-4 sm:py-5 flex sm:flex-col items-center justify-between sm:justify-center gap-2 border-b sm:border-b-0 sm:border-r border-dashed border-[#CFC2AE]">
        <div className="flex sm:flex-col items-baseline sm:items-center gap-2 sm:gap-0.5">
          <span className="font-display text-3xl font-extrabold leading-none tracking-tight text-[#1C1A17]">
            {stub.day}
          </span>
          <span className="text-xs font-bold tracking-widest text-[#8C4328]">
            {stub.month}
          </span>
        </div>
        <span className="font-mono-num text-xs font-medium text-[#524B42] sm:mt-2">
          {stub.time}
        </span>

        {/* Decorative perforation notches on desktop */}
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#FAF6EF] border border-[#E5DED3]"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -bottom-2.5 -right-2.5 w-5 h-5 rounded-full bg-[#FAF6EF] border border-[#E5DED3]"
        />
      </div>

      {/* Main Ticket Body */}
      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-4 min-w-0">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${categoryStyle}`}
            >
              {event.category}
            </span>
            <span className="font-mono-num text-xs text-[#6B6257]">
              {event.event_code}
            </span>
          </div>

          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#1C1A17] break-words">
            {event.name}
          </h2>
          <p className="text-sm text-[#524B42] mt-1">{event.venue}</p>
        </div>

        <div className="space-y-3">
          {/* Seats-left bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <span
                className={
                  isLowSeats
                    ? "font-semibold text-[#B24C27]"
                    : "font-medium text-[#524B42]"
                }
              >
                {isLowSeats
                  ? `Only ${event.seats_available} left`
                  : `${event.seats_available} seats left`}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#EFE9DF] overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  isSoldOut
                    ? "bg-[#CFC2AE]"
                    : isLowSeats
                      ? "bg-[#C85A32]"
                      : "bg-[#3C6E58]"
                }`}
                style={{ width: `${isSoldOut ? 0 : Math.max(8, seatFillPercent)}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div>
              <span className="block text-[11px] uppercase tracking-wider text-[#6B6257] font-medium">
                Ticket
              </span>
              <span className="font-mono-num text-xl font-bold text-[#1C1A17]">
                ₹{formatMoney(event.ticket_price)}
              </span>
            </div>

            <button
              type="button"
              disabled={isDisabled}
              title={disabledReason || undefined}
              onClick={() => onBook(event)}
              className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold transition-colors ${
                isDisabled
                  ? "bg-[#E5DED3] text-[#4B443B] cursor-not-allowed"
                  : "bg-[#C85A32] hover:bg-[#B24C27] text-white cursor-pointer"
              }`}
            >
              {buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
