import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  Plus,
  Search,
  Download,
  FileText,
  Languages,
  BookOpen,
  FileUp,
  Pencil,
  Trash2,
  Eye,
  X,
  Hash,
  Upload,
  File,
  CheckCircle,
} from "lucide-react";

import "../styles/paragraphs.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";

const emptyForm = {
  title: "",
  language: "English",
  category: "",
  difficulty: "Easy",
  status: "Draft",
  accessType: "Premium",
  content: "",
};

const initialStats = {
  totalParagraphs: 0,
  englishParagraphs: 0,
  hindiParagraphs: 0,
  uploadedPDFs: 0,
};

function getWordCount(text = "") {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/u).length : 0;
}

function getPDFUrl(pdfUrl) {
  if (!pdfUrl) return "";

  if (pdfUrl.startsWith("http")) {
    return pdfUrl;
  }

  return `${API_URL}${pdfUrl}`;
}

function formatDate(date) {
  if (!date) return "Recently";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function Paragraphs() {
  const [paragraphs, setParagraphs] = useState([]);
  const [categories, setCategories] = useState([]);

  const [stats, setStats] = useState(initialStats);

  const [search, setSearch] = useState("");
  const [languageFilter, setLanguageFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingParagraph, setEditingParagraph] = useState(null);
  const [viewingParagraph, setViewingParagraph] = useState(null);
  const [deletingParagraph, setDeletingParagraph] = useState(null);

  const [formData, setFormData] = useState(emptyForm);

  const [pdfFile, setPdfFile] = useState(null);
  const [existingPdf, setExistingPdf] = useState(null);

  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const pdfInputRef = useRef(null);

  // --------------------------------------------------
  // FETCH EXAM CATEGORIES
  // --------------------------------------------------

  const fetchCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);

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
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

useEffect(() => {
  const timer = setTimeout(() => {
    fetchCategories();
  }, 0);

  return () => clearTimeout(timer);
}, [fetchCategories]);

  // --------------------------------------------------
  // FETCH PARAGRAPHS
  // --------------------------------------------------

  const fetchParagraphs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        language: languageFilter,
        category: categoryFilter,
        difficulty: difficultyFilter,
        status: statusFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/paragraphs?${params}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch paragraphs."
        );
      }

      setParagraphs(data.paragraphs || []);
    } catch (err) {
      console.error("Fetch paragraphs error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    languageFilter,
    categoryFilter,
    difficultyFilter,
    statusFilter,
  ]);

  // --------------------------------------------------
  // FETCH STATISTICS
  // --------------------------------------------------

  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(
        `${API_URL}/api/admin/paragraphs/stats`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch paragraph statistics."
        );
      }

      setStats(data.stats || initialStats);
    } catch (err) {
      console.error("Paragraph statistics error:", err);
    }
  }, []);

  // --------------------------------------------------
  // INITIAL DATA FETCH
  // --------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchParagraphs();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchParagraphs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStats();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchStats]);

  // --------------------------------------------------
  // REFRESH DATA
  // --------------------------------------------------

  const refreshData = async () => {
    await Promise.all([
      fetchParagraphs(),
      fetchStats(),
    ]);
  };

  // --------------------------------------------------
  // OPEN CREATE MODAL
  // --------------------------------------------------

  const openCreateModal = () => {
    const activeCategories = categories.filter(
      (category) => category.isActive
    );

    setEditingParagraph(null);

    setFormData({
      ...emptyForm,
      category: activeCategories[0]?.name || "",
    });

    setPdfFile(null);
    setExistingPdf(null);
    setError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // OPEN EDIT MODAL
  // --------------------------------------------------

  const openEditModal = (paragraph) => {
    setEditingParagraph(paragraph);

    setFormData({
      title: paragraph.title,
      language: paragraph.language,
      category: paragraph.category,
      difficulty: paragraph.difficulty,
      status: paragraph.status,
      accessType: paragraph.accessType || "Premium",
      content: paragraph.content,
    });

    setPdfFile(null);

    setExistingPdf(
      paragraph.pdfUrl
        ? {
            name: paragraph.pdfName,
            url: paragraph.pdfUrl,
          }
        : null
    );

    setError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // HANDLE FORM INPUT
  // --------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // PDF SELECTION
  // --------------------------------------------------

  const handlePdfChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      alert("Please upload a valid PDF file.");
      e.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("PDF size must be less than 10 MB.");
      e.target.value = "";
      return;
    }

    setPdfFile(file);
    setExistingPdf(null);
  };

  // --------------------------------------------------
  // CREATE / UPDATE PARAGRAPH
  // --------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.category) {
      alert("Please select an exam category.");
      return;
    }

    if (!formData.content.trim()) {
      alert("Please enter paragraph content.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const form = new FormData();

      form.append("title", formData.title.trim());
      form.append("language", formData.language);
      form.append("category", formData.category);
      form.append("difficulty", formData.difficulty);
      form.append("status", formData.status);
      form.append("accessType", formData.accessType);
      form.append("content", formData.content);

      if (pdfFile) {
        form.append("pdf", pdfFile);
      }

      const isEditing = Boolean(editingParagraph);

      const url = isEditing
        ? `${API_URL}/api/admin/paragraphs/${editingParagraph._id}`
        : `${API_URL}/api/admin/paragraphs`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        body: form,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save paragraph."
        );
      }

      alert(
        data.message ||
          (isEditing
            ? "Paragraph updated successfully."
            : "Paragraph created successfully.")
      );

      setModalOpen(false);
      setEditingParagraph(null);
      setFormData({ ...emptyForm });
      setPdfFile(null);
      setExistingPdf(null);

      await refreshData();
    } catch (err) {
      console.error("Save paragraph error:", err);
      alert(err.message);
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE PARAGRAPH
  // --------------------------------------------------

  const handleDelete = async () => {
    if (!deletingParagraph) return;

    try {
      const response = await fetch(
        `${API_URL}/api/admin/paragraphs/${deletingParagraph._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete paragraph."
        );
      }

      alert(data.message || "Paragraph deleted successfully.");

      setDeletingParagraph(null);

      await refreshData();
    } catch (err) {
      console.error("Delete paragraph error:", err);
      alert(err.message);
    }
  };

  // --------------------------------------------------
  // PUBLISH / UNPUBLISH
  // --------------------------------------------------

  const toggleStatus = async (paragraph) => {
    const newStatus =
      paragraph.status === "Published"
        ? "Draft"
        : "Published";

    try {
      const response = await fetch(
        `${API_URL}/api/admin/paragraphs/${paragraph._id}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update paragraph status."
        );
      }

      await refreshData();
    } catch (err) {
      console.error("Update status error:", err);
      alert(err.message);
    }
  };

  // --------------------------------------------------
  // DOWNLOAD PDF
  // --------------------------------------------------

  const downloadPDF = (paragraph) => {
    if (!paragraph.pdfUrl) {
      alert("PDF file is not available.");
      return;
    }

    const link = document.createElement("a");

    link.href = getPDFUrl(paragraph.pdfUrl);
    link.download = paragraph.pdfName || "paragraph.pdf";
    link.target = "_blank";
    link.rel = "noopener noreferrer";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // --------------------------------------------------
  // EXPORT CSV
  // --------------------------------------------------

  const exportCSV = () => {
    const headers = [
      "ID",
      "Title",
      "Language",
      "Category",
      "Word Count",
      "Difficulty",
      "Access Type",
      "Status",
      "PDF",
    ];

    const rows = paragraphs.map((p) => [
      p._id,
      p.title,
      p.language,
      p.category,
      p.wordCount ?? getWordCount(p.content),
      p.difficulty,
      p.accessType || "Premium",
      p.status,
      p.pdfName,
    ]);

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "KeyDEST-paragraphs.csv";

    link.click();

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // FILTERED PARAGRAPHS
  // --------------------------------------------------

  const filteredParagraphs = useMemo(() => {
    return paragraphs;
  }, [paragraphs]);

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="paragraphs-page">

      {/* Heading */}

      <div className="paragraphs-heading">

        <div>
          <h1>Paragraph Library</h1>

          <p>
            Manage English and Hindi typing practice paragraphs.
          </p>
        </div>

        <button
          className="add-paragraph-btn"
          onClick={openCreateModal}
        >
          <Plus size={18} />
          Add Paragraph
        </button>

      </div>

      {/* Statistics */}

      <div className="paragraph-stats-grid">

        <div className="paragraph-stat-card">

          <div>
            <span>Total Paragraphs</span>
            <h2>{stats.totalParagraphs}</h2>
            <small>All saved paragraphs</small>
          </div>

          <div className="paragraph-stat-icon blue">
            <BookOpen size={23} />
          </div>

        </div>

        <div className="paragraph-stat-card">

          <div>
            <span>English Paragraphs</span>
            <h2>{stats.englishParagraphs}</h2>
            <small>English content</small>
          </div>

          <div className="paragraph-stat-icon green">
            <Languages size={23} />
          </div>

        </div>

        <div className="paragraph-stat-card">

          <div>
            <span>Hindi Paragraphs</span>
            <h2>{stats.hindiParagraphs}</h2>
            <small>Hindi content</small>
          </div>

          <div className="paragraph-stat-icon orange">
            <FileText size={23} />
          </div>

        </div>

        <div className="paragraph-stat-card">

          <div>
            <span>Uploaded PDFs</span>
            <h2>{stats.uploadedPDFs}</h2>
            <small>Attached documents</small>
          </div>

          <div className="paragraph-stat-icon purple">
            <FileUp size={23} />
          </div>

        </div>

      </div>

      {/* Main Library */}

      <div className="paragraph-library-card">

        <div className="paragraph-toolbar">

          <div>
            <h3>All Paragraphs</h3>

            <p>
              Browse and manage your typing content.
            </p>
          </div>

          <button
            className="paragraph-export-btn"
            onClick={exportCSV}
            disabled={paragraphs.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>

        </div>

        {/* Filters */}

        <div className="paragraph-filters">

          <div className="paragraph-search">

            <Search size={17} />

            <input
              type="text"
              placeholder="Search paragraphs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <select
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
          >
            <option value="All">All Languages</option>
            <option value="English">English</option>
            <option value="Hindi">Hindi</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>

            {categories.map((category) => (
              <option key={category._id} value={category.name}>
                {category.name}
                {!category.isActive ? " (Inactive)" : ""}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Status</option>
            <option value="Published">Published</option>
            <option value="Draft">Draft</option>
          </select>

        </div>

        {/* Error */}

        {error && (
          <div className="paragraph-empty">
            {error}
            <button onClick={refreshData}>
              Retry
            </button>
          </div>
        )}

        {/* Table */}

        <div className="paragraph-table-wrapper">

          <table className="paragraph-table">

            <thead>

              <tr>
                <th>PARAGRAPH</th>
                <th>LANGUAGE</th>
                <th>CATEGORY</th>
                <th>WORDS</th>
                <th>DIFFICULTY</th>
                <th>ACCESS</th>
                <th>PDF</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="9" className="paragraph-empty">
                    Loading paragraphs...
                  </td>
                </tr>

              ) : (

                filteredParagraphs.map((paragraph) => (

                  <tr key={paragraph._id}>

                    <td>

                      <div className="paragraph-name-cell">

                        <div className="paragraph-name-icon">
                          <FileText size={18} />
                        </div>

                        <div>
                          <strong>{paragraph.title}</strong>

                          <span>
                            Created {formatDate(paragraph.createdAt)}
                          </span>
                        </div>

                      </div>

                    </td>

                    <td>
                      <span
                        className={`language-badge ${
                          paragraph.language === "Hindi"
                            ? "hindi"
                            : "english"
                        }`}
                      >
                        {paragraph.language}
                      </span>
                    </td>

                    <td>{paragraph.category}</td>

                    <td>
                      <span
                        className={`paragraph-access-badge ${
                          (paragraph.accessType || "Premium").toLowerCase()
                        }`}
                      >
                        {paragraph.accessType || "Premium"}
                      </span>
                    </td>

                    <td>
                      <div className="paragraph-word-count">
                        <Hash size={13} />
                        {paragraph.wordCount ??
                          getWordCount(paragraph.content)}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`difficulty-badge ${paragraph.difficulty.toLowerCase()}`}
                      >
                        {paragraph.difficulty}
                      </span>
                    </td>

                    <td>
                      {paragraph.pdfUrl ? (

                        <button
                          className="pdf-download-btn"
                          title="Download PDF"
                          onClick={() => downloadPDF(paragraph)}
                        >
                          <Download size={15} />
                          PDF
                        </button>

                      ) : (

                        <span className="no-pdf">
                          No PDF
                        </span>

                      )}
                    </td>

                    <td>
                      <button
                        className={`paragraph-status ${
                          paragraph.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                        onClick={() => toggleStatus(paragraph)}
                      >
                        {paragraph.status}
                      </button>
                    </td>

                    <td>

                      <div className="paragraph-actions">

                        <button
                          title="View Paragraph"
                          onClick={() => setViewingParagraph(paragraph)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit Paragraph"
                          onClick={() => openEditModal(paragraph)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Delete Paragraph"
                          onClick={() => setDeletingParagraph(paragraph)}
                        >
                          <Trash2 size={16} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

              {!loading && filteredParagraphs.length === 0 && !error && (

                <tr>
                  <td colSpan="9" className="paragraph-empty">
                    No paragraphs found.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <div className="paragraph-table-footer">
          Showing {filteredParagraphs.length} paragraphs
        </div>

      </div>

      {/* CREATE / EDIT MODAL */}

      {modalOpen && (

        <div
          className="paragraph-modal-overlay"
          onClick={() => !saving && setModalOpen(false)}
        >

          <div
            className="paragraph-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="paragraph-modal-header">

              <div>
                <h2>
                  {editingParagraph
                    ? "Edit Paragraph"
                    : "Add New Paragraph"}
                </h2>

                <p>
                  Enter paragraph details and content.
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

              {/* Title */}

              <div className="paragraph-form-group">

                <label>Paragraph Title</label>

                <input
                  type="text"
                  name="title"
                  placeholder="Enter paragraph title"
                  value={formData.title}
                  onChange={handleChange}
                  maxLength={100}
                  required
                />

              </div>

              {/* Language and Category */}

              <div className="paragraph-form-row">

                <div className="paragraph-form-group">

                  <label>Language</label>

                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                  </select>

                </div>

                <div className="paragraph-form-group">

                  <label>Exam Category</label>

                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    required
                    disabled={categoriesLoading}
                  >
                    <option value="">
                      {categoriesLoading
                        ? "Loading categories..."
                        : "Select Exam Category"}
                    </option>

                    {categories
                      .filter(
                        (category) =>
                          category.isActive ||
                          category.name === editingParagraph?.category
                      )
                      .map((category) => (
                        <option
                          key={category._id}
                          value={category.name}
                        >
                          {category.name}
                        </option>
                      ))}
                  </select>

                  {!categoriesLoading &&
                    categories.filter((category) => category.isActive)
                      .length === 0 && (
                      <small>
                        No active exam categories. Add one from Exam Categories.
                      </small>
                    )}

                </div>

              </div>

              {/* Difficulty and Status */}

              <div className="paragraph-form-row">

                <div className="paragraph-form-group">

                  <label>Difficulty</label>

                  <select
                    name="difficulty"
                    value={formData.difficulty}
                    onChange={handleChange}
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>

                </div>

                <div className="paragraph-form-group">

                  <label>Publication Status</label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Draft">Draft</option>
                    <option value="Published">Published</option>
                  </select>

                </div>

              </div>

              {/* Access Type */}

              <div className="paragraph-form-row">
                <div className="paragraph-form-group">
                  <label>Paragraph Access</label>
                  <select
                    name="accessType"
                    value={formData.accessType}
                    onChange={handleChange}
                  >
                    <option value="Free">Free</option>
                    <option value="Premium">Premium</option>
                  </select>
                  <small>
                    Only 3 published Free paragraphs are allowed per exam category.
                  </small>
                </div>
              </div>

              {/* Content */}

              <div className="paragraph-form-group">

                <div className="content-label-row">

                  <label>Paragraph Content</label>

                  <span>
                    {getWordCount(formData.content)} words
                  </span>

                </div>

                <textarea
                  name="content"
                  placeholder="Enter your typing practice paragraph here..."
                  value={formData.content}
                  onChange={handleChange}
                  rows={9}
                  required
                />

              </div>

              {/* PDF Upload */}

              <div className="paragraph-form-group">

                <label>Attach PDF (Optional)</label>

                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={handlePdfChange}
                />

                <div
                  className="pdf-upload-area"
                  onClick={() => pdfInputRef.current?.click()}
                >

                  <div className="pdf-upload-icon">
                    <Upload size={22} />
                  </div>

                  <div>
                    <strong>
                      {pdfFile
                        ? pdfFile.name
                        : existingPdf
                          ? existingPdf.name
                          : "Click to upload PDF"}
                    </strong>

                    <span>
                      PDF format only · Maximum 10 MB
                    </span>
                  </div>

                  <File size={20} />

                </div>

                {pdfFile && (
                  <span className="pdf-selected-message">
                    <CheckCircle size={13} />
                    PDF selected successfully
                  </span>
                )}

                {editingParagraph?.pdfName && !pdfFile && (
                  <span className="pdf-selected-message">
                    Existing PDF retained unless replaced.
                  </span>
                )}

              </div>

              {/* Buttons */}

              <div className="paragraph-modal-actions">

                <button
                  type="button"
                  className="paragraph-cancel-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="paragraph-save-btn"
                  disabled={
                    saving ||
                    categoriesLoading ||
                    categories.filter(
                      (category) =>
                        category.isActive ||
                        category.name === editingParagraph?.category
                    ).length === 0
                  }
                >
                  {saving
                    ? "Saving..."
                    : editingParagraph
                      ? "Save Changes"
                      : "Create Paragraph"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* VIEW MODAL */}

      {viewingParagraph && (

        <div
          className="paragraph-modal-overlay"
          onClick={() => setViewingParagraph(null)}
        >

          <div
            className="paragraph-modal paragraph-view-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="paragraph-modal-header">

              <div>
                <h2>Paragraph Preview</h2>
                <p>Review paragraph content.</p>
              </div>

              <button onClick={() => setViewingParagraph(null)}>
                <X size={20} />
              </button>

            </div>

            <div className="paragraph-preview">

              <h2>{viewingParagraph.title}</h2>

              <div className="paragraph-preview-meta">

                <span>{viewingParagraph.language}</span>
                <span>{viewingParagraph.category}</span>
                <span>
                  Access: {viewingParagraph.accessType || "Premium"}
                </span>

                <span>
                  {viewingParagraph.wordCount ??
                    getWordCount(viewingParagraph.content)} Words
                </span>

              </div>

              <div className="paragraph-preview-content">
                {viewingParagraph.content}
              </div>

              {viewingParagraph.pdfUrl && (
                <button
                  className="pdf-download-btn"
                  onClick={() => downloadPDF(viewingParagraph)}
                >
                  <Download size={15} />
                  Download PDF
                </button>
              )}

            </div>

            <button
              className="paragraph-save-btn full-width-paragraph-btn"
              onClick={() => {
                const paragraph = viewingParagraph;
                setViewingParagraph(null);
                openEditModal(paragraph);
              }}
            >
              <Pencil size={15} />
              Edit Paragraph
            </button>

          </div>

        </div>

      )}

      {/* DELETE CONFIRMATION */}

      {deletingParagraph && (

        <div
          className="paragraph-modal-overlay"
          onClick={() => setDeletingParagraph(null)}
        >

          <div
            className="delete-paragraph-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="delete-icon">
              <Trash2 size={23} />
            </div>

            <h3>Delete Paragraph?</h3>

            <p>
              Are you sure you want to delete{" "}
              <strong>{deletingParagraph.title}</strong>?
              This action cannot be undone.
            </p>

            <div className="delete-modal-actions">

              <button
                className="paragraph-cancel-btn"
                onClick={() => setDeletingParagraph(null)}
              >
                Cancel
              </button>

              <button
                className="confirm-delete-btn"
                onClick={handleDelete}
              >
                Delete
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Paragraphs;