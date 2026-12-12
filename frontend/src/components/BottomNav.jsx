export default function BottomNav({ user, currentPath, onNavigate, onLogout }) {
  const activeClass = "text-[#e8502f]";
  const idleClass = "text-[#5f7a73]";

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#d9ece4] px-2 py-1.5"
    >
      <div className="flex items-center justify-around">
        <button
          type="button"
          aria-label="Events"
          onClick={() => onNavigate("/events")}
          className={`flex flex-col items-center justify-center min-h-[46px] px-3 rounded-xl text-[11px] font-semibold cursor-pointer ${
            currentPath === "/events" ? activeClass : idleClass
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="w-5 h-5 mb-0.5"
          >
            <path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7Z" />
            <path d="M13 5v14" strokeDasharray="3 3" />
          </svg>
          <span>Events</span>
        </button>

        <button
          type="button"
          aria-label="My Bookings"
          onClick={() => onNavigate("/bookings")}
          className={`flex flex-col items-center justify-center min-h-[46px] px-3 rounded-xl text-[11px] font-semibold cursor-pointer ${
            currentPath === "/bookings" ? activeClass : idleClass
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="w-5 h-5 mb-0.5"
          >
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M8 10h8M8 14h5" strokeLinecap="round" />
          </svg>
          <span>Bookings</span>
        </button>

        {user?.is_admin && (
          <button
            type="button"
            aria-label="Admin"
            onClick={() => onNavigate("/admin")}
            className={`flex flex-col items-center justify-center min-h-[46px] px-3 rounded-xl text-[11px] font-semibold cursor-pointer ${
              currentPath === "/admin" ? activeClass : idleClass
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
              className="w-5 h-5 mb-0.5"
            >
              <path d="M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4Z" />
            </svg>
            <span>Admin</span>
          </button>
        )}

        <button
          type="button"
          aria-label="Logout"
          onClick={onLogout}
          className="flex flex-col items-center justify-center min-h-[46px] px-3 rounded-xl text-[11px] font-semibold text-[#5f7a73] hover:text-[#b3261e] cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
            className="w-5 h-5 mb-0.5"
          >
            <path
              d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
}
