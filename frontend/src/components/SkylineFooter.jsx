import Logo from "./Logo";

export default function SkylineFooter() {
  return (
    <footer className="mt-14 pb-24 md:pb-10">
      <div className="max-w-6xl mx-auto px-4">
        <div className="overflow-hidden border-b border-[#d9ece4]">
          <svg
            viewBox="0 0 1120 92"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-full h-16 sm:h-20 block"
          >
            {/* Venue & theatre skyline line-art */}
            <path
              d="M0 90H1120"
              stroke="#0f766e"
              strokeOpacity="0.35"
              strokeWidth="2"
            />
            <rect
              x="28"
              y="36"
              width="72"
              height="54"
              rx="4"
              stroke="#0f766e"
              strokeOpacity="0.38"
              strokeWidth="2"
            />
            <rect
              x="44"
              y="48"
              width="12"
              height="14"
              stroke="#0f766e"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
            <rect
              x="68"
              y="48"
              width="12"
              height="14"
              stroke="#0f766e"
              strokeOpacity="0.28"
              strokeWidth="1.5"
            />
            {/* Stadium arch */}
            <path
              d="M128 90V52C128 34 156 26 192 26C228 26 256 34 256 52V90"
              stroke="#0f766e"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <path
              d="M144 54H240"
              stroke="#0f766e"
              strokeOpacity="0.3"
              strokeWidth="1.5"
            />
            {/* Coral marquee theatre */}
            <rect
              x="286"
              y="22"
              width="136"
              height="68"
              rx="4"
              stroke="#0f766e"
              strokeOpacity="0.48"
              strokeWidth="2"
            />
            <rect
              x="298"
              y="32"
              width="112"
              height="24"
              rx="5"
              fill="#ffe9e2"
              stroke="#ff6b4a"
              strokeWidth="2"
            />
            <circle cx="308" cy="37" r="2" fill="#ff6b4a" />
            <circle cx="326" cy="37" r="2" fill="#ff6b4a" />
            <circle cx="344" cy="37" r="2" fill="#ff6b4a" />
            <circle cx="362" cy="37" r="2" fill="#ff6b4a" />
            <circle cx="380" cy="37" r="2" fill="#ff6b4a" />
            <circle cx="398" cy="37" r="2" fill="#ff6b4a" />
            {/* Convention tower */}
            <rect
              x="456"
              y="14"
              width="86"
              height="76"
              rx="4"
              stroke="#0f766e"
              strokeOpacity="0.38"
              strokeWidth="2"
            />
            <path
              d="M499 4V14"
              stroke="#ff6b4a"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="499" cy="4" r="2.5" fill="#ff6b4a" />
            {/* Amphitheatre */}
            <path
              d="M576 90L594 42H688L706 90"
              stroke="#0f766e"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <rect
              x="608"
              y="24"
              width="66"
              height="18"
              rx="4"
              fill="#ffe9e2"
              stroke="#ff6b4a"
              strokeWidth="2"
            />
            <circle cx="620" cy="33" r="2" fill="#ff6b4a" />
            <circle cx="641" cy="33" r="2" fill="#ff6b4a" />
            <circle cx="662" cy="33" r="2" fill="#ff6b4a" />
            {/* Concert hall + towers */}
            <rect
              x="738"
              y="30"
              width="112"
              height="60"
              rx="4"
              stroke="#0f766e"
              strokeOpacity="0.4"
              strokeWidth="2"
            />
            <path
              d="M884 90V40L924 22L964 40V90"
              stroke="#0f766e"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
            <rect
              x="992"
              y="38"
              width="98"
              height="52"
              rx="4"
              stroke="#0f766e"
              strokeOpacity="0.35"
              strokeWidth="2"
            />
            <rect
              x="1008"
              y="48"
              width="66"
              height="16"
              rx="4"
              fill="#ffe9e2"
              stroke="#ff6b4a"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#5f7a73]">
          <div className="flex items-center gap-3">
            <Logo />
            <span>·</span>
            <span className="font-medium text-[#33524c]">
              Your seat is waiting.
            </span>
          </div>
          <p className="font-medium">
            Concerts · Conferences · Sports · Theatre
          </p>
        </div>
      </div>
    </footer>
  );
}
