import { useState } from "react";

import {
  Settings as SettingsIcon,
  Globe,
  Shield,
  Bell,
  Save,
  RotateCcw,
} from "lucide-react";

import "../styles/settings.css";

// Default Settings
const defaultSettings = {
  websiteName: "KeyDEST",
  supportEmail: "support@KeyDEST.com",
  description: "Competitive typing practice platform",

  maintenanceMode: false,
  allowRegistration: true,

  newUserNotification: true,
  platformNotification: true,
};

// Reusable Toggle Component
function Toggle({ name, label, description, checked, onChange }) {
  return (
    <div className="setting-toggle-row">
      <div className="setting-toggle-info">
        <h4>{label}</h4>
        <p>{description}</p>
      </div>

      <label className="toggle-switch">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={onChange}
        />

        <span className="toggle-slider"></span>
      </label>
    </div>
  );
}

// Settings Page
function Settings() {

  // Load saved settings
  const [settings, setSettings] = useState(() => {
    const storedSettings = localStorage.getItem(
      "typearena_admin_settings"
    );

    if (storedSettings) {
      try {
        return {
          ...defaultSettings,
          ...JSON.parse(storedSettings),
        };
      } catch {
        localStorage.removeItem("typearena_admin_settings");
      }
    }

    return defaultSettings;
  });

  const [saved, setSaved] = useState(false);

  // Handle Changes
  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setSettings((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));

    setSaved(false);
  };

  // Save Settings
  const handleSave = () => {
    localStorage.setItem(
      "typearena_admin_settings",
      JSON.stringify(settings)
    );

    setSaved(true);
  };

  // Reset Settings
  const handleReset = () => {
    setSettings({ ...defaultSettings });

    localStorage.setItem(
      "typearena_admin_settings",
      JSON.stringify(defaultSettings)
    );

    setSaved(true);
  };

  return (
    <div className="settings-page">

      {/* Heading */}
      <div className="settings-heading">
        <div>
          <h1>Settings</h1>
          <p>Manage your KeyDEST platform configuration.</p>
        </div>

        <div className="settings-heading-icon">
          <SettingsIcon size={25} />
        </div>
      </div>

      {/* GENERAL SETTINGS */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-icon">
            <Globe size={20} />
          </div>

          <div>
            <h2>General Settings</h2>
            <p>Basic information about your website.</p>
          </div>
        </div>

        <div className="settings-form-grid">

          <div className="setting-field">
            <label>Website Name</label>

            <input
              type="text"
              name="websiteName"
              value={settings.websiteName}
              onChange={handleChange}
            />
          </div>

          <div className="setting-field">
            <label>Support Email</label>

            <input
              type="email"
              name="supportEmail"
              value={settings.supportEmail}
              onChange={handleChange}
            />
          </div>

          <div className="setting-field full-width">
            <label>Website Description</label>

            <textarea
              name="description"
              value={settings.description}
              onChange={handleChange}
              rows="3"
            />
          </div>

        </div>
      </section>

      {/* PLATFORM SETTINGS */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-icon">
            <Shield size={20} />
          </div>

          <div>
            <h2>Platform Settings</h2>
            <p>Control the availability of your website.</p>
          </div>
        </div>

        <Toggle
          name="maintenanceMode"
          label="Maintenance Mode"
          description="Temporarily make the public website unavailable to normal visitors."
          checked={settings.maintenanceMode}
          onChange={handleChange}
        />

        <Toggle
          name="allowRegistration"
          label="Allow New Registrations"
          description="Allow new users to create accounts on KeyDEST."
          checked={settings.allowRegistration}
          onChange={handleChange}
        />

      </section>

      {/* NOTIFICATION SETTINGS */}
      <section className="settings-card">

        <div className="settings-card-heading">
          <div className="settings-icon">
            <Bell size={20} />
          </div>

          <div>
            <h2>Notifications</h2>
            <p>Manage your platform notification preferences.</p>
          </div>
        </div>

        <Toggle
          name="newUserNotification"
          label="New User Registration"
          description="Receive notifications when someone registers."
          checked={settings.newUserNotification}
          onChange={handleChange}
        />

        <Toggle
          name="platformNotification"
          label="Platform Updates"
          description="Receive notifications about important platform events."
          checked={settings.platformNotification}
          onChange={handleChange}
        />

      </section>

      {/* ACTION BUTTONS */}
      <div className="settings-actions">

        <button
          className="reset-settings-btn"
          onClick={handleReset}
        >
          <RotateCcw size={17} />
          Reset Defaults
        </button>

        <button
          className="save-settings-btn"
          onClick={handleSave}
        >
          <Save size={17} />
          Save Settings
        </button>

      </div>

      {/* SUCCESS MESSAGE */}
      {saved && (
        <div className="settings-success">
          Settings saved successfully!
        </div>
      )}

    </div>
  );
}

export default Settings;