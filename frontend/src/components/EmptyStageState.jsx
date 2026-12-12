export default function EmptyStageState({
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="bg-white border border-[#d9ece4] rounded-[18px] p-8 sm:p-10 text-center space-y-3 shadow-[0_10px_30px_-12px_rgba(6,60,52,0.14)]">
      <div className="mx-auto w-28 h-20 flex items-center justify-center">
        <svg
          viewBox="0 0 120 84"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="w-full h-full"
        >
          <path
            d="M12 72H108"
            stroke="#0f766e"
            strokeOpacity="0.4"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 72V28C24 20 34 14 60 14C86 14 96 20 96 28V72"
            stroke="#0f766e"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <path
            d="M60 14L42 72M60 14L78 72"
            stroke="#ff6b4a"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <circle cx="60" cy="14" r="4" fill="#ff6b4a" />
          <rect
            x="44"
            y="48"
            width="32"
            height="14"
            rx="3"
            fill="#dcf2ec"
            stroke="#0f766e"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <h2 className="text-lg font-bold text-[#0d2622]">{title}</h2>
      <p className="text-sm text-[#5f7a73] max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-[#0f766e] hover:bg-[#115e59] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
