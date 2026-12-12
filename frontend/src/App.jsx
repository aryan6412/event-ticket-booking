import { useCallback, useEffect, useState } from "react";
import BottomNav from "./components/BottomNav";
import Navbar from "./components/Navbar";
import SkylineFooter from "./components/SkylineFooter";
import { AuthProvider, useAuth } from "./lib/auth";
import AdminPage from "./pages/AdminPage";
import EventsPage from "./pages/EventsPage";
import LoginPage from "./pages/LoginPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import RegisterPage from "./pages/RegisterPage";

function AppShell() {
  const { token, user, loading, logout } = useAuth();
  const [path, setPath] = useState(() => window.location.pathname || "/");
  const [loginNotice, setLoginNotice] = useState("");

  const navigate = useCallback((nextPath, { replace = false } = {}) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, "", nextPath);
      } else {
        window.history.pushState({}, "", nextPath);
      }
    }
    setPath(nextPath);
  }, []);

  useEffect(() => {
    function handlePopState() {
      setPath(window.location.pathname || "/");
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (loading) {
      return;
    }
    const isAuthRoute = path === "/login" || path === "/register";
    if (!token && !isAuthRoute) {
      navigate("/login", { replace: true });
      return;
    }
    if (token && (isAuthRoute || path === "/")) {
      navigate("/events", { replace: true });
      return;
    }
    if (token && path === "/admin" && user && !user.is_admin) {
      navigate("/events", { replace: true });
    }
  }, [loading, token, user, path, navigate]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm font-medium text-[#33524c]">
          Restoring your session...
        </p>
      </main>
    );
  }

  if (!token) {
    if (path === "/register") {
      return (
        <RegisterPage
          onNavigate={(next) => {
            setLoginNotice("");
            navigate(next);
          }}
          onRegistered={(msg) => {
            setLoginNotice(msg);
            navigate("/login");
          }}
        />
      );
    }
    return (
      <LoginPage
        notice={loginNotice}
        onNavigate={(next) => {
          setLoginNotice("");
          navigate(next);
        }}
      />
    );
  }

  const handleLogout = () => {
    logout();
    setLoginNotice("");
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <Navbar
        user={user}
        currentPath={path}
        onNavigate={(next) => navigate(next)}
        onLogout={handleLogout}
      />
      <div className="flex-1">
        {path === "/bookings" ? (
          <MyBookingsPage onNavigate={(next) => navigate(next)} />
        ) : path === "/admin" && user?.is_admin ? (
          <AdminPage />
        ) : (
          <EventsPage />
        )}
      </div>
      <SkylineFooter />
      <BottomNav
        user={user}
        currentPath={path}
        onNavigate={(next) => navigate(next)}
        onLogout={handleLogout}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}
