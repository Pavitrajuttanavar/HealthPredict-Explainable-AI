import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  User,
  Bell,
  ShieldCheck,
  Save,
  Info,
  CheckCircle,
  ArrowLeft,
  AlertCircle
} from "lucide-react";
import "./Settings.css";

// GET CURRENT LOGGED-IN USER
function getCurrentUser() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user || !user.email) return null;

    return {
      ...user,
      role: user.role || "doctor"
    };
  } catch {
    return null;
  }
}

// ACCOUNT-SPECIFIC STORAGE KEYS
function getProfileKey(email) {
  return `healthAIProfile_${(email || "").toLowerCase()}`;
}

function getNotificationKey(email) {
  return `healthAINotifications_${(email || "").toLowerCase()}`;
}

// DEFAULT PROFILE
function getEmptyProfile() {
  return {
    name: "",
    email: "",
    role: "",
    photo: ""
  };
}

// LOAD PROFILE
function getSavedProfile(user) {
  if (!user) return getEmptyProfile();

  try {
    const savedProfile = JSON.parse(
      localStorage.getItem(getProfileKey(user.email)) || "null"
    );

    return {
      name: savedProfile?.name || user.name || "",
      email: user.email || "",
      role: user.role === "patient" ? "Patient" : "Doctor",
      photo: savedProfile?.photo || user.photo || ""
    };
  } catch {
    return {
      name: user.name || "",
      email: user.email || "",
      role: user.role === "patient" ? "Patient" : "Doctor",
      photo: user.photo || ""
    };
  }
}

// LOAD NOTIFICATIONS
function getSavedNotifications(email) {
  try {
    const saved = JSON.parse(
      localStorage.getItem(getNotificationKey(email)) || "null"
    );

    return {
      assessments: saved?.assessments ?? true,
      reports: saved?.reports ?? true,
      updates: saved?.updates ?? false
    };
  } catch {
    return {
      assessments: true,
      reports: true,
      updates: false
    };
  }
}

function Settings() {
  const navigate = useNavigate();

  const currentUser = useMemo(() => getCurrentUser(), []);

  const [profile, setProfile] = useState(() =>
    getSavedProfile(currentUser)
  );

  const [notifications, setNotifications] = useState(() =>
    getSavedNotifications(currentUser?.email)
  );

  const [saveMessage, setSaveMessage] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState("");

  const isPatient = currentUser?.role === "patient";

  const dashboardPath = isPatient
    ? "/patient-dashboard"
    : "/dashboard";

  // AUTHENTICATION CHECK
  useEffect(() => {
    if (!currentUser) {
      navigate("/", { replace: true });
    }
  }, [currentUser, navigate]);

  // PROFILE INPUT CHANGE
  const handleProfileChange = (e) => {
    const { name, value } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value
    }));

    setSaveMessage("");
    setSaveError(false);
  };

  // PROFILE PHOTO UPLOAD
  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setSaveMessage("Please select a valid image file.");
      setSaveError(true);
      e.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setSaveMessage("Please select an image smaller than 2 MB.");
      setSaveError(true);
      e.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setSaveMessage("Unable to read the selected image.");
        setSaveError(true);
        return;
      }

      setProfile((previous) => ({
        ...previous,
        photo: reader.result
      }));

      setSaveMessage("");
      setSaveError(false);
    };

    reader.onerror = () => {
      setSaveMessage("Unable to upload the selected image.");
      setSaveError(true);
    };

    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // SAVE PROFILE
  const handleSave = (e) => {
    e.preventDefault();

    if (!currentUser?.email) {
      setSaveMessage("Please log in again to save your profile.");
      setSaveError(true);
      return;
    }

    if (!profile.name.trim()) {
      setSaveMessage("Please enter your full name.");
      setSaveError(true);
      return;
    }

    try {
      const updatedProfile = {
        name: profile.name.trim(),
        email: currentUser.email,
        role: isPatient ? "Patient" : "Doctor",
        photo: profile.photo || ""
      };

      const updatedUser = {
        ...currentUser,
        name: updatedProfile.name,
        photo: updatedProfile.photo
      };

      // SAVE ACCOUNT-SPECIFIC PROFILE
      localStorage.setItem(
        getProfileKey(currentUser.email),
        JSON.stringify(updatedProfile)
      );

      // UPDATE LOGGED-IN USER
      localStorage.setItem(
        "healthAIUser",
        JSON.stringify(updatedUser)
      );

      // UPDATE REGISTERED ACCOUNT
      const registeredUsers = JSON.parse(
        localStorage.getItem("healthAIUsers") || "[]"
      );

      if (!Array.isArray(registeredUsers)) {
        throw new Error("Invalid registered user data.");
      }

      const updatedUsers = registeredUsers.map((user) =>
        user.email?.toLowerCase() === currentUser.email.toLowerCase()
          ? {
              ...user,
              name: updatedProfile.name,
              photo: updatedProfile.photo
            }
          : user
      );

      localStorage.setItem(
        "healthAIUsers",
        JSON.stringify(updatedUsers)
      );

      setProfile(updatedProfile);
      setSaveMessage("Profile settings saved successfully!");
      setSaveError(false);

    } catch (error) {
      console.error("Unable to save profile:", error);
      setSaveMessage("Unable to save settings. Please try again.");
      setSaveError(true);
    }
  };

  // NOTIFICATION SETTINGS
  const toggleNotification = (key) => {
    if (!currentUser?.email) return;

    const updated = {
      ...notifications,
      [key]: !notifications[key]
    };

    try {
      localStorage.setItem(
        getNotificationKey(currentUser.email),
        JSON.stringify(updated)
      );

      setNotifications(updated);
      setNotificationMessage("Notification preferences saved.");
    } catch (error) {
      console.error("Unable to save notifications:", error);
      setNotificationMessage(
        "Unable to save notification preferences."
      );
    }
  };

  if (!currentUser) return null;

  return (
    <div className="settings-page">

      {/* BACK BUTTON */}
      <button
        type="button"
        className="settings-back-button"
        onClick={() => navigate(dashboardPath)}
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      {/* HEADER */}
      <header className="settings-header">
        <div>
          <span className="settings-tag">
            ACCOUNT MANAGEMENT
          </span>

          <h1>Settings</h1>

          <p>
            Manage your profile and application preferences.
          </p>
        </div>

        <div className="settings-header-icon">
          <ShieldCheck size={30} />
        </div>
      </header>

      {/* NOTICE */}
      <div className="settings-notice">
        <Info size={19} />

        <p>
          Settings are saved locally in this browser for the
          academic project prototype.
        </p>
      </div>

      {/* PROFILE INFORMATION */}
      <section className="settings-card">

        <div className="settings-section-heading">
          <User size={21} />

          <div>
            <h2>Profile Information</h2>
            <p>Manage your account details</p>
          </div>
        </div>

        {/* PROFILE PHOTO */}
        <div className="profile-photo-section">

          <div className="profile-photo-preview">
            {profile.photo ? (
              <img
                src={profile.photo}
                alt="Profile preview"
              />
            ) : (
              <User size={38} />
            )}
          </div>

          <div className="profile-photo-controls">
            <strong>Profile Photo</strong>

            <p>
              Upload or change your profile picture.
            </p>

            <label className="photo-upload-button">
              Choose Photo

              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
              />
            </label>

            <small>
              JPG, PNG or other image formats. Maximum 2 MB.
            </small>
          </div>

        </div>

        <form onSubmit={handleSave}>

          <div className="settings-form">

            <label>
              Full Name

              <input
                name="name"
                value={profile.name}
                onChange={handleProfileChange}
                placeholder="Enter your full name"
                required
                maxLength={80}
              />
            </label>

            <label>
              Email Address

              <input
                name="email"
                type="email"
                value={profile.email}
                readOnly
              />
            </label>

            <label>
              Account Type

              <input
                name="role"
                value={profile.role}
                readOnly
              />
            </label>

          </div>

          <button
            type="submit"
            className="settings-save-button"
          >
            <Save size={17} />
            Save Changes
          </button>

        </form>

        {saveMessage && (
          <div
            className="settings-save-message"
            role="status"
            aria-live="polite"
          >
            {saveError ? (
              <AlertCircle size={17} />
            ) : (
              <CheckCircle size={17} />
            )}

            {saveMessage}
          </div>
        )}

      </section>

      {/* NOTIFICATION PREFERENCES */}
      <section className="settings-card">

        <div className="settings-section-heading">
          <Bell size={21} />

          <div>
            <h2>Notification Preferences</h2>
            <p>
              Choose which notifications you want to receive
            </p>
          </div>
        </div>

        <div className="notification-options">

          <div className="notification-option">
            <div>
              <strong>Assessment Updates</strong>
              <p>
                Notifications about assessment records
              </p>
            </div>

            <input
              type="checkbox"
              checked={notifications.assessments}
              onChange={() => toggleNotification("assessments")}
              aria-label="Assessment updates"
            />
          </div>

          <div className="notification-option">
            <div>
              <strong>Report Updates</strong>
              <p>
                Notifications when reports are available
              </p>
            </div>

            <input
              type="checkbox"
              checked={notifications.reports}
              onChange={() => toggleNotification("reports")}
              aria-label="Report updates"
            />
          </div>

          <div className="notification-option">
            <div>
              <strong>Platform Updates</strong>
              <p>
                General application announcements
              </p>
            </div>

            <input
              type="checkbox"
              checked={notifications.updates}
              onChange={() => toggleNotification("updates")}
              aria-label="Platform updates"
            />
          </div>

        </div>

        {notificationMessage && (
          <div
            className="settings-save-message"
            role="status"
            aria-live="polite"
          >
            <Info size={17} />
            {notificationMessage}
          </div>
        )}

      </section>

      {/* SECURITY */}
      <section className="settings-card security-card">

        <div className="settings-section-heading">
          <ShieldCheck size={21} />

          <div>
            <h2>Security & Privacy</h2>
            <p>Information about your prototype account</p>
          </div>
        </div>

        <p className="security-description">
          This academic prototype does not yet include
          production-grade authentication, encrypted medical
          records, or account security management.
        </p>

      </section>

      {/* FOOTER */}
      <footer className="settings-footer">
        © 2026 HealthAI. Academic Project Prototype.
      </footer>

    </div>
  );
}

export default Settings;