
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import {
  FileText,
  Users,
  Activity,
  Download,
  TrendingUp,
  Info,
  ShieldCheck
} from "lucide-react";

import "./Reports.css";

// GET LOGGED-IN USER
function getCurrentUser() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user?.email) return null;

    return {
      ...user,
      role: user.role || "doctor"
    };
  } catch (error) {
    console.error("Unable to load logged-in user:", error);
    return null;
  }
}

// GET ASSESSMENT HISTORY
function getAssessmentHistory() {
  try {
    const savedHistory = JSON.parse(
      localStorage.getItem("assessmentHistory") || "[]"
    );

    return Array.isArray(savedHistory) ? savedHistory : [];
  } catch (error) {
    console.error("Unable to load assessment history:", error);
    return [];
  }
}

// FORMAT CSV VALUES
function formatCSVValue(value) {
  if (value === null || value === undefined) return '""';

  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

// DOWNLOAD CSV
function downloadCSV(headers, rows, filename) {
  const csvContent = [
    headers.map(formatCSVValue).join(","),
    ...rows.map((row) =>
      row.map(formatCSVValue).join(",")
    )
  ].join("\n");

  const blob = new Blob(
    ["\uFEFF" + csvContent],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// FORMAT METRIC
function formatMetric(value) {
  const number = Number(value);

  return Number.isFinite(number)
    ? `${(number * 100).toFixed(1)}%`
    : "N/A";
}

function Reports() {
  const navigate = useNavigate();

  const currentUser = useMemo(
    () => getCurrentUser(),
    []
  );

  const [history, setHistory] = useState(() =>
    getAssessmentHistory()
  );

  const [modelMetrics, setModelMetrics] = useState(null);
  const [metricsError, setMetricsError] = useState("");
  const [isLoadingMetrics, setIsLoadingMetrics] = useState(true);

  // DOCTOR-ONLY ACCESS
  useEffect(() => {
    if (!currentUser) {
      navigate("/", { replace: true });
      return;
    }

    if (currentUser.role !== "doctor") {
      navigate("/patient-dashboard", { replace: true });
    }
  }, [currentUser, navigate]);

  // LOAD MODEL METRICS
  useEffect(() => {
    if (!currentUser || currentUser.role !== "doctor") return;

    let isMounted = true;

    const loadMetrics = async () => {
      try {
        const apiBase = (
          import.meta.env.VITE_API_URL ||
          "http://127.0.0.1:5000"
        ).replace(/\/$/, "");

        const response = await fetch(`${apiBase}/metrics`);

        const payload = await response.json();

        if (!response.ok) {
          throw new Error(
            payload.error || "Model metrics unavailable."
          );
        }

        if (isMounted) {
          setModelMetrics(payload);
          setMetricsError("");
        }
      } catch (error) {
        if (isMounted) {
          setMetricsError(
            error.message || "Unable to load model metrics."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingMetrics(false);
        }
      }
    };

    loadMetrics();

    return () => {
      isMounted = false;
    };
  }, [currentUser]);

  // REFRESH HISTORY
  useEffect(() => {
    if (!currentUser || currentUser.role !== "doctor") return;

    const refreshHistory = () => {
      setHistory(getAssessmentHistory());
    };

    refreshHistory();

    window.addEventListener("focus", refreshHistory);

    return () => {
      window.removeEventListener("focus", refreshHistory);
    };
  }, [currentUser]);

  // DOCTOR'S OWN CREATED RECORDS
  const doctorHistory = useMemo(() => {
    const doctorEmail = currentUser?.email?.toLowerCase();

    return history.filter((item) => {
      const creatorEmail = item.createdByEmail?.toLowerCase();

      // Older records without creatorEmail are retained for
      // compatibility with existing prototype data.
      return !creatorEmail || creatorEmail === doctorEmail;
    });
  }, [history, currentUser]);

  // COMPLETED ASSESSMENTS
  const completedAssessments = useMemo(
    () =>
      doctorHistory.filter(
        (item) => item.predictionStatus === "completed"
      ),
    [doctorHistory]
  );

  const totalAssessments = doctorHistory.length;

  // RISK DISTRIBUTION
  const riskDistribution = useMemo(() => {
    const counts = {
      High: 0,
      Moderate: 0,
      Low: 0,
      "Not available": 0
    };

    completedAssessments.forEach((item) => {
      const risk = String(
        item.riskLevel ||
        item.prediction?.risk_level ||
        item.prediction?.risk_category ||
        ""
      ).toLowerCase();

      if (risk.includes("high")) {
        counts.High += 1;
      } else if (risk.includes("moderate")) {
        counts.Moderate += 1;
      } else if (risk.includes("low")) {
        counts.Low += 1;
      } else {
        counts["Not available"] += 1;
      }
    });

    return counts;
  }, [completedAssessments]);

  // EXPORT PATIENT ASSESSMENT REPORT
  const downloadAssessmentReport = () => {
    if (doctorHistory.length === 0) {
      alert("No assessment records are available to export.");
      return;
    }

    const headers = [
      "Patient Name",
      "Patient Email",
      "Age",
      "Gender",
      "Pregnancy Status",
      "Glucose",
      "Blood Pressure",
      "Skin Thickness",
      "Insulin",
      "BMI",
      "Diabetes Pedigree",
      "Risk Level",
      "Prediction Status",
      "Assessment Date",
      "Created By"
    ];

    const rows = doctorHistory.map((item) => [
      item.patientName,
      item.patientEmail,
      item.age,
      item.gender,
      item.pregnancyStatus,
      item.glucose,
      item.bloodPressure,
      item.skinThickness,
      item.insulin,
      item.bmi,
      item.diabetesPedigree,
      item.riskLevel || item.prediction?.risk_level,
      item.predictionStatus,
      item.dateISO || item.createdAt || item.date,
      item.createdByEmail || currentUser.email
    ]);

    downloadCSV(
      headers,
      rows,
      "HealthAI_Patient_Assessment_Report.csv"
    );
  };

  // EXPORT RISK DISTRIBUTION REPORT
  const downloadRiskReport = () => {
    const rows = [
      ["Risk Category", "Number of Assessments"],
      ...Object.entries(riskDistribution)
    ];

    downloadCSV(
      ["Risk Category", "Number of Assessments"],
      rows.slice(1),
      "HealthAI_Risk_Distribution_Report.csv"
    );
  };

  // EXPORT HEALTH INDICATOR REPORT
  const downloadHealthReport = () => {
    if (doctorHistory.length === 0) {
      alert("No assessment records are available to export.");
      return;
    }

    const headers = [
      "Patient Name",
      "Age",
      "Gender",
      "Glucose (mg/dL)",
      "Blood Pressure (mm Hg)",
      "BMI (kg/m2)",
      "Insulin (mu U/mL)",
      "Skin Thickness (mm)",
      "Diabetes Pedigree Function"
    ];

    const rows = doctorHistory.map((item) => [
      item.patientName,
      item.age,
      item.gender,
      item.glucose,
      item.bloodPressure,
      item.bmi,
      item.insulin,
      item.skinThickness,
      item.diabetesPedigree
    ]);

    downloadCSV(
      headers,
      rows,
      "HealthAI_Health_Indicators_Report.csv"
    );
  };

  // PRINT REPORTS
  const handlePrint = () => {
    window.print();
  };

  // PREVENT UNAUTHORIZED ACCESS
  if (!currentUser || currentUser.role !== "doctor") {
    return null;
  }

  const reports = [
    {
      title: "Patient Assessment Summary",
      description:
        "Download the saved patient assessment records created by this doctor.",
      date: `${totalAssessments} saved records`,
      type: "Assessment",
      action: downloadAssessmentReport
    },
    {
      title: "Risk Distribution Report",
      description:
        "Download the distribution of completed model-estimated risk categories.",
      date: `${completedAssessments.length} completed assessments`,
      type: "Analytics",
      action: downloadRiskReport
    },
    {
      title: "Health Indicator Report",
      description:
        "Download the recorded patient health measurements.",
      date: "Prototype records",
      type: "Health Data",
      action: downloadHealthReport
    }
  ];

  return (
    <div className="reports-page">

      {/* HEADER */}
      <header className="reports-header">
        <div>
          <span className="reports-tag">
            HEALTHCARE ANALYTICS
          </span>

          <h1>Reports</h1>

          <p>
            View and explore healthcare assessment summaries.
          </p>
        </div>

        <div className="reports-header-icon">
          <FileText size={30} />
        </div>
      </header>

      {/* NOTICE */}
      <div className="reports-notice">
        <Info size={19} />

        <p>
          This page displays model comparison metrics from the backend
          and reports generated from saved prototype records.
          These are educational estimates, not clinically validated results.
        </p>
      </div>

      {/* STATISTICS */}
      <div className="reports-stats">

        <div className="report-stat-card">
          <div className="report-stat-icon">
            <Users size={21} />
          </div>

          <p>Total Assessments</p>
          <h2>{totalAssessments}</h2>
          <span>Saved prototype records</span>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon purple">
            <Activity size={21} />
          </div>

          <p>Risk Analytics</p>

          <h2>
            {modelMetrics
              ? "Available"
              : isLoadingMetrics
              ? "Loading"
              : "Unavailable"}
          </h2>

          <span>Model comparison metrics</span>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon green">
            <TrendingUp size={21} />
          </div>

          <p>Completed Assessments</p>
          <h2>{completedAssessments.length}</h2>
          <span>Successful predictions</span>
        </div>

      </div>

      {/* RISK DISTRIBUTION */}
      <section className="reports-list-card">

        <div className="reports-list-heading">
          <div>
            <h2>Assessment Risk Distribution</h2>
            <p>
              Distribution based on completed saved model predictions.
            </p>
          </div>
        </div>

        <div className="reports-list">
          {Object.entries(riskDistribution).map(([risk, count]) => (
            <div className="report-row" key={risk}>
              <div className="report-details">
                <h3>{risk} Risk</h3>
                <p>{count} assessment(s)</p>
              </div>
            </div>
          ))}
        </div>

      </section>

      {/* MODEL EVALUATION */}
      <section className="reports-list-card">

        <div className="reports-list-heading">
          <div>
            <h2>Machine Learning Model Evaluation</h2>
            <p>
              Stratified hold-out test evaluation, as reported by the backend.
            </p>
          </div>
        </div>

        {modelMetrics ? (
          <>
            <p>
              <strong>Selected model:</strong>{" "}
              {modelMetrics.selected_model || "Not available"}
            </p>

            <div className="reports-list">
              {Object.entries(modelMetrics.models || {}).map(
                ([name, values]) => (
                  <div className="report-row" key={name}>
                    <div className="report-details">
                      <h3>
                        {name}
                        {name === modelMetrics.selected_model
                          ? " (Selected)"
                          : ""}
                      </h3>

                      <p>
                        Accuracy: {formatMetric(values.accuracy)}
                        {" · "}
                        Precision: {formatMetric(values.precision)}
                        {" · "}
                        Recall: {formatMetric(values.recall)}
                      </p>

                      <p>
                        F1-score: {formatMetric(values.f1_score)}
                        {" · "}
                        ROC-AUC: {formatMetric(values.roc_auc)}
                      </p>

                      <span>
                        Confusion matrix:{" "}
                        {JSON.stringify(
                          values.confusion_matrix ?? "N/A"
                        )}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>

            {Array.isArray(modelMetrics.limitations) &&
              modelMetrics.limitations.length > 0 && (
                <div className="reports-notice">
                  <Info size={19} />
                  <p>{modelMetrics.limitations.join(" ")}</p>
                </div>
              )}
          </>
        ) : (
          <p>
            {isLoadingMetrics
              ? "Loading model evaluation metrics..."
              : metricsError ||
                "Model evaluation metrics are unavailable."}
          </p>
        )}

      </section>

      {/* AVAILABLE REPORTS */}
      <section className="reports-list-card">

        <div className="reports-list-heading">
          <div>
            <h2>Available Reports</h2>
            <p>Download report files or print the reports page.</p>
          </div>
        </div>

        <div className="reports-list">

          {reports.map((report) => (
            <div className="report-row" key={report.title}>

              <div className="report-file-icon">
                <FileText size={22} />
              </div>

              <div className="report-details">
                <h3>{report.title}</h3>
                <p>{report.description}</p>

                <span>
                  {report.type} • {report.date}
                </span>
              </div>

              <button
                type="button"
                className="report-download"
                onClick={report.action}
                title={`Download ${report.title}`}
              >
                <Download size={17} />
                <span>Download CSV</span>
              </button>

            </div>
          ))}

        </div>

        <button
          type="button"
          className="report-download"
          onClick={handlePrint}
        >
          <FileText size={17} />
          <span>Print Reports Page</span>
        </button>

      </section>

      {/* DISCLAIMER */}
      <div className="reports-notice">
        <ShieldCheck size={19} />

        <p>
          HealthAI is an academic project prototype. Model metrics and
          risk categories are not medical diagnoses and should not be
          used to make treatment decisions.
        </p>
      </div>

      {/* FOOTER */}
      <footer className="reports-footer">
        © 2026 HealthAI. Academic Project Prototype.
      </footer>

    </div>
  );
}

export default Reports;
