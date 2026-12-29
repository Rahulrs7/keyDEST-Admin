import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Tags,
  Pencil,
  Trash2,
  X,
  CheckCircle,
  XCircle,
  Power,
  RefreshCw,
  FileText,
  AlertCircle,
} from "lucide-react";

import "../styles/exam-categories.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";

const emptyForm = {
  name: "",
  description: "",
};

function formatDate(date) {
  if (!date) return "Recently";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ExamCategories() {
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [deletingCategory, setDeletingCategory] = useState(null);

  const [formData, setFormData] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // FETCH CATEGORIES
  // --------------------------------------------------

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/admin/exam-categories`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch exam categories."
        );
      }

      setCategories(data.categories || []);
    } catch (err) {
      console.error("Fetch categories error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchCategories]);

  // --------------------------------------------------
  // FILTER CATEGORIES
  // --------------------------------------------------

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => {
      const matchesSearch =
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        (category.description || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && category.isActive) ||
        (statusFilter === "Inactive" && !category.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [categories, search, statusFilter]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const totalCategories = categories.length;

  const activeCategories = categories.filter(
    (category) => category.isActive
  ).length;

  const inactiveCategories =
    totalCategories - activeCategories;

  // --------------------------------------------------
  // OPEN CREATE MODAL
  // --------------------------------------------------

  const openCreateModal = () => {
    setEditingCategory(null);
    setFormData({ ...emptyForm });
    setError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // OPEN EDIT MODAL
  // --------------------------------------------------

  const openEditModal = (category) => {
    setEditingCategory(category);

    setFormData({
      name: category.name || "",
      description: category.description || "",
    });

    setError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // HANDLE INPUT
  // --------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // CREATE / UPDATE CATEGORY
  // --------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = formData.name.trim();

    if (!name) {
      alert("Please enter an exam category name.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const isEditing = Boolean(editingCategory);

      const url = isEditing
        ? `${API_URL}/api/admin/exam-categories/${editingCategory._id}`
        : `${API_URL}/api/admin/exam-categories`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description: formData.description.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save exam category."
        );
      }

      alert(
        data.message ||
          (isEditing
            ? "Exam category updated successfully."
            : "Exam category created successfully.")
      );

      setModalOpen(false);
      setEditingCategory(null);
      setFormData({ ...emptyForm });

      await fetchCategories();
    } catch (err) {
      console.error("Save category error:", err);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // ACTIVATE / DEACTIVATE
  // --------------------------------------------------

  const toggleStatus = async (category) => {
    const newStatus = !category.isActive;

    const confirmed = window.confirm(
      newStatus
        ? `Activate "${category.name}"?`
        : `Deactivate "${category.name}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/admin/exam-categories/${category._id}/status`,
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
        throw new Error(
          data.message || "Unable to update category status."
        );
      }

      await fetchCategories();
    } catch (err) {
      console.error("Update category status error:", err);
      alert(err.message);
    }
  };

  // --------------------------------------------------
  // DELETE CATEGORY
  // --------------------------------------------------

  const handleDelete = async () => {
    if (!deletingCategory) return;

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/api/admin/exam-categories/${deletingCategory._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete exam category."
        );
      }

      alert(data.message || "Category deleted successfully.");

      setDeletingCategory(null);

      await fetchCategories();
    } catch (err) {
      console.error("Delete category error:", err);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="exam-categories-page">

      {/* PAGE HEADING */}

      <div className="exam-categories-heading">

        <div>
          <h1>Exam Categories</h1>

          <p>
            Create and manage examination categories for KeyDEST.
          </p>
        </div>

        <button
          className="add-category-btn"
          onClick={openCreateModal}
        >
          <Plus size={18} />
          Add Category
        </button>

      </div>

      {/* STATISTICS */}

      <div className="exam-category-stats">

        <div className="exam-category-stat-card">

          <div>
            <span>Total Categories</span>
            <h2>{totalCategories}</h2>
            <small>All registered categories</small>
          </div>

          <div className="exam-category-stat-icon blue">
            <Tags size={23} />
          </div>

        </div>

        <div className="exam-category-stat-card">

          <div>
            <span>Active Categories</span>
            <h2>{activeCategories}</h2>
            <small>Available for new content</small>
          </div>

          <div className="exam-category-stat-icon green">
            <CheckCircle size={23} />
          </div>

        </div>

        <div className="exam-category-stat-card">

          <div>
            <span>Inactive Categories</span>
            <h2>{inactiveCategories}</h2>
            <small>Currently unavailable</small>
          </div>

          <div className="exam-category-stat-icon orange">
            <XCircle size={23} />
          </div>

        </div>

      </div>

      {/* CATEGORY TABLE */}

      <div className="exam-category-card">

        <div className="exam-category-toolbar">

          <div>
            <h3>All Exam Categories</h3>

            <p>
              Manage the examinations available on your platform.
            </p>
          </div>

          <button
            className="category-refresh-btn"
            onClick={fetchCategories}
            disabled={loading}
            title="Refresh categories"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

        </div>

        {/* FILTERS */}

        <div className="exam-category-filters">

          <div className="exam-category-search">

            <Search size={17} />

            <input
              type="text"
              placeholder="Search exam categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

        </div>

        {/* ERROR */}

        {error && (
          <div className="exam-category-error">
            <AlertCircle size={18} />
            <span>{error}</span>

            <button onClick={fetchCategories}>
              Retry
            </button>
          </div>
        )}

        {/* TABLE */}

        <div className="exam-category-table-wrapper">

          <table className="exam-category-table">

            <thead>
              <tr>
                <th>EXAM CATEGORY</th>
                <th>DESCRIPTION</th>
                <th>CREATED</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="5" className="exam-category-empty">
                    Loading exam categories...
                  </td>
                </tr>

              ) : (

                filteredCategories.map((category) => (

                  <tr key={category._id}>

                    <td>
                      <div className="exam-category-name-cell">

                        <div className="exam-category-name-icon">
                          <Tags size={18} />
                        </div>

                        <div>
                          <strong>{category.name}</strong>

                          <span>
                            {category.slug || "Exam category"}
                          </span>
                        </div>

                      </div>
                    </td>

                    <td>
                      <span className="exam-category-description">
                        {category.description || "No description provided"}
                      </span>
                    </td>

                    <td>
                      {formatDate(category.createdAt)}
                    </td>

                    <td>
                      <span
                        className={`exam-category-status ${
                          category.isActive ? "active" : "inactive"
                        }`}
                      >
                        <span className="status-dot"></span>

                        {category.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td>
                      <div className="exam-category-actions">

                        <button
                          className="category-edit-action"
                          title="Edit category"
                          onClick={() => openEditModal(category)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          className={
                            category.isActive
                              ? "category-deactivate-action"
                              : "category-activate-action"
                          }
                          title={
                            category.isActive
                              ? "Deactivate category"
                              : "Activate category"
                          }
                          onClick={() => toggleStatus(category)}
                        >
                          <Power size={16} />
                        </button>

                        <button
                          className="category-delete-action"
                          title="Delete category"
                          onClick={() => setDeletingCategory(category)}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>
                    </td>

                  </tr>

                ))

              )}

              {!loading &&
                filteredCategories.length === 0 &&
                !error && (

                  <tr>
                    <td colSpan="5" className="exam-category-empty">

                      <div>
                        <FileText size={30} />

                        <strong>No categories found</strong>

                        <span>
                          Try changing your search or add a new category.
                        </span>
                      </div>

                    </td>
                  </tr>

                )}

            </tbody>

          </table>

        </div>

        <div className="exam-category-footer">
          Showing {filteredCategories.length} of {totalCategories} categories
        </div>

      </div>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (

        <div
          className="exam-category-modal-overlay"
          onClick={() => !saving && setModalOpen(false)}
        >

          <div
            className="exam-category-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="exam-category-modal-header">

              <div>
                <h2>
                  {editingCategory
                    ? "Edit Exam Category"
                    : "Create Exam Category"}
                </h2>

                <p>
                  Enter the examination category details below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => !saving && setModalOpen(false)}
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="exam-category-form-group">

                <label>Category Name</label>

                <input
                  type="text"
                  name="name"
                  placeholder="Example: DSSSB LDC"
                  value={formData.name}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />

                <small>
                  Enter a unique examination category name.
                </small>

              </div>

              <div className="exam-category-form-group">

                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Enter a short description..."
                  value={formData.description}
                  onChange={handleChange}
                  rows={4}
                  maxLength={300}
                />

                <small>
                  Optional · Maximum 300 characters.
                </small>

              </div>

              <div className="exam-category-modal-actions">

                <button
                  type="button"
                  className="category-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="category-save-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingCategory
                      ? "Save Changes"
                      : "Create Category"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* DELETE CONFIRMATION */}

      {deletingCategory && (

        <div
          className="exam-category-modal-overlay"
          onClick={() => !saving && setDeletingCategory(null)}
        >

          <div
            className="delete-category-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="delete-category-icon">
              <Trash2 size={23} />
            </div>

            <h3>Delete Exam Category?</h3>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deletingCategory.name}</strong>?
              This action cannot be undone.
            </p>

            <p className="delete-category-warning">
              Categories linked to paragraphs or typing tests cannot be deleted.
              Deactivate them instead.
            </p>

            <div className="delete-category-actions">

              <button
                className="category-cancel-btn"
                onClick={() => setDeletingCategory(null)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="category-confirm-delete-btn"
                onClick={handleDelete}
                disabled={saving}
              >
                {saving ? "Deleting..." : "Delete Category"}
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default ExamCategories;