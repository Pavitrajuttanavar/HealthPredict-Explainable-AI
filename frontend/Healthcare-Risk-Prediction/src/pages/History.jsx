import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardList,
  Search,
  Eye,
  CalendarDays,
  UserRound
} from "lucide-react";
import "./History.css";

// GET LOGGED-IN USER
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
  } catch (error) {
    console.error("Unable to read logged-in user:", error);
    return null;
  }
}

// GET PERMANENT PATIENT ID
function getPatientDisplayId(item) {
  return item?.patientId || "Not assigned";
}

// FORMAT DATE
function formatDate(item) {
  const value =
    item?.dateISO ||
    item?.createdAt ||
    item?.date;

  if (!value) return "—";

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return item?.date || "—";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function History() {
  const navigate = useNavigate();

  const currentUser = useMemo(
    () => getCurrentUser(),
    []
  );

  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState("");

  // COUNT UNIQUE PATIENTS WITHOUT MERGING BY NAME
  const totalPatients = useMemo(() => {
    const uniqueIds = new Set();

    history.forEach((item, index) => {
      if (item.patientId) {
        uniqueIds.add(item.patientId);
      } else if (item.patientEmail) {
        uniqueIds.add(
          `legacy-email-${item.patientEmail.trim().toLowerCase()}`
        );
      } else {
        uniqueIds.add(
          `legacy-record-${item.id || index}`
        );
      }
    });

    return uniqueIds.size;
  }, [history]);

  // CHECK LOGIN AND ROLE
  useEffect(() => {
    if (!currentUser) {
      navigate("/", { replace: true });
      return;
    }

    if (currentUser.role !== "doctor") {
      navigate("/patient-dashboard", {
        replace: true
      });
    }
  }, [currentUser, navigate]);

  // LOAD ASSESSMENT HISTORY
  useEffect(() => {
    if (!currentUser || currentUser.role !== "doctor") {
      return;
    }

    const loadHistory = () => {
      try {
        const savedHistory = JSON.parse(
          localStorage.getItem("assessmentHistory") || "[]"
        );

        if (Array.isArray(savedHistory)) {
          setHistory(
            [...savedHistory].sort((a, b) => {
              const dateA = new Date(
                a.dateISO || a.createdAt || a.date || 0
              ).getTime();

              const dateB = new Date(
                b.dateISO || b.createdAt || b.date || 0
              ).getTime();

              return dateB - dateA;
            })
          );
        } else {
          setHistory([]);
        }
      } catch (error) {
        console.error(
          "Unable to load assessment history:",
          error
        );

        setHistory([]);
      }
    };

    loadHistory();

    window.addEventListener("focus", loadHistory);

    return () => {
      window.removeEventListener("focus", loadHistory);
    };
  }, [currentUser]);

  // SEARCH BY NAME, EMAIL OR PERMANENT PATIENT ID
  const filteredHistory = useMemo(() => {
    const searchValue = search.toLowerCase().trim();

    return history.filter((item) => {
      const name = (item.patientName || "").toLowerCase();
      const email = (item.patientEmail || "").toLowerCase();
      const patientId = (item.patientId || "").toLowerCase();

      return (
        name.includes(searchValue) ||
        email.includes(searchValue) ||
        patientId.includes(searchValue)
      );
    });
  }, [history, search]);

  // OPEN SELECTED ASSESSMENT RESULT
  const viewResult = (patient) => {
    if (!patient?.id) return;

    sessionStorage.setItem(
      "patientAssessment",
      JSON.stringify(patient)
    );

    sessionStorage.removeItem("assessmentSuccess");

    navigate("/result");
  };

  // NAVIGATE TO NEW ASSESSMENT
  const handleNewAssessment = () => {
    navigate("/assessment");
  };

  // PREVENT UNAUTHORIZED ACCESS
  if (!currentUser || currentUser.role !== "doctor") {
    return null;
  }

  return (
    <div className="history-page">

      {/* HEADER */}
      <header className="history-header">

        <button
          type="button"
          className="history-back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="history-brand">
          <ClipboardList size={24} />
          <span>
            Health<strong>AI</strong>
          </span>
        </div>

      </header>

      <main className="history-container">

        {/* PAGE HEADING */}
        <div className="history-heading">
          <span>HEALTHCARE RECORDS</span>

          <h1>Assessment History</h1>

          <p>
            View and manage previously submitted patient assessments.
          </p>
        </div>

        {/* STATISTICS */}
        <div className="history-stats">

          <div className="history-stat-card">
            <ClipboardList size={25} />

            <div>
              <strong>{history.length}</strong>
              <span>Total Assessments</span>
            </div>
          </div>

          <div className="history-stat-card">
            <UserRound size={25} />

            <div>
              <strong>{totalPatients}</strong>
              <span>Total Patients</span>
            </div>
          </div>

        </div>

        {/* SEARCH */}
        <div className="history-toolbar">

          <div className="history-search">
            <Search size={19} />

            <input
              type="text"
              placeholder="Search by patient name, email or Patient ID..."
              aria-label="Search patients by name, optional email or permanent Patient ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        {/* HISTORY TABLE */}
        <div className="history-table-card">

          <div className="history-table-title">
            <h2>Patient Records</h2>

            <span>
              {filteredHistory.length} Assessment Records
            </span>
          </div>

          {filteredHistory.length > 0 ? (

            <div className="history-table-wrapper">

              <table className="history-table">

                <thead>
                  <tr>
                    <th>Patient ID</th>
                    <th>Patient</th>
                    <th>Age</th>
                    <th>Gender</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredHistory.map((item, index) => (

                    <tr key={item.id ?? index}>

                      <td className="history-patient-id">
                        {getPatientDisplayId(item)}
                      </td>

                      <td>
                        <div className="history-patient">
                          <UserRound size={18} />

                          <strong>
                            {item.patientName || "Unknown"}
                          </strong>
                        </div>

                        {item.patientEmail && (
                          <small>
                            {item.patientEmail}
                          </small>
                        )}
                      </td>

                      <td>{item.age ?? "—"}</td>

                      <td>{item.gender || "—"}</td>

                      <td>
                        <span className="history-date">
                          <CalendarDays size={15} />
                          {formatDate(item)}
                        </span>
                      </td>

                      <td>
                        <span className="history-status">
                          {item.predictionStatus === "completed"
                            ? item.riskLevel || "Completed"
                            : "Pending"}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="history-view-button"
                          onClick={() => viewResult(item)}
                          disabled={
                            !item.id ||
                            item.predictionStatus !== "completed"
                          }
                        >
                          <Eye size={16} />
                          View
                        </button>
                      </td>

                    </tr>

                  ))}
                </tbody>

              </table>

            </div>

          ) : (

            <div className="history-empty">
              <ClipboardList size={42} />

              <h3>
                {search
                  ? "No matching records found"
                  : "No assessments found"}
              </h3>

              <p>
                {search
                  ? "Try searching with another patient name, email or Patient ID."
                  : "Submit a patient assessment to see records here."}
              </p>

              {!search && (
                <button
                  type="button"
                  onClick={handleNewAssessment}
                >
                  New Assessment
                </button>
              )}

            </div>

          )}

        </div>

      </main>

    </div>
  );
}

export default History;