// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  BookOpen,
  CheckSquare,
  CloudOff,
  FileText,
  Home,
  LogOut,
  Moon,
  Palette,
  Play,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  Wrench,
} from "lucide-react";
import { APP_NAME } from "../../../../shared/learning/constants";
import { useAuth } from "../../contexts/AuthContext";
import { getPendingSyncCount, syncOfflineQueue } from "../../offline/db";
import { BrandWatermark } from "../BrandWatermark";

interface NavItem {
  to: string;
  label: string;
  Icon: React.ElementType;
}

export function AdultShell({ children }: { children: React.ReactNode }) {
  const { user, logout, setTheme } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [pendingSync, setPendingSync] = useState(0);
  const [online, setOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const check = async () => {
      setPendingSync(await getPendingSyncCount());
    };
    void check();
    const onOnline = async () => {
      setOnline(true);
      await syncOfflineQueue();
      setPendingSync(await getPendingSyncCount());
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const interval = window.setInterval(check, 8000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.clearInterval(interval);
    };
  }, []);

  const isAdmin = user?.platformRole === "platform_admin";
  const isReviewer = user?.platformRole === "content_reviewer" || user?.memberRole === "content_reviewer";
  const isParentOrTeacher = user?.memberRole === "parent" || user?.memberRole === "teacher";

  const navItems: NavItem[] = isAdmin
    ? [
        { to: "/admin", label: "Overview", Icon: Home },
        { to: "/admin/curriculum", label: "Curriculum", Icon: BookOpen },
        { to: "/admin/organizations", label: "Organisations", Icon: Users },
        { to: "/admin/users", label: "Adult users", Icon: ShieldCheck },
        { to: "/admin/system", label: "System & jobs", Icon: Wrench },
        { to: "/app/design-system", label: "Design system", Icon: Palette },
      ]
    : isReviewer
    ? [
        { to: "/app/review", label: "Review queue", Icon: CheckSquare },
        { to: "/app/library", label: "Story library", Icon: BookOpen },
        { to: "/app/design-system", label: "Design system", Icon: Palette },
      ]
    : [
        { to: "/app", label: "Home", Icon: Home },
        { to: "/app/checks", label: "Reading checks", Icon: CheckSquare },
        { to: "/app/library", label: "Library", Icon: BookOpen },
        { to: "/app/reports", label: "Reports & PDFs", Icon: FileText },
        ...(user?.memberRole === "parent" ? [{ to: "/app/consent", label: "Consent & data", Icon: ShieldCheck }] : []),
        { to: "/app/activity", label: "Activity", Icon: Activity },
        { to: "/app/settings", label: "Settings", Icon: Settings },
        { to: "/app/design-system", label: "Style guide", Icon: Palette },
      ];

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:p-5 shrink-0"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        aria-label="Primary adult navigation"
      >
        <div className="flex items-center justify-between">
          <Link to={isAdmin ? "/admin" : "/app"} className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-md text-lg font-bold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)", fontFamily: "var(--font-display)" }}
            >
              ಅ
            </span>
            <div>
              <div className="text-lg font-bold leading-tight" style={{ fontFamily: "var(--font-display)" }}>
                {APP_NAME}
              </div>
              <div className="type-label text-ink-2 truncate max-w-[140px]">
                {user?.orgName ?? (isAdmin ? "Platform admin" : "Content review")}
              </div>
            </div>
          </Link>
        </div>

        {isParentOrTeacher && (
          <Link
            to="/play"
            className="mt-5 flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            <Play className="h-4 w-4" strokeWidth={1.75} />
            <span>Open child mode</span>
          </Link>
        )}

        <nav className="mt-6 flex-1 space-y-1">
          {navItems.map(({ to, label, Icon }) => {
            const active = location.pathname === to || (to !== "/app" && to !== "/admin" && location.pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className="flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors"
                style={{
                  backgroundColor: active ? "var(--surface-2)" : "transparent",
                  color: active ? "var(--primary)" : "var(--ink)",
                }}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sync status + theme + sign out */}
        <div className="mt-4 space-y-2 border-t pt-4" style={{ borderColor: "var(--line)" }}>
          {(!online || pendingSync > 0) && (
            <button
              type="button"
              onClick={async () => {
                await syncOfflineQueue();
                setPendingSync(await getPendingSyncCount());
              }}
              className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-xs font-medium"
              style={{ backgroundColor: "var(--surface-2)", color: "var(--sky)" }}
            >
              {online ? <RefreshCw className="h-3.5 w-3.5" /> : <CloudOff className="h-3.5 w-3.5" />}
              <span>{online ? `${pendingSync} waiting to sync` : `Offline (${pendingSync} queued)`}</span>
            </button>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void setTheme(user?.theme === "dark" ? "light" : "dark")}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-md border px-3 text-sm"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)", color: "var(--ink)" }}
              aria-label="Toggle dark mode"
            >
              {user?.theme === "dark" ? <Sun className="h-4 w-4" strokeWidth={1.5} /> : <Moon className="h-4 w-4" strokeWidth={1.5} />}
              <span>{user?.theme === "dark" ? "Light" : "Dark"}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-10 w-10 items-center justify-center rounded-md border"
              style={{ borderColor: "var(--line)", backgroundColor: "var(--surface)", color: "var(--ink-2)" }}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
          <BrandWatermark variant="compact" />
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header
        className="flex items-center justify-between border-b px-4 py-3 lg:hidden"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
      >
        <Link to={isAdmin ? "/admin" : "/app"} className="flex items-center gap-2">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-md text-base font-bold"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)", fontFamily: "var(--font-display)" }}
          >
            ಅ
          </span>
          <span className="text-base font-bold" style={{ fontFamily: "var(--font-display)" }}>
            {APP_NAME}
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {isParentOrTeacher && (
            <Link
              to="/play"
              className="inline-flex h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold"
              style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
            >
              <Play className="h-4 w-4" strokeWidth={1.75} />
              <span>Child mode</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => void setTheme(user?.theme === "dark" ? "light" : "dark")}
            className="flex h-11 w-11 items-center justify-center rounded-md border"
            style={{ borderColor: "var(--line)", backgroundColor: "var(--surface-2)" }}
            aria-label="Toggle theme"
          >
            {user?.theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-11 w-11 items-center justify-center rounded-md border"
            style={{ borderColor: "var(--line)" }}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 px-4 py-5 pb-24 lg:px-6 lg:py-6 lg:pb-8">
        <div className="mx-auto max-w-[1280px]">
          {children}
          <div className="mt-10">
            <BrandWatermark variant="full" />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t px-2 py-1.5 lg:hidden"
        style={{ backgroundColor: "var(--surface)", borderColor: "var(--line)" }}
        aria-label="Mobile navigation"
      >
        {navItems.slice(0, 5).map(({ to, label, Icon }) => {
          const active = location.pathname === to || (to !== "/app" && to !== "/admin" && location.pathname.startsWith(to));
          return (
            <Link
              key={to}
              to={to}
              className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-sm px-2 text-xs font-medium"
              style={{ color: active ? "var(--primary)" : "var(--ink-2)" }}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              <span className="truncate max-w-[64px]">{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
