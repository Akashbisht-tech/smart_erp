import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import Icon from "../components/Icon";
import { initials } from "../components/ui";
import { api } from "../api/client";

const NAV = {
  student: [
    { section: "Overview" },
    { to: "/student", label: "Dashboard", icon: "home", end: true },
    { section: "Academics" },
    { to: "/student/attendance", label: "Attendance", icon: "checkCircle" },
    { to: "/student/marks", label: "Marks", icon: "award" },
    { to: "/student/timetable", label: "Timetable", icon: "calendar" },
    { to: "/student/assignments", label: "Assignments", icon: "file" },
    { to: "/student/assistant", label: "AI Assistant", icon: "sparkle" },
  ],
  faculty: [
    { section: "Overview" },
    { to: "/faculty", label: "Dashboard", icon: "home", end: true },
    { section: "Teaching" },
    { to: "/faculty/attendance", label: "Mark attendance", icon: "clipboard" },
    { to: "/faculty/marks", label: "Enter marks", icon: "award" },
    { to: "/faculty/assignments", label: "Assignments", icon: "file" },
    { to: "/faculty/timetable", label: "Timetable", icon: "calendar" },
  ],
  admin: [
    { section: "Overview" },
    { to: "/admin", label: "Dashboard", icon: "home", end: true },
    { section: "People" },
    { to: "/admin/students", label: "Students", icon: "grad" },
    { to: "/admin/faculty", label: "Faculty", icon: "briefcase" },
    { to: "/admin/users", label: "All users", icon: "users" },
    { section: "Academics" },
    { to: "/admin/departments", label: "Departments", icon: "building" },
    { to: "/admin/subjects", label: "Subjects", icon: "book" },
    { to: "/admin/timetable", label: "Timetable", icon: "calendar" },
  ],
};

const COMMON = [
  { section: "Campus" },
  { to: "/notices", label: "Notices", icon: "megaphone" },
  { to: "/notifications", label: "Notifications", icon: "bell" },
];

function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "");
  const isDark =
    theme === "dark" || (!theme && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const toggle = () => {
    const next = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("erp-theme", next); } catch { /* ignore */ }
    setTheme(next);
  };
  return { isDark, toggle };
}

export default function AppShell() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const { isDark, toggle } = useTheme();
  const location = useLocation();
  const items = [...(NAV[user.role] || []), ...COMMON];
  const current = items.find((i) => i.to && (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to)));

  useEffect(() => {
    let alive = true;
    api
      .get("/notification/list")
      .then((r) => alive && setUnread((r.notifications || []).filter((n) => !n.isRead).length))
      .catch(() => {});
    return () => { alive = false; };
  }, [location.pathname]);

  const displayName = user.name || user.email || (user.role ? user.role[0].toUpperCase() + user.role.slice(1) : "User");

  return (
    <div className={`shell ${open ? "nav-open" : ""}`}>
      <aside className="sidebar" aria-label="Main navigation">
        <div className="brand">
          <img src="/favicon.svg" alt="" className="brand-mark" />
          <div>
            <div className="brand-name">Smart ERP</div>
            <div className="brand-sub">Campus management</div>
          </div>
        </div>
        <nav>
          {items.map((it, i) =>
            it.section ? (
              <div className="nav-section" key={`s${i}`}>{it.section}</div>
            ) : (
              <NavLink key={it.to} to={it.to} end={it.end} className="nav-link" onClick={() => setOpen(false)}>
                <Icon name={it.icon} />
                {it.label}
              </NavLink>
            )
          )}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip">
            <div className="avatar">{initials(displayName)}</div>
            <div style={{ minWidth: 0 }}>
              <div className="name">{displayName}</div>
              <div className="role">{user.role}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            <Icon name="logout" /> Sign out
          </button>
        </div>
      </aside>
      <div className="scrim" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu">
            <Icon name="menu" />
          </button>
          <span className="crumb">{current?.label || ""}</span>
          <span className="spacer" />
          <button className="icon-btn" onClick={toggle} aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}>
            <Icon name={isDark ? "sun" : "moon"} />
          </button>
          <NavLink to="/notifications" className="icon-btn" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
            <Icon name="bell" />
            {unread > 0 && <span className="dot">{unread > 9 ? "9+" : unread}</span>}
          </NavLink>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
