import { NavLink, useNavigate } from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  Keyboard,
  FileText,
  // ChartNoAxesCombined,
  Settings,
  LogOut,
  X,
  Zap,
  Tags,
  Crown,
  CreditCard,
  BadgePercent,
} from "lucide-react";

import { useAuth } from "../context/useAuth";
import "../styles/sidebar.css";

function Sidebar({ isOpen, closeSidebar }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    {
      title: "OVERVIEW",
      items: [
        {
          name: "Dashboard",
          icon: LayoutDashboard,
          path: "/dashboard",
        },
      ],
    },
    {
      title: "MANAGEMENT",
      items: [
        {
          name: "Users",
          icon: Users,
          path: "/users",
        },
        {
          name: "Typing Tests",
          icon: Keyboard,
          path: "/tests",
        },
        {
          name: "Exam Categories",
          icon: Tags,
          path: "/exam-categories",
        },
        {
          name: "Paragraph Library",
          icon: FileText,
          path: "/paragraphs",
        },
        {
          name: "Subscriptions",
          icon: Crown,
          path: "/subscriptions",
        },
        {
          name: "Payments",
          icon: CreditCard,
          path: "/payments",
        },
        {
          name: "Coupons",
          icon: BadgePercent,
          path: "/coupons",
        },
        // {
        //   name: "Analytics",
        //   icon: ChartNoAxesCombined,
        //   path: "/analytics",
        // },
      ],
    },
  ];

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`sidebar ${isOpen ? "sidebar-open" : ""}`}
      >
        <div className="sidebar-brand">
          <div className="brand-icon">
            <Zap size={23} />
          </div>

          <div className="brand-text">
            <h2>KeyDEST</h2>
            <span>ADMIN PANEL</span>
          </div>

          <button
            className="sidebar-close"
            onClick={closeSidebar}
          >
            <X size={21} />
          </button>
        </div>

        <div className="sidebar-menu">
          {menuItems.map((section) => (
            <div
              className="menu-section"
              key={section.title}
            >
              <p className="menu-heading">
                {section.title}
              </p>

              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    className={({ isActive }) =>
                      `sidebar-link ${
                        isActive ? "active" : ""
                      }`
                    }
                    onClick={closeSidebar}
                  >
                    <Icon
                      size={19}
                      strokeWidth={1.8}
                    />

                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>

        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "active" : ""}`
            }
            onClick={closeSidebar}
          >
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <button
            className="sidebar-link logout-button"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>

          <div className="sidebar-version">
            <span className="version-dot"></span>
            KeyDEST Admin v1.0
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;