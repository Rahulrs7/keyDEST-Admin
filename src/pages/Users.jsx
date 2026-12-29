import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Search,
  Download,
  Users as UsersIcon,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
  CalendarDays,
  Mail,
  Keyboard,
  Clock,
  Trash2,
  RefreshCw,
} from "lucide-react";

import "../styles/users.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";

const USERS_PER_PAGE = 6;

function Users() {
  const [users, setUsers] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState(null);

  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
  });

  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  // Format registration date
  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Fetch users from MongoDB
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        status: statusFilter,
        page: currentPage,
        limit: USERS_PER_PAGE,
      });

      const response = await fetch(
        `${API_URL}/api/admin/users?${params}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch users.");
      }

      setUsers(data.users || []);

      setTotalPages(data.pagination?.totalPages || 1);

      setTotalResults(data.pagination?.totalUsers || 0);

    } catch (err) {
      console.error("Fetch users error:", err);
      setError(err.message);
      setUsers([]);

    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, currentPage]);

  // Fetch statistics
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/users/stats`,
        {
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch statistics.");
      }

      setStats(data.stats);

    } catch (err) {
      console.error("Fetch statistics error:", err);
    }
  }, []);

  // Initial loading and search/filter changes
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchUsers]);

 useEffect(() => {
  const timer = setTimeout(() => {
    fetchStats();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchStats]);

  // Convert MongoDB user into display-friendly data
  const formattedUsers = useMemo(() => {
    return users.map((user) => ({
      ...user,

      id: user._id,

      initials: user.name
        ?.split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .join("")
        .substring(0, 2)
        .toUpperCase(),

      joined: formatDate(user.createdAt),

      tests: 0,

      wpm: null,

      accuracy: null,

      status: user.isActive ? "Active" : "Inactive",
    }));
  }, [users]);

  // Search
  const handleSearch = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  // Filter
  const handleFilter = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  // Refresh data
  const refreshData = () => {
    fetchUsers();
    fetchStats();
  };

  // Activate / Deactivate user
  const toggleUserStatus = async (user) => {
    const newStatus = !user.isActive;

    const action = newStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.name}'s account?`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      const response = await fetch(
        `${API_URL}/api/admin/users/${user._id}/status`,
        {
          method: "PATCH",

          credentials: "include",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            isActive: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update user.");
      }

      await Promise.all([fetchUsers(), fetchStats()]);

      if (selectedUser?._id === user._id) {
        setSelectedUser(data.user);
      }

      alert(data.message);

    } catch (err) {
      console.error("Update user error:", err);
      alert(err.message);

    } finally {
      setActionLoading(false);
    }
  };

  // Delete user
  const deleteUser = async (user) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${user.name}'s account? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setActionLoading(true);

      const response = await fetch(
        `${API_URL}/api/admin/users/${user._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete user.");
      }

      if (selectedUser?._id === user._id) {
        setSelectedUser(null);
      }

      await Promise.all([fetchUsers(), fetchStats()]);

      alert("User deleted successfully.");

    } catch (err) {
      console.error("Delete user error:", err);
      alert(err.message);

    } finally {
      setActionLoading(false);
    }
  };

  // Export current page as CSV
  const exportUsers = () => {
    if (formattedUsers.length === 0) {
      alert("No users available to export.");
      return;
    }

    const headers = [
      "ID",
      "Name",
      "Email",
      "Joined",
      "Tests",
      "WPM",
      "Accuracy",
      "Status",
    ];

    const rows = formattedUsers.map((user) => [
      user.id,
      user.name,
      user.email,
      user.joined,
      user.tests,
      user.wpm ?? "N/A",
      user.accuracy ?? "N/A",
      user.status,
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "KeyDEST-users.csv";

    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="users-page">

      {/* Page Heading */}

      <div className="users-heading">

        <div>
          <h1>User Management</h1>

          <p>
            Manage and monitor all registered KeyDEST users.
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>

          <button
            className="export-btn"
            onClick={refreshData}
            disabled={loading || actionLoading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            className="export-btn"
            onClick={exportUsers}
            disabled={loading || formattedUsers.length === 0}
          >
            <Download size={17} />
            Export CSV
          </button>

        </div>

      </div>


      {/* Statistics */}

      <div className="user-stats-grid">

        <div className="user-stat-card">

          <div className="user-stat-info">
            <span>Total Users</span>
            <h2>{stats.totalUsers.toLocaleString()}</h2>
            <small>Registered accounts</small>
          </div>

          <div className="user-stat-icon blue">
            <UsersIcon size={22} />
          </div>

        </div>


        <div className="user-stat-card">

          <div className="user-stat-info">
            <span>Active Users</span>
            <h2>{stats.activeUsers.toLocaleString()}</h2>
            <small>Currently active accounts</small>
          </div>

          <div className="user-stat-icon green">
            <UserCheck size={22} />
          </div>

        </div>


        <div className="user-stat-card">

          <div className="user-stat-info">
            <span>Inactive Users</span>
            <h2>{stats.inactiveUsers.toLocaleString()}</h2>
            <small>Inactive accounts</small>
          </div>

          <div className="user-stat-icon orange">
            <UserX size={22} />
          </div>

        </div>

      </div>


      {/* Users Table Container */}

      <div className="users-table-card">

        <div className="users-toolbar">

          <div>
            <h3>All Users</h3>

            <p>
              Manage your registered users
            </p>
          </div>

          <div className="users-controls">

            <div className="users-search">

              <Search size={17} />

              <input
                type="text"
                placeholder="Search name or email..."
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
              />

            </div>

            <select
              value={statusFilter}
              onChange={(e) => handleFilter(e.target.value)}
              className="status-select"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>

          </div>

        </div>


        {/* Table */}

        <div className="users-table-scroll">

          <table className="management-table">

            <thead>
              <tr>
                <th>USER</th>
                <th>JOINED DATE</th>
                <th>TESTS</th>
                <th>AVG. WPM</th>
                <th>ACCURACY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="7" className="no-users">
                    Loading users...
                  </td>
                </tr>

              ) : error ? (

                <tr>
                  <td colSpan="7" className="no-users">
                    {error}
                  </td>
                </tr>

              ) : formattedUsers.map((user) => (

                <tr key={user.id}>

                  <td>
                    <div className="management-user">

                      <div className="management-avatar">
                        {user.initials}
                      </div>

                      <div>
                        <strong>{user.name}</strong>
                        <span>{user.email}</span>
                      </div>

                    </div>
                  </td>

                  <td>{user.joined}</td>

                  <td>—</td>

                  <td>—</td>

                  <td>—</td>

                  <td>
                    <span
                      className={`management-status ${
                        user.status === "Active"
                          ? "active-status"
                          : "inactive-status"
                      }`}
                    >
                      {user.status}
                    </span>
                  </td>

                  <td>

                    <div style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "7px",
                    }}>

                      <button
                        className="user-view-btn"
                        title="View User"
                        onClick={() => setSelectedUser(user)}
                        disabled={actionLoading}
                      >
                        <Eye size={17} />
                      </button>

                      <button
                        className="user-view-btn"
                        title={user.isActive ? "Deactivate User" : "Activate User"}
                        onClick={() => toggleUserStatus(user)}
                        disabled={actionLoading}
                      >
                        {user.isActive ? (
                          <UserX size={17} />
                        ) : (
                          <UserCheck size={17} />
                        )}
                      </button>

                      <button
                        className="user-view-btn"
                        title="Delete User"
                        onClick={() => deleteUser(user)}
                        disabled={actionLoading}
                      >
                        <Trash2 size={17} />
                      </button>

                    </div>

                  </td>

                </tr>

              ))}

              {!loading && !error && formattedUsers.length === 0 && (

                <tr>
                  <td colSpan="7" className="no-users">
                    No users found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>


        {/* Pagination */}

        <div className="users-pagination">

          <span>
            Showing{" "}
            {totalResults === 0
              ? 0
              : (currentPage - 1) * USERS_PER_PAGE + 1}
            {" - "}
            {Math.min(
              currentPage * USERS_PER_PAGE,
              totalResults
            )}
            {" of "}
            {totalResults} users
          </span>

          <div className="pagination-buttons">

            <button
              disabled={currentPage === 1 || loading}
              onClick={() =>
                setCurrentPage((page) => page - 1)
              }
            >
              <ChevronLeft size={17} />
            </button>

            <span>
              {currentPage} / {Math.max(totalPages, 1)}
            </span>

            <button
              disabled={currentPage >= totalPages || loading}
              onClick={() =>
                setCurrentPage((page) => page + 1)
              }
            >
              <ChevronRight size={17} />
            </button>

          </div>

        </div>

      </div>


      {/* User Details Modal */}

      {selectedUser && (

        <div
          className="user-modal-overlay"
          onClick={() => setSelectedUser(null)}
        >

          <div
            className="user-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="user-modal-header">

              <div>
                <h3>User Details</h3>
                <p>Registered user information</p>
              </div>

              <button
                onClick={() => setSelectedUser(null)}
              >
                <X size={20} />
              </button>

            </div>


            <div className="modal-user-profile">

              <div className="modal-avatar">
                {selectedUser.name
                  ?.split(" ")
                  .filter(Boolean)
                  .map((word) => word[0])
                  .join("")
                  .substring(0, 2)
                  .toUpperCase()}
              </div>

              <h2>{selectedUser.name}</h2>

              <p>{selectedUser.email}</p>

              <span
                className={`management-status ${
                  selectedUser.isActive
                    ? "active-status"
                    : "inactive-status"
                }`}
              >
                {selectedUser.isActive ? "Active" : "Inactive"}
              </span>

            </div>


            <div className="modal-user-details">

              <div>
                <CalendarDays size={18} />
                <span>Joined Date</span>
                <strong>{formatDate(selectedUser.createdAt)}</strong>
              </div>

              <div>
                <Keyboard size={18} />
                <span>Tests Completed</span>
                <strong>Not available</strong>
              </div>

              <div>
                <Clock size={18} />
                <span>Average Speed</span>
                <strong>Not available</strong>
              </div>

              <div>
                <Mail size={18} />
                <span>Email</span>
                <strong>{selectedUser.email}</strong>
              </div>

            </div>

            <div style={{
              display: "flex",
              gap: "10px",
              marginTop: "20px",
            }}>

              <button
                className="modal-close-btn"
                onClick={() => toggleUserStatus(selectedUser)}
                disabled={actionLoading}
              >
                {selectedUser.isActive ? "Deactivate" : "Activate"}
              </button>

              <button
                className="modal-close-btn"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Users;