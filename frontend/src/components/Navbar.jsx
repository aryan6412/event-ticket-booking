import Logo from "./Logo";

function getInitials(name) {
  const parts = String(name || "SP")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "SP";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Navbar({ user, currentPath, onNavigate, onLogout }) {
  const navItems = [
    { path: "/events", label: "Events" },
    { path: "/bookings", label: "My Bookings" },
  ];
  if (user?.is_admin) {
    navItems.push({ path: "/admin", label: "Admin" });
  }

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#d9ece4]">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate("/events")}
            className="cursor-pointer rounded-lg"
          >
            <Logo />
          </button>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1.5"
          >
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`min-h-[40px] px-3.5 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#ffe9e2] text-[#e8502f]"
                      : "text-[#33524c] hover:bg-[#f3faf7] hover:text-[#0d2622]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-8 w-8 rounded-full bg-gradient-to-br from-[#ff6b4a] to-[#e8502f] text-white text-xs font-bold flex items-center justify-center shadow-xs"
            >
              {getInitials(user?.name)}
            </span>
            <span className="text-sm font-semibold text-[#0d2622] truncate max-w-[130px] sm:max-w-[180px]">
              {user?.name}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="hidden md:inline-flex items-center min-h-[40px] px-3.5 rounded-xl bg-white border border-[#d9ece4] text-sm font-semibold text-[#0d2622] hover:border-[#0f766e] hover:text-[#0f766e] transition-colors cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
