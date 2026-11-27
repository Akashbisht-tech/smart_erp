
import { Bell, GraduationCap, UserCircle } from "lucide-react";

function Navbar({ user }) {
  return (
    <header className="navbar">
      <div className="navbar-brand">
        <GraduationCap size={28} />
        <h2>Smart ERP</h2>
      </div>

      <div className="navbar-actions">
        <button className="icon-button">
          <Bell size={21} />
        </button>

        <div className="user-info">
          <UserCircle size={25} />
          <span>{user?.name || "User"}</span>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
