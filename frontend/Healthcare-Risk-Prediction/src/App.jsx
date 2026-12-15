
import { useState, useMemo, useEffect } from "react";

import Assessment from "./pages/Assessment";
import Result from "./pages/Result";
import History from "./pages/History";
import ExplainableAI from "./pages/ExplainableAI";
import Reports from "./pages/Reports";
import SettingsPage from "./pages/Settings";
import Login from "./pages/Login";
import PatientDashboard from "./pages/PatientDashboard";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useNavigate,
  useLocation
} from "react-router-dom";

import {
  LayoutDashboard,
  Users,
  ClipboardList,
  BrainCircuit,
  Activity,
  Settings,
  Bell,
  Search,
  ArrowUpRight,
  HeartPulse,
  Plus,
  CalendarDays,
  LogOut,
  Menu,
  X,
  Download
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

import "./App.css";

// GET PERMANENT PATIENT ID
function getPatientDisplayId(item) {
  return item?.patientId || "Not assigned";
}
// READ ASSESSMENT HISTORY
function getAssessmentHistory() {
  try {
    const savedData = localStorage.getItem("assessmentHistory");
    const parsedData = savedData ? JSON.parse(savedData) : [];

    return Array.isArray(parsedData) ? parsedData : [];
  } catch (error) {
    console.error("Error reading assessment history:", error);
    return [];
  }
}

// READ LOGGED-IN USER
function getCurrentUser() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user) {
      return null;
    }

    const userRole = user.role || "doctor";

    // Patient registration allows email to be optional.
    // Patient accounts have a unique accountId, so do not reject
    // a valid patient session only because its email is blank.
    if (userRole === "patient") {
      if (!user.accountId && !user.email) {
        return null;
      }
    } else if (!user.email) {
      // Keep the existing doctor sign-in validation unchanged.
      return null;
    }

    return {
      ...user,
      role: userRole
    };
  } catch {
    return null;
  }
}

// GET INITIALS
function getInitials(name) {
  if (!name) return "DR";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

// GET ASSESSMENT DATE
function getAssessmentDate(item) {
  if (item.dateISO) {
    const date = new Date(item.dateISO);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  if (item.date) {
    const parts = item.date.split("/");

    if (parts.length === 3) {
      const [day, month, year] = parts;

      const date = new Date(
        Number(year),
        Number(month) - 1,
        Number(day)
      );

      if (!Number.isNaN(date.getTime())) {
        return date;
      }
    }

    const date = new Date(item.date);

    if (!Number.isNaN(date.getTime())) {
      return date;
    }
  }

  if (item.id && !Number.isNaN(Number(item.id))) {
    return new Date(Number(item.id));
  }

  return null;
}

// FORMAT CSV VALUES
function formatCSVValue(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

// GET LIVE GREETING
function getGreeting(date) {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) {
    return {
      greeting: "Good Morning",
      emoji: "☀️"
    };
  }

  if (hour >= 12 && hour < 17) {
    return {
      greeting: "Good Afternoon",
      emoji: "🌤️"
    };
  }

  if (hour >= 17 && hour < 21) {
    return {
      greeting: "Good Evening",
      emoji: "🌆"
    };
  }

  return {
    greeting: "Good Night",
    emoji: "🌙"
  };
}

// PROTECT ROUTES BY USER ROLE
function ProtectedRoute({ children, allowedRole }) {
  const user = getCurrentUser();

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    return (
      <Navigate
        to={
          user.role === "patient"
            ? "/patient-dashboard"
            : "/dashboard"
        }
        replace
      />
    );
  }

  return children;
}

// PREVENT LOGGED-IN USERS FROM RETURNING TO LOGIN
function PublicRoute() {
  const user = getCurrentUser();

  if (user) {
    return (
      <Navigate
        to={
          user.role === "patient"
            ? "/patient-dashboard"
            : "/dashboard"
        }
        replace
      />
    );
  }

  return <Login />;
}

// DOCTOR DASHBOARD
function Dashboard() {
  const currentUser = getCurrentUser();

  if (!currentUser || currentUser.role !== "doctor") {
    return <Navigate to="/" replace />;
  }

  const navigate = useNavigate();
  const location = useLocation();

  const [searchTerm, setSearchTerm] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [dateRange, setDateRange] = useState("30");
  const [riskFilter, setRiskFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // LIVE DATE AND TIME
  const [currentDateTime, setCurrentDateTime] = useState(
    () => new Date()
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const greetingData = getGreeting(currentDateTime);

  const formattedDate = currentDateTime.toLocaleDateString(
    "en-IN",
    {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );

  const formattedTime = currentDateTime.toLocaleTimeString(
    "en-IN",
    {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    }
  );

  const assessmentHistory = getAssessmentHistory();

  const userName = currentUser.name || "Healthcare Professional";
  const userInitials = getInitials(userName);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("healthAIUser");
    sessionStorage.removeItem("patientAssessment");
    sessionStorage.removeItem("assessmentSuccess");

    navigate("/", { replace: true });
  };

  // DATE FILTER
  const dateFilteredHistory = useMemo(() => {
    const now = new Date();

    return assessmentHistory.filter((item) => {
      if (dateRange === "all") {
        return true;
      }

      const assessmentDate = getAssessmentDate(item);

      if (!assessmentDate) {
        return false;
      }

      const days = Number(dateRange);
      const startDate = new Date(now);

      startDate.setDate(now.getDate() - days);
      startDate.setHours(0, 0, 0, 0);

      return assessmentDate >= startDate && assessmentDate <= now;
    });
  }, [assessmentHistory, dateRange]);

  // RISK FILTER
  const filteredHistory = useMemo(() => {
    return dateFilteredHistory.filter((item) => {
      if (riskFilter === "all") {
        return true;
      }

      const risk = (item.riskLevel || "pending").toLowerCase();

      if (riskFilter === "pending") {
        return (
          risk.includes("pending") ||
          risk.includes("unknown")
        );
      }

      return risk.includes(riskFilter);
    });
  }, [dateFilteredHistory, riskFilter]);

  // SEARCH BY PATIENT NAME OR PERMANENT PATIENT ID
const searchedHistory = useMemo(() => {
  const term = searchTerm.trim().toLowerCase();

  return filteredHistory.filter((patient) => {
    const name = (patient.patientName || "").toLowerCase();
    const patientId = (patient.patientId || "").toLowerCase();

    return (
      name.includes(term) ||
      patientId.includes(term)
    );
  });
}, [filteredHistory, searchTerm]);

  // SORT RECORDS
  const sortedHistory = useMemo(() => {
    const records = [...searchedHistory];

    records.sort((a, b) => {
      if (sortBy === "name") {
        return (a.patientName || "").localeCompare(
          b.patientName || ""
        );
      }

      if (sortBy === "age") {
        return Number(a.age || 0) - Number(b.age || 0);
      }

      if (sortBy === "oldest") {
        return (
          (getAssessmentDate(a)?.getTime() || 0) -
          (getAssessmentDate(b)?.getTime() || 0)
        );
      }

      return (
        (getAssessmentDate(b)?.getTime() || 0) -
        (getAssessmentDate(a)?.getTime() || 0)
      );
    });

    return records;
  }, [searchedHistory, sortBy]);

  const recentPatients = sortedHistory.slice(0, 4);

  // DASHBOARD STATISTICS
  const totalAssessments = filteredHistory.length;

  const lowRiskPatients = filteredHistory.filter(
    (item) =>
      (item.riskLevel || "").toLowerCase().includes("low")
  ).length;

  const moderateRiskCount = filteredHistory.filter(
    (item) =>
      (item.riskLevel || "").toLowerCase().includes("moderate")
  ).length;

  const highRiskPatients = filteredHistory.filter(
    (item) =>
      (item.riskLevel || "").toLowerCase().includes("high")
  ).length;

  const pendingAssessments = filteredHistory.filter((item) => {
    const risk = (item.riskLevel || "").toLowerCase();

    return (
      !risk ||
      risk.includes("pending") ||
      risk.includes("unknown")
    );
  }).length;

    // COUNT UNIQUE PATIENTS USING PERMANENT PATIENT IDs
  // Count all saved records, independent of dashboard filters.
  const allAssessmentHistory = getAssessmentHistory();

  const uniquePatientIds = new Set();

  allAssessmentHistory.forEach((item, index) => {
    if (item.patientId) {
      uniquePatientIds.add(item.patientId);
    } else if (item.patientEmail) {
      uniquePatientIds.add(
        `legacy-email-${String(item.patientEmail).trim().toLowerCase()}`
      );
    } else {
      uniquePatientIds.add(
        `legacy-record-${item.id || index}`
      );
    }
  });

  const totalPatients = uniquePatientIds.size;

  // DYNAMIC RISK DISTRIBUTION
  const dynamicRiskData = [
    {
      name: "Low Risk",
      value: totalAssessments
        ? Math.round(
            (lowRiskPatients / totalAssessments) * 100
          )
        : 0,
      color: "#d982a5"
    },
    {
      name: "Moderate Risk",
      value: totalAssessments
        ? Math.round(
            (moderateRiskCount / totalAssessments) * 100
          )
        : 0,
      color: "#b69add"
    },
    {
      name: "High Risk",
      value: totalAssessments
        ? Math.round(
            (highRiskPatients / totalAssessments) * 100
          )
        : 0,
      color: "#e8a17d"
    }
  ];

  // DYNAMIC WEEKLY CHART
  const weeklyRiskData = useMemo(() => {
    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();

      date.setDate(date.getDate() - i);

      const dayRecords = filteredHistory.filter((item) => {
        const itemDate = getAssessmentDate(item);

        return (
          itemDate &&
          itemDate.toDateString() === date.toDateString()
        );
      });

      days.push({
        day: date.toLocaleDateString("en-US", {
          weekday: "short"
        }),

        low: dayRecords.filter((item) =>
          (item.riskLevel || "").toLowerCase().includes("low")
        ).length,

        medium: dayRecords.filter((item) =>
          (item.riskLevel || "").toLowerCase().includes("moderate")
        ).length,

        high: dayRecords.filter((item) =>
          (item.riskLevel || "").toLowerCase().includes("high")
        ).length
      });
    }

    return days;
  }, [filteredHistory]);

  // DYNAMIC RECENT ACTIVITY
  const recentActivity = [...filteredHistory]
    .sort(
      (a, b) =>
        (new Date(b.createdAt || b.dateISO || 0).getTime() || 0) -
        (new Date(a.createdAt || a.dateISO || 0).getTime() || 0)
    )
    .slice(0, 3);

  // CSV EXPORT
  const handleExportCSV = () => {
    if (sortedHistory.length === 0) {
      alert("There are no assessment records to export.");
      return;
    }

    const headers = [
      "Patient ID",
      "Patient Name",
      "Patient Email (Optional)",
      "Age",
      "Gender",
      "Glucose",
      "Blood Pressure",
      "BMI",
      "Assessment Date",
      "Risk Level"
    ];

    const rows = sortedHistory.map((item) => [
  getPatientDisplayId(item),
  item.patientName || "",
  item.patientEmail || "Not provided",
  item.age ?? "",
  item.gender || "",
  item.glucose ?? "",
  item.bloodPressure ?? "",
  item.bmi ?? "",
  item.date || "",
  item.riskLevel || "Pending"
]);
    const csv = [
      headers.map(formatCSVValue).join(","),
      ...rows.map((row) =>
        row.map(formatCSVValue).join(",")
      )
    ].join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "HealthAI_Assessment_Records.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const handleSearch = (event) => {
    setSearchTerm(event.target.value);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className={`app-layout ${sidebarOpen ? "menu-open" : ""}`}>

      {/* SIDEBAR */}
      <aside
        className={`sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >

        <div className="brand">

          <div className="brand-icon">
            <HeartPulse size={25} />
          </div>

          <div>
            <h2>Health<span>AI</span></h2>
            <p>INTELLIGENCE PLATFORM</p>
          </div>

        </div>

        <div className="nav-heading">MAIN MENU</div>

        <nav className="navigation">

          <Link
            className={`nav-item ${
              location.pathname === "/dashboard" ? "active" : ""
            }`}
            to="/dashboard"
            onClick={closeSidebar}
          >
            <LayoutDashboard size={19} />
            Dashboard
          </Link>

          <Link
            className={`nav-item ${
              location.pathname === "/history" ? "active" : ""
            }`}
            to="/history"
            onClick={closeSidebar}
          >
            <Users size={19} />
            Patients
          </Link>

          <Link
            className={`nav-item ${
              location.pathname === "/assessment" ? "active" : ""
            }`}
            to="/assessment"
            onClick={closeSidebar}
          >
            <ClipboardList size={19} />
            New Assessment
          </Link>

          <Link
            className={`nav-item ${
              location.pathname === "/explainable" ? "active" : ""
            }`}
            to="/explainable"
            onClick={closeSidebar}
          >
            <BrainCircuit size={19} />
            Patient Records
          </Link>

        </nav>

        <div className="nav-heading second-heading">
          PREFERENCES
        </div>

        <nav className="navigation">

          <Link
            className={`nav-item ${
              location.pathname === "/history" ? "active" : ""
            }`}
            to="/history"
            onClick={closeSidebar}
          >
            <ClipboardList size={19} />
            Assessment History
          </Link>

          <Link
            className={`nav-item ${
              location.pathname === "/reports" ? "active" : ""
            }`}
            to="/reports"
            onClick={closeSidebar}
          >
            <Activity size={19} />
            Reports
          </Link>

          <Link
            className={`nav-item ${
              location.pathname === "/settings" ? "active" : ""
            }`}
            to="/settings"
            onClick={closeSidebar}
          >
            <Settings size={19} />
            Settings
          </Link>

        </nav>

        <div className="sidebar-bottom">

          <div className="doctor-profile-card">

            <img
              src={
                currentUser.photo ||
                "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200"
              }
              alt="Healthcare professional profile"
              className="doctor-profile-image"
            />

            <div className="doctor-profile-info">
              <h4>{userName}</h4>
              <p>Doctor</p>

              <span className="online-status">
                <i></i> Online
              </span>
            </div>

            <button
              type="button"
              className="profile-logout-button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout from HealthAI"
            >
              <LogOut size={19} />
            </button>

          </div>

          <div className="sidebar-motto">
            <HeartPulse size={23} />

            <p>
              Better Care.<br />
              Brighter Tomorrow.
            </p>
          </div>

        </div>

      </aside>

      {/* MOBILE SIDEBAR OVERLAY */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      {/* MAIN CONTENT */}
      <main className="main-content" id="dashboard">

        {/* TOPBAR */}
        <header className="topbar">

          <button
            type="button"
            className="mobile-menu-button"
            onClick={() =>
              setSidebarOpen((previous) => !previous)
            }
            aria-label="Toggle navigation menu"
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? (
              <X size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>

          <div className="breadcrumb">
            Pages / <strong>Dashboard</strong>
          </div>

          <div className="top-actions">

            <div className="search-box">

              <Search size={17} />

              <input
                type="search"
                placeholder="Search by patient name or ID..."
                value={searchTerm}
                onChange={handleSearch}
                aria-label="Search patients by name or permanent Patient ID"
              />

              <span>⌘ K</span>

            </div>

            <div className="notification-wrapper">

              <button
                className="notification"
                onClick={() =>
                  setShowNotifications((previous) => !previous)
                }
                aria-label="Toggle notifications"
                aria-expanded={showNotifications}
              >
                <Bell size={19} />

                {pendingAssessments > 0 && <i></i>}

              </button>

              {showNotifications && (
                <div className="notification-panel">

                  <h3>Notifications</h3>

                  {pendingAssessments > 0 ? (
                    <>
                      <p>
                        {pendingAssessments} assessment
                        {pendingAssessments > 1 ? "s are" : " is"} pending.
                      </p>

                      <span>
                        Review records that do not yet have a completed prediction.
                      </span>

                      <button
                        className="text-button"
                        onClick={() => {
                          setShowNotifications(false);
                          navigate("/history");
                        }}
                      >
                        View assessment history
                        <ArrowUpRight size={15} />
                      </button>
                    </>
                  ) : (
                    <>
                      <p>You're all caught up!</p>
                      <span>
                        No pending assessments right now.
                      </span>
                    </>
                  )}

                </div>
              )}

            </div>

            <div className="top-avatar">
              {userInitials}
            </div>

          </div>

        </header>

        <section className="dashboard-content">

          {/* WELCOME BANNER */}
          <div className="welcome-row">

            <div className="welcome-content">

              <div className="date-label">
                <CalendarDays size={17} />
                {formattedDate}
              </div>

              <div className="live-time">
                <span className="live-time-dot"></span>
                <span>{formattedTime}</span>
              </div>

              <h1>
                {greetingData.greeting}, Doctor!{" "}
                <span>{greetingData.emoji}</span>
              </h1>

              <p>
                Your healthcare workspace is ready. Let's make every
                assessment more insightful.
              </p>

              <button
                className="primary-button"
                onClick={() => navigate("/assessment")}
              >
                <Plus size={20} />
                Start New Assessment
              </button>

            </div>

            <div className="welcome-illustration">

              <div className="medical-orbit orbit-one"></div>
              <div className="medical-orbit orbit-two"></div>

              <div className="medical-cross cross-one">+</div>
              <div className="medical-cross cross-two">+</div>

              <div className="medical-heart-icon">
                <HeartPulse size={95} strokeWidth={1.2} />
              </div>

              <div className="medical-pulse-line">
                <Activity size={150} strokeWidth={1.2} />
              </div>

              <div className="medical-floating-icon floating-one">
                <Plus size={27} />
              </div>

              <div className="medical-floating-icon floating-two">
                <HeartPulse size={25} />
              </div>

              <div className="medical-floating-icon floating-three">
                <Activity size={25} />
              </div>

            </div>

          </div>

          {/* QUICK ACTIONS */}
          <div className="quick-actions-section">

            <div className="section-title">
              <div>
                <h2>Quick Actions</h2>
                <p>Access your frequently used tools</p>
              </div>
            </div>

            <div className="quick-actions-grid">

              <button
                className="quick-action-card pink-action"
                onClick={() => navigate("/assessment")}
              >
                <div className="quick-action-icon">
                  <Plus size={23} />
                </div>

                <div>
                  <h3>New Assessment</h3>
                  <p>Start a patient risk assessment</p>
                </div>

                <ArrowUpRight size={18} className="quick-arrow" />
              </button>

              <button
                className="quick-action-card purple-action"
                onClick={() => navigate("/history")}
              >
                <div className="quick-action-icon">
                  <Users size={23} />
                </div>

                <div>
                  <h3>Patient Records</h3>
                  <p>View saved patient details</p>
                </div>

                <ArrowUpRight size={18} className="quick-arrow" />
              </button>

              <button
                className="quick-action-card peach-action"
                onClick={() => navigate("/reports")}
              >
                <div className="quick-action-icon">
                  <Activity size={23} />
                </div>

                <div>
                  <h3>View Reports</h3>
                  <p>Explore assessment reports</p>
                </div>

                <ArrowUpRight size={18} className="quick-arrow" />
              </button>

            </div>

          </div>

          {/* OVERVIEW */}
          <div className="section-title">

            <div>
              <h2>Overview</h2>
              <p>Your healthcare analytics at a glance</p>
            </div>

            <select
              className="filter-button"
              value={dateRange}
              onChange={(event) =>
                setDateRange(event.target.value)
              }
              aria-label="Filter assessments by date"
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
              <option value="all">All time</option>
            </select>

          </div>

          {/* RISK FILTER, SORTING AND EXPORT */}
          <div className="dashboard-filter-row">

            <select
              className="dashboard-filter-select"
              value={riskFilter}
              onChange={(event) => setRiskFilter(event.target.value)}
              aria-label="Filter by risk level"
            >
              <option value="all">All Risk Levels</option>
              <option value="low">Low Risk</option>
              <option value="moderate">Moderate Risk</option>
              <option value="high">High Risk</option>
              <option value="pending">Pending</option>
            </select>

            <select
              className="dashboard-filter-select"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value)}
              aria-label="Sort patient records"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name">Sort by Name</option>
              <option value="age">Sort by Age</option>
            </select>

            <button
              className="export-button"
              onClick={handleExportCSV}
            >
              <Download size={17} />
              Export CSV
            </button>

          </div>

          {/* STATISTICS */}
          <div className="stats-grid">

            <div
              className="stat-card stat-card-clickable"
              onClick={() => navigate("/history")}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" ||
                  event.key === " "
                ) {
                  event.preventDefault();
                  navigate("/history");
                }
              }}
              role="button"
              tabIndex={0}
              aria-label={`Total patients: ${totalPatients}. Open patient records`}
            >
              <div className="stat-top">

                <div className="stat-icon blue">
                  <Users size={21} />
                </div>

                <span className="trend trend-neutral">
                  Saved records
                </span>

              </div>

              <p>Total Patients</p>
              <h2>{totalPatients}</h2>

              <span className="stat-caption">
  Unique patients identified by Patient ID
</span>

            </div>

            <div className="stat-card">

              <div className="stat-top">

                <div className="stat-icon purple">
                  <ClipboardList size={21} />
                </div>

                <span className="trend trend-neutral">
                  Saved records
                </span>

              </div>

              <p>Total Assessments</p>
              <h2>{totalAssessments}</h2>

              <span className="stat-caption">
                Total stored assessment records
              </span>

            </div>

            <div className="stat-card">

              <div className="stat-top">

                <div className="stat-icon green">
                  <HeartPulse size={21} />
                </div>

                <span className="trend trend-neutral">
                  Saved records
                </span>

              </div>

             <p>Low Risk Assessments</p>
              <h2>{lowRiskPatients}</h2>

              <span className="stat-caption">
                Records classified as low risk
              </span>

            </div>

            <div className="stat-card">

              <div className="stat-top">

                <div className="stat-icon red">
                  <Activity size={21} />
                </div>

                <span className="trend trend-neutral">
                  Saved records
                </span>

              </div>

              <p>High Risk Assessments</p>
              <h2>{highRiskPatients}</h2>

              <span className="stat-caption">
                Records classified as high risk
              </span>

            </div>

          </div>

          {/* ANALYTICS */}
          <div className="analytics-grid">

            <div className="panel weekly-chart-panel">

              <div className="panel-heading">

                <div>
                  <h3>Risk Assessment Overview</h3>
                  <p>Actual saved assessment records from the last 7 days</p>
                </div>

                <span className="panel-menu">•••</span>

              </div>

              <div className="chart-legend">
                <span className="legend-low">● Low Risk</span>
                <span className="legend-medium">● Moderate Risk</span>
                <span className="legend-high">● High Risk</span>
              </div>

              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={weeklyRiskData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f4e4ec"
                  />

                  <XAxis
                    dataKey="day"
                    tick={{ fill: "#a48c9b", fontSize: 11 }}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#a48c9b", fontSize: 11 }}
                  />

                  <Tooltip />

                  <Line
                    type="monotone"
                    dataKey="low"
                    name="Low Risk"
                    stroke="#e76b9e"
                    strokeWidth={3}
                    dot={{ r: 3 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="medium"
                    name="Moderate Risk"
                    stroke="#c69add"
                    strokeWidth={3}
                    dot={{ r: 3 }}
                  />

                  <Line
                    type="monotone"
                    dataKey="high"
                    name="High Risk"
                    stroke="#ffb58e"
                    strokeWidth={3}
                    dot={{ r: 3 }}
                  />

                </LineChart>
              </ResponsiveContainer>

            </div>

            {/* RISK DISTRIBUTION */}
            <div className="panel risk-panel">

              <div className="panel-heading">

                <div>
                  <h3>Patient Risk Distribution</h3>
                  <p>Overview of assessed patient risk levels</p>
                </div>

                <span className="panel-menu">•••</span>

              </div>

              <div className="risk-chart">

                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>

                    <Pie
                      data={dynamicRiskData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={66}
                      outerRadius={91}
                      paddingAngle={5}
                      stroke="none"
                    >
                      {dynamicRiskData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={entry.color}
                        />
                      ))}
                    </Pie>

                    <Tooltip />

                  </PieChart>
                </ResponsiveContainer>

                <div className="chart-center">
                  <h2>{totalAssessments}</h2>
                  <p>Assessments</p>
                </div>

              </div>

              <div className="legend">

                {dynamicRiskData.map((item) => (
                  <div className="legend-item" key={item.name}>

                    <span style={{ background: item.color }}></span>

                    <p>{item.name}</p>

                    <strong>{item.value}%</strong>

                  </div>
                ))}

              </div>

            </div>

          </div>

          {/* AI INSIGHTS */}
          <div className="panel insight-panel">

            <div className="panel-heading">

              <div>
                <h3>AI Health Insights</h3>
                <p>Healthcare analytics highlights</p>
              </div>

              <div className="ai-icon">
                <BrainCircuit size={20} />
              </div>

            </div>

            <div className="insight-highlight">

              <span className="insight-tag">
                AI OVERVIEW
              </span>

              <h3>
                Review patient records and assessment insights.
              </h3>

              <p>
                Access saved patient records and review their assessment details.
              </p>

            </div>

            <div className="insight-bottom">

              <div className="insight-symbol">
                <Activity size={19} />
              </div>

              <div>
                <strong>Explainable predictions</strong>
                <p>
                  View important contributing health parameters.
                </p>
              </div>

            </div>

            <button
              className="text-button"
              onClick={() => navigate("/explainable")}
            >
              View Patient Records
              <ArrowUpRight size={16} />
            </button>

          </div>

          {/* UPCOMING APPOINTMENTS */}
          <div className="panel appointments-panel">

            <div className="panel-heading">

              <div>
                <h3>Upcoming Appointments</h3>
                <p>Demo appointment schedule</p>
              </div>

              <CalendarDays size={21} color="#d987a7" />

            </div>

            <div className="appointment-list">

              <div className="appointment-item">
                <div className="appointment-time">09:30 AM</div>
                <div className="appointment-avatar">SJ</div>

                <div className="appointment-details">
                  <strong>Sarah Johnson</strong>
                  <p>Consultation</p>
                </div>

                <span className="appointment-status">Upcoming</span>
              </div>

              <div className="appointment-item">
                <div className="appointment-time">11:00 AM</div>
                <div className="appointment-avatar">MB</div>

                <div className="appointment-details">
                  <strong>Michael Brown</strong>
                  <p>Follow-up</p>
                </div>

                <span className="appointment-status">Upcoming</span>
              </div>

              <div className="appointment-item">
                <div className="appointment-time">02:30 PM</div>
                <div className="appointment-avatar">ED</div>

                <div className="appointment-details">
                  <strong>Emily Davis</strong>
                  <p>Health review</p>
                </div>

                <span className="appointment-status">Upcoming</span>
              </div>

            </div>

          </div>

          {/* RECENT ACTIVITY */}
          <div className="panel activity-panel">

            <div className="panel-heading">

              <div>
                <h3>Recent Activity</h3>
                <p>Your latest assessment activities</p>
              </div>

              <div className="ai-icon">
                <Activity size={20} />
              </div>

            </div>

            <div className="activity-timeline">

              {recentActivity.length > 0 ? (
                recentActivity.map((item, index) => (
                  <div
                    className="activity-item"
                    key={item.id || index}
                  >

                    <div
                      className={`activity-dot ${
                        index === 0
                          ? "pink-dot"
                          : index === 1
                          ? "purple-dot"
                          : "peach-dot"
                      }`}
                    >
                      <ClipboardList size={15} />
                    </div>

                    <div>
                      <strong>
                        Assessment submitted — {item.patientName || "Patient"}
                      </strong>

                      <p>
                        {item.date || "Date unavailable"} ·
                        {" "}{item.riskLevel || "Pending"}
                      </p>
                    </div>

                  </div>
                ))
              ) : (
                <p>No recent assessment activity available.</p>
              )}

            </div>

          </div>

          {/* RECENT PATIENT ASSESSMENTS */}
          <div className="panel patients-panel" id="patients">

            <div className="panel-heading">

              <div>
                <h3>Recent Patient Assessments</h3>
                <p>Latest patient assessment records</p>
              </div>

              <button
                className="view-all"
                onClick={() => navigate("/history")}
              >
                View all
                <ArrowUpRight size={15} />
              </button>

            </div>

            <div className="table-wrapper">

              <table>

                <thead>
                  <tr>
                    <th>PERMANENT PATIENT ID</th>
                    <th>PATIENT NAME</th>
                    <th>AGE</th>
                    <th>ASSESSMENT DATE</th>
                    <th>RISK LEVEL</th>
                  </tr>
                </thead>

                <tbody>

                  {recentPatients.length > 0 ? (

                    recentPatients.map((patient, index) => (

                      <tr key={patient.id || index}>

                        <td className="patient-id">
  {getPatientDisplayId(patient)}
</td>

                        <td>
                          <div className="patient-name-cell">

                            <div className="patient-table-avatar">
                              {(patient.patientName || "P")
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <strong>
                              {patient.patientName || "Not available"}
                            </strong>

                          </div>
                        </td>

                        <td>
                          {patient.age ?? "—"}
                        </td>

                        <td>
                          {patient.date || "—"}
                        </td>

                        <td>
                          <span
                            className={`risk-badge ${
                              (patient.riskLevel || "").toLowerCase().includes("high")
                                ? "high-risk"
                                : (patient.riskLevel || "").toLowerCase().includes("moderate")
                                ? "moderate-risk"
                                : (patient.riskLevel || "").toLowerCase().includes("low")
                                ? "low-risk"
                                : "pending-risk"
                            }`}
                          >
                            {patient.riskLevel || "Pending"}
                          </span>
                        </td>

                      </tr>

                    ))

                  ) : (

                    <tr>
                      <td colSpan="5" className="empty-table">

                        <div className="empty-state">

                          <div className="empty-state-icon">
                            <HeartPulse size={30} />
                          </div>

                          <strong>
                            {searchTerm || riskFilter !== "all"
                              ? "No matching patients found"
                              : "No assessments yet"}
                          </strong>

                          <p>
                            {searchTerm || riskFilter !== "all"
                              ? "Try changing your search or filters."
                              : "Your patient assessment records will appear here."}
                          </p>

                          <button
                            className="primary-button"
                            onClick={() => navigate("/assessment")}
                          >
                            <Plus size={16} />
                            Add First Assessment
                          </button>

                        </div>

                      </td>
                    </tr>

                  )}

                </tbody>

              </table>

            </div>

          </div>

          {/* FOOTER */}
          <footer className="footer">

            <span>
              © 2026 HealthAI. Academic Project Prototype.
            </span>

            <span>
              AI-assisted preliminary risk assessment • Not a medical diagnosis
            </span>

          </footer>

        </section>

      </main>

    </div>
  );
}

// MAIN APP ROUTES
function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route
          path="/"
          element={<PublicRoute />}
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRole="doctor">
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/patient-dashboard"
          element={
            <ProtectedRoute allowedRole="patient">
              <PatientDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/assessment"
          element={
            <ProtectedRoute allowedRole="doctor">
              <Assessment />
            </ProtectedRoute>
          }
        />

        <Route
          path="/result"
          element={
            <ProtectedRoute>
              <Result />
            </ProtectedRoute>
          }
        />

        <Route
          path="/history"
          element={
            <ProtectedRoute allowedRole="doctor">
              <History />
            </ProtectedRoute>
          }
        />

        <Route
          path="/explainable"
          element={
            <ProtectedRoute allowedRole="doctor">
              <ExplainableAI />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute allowedRole="doctor">
              <Reports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
