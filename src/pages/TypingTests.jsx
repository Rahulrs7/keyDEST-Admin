import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Plus,
  Search,
  Download,
  Keyboard,
  CheckCircle,
  FileText,
  Pencil,
  Eye,
  X,
  MoreHorizontal,
  Clock,
  Layers,
} from "lucide-react";

import "../styles/typing-tests.css";

const API_URL = import.meta.env.PROD
  ? ""
  : import.meta.env.VITE_API_URL || "http://localhost:5000";

const defaultSettings = {
  evaluation: {
    maximumErrorPercentageUR: 5,
    maximumErrorPercentageOther: 10,
    minimumNetWpm: 0,
    fullErrorPenalty: 5,
    halfErrorPenalty: 2.5,
    maximumErrors: 0,
  },
  behaviour: {
    hideParagraph: false,
    disableBackspace: false,
    disableScrolling: false,
    requireFullscreen: false,
    allowCopyPaste: false,
  },
  passingCriteria: {
    requireMaximumErrorPercentage: true,
    requireMinimumNetWpm: false,
    requireMaximumErrors: false,
    requireAllConditions: true,
  },
};

const emptyForm = {
  title: "",
  category: "",
  duration: 10,
  difficulty: "Medium",
  passages: 1,
  status: "Draft",
  settings: defaultSettings,
};

const initialStats = {
  totalTests: 0,
  publishedTests: 0,
  draftTests: 0,
};

function formatDate(date) {
  if (!date) return "Recently";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeTest(test) {
  return {
    ...test,
    passages:
      test.passageCount ??
      test.paragraphs?.length ??
      test.passages ??
      0,
  };
}

function TypingTests() {
  const [tests, setTests] = useState([]);
  const [stats, setStats] = useState(initialStats);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [viewingTest, setViewingTest] = useState(null);

  const [formData, setFormData] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const activeCategories = useMemo(
    () => categories.filter((category) => category.isActive),
    [categories]
  );

  const availableFormCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.isActive ||
          category.name === editingTest?.category
      ),
    [categories, editingTest]
  );

  // --------------------------------------------------
  // FETCH TYPING TESTS
  // --------------------------------------------------

  const fetchTests = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        search,
        category: categoryFilter,
        difficulty: difficultyFilter,
        status: statusFilter,
      });

      const response = await fetch(
        `${API_URL}/api/admin/typing-tests?${params}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch typing tests."
        );
      }

      setTests(
        (data.tests || []).map(normalizeTest)
      );

    } catch (err) {
      console.error("Fetch typing tests error:", err);
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }, [
    search,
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
        `${API_URL}/api/admin/typing-tests/stats`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch test statistics."
        );
      }

      setStats({
        totalTests: data.stats?.totalTests ?? 0,
        publishedTests: data.stats?.publishedTests ?? 0,
        draftTests: data.stats?.draftTests ?? 0,
      });

    } catch (err) {
      console.error("Typing test statistics error:", err);
    }
  }, []);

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

  // --------------------------------------------------
  // INITIAL FETCH
  // --------------------------------------------------

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTests();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchTests]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStats();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCategories();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchCategories]);

  // --------------------------------------------------
  // REFRESH DATA
  // --------------------------------------------------

  const refreshData = async () => {
    await Promise.all([
      fetchTests(),
      fetchStats(),
    ]);
  };

  // --------------------------------------------------
  // CREATE MODAL
  // --------------------------------------------------

  const openCreateModal = () => {
    setEditingTest(null);

    setFormData({
      ...emptyForm,
      category: activeCategories[0]?.name || "",
    });

    setError("");
    setModalOpen(true);
  };

  // --------------------------------------------------
  // EDIT MODAL
  // --------------------------------------------------

  const openEditModal = (test) => {
    setEditingTest(test);

    setFormData({
      title: test.title,
      category: test.category,
      duration: test.duration,
      difficulty: test.difficulty,
      passages: test.passages,
      status: test.status,
      settings: {
        evaluation: {
          ...defaultSettings.evaluation,
          ...(test.settings?.evaluation || {}),
        },
        behaviour: {
          ...defaultSettings.behaviour,
          ...(test.settings?.behaviour || {}),
        },
        passingCriteria: {
          ...defaultSettings.passingCriteria,
          ...(test.settings?.passingCriteria || {}),
        },
      },
    });

    setError("");
    setModalOpen(true);
  };

  const handleSettingChange = (section, name, value) => {
    setFormData((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        [section]: {
          ...prev.settings[section],
          [name]: value,
        },
      },
    }));
  };

  // --------------------------------------------------
  // FORM INPUT
  // --------------------------------------------------

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "duration" || name === "passages"
          ? Number(value)
          : value,
    }));
  };

  // --------------------------------------------------
  // CREATE / UPDATE TEST
  // --------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.category) {
      alert("Please select an exam category.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: formData.title.trim(),
        category: formData.category,
        duration: formData.duration,
        difficulty: formData.difficulty,
        passages: formData.passages,
        status: formData.status,
        settings: formData.settings,
      };

      const isEditing = Boolean(editingTest);

      const url = isEditing
        ? `${API_URL}/api/admin/typing-tests/${editingTest._id}`
        : `${API_URL}/api/admin/typing-tests`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save typing test."
        );
      }

      alert(
        data.message ||
          (isEditing
            ? "Typing test updated successfully."
            : "Typing test created successfully.")
      );

      setModalOpen(false);
      setEditingTest(null);
      setFormData({
        ...emptyForm,
        category: activeCategories[0]?.name || "",
      });

      await refreshData();

    } catch (err) {
      console.error("Save typing test error:", err);
      alert(err.message);

    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // PUBLISH / UNPUBLISH
  // --------------------------------------------------

  const toggleStatus = async (test) => {
    const newStatus =
      test.status === "Published"
        ? "Draft"
        : "Published";

    try {
      const response = await fetch(
        `${API_URL}/api/admin/typing-tests/${test._id}/status`,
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
          data.message || "Unable to update test status."
        );
      }

      await refreshData();

    } catch (err) {
      console.error("Update test status error:", err);
      alert(err.message);
    }
  };

  // --------------------------------------------------
  // DELETE TEST
  // --------------------------------------------------

  const handleDelete = async (test) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${test.title}"?`
    );

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${API_URL}/api/admin/typing-tests/${test._id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete typing test."
        );
      }

      alert(data.message || "Typing test deleted successfully.");

      if (viewingTest?._id === test._id) {
        setViewingTest(null);
      }

      await refreshData();

    } catch (err) {
      console.error("Delete test error:", err);
      alert(err.message);
    }
  };

  // --------------------------------------------------
  // SEARCH AND FILTER
  // --------------------------------------------------

  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      const matchesSearch = test.title
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCategory =
        categoryFilter === "All" ||
        test.category === categoryFilter;

      const matchesDifficulty =
        difficultyFilter === "All" ||
        test.difficulty === difficultyFilter;

      const matchesStatus =
        statusFilter === "All" ||
        test.status === statusFilter;

      return (
        matchesSearch &&
        matchesCategory &&
        matchesDifficulty &&
        matchesStatus
      );
    });
  }, [
    tests,
    search,
    categoryFilter,
    difficultyFilter,
    statusFilter,
  ]);

  // --------------------------------------------------
  // CSV EXPORT
  // --------------------------------------------------

  const exportTests = () => {
    const headers = [
      "ID",
      "Title",
      "Category",
      "Duration",
      "Difficulty",
      "Passages",
      "Status",
    ];

    const rows = filteredTests.map((test) => [
      test._id,
      test.title,
      test.category,
      test.duration,
      test.difficulty,
      test.passages,
      test.status,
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
    link.download = "KeyDEST-typing-tests.csv";

    link.click();

    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

  return (
    <div className="typing-tests-page">

      {/* Heading */}

      <div className="tests-heading">

        <div>
          <h1>Typing Test Management</h1>

          <p>
            Create, manage and monitor typing tests on KeyDEST.
          </p>
        </div>

        <button
          className="create-test-btn"
          onClick={openCreateModal}
          disabled={categoriesLoading || activeCategories.length === 0}
          title={
            activeCategories.length === 0
              ? "Add an active exam category first"
              : "Create a new typing test"
          }
        >
          <Plus size={18} />
          Create New Test
        </button>

      </div>

      {/* Statistics */}

      <div className="tests-stats-grid">

        <div className="test-stat-card">

          <div>
            <span>Total Tests</span>
            <h2>{stats.totalTests}</h2>
            <small>All available tests</small>
          </div>

          <div className="test-stat-icon blue">
            <Keyboard size={23} />
          </div>

        </div>

        <div className="test-stat-card">

          <div>
            <span>Published Tests</span>
            <h2>{stats.publishedTests}</h2>
            <small>Visible to candidates</small>
          </div>

          <div className="test-stat-icon green">
            <CheckCircle size={23} />
          </div>

        </div>

        <div className="test-stat-card">

          <div>
            <span>Draft Tests</span>
            <h2>{stats.draftTests}</h2>
            <small>Not publicly available</small>
          </div>

          <div className="test-stat-icon orange">
            <FileText size={23} />
          </div>

        </div>

      </div>

      {/* Test Management Table */}

      <div className="tests-table-card">

        <div className="tests-toolbar">

          <div>
            <h3>All Typing Tests</h3>

            <p>
              Manage your competitive typing tests.
            </p>
          </div>

          <button
            className="export-tests-btn"
            onClick={exportTests}
            disabled={filteredTests.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>

        </div>

        {/* Filters */}

        <div className="tests-filters">

          <div className="tests-search">

            <Search size={17} />

            <input
              type="text"
              placeholder="Search typing tests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>

            {categories.map((category) => (
              <option
                key={category._id}
                value={category.name}
              >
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
          <div className="no-tests">
            {error}
            <button onClick={refreshData}>Retry</button>
          </div>
        )}

        {/* Table */}

        <div className="tests-table-wrapper">

          <table className="tests-table">

            <thead>

              <tr>
                <th>TEST NAME</th>
                <th>CATEGORY</th>
                <th>DURATION</th>
                <th>DIFFICULTY</th>
                <th>PASSAGES</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>

            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="7" className="no-tests">
                    Loading typing tests...
                  </td>
                </tr>

              ) : (

                filteredTests.map((test) => (

                  <tr key={test._id}>

                    <td>

                      <div className="test-name-cell">

                        <div className="test-name-icon">
                          <Keyboard size={18} />
                        </div>

                        <div>
                          <strong>{test.title}</strong>
                          <span>
                            Created {formatDate(test.createdAt)}
                          </span>
                        </div>

                      </div>

                    </td>

                    <td>
                      <span className="test-category">
                        {test.category}
                      </span>
                    </td>

                    <td>
                      <div className="test-duration">
                        <Clock size={14} />
                        {test.duration} min
                      </div>
                    </td>

                    <td>
                      <span
                        className={`difficulty-badge ${test.difficulty.toLowerCase()}`}
                      >
                        {test.difficulty}
                      </span>
                    </td>

                    <td>
                      <div className="passage-count">
                        <Layers size={14} />
                        {test.passages}
                      </div>
                    </td>

                    <td>
                      <button
                        className={`test-status ${
                          test.status === "Published"
                            ? "published"
                            : "draft"
                        }`}
                        onClick={() => toggleStatus(test)}
                        title="Click to change status"
                      >
                        <span></span>
                        {test.status}
                      </button>
                    </td>

                    <td>

                      <div className="test-actions">

                        <button
                          title="View Test"
                          onClick={() => setViewingTest(test)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit Test"
                          onClick={() => openEditModal(test)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Delete Test"
                          onClick={() => handleDelete(test)}
                        >
                          <MoreHorizontal size={17} />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

              {!loading &&
                filteredTests.length === 0 &&
                !error && (

                  <tr>
                    <td colSpan="7" className="no-tests">
                      No typing tests found.
                    </td>
                  </tr>

                )}

            </tbody>

          </table>

        </div>

        <div className="tests-table-footer">
          Showing {filteredTests.length} of {tests.length} tests
        </div>

      </div>

      {/* Create / Edit Modal */}

      {modalOpen && (

        <div
          className="test-modal-overlay"
          onClick={() => !saving && setModalOpen(false)}
        >

          <div
            className="test-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="test-modal-header">

              <div>
                <h2>
                  {editingTest
                    ? "Edit Typing Test"
                    : "Create New Test"}
                </h2>

                <p>
                  Configure your typing test details.
                </p>
              </div>

              <button
                onClick={() => !saving && setModalOpen(false)}
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="test-form-group">

                <label>Test Name</label>

                <input
                  type="text"
                  name="title"
                  placeholder="Enter test name"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  maxLength={100}
                />

              </div>

              <div className="test-form-row">

                <div className="test-form-group">

                  <label>Category</label>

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

                    {availableFormCategories.map((category) => (
                      <option
                        key={category._id}
                        value={category.name}
                      >
                        {category.name}
                        {!category.isActive ? " (Inactive)" : ""}
                      </option>
                    ))}
                  </select>

                  {!categoriesLoading &&
                    activeCategories.length === 0 &&
                    !editingTest && (
                      <small>
                        No active categories available. Add or activate
                        a category from Exam Categories first.
                      </small>
                    )}

                </div>

                <div className="test-form-group">

                  <label>Duration (Minutes)</label>

                  <input
                    type="number"
                    name="duration"
                    min="1"
                    max="60"
                    value={formData.duration}
                    onChange={handleChange}
                    required
                  />

                </div>

              </div>

              <div className="test-form-row">

                <div className="test-form-group">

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

                <div className="test-form-group">

                  <label>Number of Passages</label>

                  <input
                    type="number"
                    name="passages"
                    min="1"
                    max="1000"
                    value={formData.passages}
                    onChange={handleChange}
                    required
                  />

                </div>

              </div>

              <div className="test-form-group">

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

              <div className="test-modal-actions">

                <button
                  type="button"
                  className="cancel-test-btn"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-test-btn"
                  disabled={
                    saving ||
                    categoriesLoading ||
                    availableFormCategories.length === 0
                  }
                >
                  {saving
                    ? "Saving..."
                    : editingTest
                      ? "Save Changes"
                      : "Create Test"}
                </button>

              </div>


              <div className="typing-settings-section">
                <div className="typing-settings-heading">
                  <h3>Evaluation Settings</h3>
                  <p>Configure how each typing test is evaluated.</p>
                </div>

                <div className="test-form-row">
                  <div className="test-form-group">
                    <label>Maximum Error Percentage – UR (%)</label>
                    <input type="number" min="0" max="100" step="0.1"
                      value={formData.settings.evaluation.maximumErrorPercentageUR}
                      onChange={(e) => handleSettingChange("evaluation", "maximumErrorPercentageUR", Number(e.target.value))} />
                  </div>
                  <div className="test-form-group">
                    <label>Maximum Error Percentage – Other Categories (%)</label>
                    <input type="number" min="0" max="100" step="0.1"
                      value={formData.settings.evaluation.maximumErrorPercentageOther}
                      onChange={(e) => handleSettingChange("evaluation", "maximumErrorPercentageOther", Number(e.target.value))} />
                  </div>
                  <div className="test-form-group">
                    <label>Minimum Net WPM</label>
                    <input type="number" min="0" step="0.1"
                      value={formData.settings.evaluation.minimumNetWpm}
                      onChange={(e) => handleSettingChange("evaluation", "minimumNetWpm", Number(e.target.value))} />
                  </div>
                </div>

                <div className="test-form-row">
                  <div className="test-form-group">
                    <label>Full Error Penalty</label>
                    <input type="number" min="0" step="0.1"
                      value={formData.settings.evaluation.fullErrorPenalty}
                      onChange={(e) => handleSettingChange("evaluation", "fullErrorPenalty", Number(e.target.value))} />
                  </div>
                  <div className="test-form-group">
                    <label>Half Error Penalty</label>
                    <input type="number" min="0" step="0.1"
                      value={formData.settings.evaluation.halfErrorPenalty}
                      onChange={(e) => handleSettingChange("evaluation", "halfErrorPenalty", Number(e.target.value))} />
                  </div>
                </div>

                <div className="test-form-group">
                  <label>Maximum Allowed Errors</label>
                  <input type="number" min="0"
                    value={formData.settings.evaluation.maximumErrors}
                    onChange={(e) => handleSettingChange("evaluation", "maximumErrors", Number(e.target.value))} />
                  <small>Used only when the maximum-error passing condition is enabled.</small>
                </div>
              </div>

              <div className="typing-settings-section">
                <div className="typing-settings-heading">
                  <h3>Test Behaviour</h3>
                  <p>Control the tools and restrictions available during the test.</p>
                </div>

                {[
                  ["hideParagraph", "Hide original paragraph", "Candidate types without seeing the source paragraph."],
                  ["disableBackspace", "Disable Backspace", "Prevent candidates from deleting typed characters."],
                  ["disableScrolling", "Disable scrolling", "Lock page scrolling during the test."],
                  ["requireFullscreen", "Require fullscreen", "Require the candidate to enter fullscreen mode."],
                  ["allowCopyPaste", "Allow copy and paste", "Permit copying and pasting during the test."],
                ].map(([key, label, help]) => (
                  <label className="typing-setting-toggle" key={key}>
                    <span><strong>{label}</strong><small>{help}</small></span>
                    <input type="checkbox"
                      checked={formData.settings.behaviour[key]}
                      onChange={(e) => handleSettingChange("behaviour", key, e.target.checked)} />
                  </label>
                ))}
              </div>

              <div className="typing-settings-section">
                <div className="typing-settings-heading">
                  <h3>Passing Criteria</h3>
                  <p>Choose which conditions determine whether a candidate passes.</p>
                </div>

                {[
                  ["requireMaximumErrorPercentage", "Require maximum error percentage"],
                  ["requireMinimumNetWpm", "Require minimum Net WPM"],
                  ["requireMaximumErrors", "Require maximum allowed errors"],
                  ["requireAllConditions", "Candidate must meet all enabled conditions"],
                ].map(([key, label]) => (
                  <label className="typing-setting-toggle" key={key}>
                    <span><strong>{label}</strong></span>
                    <input type="checkbox"
                      checked={formData.settings.passingCriteria[key]}
                      onChange={(e) => handleSettingChange("passingCriteria", key, e.target.checked)} />
                  </label>
                ))}
              </div>
            </form>

          </div>

        </div>

      )}

      {/* View Test Modal */}

      {viewingTest && (

        <div
          className="test-modal-overlay"
          onClick={() => setViewingTest(null)}
        >

          <div
            className="test-modal view-test-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="test-modal-header">

              <div>
                <h2>Test Details</h2>
                <p>Typing test configuration</p>
              </div>

              <button onClick={() => setViewingTest(null)}>
                <X size={20} />
              </button>

            </div>

            <div className="view-test-content">

              <div className="view-test-icon">
                <Keyboard size={27} />
              </div>

              <h3>{viewingTest.title}</h3>

              <span className="test-category">
                {viewingTest.category}
              </span>

              <div className="view-test-grid">

                <div>
                  <span>Duration</span>
                  <strong>
                    {viewingTest.duration} Minutes
                  </strong>
                </div>

                <div>
                  <span>Difficulty</span>
                  <strong>{viewingTest.difficulty}</strong>
                </div>

                <div>
                  <span>Passages</span>
                  <strong>{viewingTest.passages}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>{viewingTest.status}</strong>
                </div>

              </div>

            </div>

            <button
              className="save-test-btn full-width-btn"
              onClick={() => {
                const test = viewingTest;
                setViewingTest(null);
                openEditModal(test);
              }}
            >
              <Pencil size={15} />
              Edit Test
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default TypingTests;