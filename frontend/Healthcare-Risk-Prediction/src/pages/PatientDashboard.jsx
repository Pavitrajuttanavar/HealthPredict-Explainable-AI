import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  HeartPulse,
  LayoutDashboard,
  ClipboardList,
  Activity,
  LogOut,
  CalendarDays,
  ShieldCheck,
  FileText,
  Menu,
  X,
  Settings,
  Clock,
  Leaf,
  Apple,
  BookOpen,
  Utensils,
  History,
  Info
} from "lucide-react";

import "./PatientDashboard.css";

// GET LOGGED-IN USER
// GET LOGGED-IN USER
function getCurrentPatient() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user || (!user.accountId && !user.email)) {
      return null;
    }

    return {
      ...user,
      role: user.role || "doctor"
    };
  } catch (error) {
    console.error("Unable to read logged-in user:", error);
    return null;
  }
}

// FORMAT ASSESSMENT DATE
function formatAssessmentDate(record) {
  const dateValue =
    record?.dateISO ||
    record?.createdAt ||
    record?.date;

  if (!dateValue) return "Date unavailable";

  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return record?.date || "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

// GET PATIENT'S ASSESSMENT HISTORY

// GET PATIENT'S ASSESSMENT HISTORY
function getPatientHistory(user) {
  try {
    const history = JSON.parse(
      localStorage.getItem("assessmentHistory") || "[]"
    );

    const profiles = JSON.parse(
      localStorage.getItem("patientProfiles") || "[]"
    );

    if (!Array.isArray(history) || !user) {
      return [];
    }

    const accountId = user.accountId || "";

    const patientEmail = user.email
      ? user.email.trim().toLowerCase()
      : "";

    // FIND PROFILE LINKED TO THIS ACCOUNT
    const patientProfile = Array.isArray(profiles)
      ? profiles.find((profile) => {
          if (
            accountId &&
            profile.patientAccountId === accountId
          ) {
            return true;
          }

          if (
            patientEmail &&
            profile.patientEmail?.trim().toLowerCase() ===
              patientEmail &&
            (
              !profile.patientAccountId ||
              profile.patientAccountId === accountId
            )
          ) {
            return true;
          }

          return false;
        })
      : null;

    const patientId = patientProfile?.patientId || "";

    return history.filter((record) => {

      // PRIMARY MATCH: ACCOUNT ID
      if (
        accountId &&
        record.patientAccountId === accountId
      ) {
        return true;
      }

      // MATCH THROUGH VERIFIED PATIENT PROFILE
      if (
        accountId &&
        patientId &&
        record.patientId === patientId &&
        patientProfile?.patientAccountId === accountId
      ) {
        return true;
      }

      // LEGACY RECORDS: EMAIL MATCH ONLY WHEN NOT LINKED
      if (
        patientEmail &&
        record.patientEmail?.trim().toLowerCase() ===
          patientEmail &&
        !record.patientAccountId
      ) {
        return true;
      }

      return false;
    });

  } catch (error) {
    console.error("Unable to load patient history:", error);
    return [];
  }
}


// GET DOCTOR-APPROVED DIETARY GUIDANCE
function getApprovedGuidance(assessment) {
  if (!assessment) return null;

  const guidance =
    assessment.dietaryGuidance ||
    assessment.foodRecommendations ||
    assessment.dietPlan ||
    null;

  if (!guidance || typeof guidance !== "object") {
    return null;
  }

  if (guidance.approved !== true) {
    return null;
  }

  return guidance;
}

// NORMALIZE FOOD LIST
function normalizeFoodList(items) {
  if (!Array.isArray(items)) return [];

  return items
    .map((item) => {
      if (typeof item === "string") return item;

      if (item && typeof item.name === "string") {
        return item.name;
      }

      return null;
    })
    .filter(Boolean);
}

function PatientDashboard() {
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const user = useMemo(
    () => getCurrentPatient(),
    []
  );

  // LOAD PATIENT HISTORY
  const patientHistory = useMemo(
    () => getPatientHistory(user),
    [user, refreshKey]
  );

  // SORT ASSESSMENTS BY DATE
  const sortedHistory = useMemo(() => {
    return [...patientHistory].sort((a, b) => {
      const dateA = new Date(
        a.dateISO || a.createdAt || a.date || 0
      ).getTime();

      const dateB = new Date(
        b.dateISO || b.createdAt || b.date || 0
      ).getTime();

      return dateB - dateA;
    });
  }, [patientHistory]);

  const latestAssessment = sortedHistory[0] || null;

  const totalAssessments = patientHistory.length;

  const latestRisk =
    latestAssessment?.riskLevel || "Not Available";

  const lastAssessmentDate = latestAssessment
    ? formatAssessmentDate(latestAssessment)
    : "No assessments yet";

  const dashboardInitial =
    user?.name?.trim()?.charAt(0)?.toUpperCase() || "P";

  // APPROVED DIETARY GUIDANCE
  const approvedGuidance = useMemo(
    () => getApprovedGuidance(latestAssessment),
    [latestAssessment]
  );

  const recommendedFoods = normalizeFoodList(
    approvedGuidance?.recommendedFoods ||
    approvedGuidance?.foodsToInclude
  );

  const foodsToLimit = normalizeFoodList(
    approvedGuidance?.foodsToLimit ||
    approvedGuidance?.foodsToAvoid
  );

  // REFRESH HISTORY WHEN RETURNING TO DASHBOARD
  useEffect(() => {
    const refreshHistory = () => {
      setRefreshKey((previous) => previous + 1);
    };

    window.addEventListener("focus", refreshHistory);

    return () => {
      window.removeEventListener("focus", refreshHistory);
    };
  }, []);

  // CLOSE MOBILE MENU WHEN ESCAPE IS PRESSED
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("healthAIUser");
    sessionStorage.removeItem("patientAssessment");
    sessionStorage.removeItem("assessmentSuccess");

    navigate("/", { replace: true });
  };

  // NAVIGATION
  const handleNavigation = (path) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  // OPEN AN ASSESSMENT RESULT
  const handleViewResult = (assessment) => {
    if (!assessment) return;

    sessionStorage.setItem(
      "patientAssessment",
      JSON.stringify(assessment)
    );

    sessionStorage.removeItem("assessmentSuccess");

    navigate("/result");
  };

  if (!user || user.role !== "patient") {
    return null;
  }

  return (
    <div className="patient-dashboard">

      {/* MOBILE SIDEBAR OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="patient-sidebar-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`patient-sidebar ${
          mobileMenuOpen ? "open" : ""
        }`}
      >

        <div className="patient-brand">
          <div className="patient-brand-icon">
            <HeartPulse size={27} />
          </div>

          <span>
            Health<span>AI</span>
          </span>
        </div>

        {/* PATIENT PROFILE */}
        <div className="patient-sidebar-profile">

          <div className="patient-avatar">
            {user.photo ? (
              <img
                src={user.photo}
                alt="Patient profile"
              />
            ) : (
              dashboardInitial
            )}
          </div>

          <div>
            <strong>{user.name || "Patient"}</strong>
            <span>Patient Account</span>
          </div>

        </div>

        {/* NAVIGATION */}
        <nav className="patient-navigation">

          <button
            type="button"
            className="patient-nav-item active"
            onClick={() =>
              handleNavigation("/patient-dashboard")
            }
          >
            <LayoutDashboard size={19} />
            My Dashboard
          </button>

          <button
            type="button"
            className="patient-nav-item"
            onClick={() => handleViewResult(latestAssessment)}
            disabled={!latestAssessment}
          >
            <Activity size={19} />
            Latest Result
          </button>

          <button
            type="button"
            className="patient-nav-item"
            onClick={() =>
              document.getElementById("patient-history")?.scrollIntoView({
                behavior: "smooth"
              })
            }
          >
            <History size={19} />
            Assessment History
          </button>

          <button
            type="button"
            className="patient-nav-item"
            onClick={() =>
              document.getElementById("patient-diet")?.scrollIntoView({
                behavior: "smooth"
              })
            }
          >
            <Leaf size={19} />
            Food Guidance
          </button>

          <button
            type="button"
            className="patient-nav-item"
            onClick={() => handleNavigation("/settings")}
          >
            <Settings size={19} />
            My Settings
          </button>
          <button
  type="button"
  className="patient-logout"
  onClick={handleLogout}
>
  <LogOut size={19} />
  Sign Out
</button>

        </nav>

      </aside>

      {/* MAIN CONTENT */}
      <main className="patient-main">

        {/* HEADER */}
        <header className="patient-header">

          <button
            type="button"
            className="patient-menu-button"
            onClick={() =>
              setMobileMenuOpen((previous) => !previous)
            }
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>

          <div className="patient-header-title">
            <span className="patient-header-label">
              PATIENT PORTAL
            </span>

            <h1>My Health Dashboard</h1>
          </div>

          <div className="patient-header-user">

            <div className="patient-avatar small">
              {user.photo ? (
                <img
                  src={user.photo}
                  alt="Patient profile"
                />
              ) : (
                dashboardInitial
              )}
            </div>

            <div>
              <strong>{user.name || "Patient"}</strong>
              <span>Patient</span>
            </div>

          </div>

        </header>

        {/* WELCOME SECTION */}
        <section className="patient-welcome-card">

          <div className="patient-welcome-content">

            <span className="patient-welcome-label">
              YOUR PERSONAL HEALTH SPACE
            </span>

            <h2>
              Welcome, {user.name || "Patient"}!
            </h2>

            <p>
              Stay informed about your health. View your
              assessment results, review your health history
              and explore doctor-approved dietary guidance.
            </p>

            <button
              type="button"
              className="patient-primary-button"
              onClick={() => handleViewResult(latestAssessment)}
              disabled={!latestAssessment}
            >
              <FileText size={18} />
              View My Health Result
            </button>

          </div>

          <div className="patient-welcome-icon">
            <HeartPulse size={76} />
          </div>

        </section>

        {/* STATISTICS */}
        <section className="patient-stats-grid">

          <div className="patient-stat-card">
            <div className="patient-stat-icon">
              <ClipboardList size={23} />
            </div>

            <span>Total Assessments</span>
            <h2>{totalAssessments}</h2>
            <p>Your recorded assessments</p>
          </div>

          <div className="patient-stat-card">
            <div className="patient-stat-icon">
              <Activity size={23} />
            </div>

            <span>Latest Risk Category</span>
            <h2 className="patient-risk-value">
              {latestRisk}
            </h2>
            <p>Based on your latest available record</p>
          </div>

          <div className="patient-stat-card">
            <div className="patient-stat-icon">
              <CalendarDays size={23} />
            </div>

            <span>Last Assessment</span>
            <h2 className="patient-date-value">
              {lastAssessmentDate}
            </h2>
            <p>Most recent assessment date</p>
          </div>

        </section>

        {/* LATEST ASSESSMENT */}
        <section className="patient-latest-section">

          <div className="patient-section-heading">
            <div>
              <span>YOUR HEALTH RECORDS</span>
              <h2>Latest Assessment</h2>
            </div>

            <FileText size={25} />
          </div>

          {latestAssessment ? (

            <div className="patient-latest-card">

              <div className="patient-latest-icon">
                <ShieldCheck size={28} />
              </div>

              <div className="patient-latest-details">
                <h3>
                  {latestAssessment.patientName ||
                    user.name ||
                    "My Assessment"}
                </h3>

                <p>
                  <Clock size={14} />
                  Assessment date: {lastAssessmentDate}
                </p>

                <span>
                  Risk Category: {latestRisk}
                </span>
              </div>

              <button
                type="button"
                className="patient-view-button"
                onClick={() => handleViewResult(latestAssessment)}
              >
                View Result
              </button>

            </div>

          ) : (

            <div className="patient-empty-state">
              <ClipboardList size={42} />

              <h3>No assessments available</h3>

              <p>
                Your doctor will record your health measurements
                and complete an assessment. Your results will
                appear here once available.
              </p>
            </div>

          )}

        </section>

        {/* ASSESSMENT HISTORY */}
        <section
          className="patient-latest-section"
          id="patient-history"
        >

          <div className="patient-section-heading">
            <div>
              <span>YOUR PREVIOUS RECORDS</span>
              <h2>Assessment History</h2>
            </div>

            <History size={25} />
          </div>

          {sortedHistory.length > 0 ? (

            <div className="patient-history-list">

              {sortedHistory.slice(0, 5).map((record, index) => (

                <div
                  className="patient-latest-card"
                  key={record.id || record._id || index}
                >

                  <div className="patient-latest-icon">
                    <FileText size={25} />
                  </div>

                  <div className="patient-latest-details">
                    <h3>
                      Assessment {sortedHistory.length - index}
                    </h3>

                    <p>
                      <Clock size={14} />
                      {formatAssessmentDate(record)}
                    </p>

                    <span>
                      Risk Category: {record.riskLevel || "Not Available"}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="patient-view-button"
                    onClick={() => handleViewResult(record)}
                  >
                    View Result
                  </button>

                </div>

              ))}

            </div>

          ) : (

            <div className="patient-empty-state">
              <History size={38} />

              <h3>No previous records</h3>

              <p>
                Your assessment history will be displayed here.
              </p>
            </div>

          )}

        </section>

        {/* DIETARY GUIDANCE */}
        <section
          className="patient-latest-section"
          id="patient-diet"
        >

          <div className="patient-section-heading">
            <div>
              <span>HEALTH AND NUTRITION</span>
              <h2>Food & Dietary Guidance</h2>
            </div>

            <Utensils size={25} />
          </div>

          {approvedGuidance ? (

            <>

              <div className="patient-information-card">
                <ShieldCheck size={24} />

                <div>
                  <h3>Doctor-approved guidance</h3>

                  <p>
                    Your healthcare professional has reviewed
                    the following dietary guidance.
                  </p>
                </div>
              </div>

              <div className="patient-stats-grid">

                <div className="patient-stat-card">
                  <div className="patient-stat-icon">
                    <Leaf size={23} />
                  </div>

                  <h3>Recommended Foods</h3>

                  {recommendedFoods.length > 0 ? (
                    <ul>
                      {recommendedFoods.map((food, index) => (
                        <li key={index}>{food}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No recommendations have been added.</p>
                  )}
                </div>

                <div className="patient-stat-card">
                  <div className="patient-stat-icon">
                    <Apple size={23} />
                  </div>

                  <h3>Foods to Limit</h3>

                  {foodsToLimit.length > 0 ? (
                    <ul>
                      {foodsToLimit.map((food, index) => (
                        <li key={index}>{food}</li>
                      ))}
                    </ul>
                  ) : (
                    <p>No food restrictions have been added.</p>
                  )}
                </div>

              </div>

              {approvedGuidance.notes && (
                <div className="patient-information-card">
                  <BookOpen size={23} />

                  <div>
                    <h3>Additional Instructions</h3>
                    <p>{approvedGuidance.notes}</p>
                  </div>
                </div>
              )}

            </>

          ) : (

            <div className="patient-empty-state">
              <Leaf size={42} />

              <h3>Dietary guidance not available yet</h3>

              <p>
                Once your doctor reviews and approves dietary
                recommendations, they will appear here.
              </p>
            </div>

          )}

          {/* GENERAL EDUCATIONAL INFORMATION */}
          <div className="patient-information-card">
            <Info size={24} />

            <div>
              <h3>General Nutrition Education</h3>

              <p>
                A balanced diet can include vegetables, fruits,
                whole grains, pulses, and suitable protein sources.
                Individual food choices should be based on your
                healthcare professional's advice and nutritional needs.
              </p>
            </div>
          </div>

        </section>

        {/* HEALTH INFORMATION */}
        <section className="patient-information-card">
          <ShieldCheck size={24} />

          <div>
            <h3>Health Information Notice</h3>

            <p>
              HealthAI provides preliminary AI-based risk
              estimates for academic demonstration. Results
              are not a medical diagnosis or treatment plan.
              Please discuss your results and dietary needs
              with a qualified healthcare professional.
            </p>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="patient-footer">
          HealthAI · Better Care. Brighter Tomorrow.
        </footer>

      </main>

    </div>
  );
}

export default PatientDashboard;