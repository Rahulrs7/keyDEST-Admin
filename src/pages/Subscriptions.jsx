import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Crown,
  CalendarDays,
} from "lucide-react";
import "../styles/billing.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";
const PAGE_SIZE = 10;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const formatMoney = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    (Number(amount) || 0) / 100,
  );

function Subscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 0,
    currentPage: 1,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchSubscriptions = useCallback(
    async (isRefresh = false) => {
      try {
        isRefresh ? setRefreshing(true) : setLoading(true);
        setError("");
        const params = new URLSearchParams({
          search,
          status,
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        const response = await fetch(
          `${API_URL}/api/admin/subscriptions?${params}`,
          { credentials: "include" },
        );
        const data = await response.json();
        if (!response.ok || !data.success)
          throw new Error(data.message || "Unable to load subscriptions.");
        setSubscriptions(data.subscriptions || []);
        setPagination(
          data.pagination || {
            totalItems: 0,
            totalPages: 0,
            currentPage: page,
          },
        );
      } catch (err) {
        setError(err.message || "Unable to load subscriptions.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, status, page],
  );

useEffect(() => {
  const timer = setTimeout(() => {
    fetchSubscriptions();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchSubscriptions]);

  const totalPages = Math.max(Number(pagination.totalPages) || 0, 1);

  return (
    <div className="billing-page">
      <div className="billing-heading">
        <div>
          <span className="billing-eyebrow">
            <Crown size={14} /> BILLING MANAGEMENT
          </span>
          <h1>Subscriptions</h1>
          <p>Monitor customer plans, subscription status and expiry dates.</p>
        </div>
        <button
          className="billing-refresh"
          onClick={() => fetchSubscriptions(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "billing-spin" : ""} />{" "}
          Refresh
        </button>
      </div>

      <section className="billing-summary">
        <div className="billing-summary-icon">
          <CalendarDays size={21} />
        </div>
        <div>
          <span>Subscriptions matching filters</span>
          <strong>
            {Number(pagination.totalItems || 0).toLocaleString("en-IN")}
          </strong>
        </div>
      </section>

      <section className="billing-card">
        <div className="billing-toolbar">
          <div>
            <h2>All Subscriptions</h2>
            <p>Search by customer or plan and filter by status.</p>
          </div>
          <div className="billing-controls">
            <label className="billing-search">
              <Search size={17} />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email or plan..."
              />
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter subscription status"
            >
              <option value="All">All statuses</option>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="billing-error">
            {error}
            <button onClick={() => fetchSubscriptions()}>Retry</button>
          </div>
        )}

        <div className="billing-table-wrap">
          <table className="billing-table">
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>PLAN</th>
                <th>AMOUNT</th>
                <th>START DATE</th>
                <th>EXPIRY DATE</th>
                <th>STATUS</th>
                <th>PAYMENT</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="billing-empty">
                    Loading subscriptions...
                  </td>
                </tr>
              ) : subscriptions.length === 0 ? (
                <tr>
                  <td colSpan="7" className="billing-empty">
                    No subscriptions found.
                  </td>
                </tr>
              ) : (
                subscriptions.map((item) => {
                  const user = item.user || {};
                  const payment = item.payment || {};
                  const state = String(item.status || "unknown").toLowerCase();
                  return (
                    <tr key={item._id}>
                      <td>
                        <div className="billing-customer">
                          <div className="billing-avatar">
                            {(user.name || user.email || "?")
                              .slice(0, 1)
                              .toUpperCase()}
                          </div>
                          <div>
                            <strong>{user.name || "Unknown user"}</strong>
                            <span>{user.email || "—"}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <strong>{item.planName || item.planId || "—"}</strong>
                      </td>
                      <td>{formatMoney(item.amount, item.currency)}</td>
                      <td>{formatDate(item.startsAt)}</td>
                      <td>{formatDate(item.expiresAt)}</td>
                      <td>
                        <span className={`billing-badge ${state}`}>
                          {state}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`billing-badge ${String(payment.status || "unknown").toLowerCase()}`}
                        >
                          {payment.status || "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="billing-pagination">
          <span>
            {pagination.totalItems
              ? `Page ${page} of ${totalPages} · ${pagination.totalItems} records`
              : "0 records"}
          </span>
          <div>
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            <strong>
              {page} / {totalPages}
            </strong>
            <button
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Subscriptions;
