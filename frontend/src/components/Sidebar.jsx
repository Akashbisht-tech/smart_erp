
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth";

function Sidebar() {
  const { user, logout } = useAuth();

  const links = [
    { name: "Dashboard", path: `/${user?.role}` },
    { name: "Attendance", path: "/attendance" },
    { name: "Marks", path: "/marks" },
    { name: "Assignments", path: "/assignments" },
    { name: "Notices", path: "/notices" },
    { name: "Profile", path: "/profile" },
  ];

  return (
    <aside className="sidebar">
      <h2 className="sidebar-logo">Smart ERP</h2>

      <p className="sidebar-role">
        {user?.role?.toUpperCase()} PORTAL
      </p>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            className={({ isActive }) =>
              isActive ? "sidebar-link active" : "sidebar-link"
            }
          >
            {link.name}
          </NavLink>
        ))}
      </nav>

      <button className="sidebar-logout" onClick={logout}>
        Logout
      </button>
    </aside>
  );
}

export default Sidebar;
