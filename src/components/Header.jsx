import {
  Menu,
  Search,
  Bell,
  ChevronDown,
} from "lucide-react";

import "../styles/header.css";

function Header({ toggleSidebar }) {
  return (
    <header className="admin-header">
      <div className="header-left">
        <button className="mobile-menu-btn" onClick={toggleSidebar}>
          <Menu size={23} />
        </button>

        <div className="header-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search anything..."
          />

          <span className="search-shortcut">Ctrl K</span>
        </div>
      </div>

      <div className="header-right">
        <button className="notification-btn" aria-label="Notifications">
          <Bell size={20} />
          <span className="notification-dot"></span>
        </button>

        <div className="header-divider"></div>

        <div className="admin-profile">
          <div className="profile-avatar">A</div>

          <div className="profile-details">
            <h4>Admin</h4>
            <span>Super Admin</span>
          </div>

          <ChevronDown size={16} className="profile-chevron" />
        </div>
      </div>
    </header>
  );
}

export default Header;