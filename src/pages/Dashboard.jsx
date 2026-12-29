import { useCallback, useEffect, useState } from "react";
import {
CalendarDays,
RefreshCw,
CircleCheck,
} from "lucide-react";
import StatCard from "../components/StatCard";
import {
UserGrowthChart,
TypingActivityChart,
} from "../components/DashboardChart";
import "../styles/dashboard.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";

function Dashboard() {
const [data, setData] = useState({
stats: {
totalUsers: 0,
activeUsers: 0,
totalTypingTests: 0,
averageWPM: 0,
},
userGrowth: [],
typingActivity: [],
recentUsers: [],
});

const [loading, setLoading] = useState(true);
const [error, setError] = useState("");

const fetchDashboard = useCallback(async () => {
try {
setError("");

  const response = await fetch(`${API_URL}/api/admin/dashboard`, {
    credentials: "include",
    cache: "no-store",
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(
      result.message || "Unable to load dashboard data."
    );
  }

  setData({
    stats: {
      totalUsers: result.stats?.totalUsers ?? 0,
      activeUsers: result.stats?.activeUsers ?? 0,
      totalTypingTests: result.stats?.totalTypingTests ?? 0,
      averageWPM: result.stats?.averageWPM ?? 0,
    },
    userGrowth: result.userGrowth || [],
    typingActivity: result.typingActivity || [],
    recentUsers: result.recentUsers || [],
  });
} catch (err) {
  console.error("Admin dashboard fetch error:", err);
  setError(err.message || "Unable to load dashboard data.");
} finally {
  setLoading(false);
}

}, []);

useEffect(() => {
  const timeout = setTimeout(() => {
    fetchDashboard();
  }, 0);

  const interval = setInterval(() => {
    fetchDashboard();
  }, 60000);

  return () => {
    clearTimeout(timeout);
    clearInterval(interval);
  };
}, [fetchDashboard]);

const stats = [
{
title: "Total Users",
value: data.stats.totalUsers,
growth: "",
icon: "users",
color: "#2563eb",
description: "Registered accounts",
},
{
title: "Active Users",
value: data.stats.activeUsers,
growth: "",
icon: "active",
color: "#16a34a",
description: "Currently active accounts",
},
{
title: "Typing Tests",
value: data.stats.totalTypingTests,
growth: "",
icon: "tests",
color: "#9333ea",
description: "Completed attempts",
},
{
title: "Average WPM",
value: Number(data.stats.averageWPM).toFixed(1),
growth: "",
icon: "speed",
color: "#ea580c",
description: "Across completed attempts",
},
];

const totalTodayTests = data.typingActivity.reduce(
(sum, item) => sum + (Number(item.tests) || 0),
0
);

return (
<div className="dashboard">
<div className="dashboard-heading">
<div>
<h1>Dashboard Overview</h1>
<p>Live overview of your KeyDEST platform.</p>
</div>

    <button
      className="date-filter"
      onClick={fetchDashboard}
      disabled={loading}
    >
      <RefreshCw
        size={16}
        className={loading ? "dashboard-spin" : ""}
      />
      {loading ? "Loading..." : "Refresh Data"}
    </button>
  </div>

  {error && (
    <div className="dashboard-error" role="alert">
      {error}
      <button onClick={fetchDashboard}>Retry</button>
    </div>
  )}

  <div className="stats-grid">
    {stats.map((stat) => (
      <StatCard key={stat.title} {...stat} />
    ))}
  </div>

  <div className="charts-grid">
    <div className="dashboard-card">
      <div className="card-heading">
        <div>
          <h3>User Growth</h3>
          <p>New registrations over the last 8 months</p>
        </div>
        <CalendarDays size={20} />
      </div>

      <div className="chart-summary">
        <h2>{data.stats.totalUsers}</h2>
      </div>

      <UserGrowthChart data={data.userGrowth} />
    </div>

    <div className="dashboard-card">
      <div className="card-heading">
        <div>
          <h3>Typing Activity</h3>
          <p>Completed attempts by weekday (today)</p>
        </div>
        <CalendarDays size={20} />
      </div>

      <div className="chart-summary">
        <h2>{totalTodayTests}</h2>
      </div>

      <TypingActivityChart data={data.typingActivity} />
    </div>
  </div>

  <div className="dashboard-card recent-users-card">
    <div className="card-heading">
      <div>
        <h3>Recent Users</h3>
        <p>Latest registered accounts</p>
      </div>
    </div>

    <div className="table-wrapper">
      <table className="users-table">
        <thead>
          <tr>
            <th>USER</th>
            <th>EMAIL</th>
            <th>TESTS COMPLETED</th>
            <th>STATUS</th>
            <th>JOINED</th>
          </tr>
        </thead>

        <tbody>
          {loading && data.recentUsers.length === 0 ? (
            <tr>
              <td colSpan="5">Loading users...</td>
            </tr>
          ) : data.recentUsers.length === 0 ? (
            <tr>
              <td colSpan="5">No users registered yet.</td>
            </tr>
          ) : (
            data.recentUsers.map((user) => (
              <tr key={user._id}>
                <td>
                  <div className="user-name-cell">
                    <div className="user-avatar">
                      {user.initials || "U"}
                    </div>
                    <strong>{user.name}</strong>
                  </div>
                </td>

                <td>{user.email}</td>

                <td>{user.tests ?? 0}</td>

                <td>
                  <span
                    className={`user-status ${
                      user.status === "Active"
                        ? "status-active"
                        : "status-inactive"
                    }`}
                  >
                    <CircleCheck size={12} />
                    {user.status}
                  </span>
                </td>

                <td>
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString(
                        "en-IN"
                      )
                    : "—"}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
</div>

);
}

export default Dashboard;