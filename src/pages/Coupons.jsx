import { useCallback, useEffect, useState } from "react";
import { BadgePercent, Plus, RefreshCw, Trash2, Pencil, X } from "lucide-react";
import "../styles/coupons.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";
const PLAN_OPTIONS = [
  { id: "1-month", label: "1 Month · ₹49" },
  { id: "3-months", label: "3 Months · ₹99" },
  { id: "6-months", label: "6 Months · ₹149" },
  { id: "12-months", label: "12 Months · ₹249" },
];
const emptyForm = {
  code: "",
  discountPercent: "",
  applicablePlans: PLAN_OPTIONS.map((p) => p.id),
  minimumOrderAmount: "",
  maximumDiscount: "",
  usageLimit: "",
};
const money = (paise) => `₹${(Number(paise || 0) / 100).toFixed(2)}`;

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/api/admin/coupons`, {
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to load coupons.");
      setCoupons(data.coupons || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCoupons();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadCoupons]);

  const updateField = (key, value) =>
    setForm((current) => ({ ...current, [key]: value }));
  const togglePlan = (id) =>
    setForm((current) => ({
      ...current,
      applicablePlans: current.applicablePlans.includes(id)
        ? current.applicablePlans.filter((p) => p !== id)
        : [...current.applicablePlans, id],
    }));
  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setNotice("");
    setShowForm(true);
  };
  const openEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code,
      discountPercent: String(coupon.discountPercent),
      applicablePlans: coupon.applicablePlans,
      minimumOrderAmount: coupon.minimumOrderAmount
        ? String(coupon.minimumOrderAmount / 100)
        : "",
      maximumDiscount:
        coupon.maximumDiscount != null
          ? String(coupon.maximumDiscount / 100)
          : "",
      usageLimit: coupon.usageLimit ?? "",
    });
    setNotice("");
    setShowForm(true);
  };

  const saveCoupon = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        ...form,
        discountPercent: Number(form.discountPercent),
        minimumOrderAmount:
          form.minimumOrderAmount === "" ? 0 : Number(form.minimumOrderAmount),
        maximumDiscount:
          form.maximumDiscount === "" ? null : Number(form.maximumDiscount),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
      };
      const response = await fetch(
        `${API_URL}/api/admin/coupons${editingId ? `/${editingId}` : ""}`,
        {
          method: editingId ? "PUT" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to save coupon.");
      setShowForm(false);
      setNotice(data.message);
      await loadCoupons();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (coupon) => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/coupons/${coupon._id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: !coupon.isActive }),
        },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to update status.");
      await loadCoupons();
    } catch (e) {
      setError(e.message);
    }
  };
  const removeCoupon = async (coupon) => {
    if (
      !window.confirm(
        `Delete coupon ${coupon.code}? Users will no longer be able to apply it.`,
      )
    )
      return;
    try {
      const response = await fetch(
        `${API_URL}/api/admin/coupons/${coupon._id}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = await response.json();
      if (!response.ok || !data.success)
        throw new Error(data.message || "Unable to delete coupon.");
      setNotice(data.message);
      await loadCoupons();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="coupons-page">
      <div className="coupons-heading">
        <div>
          <span className="coupons-eyebrow">
            <BadgePercent size={15} /> PROMOTIONS
          </span>
          <h1>Discount Coupons</h1>
          <p>
            Create percentage discounts and choose which subscription plans
            accept them.
          </p>
        </div>
        <button className="coupon-primary" onClick={openCreate}>
          <Plus size={17} /> Create Coupon
        </button>
      </div>
      {notice && <div className="coupon-notice">{notice}</div>}
      {error && <div className="coupon-error">{error}</div>}
      {showForm && (
        <div className="coupon-modal-backdrop">
          <form className="coupon-form" onSubmit={saveCoupon}>
            <div className="coupon-form-head">
              <div>
                <h2>{editingId ? "Edit Coupon" : "Create Coupon"}</h2>
                <p>
                  Coupons have no expiry date and remain available until
                  deactivated or deleted.
                </p>
              </div>
              <button
                type="button"
                className="coupon-icon-button"
                onClick={() => setShowForm(false)}
              >
                <X size={19} />
              </button>
            </div>
            <div className="coupon-form-grid">
              <label>
                Coupon code
                <input
                  value={form.code}
                  disabled={Boolean(editingId)}
                  onChange={(e) =>
                    updateField("code", e.target.value.toUpperCase())
                  }
                  placeholder="KEYDEST20"
                  required
                  minLength="3"
                  maxLength="40"
                />
              </label>
              <label>
                Discount percentage (%)
                <input
                  type="number"
                  min="1"
                  max="100"
                  step="0.01"
                  value={form.discountPercent}
                  onChange={(e) =>
                    updateField("discountPercent", e.target.value)
                  }
                  placeholder="20"
                  required
                />
              </label>
              <label>
                Minimum order amount (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.minimumOrderAmount}
                  onChange={(e) =>
                    updateField("minimumOrderAmount", e.target.value)
                  }
                  placeholder="No minimum"
                />
              </label>
              <label>
                Maximum discount (₹)
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.maximumDiscount}
                  onChange={(e) =>
                    updateField("maximumDiscount", e.target.value)
                  }
                  placeholder="No maximum"
                />
              </label>
              <label>
                Usage limit
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.usageLimit}
                  onChange={(e) => updateField("usageLimit", e.target.value)}
                  placeholder="Unlimited"
                />
              </label>
            </div>
            <div className="coupon-plan-select">
              <strong>Applicable subscription plans</strong>
              <div>
                {PLAN_OPTIONS.map((plan) => (
                  <label key={plan.id}>
                    <input
                      type="checkbox"
                      checked={form.applicablePlans.includes(plan.id)}
                      onChange={() => togglePlan(plan.id)}
                    />
                    {plan.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="coupon-form-actions">
              <button
                type="button"
                className="coupon-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                className="coupon-primary"
                disabled={saving || !form.applicablePlans.length}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Create Coupon"}
              </button>
            </div>
          </form>
        </div>
      )}
      <div className="coupon-table-card">
        <div className="coupon-table-top">
          <h2>
            All Coupons <span>{coupons.length}</span>
          </h2>
          <button
            className="coupon-refresh"
            onClick={loadCoupons}
            disabled={loading}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>
        {loading ? (
          <div className="coupon-empty">Loading coupons...</div>
        ) : coupons.length === 0 ? (
          <div className="coupon-empty">
            No coupons created yet. Create your first coupon.
          </div>
        ) : (
          <div className="coupon-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Coupon</th>
                  <th>Discount</th>
                  <th>Applicable plans</th>
                  <th>Usage</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((coupon) => (
                  <tr key={coupon._id}>
                    <td>
                      <strong className="coupon-code">{coupon.code}</strong>
                      <small>
                        Created{" "}
                        {new Date(coupon.createdAt).toLocaleDateString("en-IN")}
                      </small>
                    </td>
                    <td>
                      <strong>{coupon.discountPercent}% OFF</strong>
                      {coupon.maximumDiscount != null && (
                        <small>Max {money(coupon.maximumDiscount)}</small>
                      )}
                    </td>
                    <td>
                      {coupon.applicablePlans
                        .map(
                          (id) =>
                            PLAN_OPTIONS.find((p) => p.id === id)?.label.split(
                              " · ",
                            )[0],
                        )
                        .join(", ")}
                    </td>
                    <td>
                      {coupon.usedCount}
                      {coupon.usageLimit == null
                        ? " / ∞"
                        : ` / ${coupon.usageLimit}`}
                    </td>
                    <td>
                      <button
                        className={`coupon-status ${coupon.isActive ? "active" : "inactive"}`}
                        onClick={() => changeStatus(coupon)}
                      >
                        {coupon.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td>
                      <div className="coupon-actions">
                        <button title="Edit" onClick={() => openEdit(coupon)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          title="Delete"
                          onClick={() => removeCoupon(coupon)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
