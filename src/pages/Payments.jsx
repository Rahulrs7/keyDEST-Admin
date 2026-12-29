import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Copy,
} from "lucide-react";
import "../styles/billing.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";
const PAGE_SIZE = 10;

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const formatMoney = (amount, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(
    (Number(amount) || 0) / 100,
  );

function Payments() {
  const [payments, setPayments] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 0,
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

  const fetchPayments = useCallback(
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
          `${API_URL}/api/admin/payments?${params}`,
          { credentials: "include" },
        );
        const data = await response.json();
        if (!response.ok || !data.success)
          throw new Error(data.message || "Unable to load payments.");
        setPayments(data.payments || []);
        setPagination(data.pagination || { totalItems: 0, totalPages: 0 });
      } catch (err) {
        setError(err.message || "Unable to load payments.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [search, status, page],
  );

useEffect(() => {
  const timer = setTimeout(() => {
    fetchPayments();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchPayments]);

  const totalPages = Math.max(Number(pagination.totalPages) || 0, 1);
  const copyValue = async (value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* Clipboard may be blocked by browser permissions. */
    }
  };

  return (
    <div className="billing-page">
      <div className="billing-heading">
        <div>
          <span className="billing-eyebrow">
            <CreditCard size={14} /> BILLING MANAGEMENT
          </span>
          <h1>Payments</h1>
          <p>Review Razorpay transactions and payment records.</p>
        </div>
        <button
          className="billing-refresh"
          onClick={() => fetchPayments(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? "billing-spin" : ""} />{" "}
          Refresh
        </button>
      </div>

      <section className="billing-summary">
        <div className="billing-summary-icon payment">
          <CreditCard size={21} />
        </div>
        <div>
          <span>Payments matching filters</span>
          <strong>
            {Number(pagination.totalItems || 0).toLocaleString("en-IN")}
          </strong>
        </div>
      </section>

      <section className="billing-card">
        <div className="billing-toolbar">
          <div>
            <h2>Transaction History</h2>
            <p>Search customer, plan or Razorpay transaction ID.</p>
          </div>
          <div className="billing-controls">
            <label className="billing-search">
              <Search size={17} />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search customer or transaction..."
              />
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter payment status"
            >
              <option value="All">All statuses</option>
              <option value="created">Created</option>
              <option value="paid">Paid</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="billing-error">
            {error}
            <button onClick={() => fetchPayments()}>Retry</button>
          </div>
        )}

        <div className="billing-table-wrap">
          <table className="billing-table payments-table">
            <thead>
              <tr>
                <th>CUSTOMER</th>
                <th>PLAN</th>
                <th>AMOUNT</th>
                <th>STATUS</th>
                <th>ORDER ID</th>
                <th>PAYMENT ID</th>
                <th>PAID AT</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="billing-empty">
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan="7" className="billing-empty">
                    No payments found.
                  </td>
                </tr>
              ) : (
                payments.map((item) => {
                  const user = item.user || {};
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
                      <td>
                        <span className={`billing-badge ${state}`}>
                          {state}
                        </span>
                      </td>
                      <td>
                        <span className="billing-id">
                          {item.razorpayOrderId || "—"}
                          {item.razorpayOrderId && (
                            <button
                              title="Copy order ID"
                              onClick={() => copyValue(item.razorpayOrderId)}
                            >
                              <Copy size={13} />
                            </button>
                          )}
                        </span>
                      </td>
                      <td>
                        <span className="billing-id">
                          {item.razorpayPaymentId || "—"}
                          {item.razorpayPaymentId && (
                            <button
                              title="Copy payment ID"
                              onClick={() => copyValue(item.razorpayPaymentId)}
                            >
                              <Copy size={13} />
                            </button>
                          )}
                        </span>
                      </td>
                      <td>{formatDateTime(item.paidAt)}</td>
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

export default Payments;
