export default function Navbar({ user, currentPath, onNavigate, onLogout }) {
  const navItems = [
    { path: "/events", label: "Events" },
    { path: "/bookings", label: "My Bookings" },
  ];
  if (user?.is_admin) {
    navItems.push({ path: "/admin", label: "Admin" });
  }

  return (
    <header className="bg-white border-b border-[#E5DED3]">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onNavigate("/events")}
            className="font-display text-lg font-extrabold tracking-tight text-[#1C1A17] cursor-pointer"
          >
            Stage<span className="text-[#C85A32]">Pass</span>
          </button>

          <nav aria-label="Primary" className="flex items-center gap-1 sm:gap-2">
            {navItems.map((item) => {
              const active = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  className={`min-h-[40px] px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[#F9E7DF] text-[#9A3B1B]"
                      : "text-[#524B42] hover:bg-[#FAF6EF] hover:text-[#1C1A17]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <span className="text-sm font-medium text-[#524B42] truncate max-w-[140px]">
            {user?.name}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#D4C7B4] text-sm font-semibold text-[#1C1A17] hover:bg-[#FAF6EF] cursor-pointer"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
