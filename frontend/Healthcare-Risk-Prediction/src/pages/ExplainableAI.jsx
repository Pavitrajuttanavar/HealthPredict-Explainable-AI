
import { useState, useMemo, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import {
  BrainCircuit,
  Activity,
  Info,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  HeartPulse,
  ChartNoAxesColumnIncreasing,
  Stethoscope
} from "lucide-react";

import "./ExplainableAI.css";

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
    console.error("Unable to load current user:", error);
    return null;
  }
}

// LOAD SAVED ASSESSMENTS
function getAssessmentHistory() {
  try {
    const savedHistory = JSON.parse(
      localStorage.getItem("assessmentHistory") || "[]"
    );

    return Array.isArray(savedHistory)
      ? [...savedHistory].reverse()
      : [];
  } catch (error) {
    console.error("Unable to load patient history:", error);
    return [];
  }
}

function ExplainableAI() {
  const navigate = useNavigate();

  const currentUser = useMemo(
    () => getCurrentUser(),
    []
  );

  const [patients] = useState(() => getAssessmentHistory());

  const [selectedPatientId, setSelectedPatientId] = useState(() => {
    try {
      const current = JSON.parse(
        sessionStorage.getItem("patientAssessment") || "{}"
      );

      return current.id ?? "";
    } catch (error) {
      console.error("Unable to load selected patient:", error);
      return "";
    }
  });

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

  // GET SELECTED PATIENT
  const patient = useMemo(
    () =>
      patients.find(
        (item) => String(item.id) === String(selectedPatientId)
      ) || {},
    [patients, selectedPatientId]
  );

  const hasPatient =
    Boolean(selectedPatientId) &&
    Object.keys(patient).length > 0;

  // SHAP EXPLANATION
  const explanation = Array.isArray(
    patient.prediction?.explanation
  )
    ? patient.prediction.explanation
    : [];

  const hasExplanation =
    patient.predictionStatus === "completed" &&
    explanation.length > 0;

  const maxValue = Math.max(
    0.00001,
    ...explanation.map((item) =>
      Math.abs(Number(item.impact) || 0)
    )
  );

  const sortedFactors = [...explanation].sort(
    (a, b) =>
      Math.abs(Number(b.impact) || 0) -
      Math.abs(Number(a.impact) || 0)
  );

  const totalFactors = explanation.length;

  const positiveFactors = explanation.filter(
    (item) => Number(item.impact) > 0
  ).length;

  const negativeFactors = explanation.filter(
    (item) => Number(item.impact) < 0
  ).length;

  const strongestFactor = sortedFactors[0];

  // PATIENT RISK CATEGORY
  const riskText = String(
    patient.riskLevel ||
    patient.prediction?.risk_level ||
    patient.prediction?.risk_category ||
    ""
  ).toLowerCase();

  const riskCategory = riskText.includes("high")
    ? "High"
    : riskText.includes("moderate")
    ? "Moderate"
    : riskText.includes("low")
    ? "Low"
    : "Not available";

  // PATIENT MEASUREMENTS
  const patientMeasurements = [
    {
      name: "Glucose",
      value: patient.glucose,
      unit: "mg/dL"
    },
    {
      name: "Blood Pressure",
      value: patient.bloodPressure,
      unit: "mm Hg"
    },
    {
      name: "BMI",
      value: patient.bmi,
      unit: "kg/m²"
    },
    {
      name: "Insulin",
      value: patient.insulin,
      unit: "mu U/mL"
    }
  ].filter(
    (item) =>
      item.value !== null &&
      item.value !== undefined &&
      item.value !== ""
  );

  const hasGlucose =
    patient.glucose !== null &&
    patient.glucose !== undefined &&
    patient.glucose !== "";

  const hasBMI =
    patient.bmi !== null &&
    patient.bmi !== undefined &&
    patient.bmi !== "";

  const hasBloodPressure =
    patient.bloodPressure !== null &&
    patient.bloodPressure !== undefined &&
    patient.bloodPressure !== "";

  // RISK MESSAGES
  const riskMessage = {
    High:
      "The model estimates a higher risk. A healthcare professional should review the patient's results.",

    Moderate:
      "The model estimates a moderate risk. Review the measurements and discuss appropriate preventive steps with a healthcare professional.",

    Low:
      "The model estimates a lower risk. Continue routine health monitoring and discuss any concerns with a healthcare professional.",

    "Not available":
      "The risk category is unavailable. Complete a patient assessment to view risk-related insights."
  };

  // PATIENT-SPECIFIC EDUCATIONAL PRECAUTIONS
  const precautions = {
    reduce: [
      ...(hasGlucose && Number(patient.glucose) > 125
        ? [
            "Discuss the recorded glucose value with a healthcare professional.",
            "Be mindful of frequent sugary drinks and sweets."
          ]
        : [
            "Avoid excessive consumption of sugary drinks and sweets."
          ]),

      ...(hasBMI &&
      Number(patient.age) >= 20 &&
      Number(patient.bmi) >= 25
        ? [
            "Discuss the recorded BMI with a healthcare professional in the patient's overall health context."
          ]
        : []),

      "Limit highly processed foods and avoid making major diet changes without professional guidance."
    ],

    include: [
      "Include a variety of vegetables and fibre-rich foods.",
      "Choose whole fruits instead of sugary drinks.",
      "Maintain physical activity appropriate to the person's ability.",
      "Maintain a balanced daily routine and adequate sleep."
    ],

    followUp: [
      ...(hasGlucose
        ? [
            "Review the recorded glucose value and discuss whether further testing is appropriate."
          ]
        : []),

      ...(hasBMI
        ? [
            "Discuss the recorded BMI with a healthcare professional."
          ]
        : []),

      ...(hasBloodPressure
        ? [
            "Review the recorded blood pressure measurement. A single reading is not enough for diagnosis."
          ]
        : []),

      ...(riskCategory === "High"
        ? [
            "The model estimates a higher risk. Arrange professional review of the assessment."
          ]
        : riskCategory === "Moderate"
        ? [
            "The model estimates a moderate risk. Discuss appropriate preventive steps with a healthcare professional."
          ]
        : riskCategory === "Low"
        ? [
            "Continue routine health monitoring and discuss any concerns with a healthcare professional."
          ]
        : []),

      "AI predictions are educational estimates and must be interpreted by a qualified healthcare professional."
    ]
  };

  // EXPLANATION: WHY IS THIS SUGGESTION SHOWN?
  const getPrecautionReason = (item, section) => {
    if (!hasPatient) {
      return "Select a patient to view the reason for this suggestion.";
    }

    if (section === "reduce") {
      if (item.includes("glucose value")) {
        return `The patient's recorded glucose value is ${patient.glucose} mg/dL. This reminder is displayed by the project's demonstration rule, not as a medical diagnosis.`;
      }

      if (item.includes("sugary")) {
        return hasGlucose && Number(patient.glucose) > 125
          ? "This general awareness suggestion accompanies the recorded glucose value. A healthcare professional should interpret the result."
          : "This is a general educational suggestion about sugar intake, not a conclusion about the patient's glucose status.";
      }

      if (item.includes("BMI")) {
        return `The patient's recorded BMI is ${patient.bmi}. This reminder is included for professional review, not as a diagnosis.`;
      }

      return "This is a general healthy-lifestyle awareness suggestion.";
    }

    if (section === "include") {
      return "This is a general educational suggestion for supporting overall health. Its suitability should be considered in the patient's individual circumstances.";
    }

    if (section === "followUp") {
      if (item.includes("glucose")) {
        return `A glucose measurement (${patient.glucose} mg/dL) is available in this patient's assessment, so a professional review reminder is displayed.`;
      }

      if (item.includes("BMI")) {
        return `A BMI measurement (${patient.bmi}) is available in this patient's assessment, so a professional review reminder is displayed.`;
      }

      if (item.includes("blood pressure")) {
        return `A blood pressure measurement (${patient.bloodPressure} mm Hg) is available in this patient's assessment. One measurement alone cannot establish a diagnosis.`;
      }

      if (item.includes("higher risk")) {
        return "This reminder appears because the model assigned the High estimated risk category.";
      }

      if (item.includes("moderate risk")) {
        return "This reminder appears because the model assigned the Moderate estimated risk category.";
      }

      if (
        item.includes("lower risk") ||
        item.includes("routine health")
      ) {
        return "This reminder appears because the model assigned the Low estimated risk category.";
      }

      return "This reminder explains the importance of professional interpretation of AI-generated estimates.";
    }

    return "This suggestion is provided for general educational awareness.";
  };

  // RENDER A PRECAUTION WITH ITS REASON
  const renderPrecautions = (items, section) => (
    <ul>
      {items.map((item, index) => (
        <li key={index}>
          <strong>{item}</strong>

          <p className="precaution-reason">
            <Info size={14} />
            <span>
              <strong>Why this suggestion?</strong>{" "}
              {getPrecautionReason(item, section)}
            </span>
          </p>
        </li>
      ))}
    </ul>
  );

  // PREVENT UNAUTHORIZED ACCESS
  if (!currentUser || currentUser.role !== "doctor") {
    return null;
  }

  return (
    <div className="explain-page">

      {/* HEADER */}
      <header className="explain-header">
        <div>
          <span className="explain-tag">
            AI TRANSPARENCY
          </span>

          <h1>Patient Records</h1>

          <p>
            Understand how patient features influence
            the AI prediction through SHAP analysis.
          </p>
        </div>

        <div className="explain-icon">
          <BrainCircuit size={32} />
        </div>
      </header>

      {/* PATIENT SELECTION */}
      <section className="patient-selection">
        <div>
          <span className="section-label">PATIENT RECORDS</span>
          <h2>Select Patient</h2>
          <p>Choose a patient to view their AI explanation.</p>
        </div>

        <select
          value={selectedPatientId}
          onChange={(e) => {
            const selectedId = e.target.value;
            setSelectedPatientId(selectedId);

            const selectedRecord = patients.find(
              (item) => String(item.id) === String(selectedId)
            );

            if (selectedRecord) {
              sessionStorage.setItem(
                "patientAssessment",
                JSON.stringify(selectedRecord)
              );
            }
          }}
        >
          <option value="">Select a patient</option>

          {patients.map((item, index) => (
            <option
              key={item.id ?? index}
              value={String(item.id ?? "")}
              disabled={!item.id}
            >
              {item.patientName || `Patient ${index + 1}`}
              {item.age ? ` - Age ${item.age}` : ""}
              {item.gender ? ` - ${item.gender}` : ""}
            </option>
          ))}
        </select>

        {patients.length === 0 && (
          <p>No patient records found.</p>
        )}
      </section>

      {/* PATIENT INFORMATION */}
      <section className="patient-info-card">
        <div className="patient-info-heading">
          <h2>Patient Information</h2>
          <span>Selected Patient</span>
        </div>

        <div className="patient-info-grid">
          <div className="patient-info-item">
            <span>Patient Name</span>
            <strong>
              {patient.patientName || "Not available"}
            </strong>
          </div>

          <div className="patient-info-item">
            <span>Age</span>
            <strong>
              {patient.age ?? "Not available"}
            </strong>
          </div>

          <div className="patient-info-item">
            <span>Gender</span>
            <strong>
              {patient.gender || "Not available"}
            </strong>
          </div>

          {patient.gender === "Female" &&
            patient.pregnancyStatus && (
              <div className="patient-info-item">
                <span>Pregnancy Status</span>
                <strong>{patient.pregnancyStatus}</strong>
              </div>
            )}
        </div>
      </section>

      <div className="explain-notice">
        <Info size={21} />

        <p>
          {hasExplanation
            ? `Showing SHAP contributions for ${
                patient.patientName || "the selected patient"
              }.`
            : "No real SHAP explanation is available yet. Complete a patient assessment to view feature contributions."}
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <section className="explain-summary">

        <div className="summary-card">
          <div className="summary-icon">
            <Activity size={22} />
          </div>

          <div>
            <span>Total Factors</span>
            <h2>{hasExplanation ? totalFactors : "--"}</h2>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon positive-icon">
            <TrendingUp size={22} />
          </div>

          <div>
            <span>Higher Impact</span>
            <h2>{hasExplanation ? positiveFactors : "--"}</h2>
          </div>
        </div>

        <div className="summary-card">
          <div className="summary-icon negative-icon">
            <TrendingDown size={22} />
          </div>

          <div>
            <span>Lower Impact</span>
            <h2>{hasExplanation ? negativeFactors : "--"}</h2>
          </div>
        </div>

      </section>

      {/* SHAP FACTORS */}
      <section className="explain-card">

        <div className="explain-card-heading">
          <div>
            <span className="section-label">
              FEATURE ANALYSIS
            </span>

            <h2>Key Contributing Factors</h2>

            <p>
              Individual feature contributions based on SHAP values.
            </p>
          </div>

          <div className="heading-icon">
            <ChartNoAxesColumnIncreasing size={25} />
          </div>
        </div>

        {hasExplanation ? (
          <div className="factor-list">

            {sortedFactors.map((factor, index) => {
              const value = Number(factor.impact) || 0;
              const magnitude =
                (Math.abs(value) / maxValue) * 100;

              const positive = value >= 0;

              return (
                <div
                  className="factor-item"
                  key={factor.feature || index}
                >
                  <div className="factor-rank">
                    {index + 1}
                  </div>

                  <div className="factor-circle">
                    <div
                      className={`circle-progress ${
                        positive
                          ? "circle-positive"
                          : "circle-negative"
                      }`}
                      style={{
                        "--progress": `${magnitude}%`
                      }}
                    >
                      <div className="circle-inner">
                        <HeartPulse size={21} />
                      </div>
                    </div>
                  </div>

                  <div className="factor-content">

                    <div className="factor-info">
                      <strong>{factor.feature}</strong>

                      <span
                        className={`impact-badge ${
                          positive
                            ? "impact-positive"
                            : "impact-negative"
                        }`}
                      >
                        {positive ? (
                          <TrendingUp size={14} />
                        ) : (
                          <TrendingDown size={14} />
                        )}

                        {positive
                          ? "Pushes output higher"
                          : "Pushes output lower"}
                      </span>
                    </div>

                    <div className="factor-track">
                      <div
                        className={`factor-fill ${
                          positive
                            ? "fill-positive"
                            : "fill-negative"
                        }`}
                        style={{
                          width: `${Math.max(1, magnitude)}%`
                        }}
                      />
                    </div>

                    <div className="factor-bottom">
                      <span>Contribution magnitude</span>

                      <strong>{value.toFixed(4)}</strong>
                    </div>

                  </div>
                </div>
              );
            })}

          </div>
        ) : (
          <div className="empty-explanation">
            <BrainCircuit size={38} />
            <h3>Waiting for AI Explanation</h3>
            <p>
              Complete a patient assessment to see actual
              SHAP feature contributions here.
            </p>
          </div>
        )}

      </section>

      {/* STRONGEST FACTOR */}
      {hasExplanation && strongestFactor && (
        <section className="strongest-card">
          <div className="strongest-icon">
            <TrendingUp size={25} />
          </div>

          <div>
            <span>STRONGEST CONTRIBUTING FEATURE</span>

            <h3>{strongestFactor.feature}</h3>

            <p>
              This feature has the largest absolute SHAP
              contribution in the current explanation.
            </p>
          </div>
        </section>
      )}

      {/* PATIENT HEALTH INSIGHTS */}
      <section className="health-insights">

        <div className="insights-heading">
          <div>
            <span className="section-label">
              PERSONALIZED HEALTH OVERVIEW
            </span>

            <h2>Patient Health Insights</h2>

            <p>
              Understand the patient's recorded measurements
              and general health precautions.
            </p>
          </div>

          <div className="insights-heading-icon">
            <HeartPulse size={28} />
          </div>
        </div>

        {/* RISK SUMMARY */}
        <div className="risk-summary-card">
          <div>
            <span>AI ESTIMATED RISK CATEGORY</span>
            <h3>{riskCategory}</h3>
            <p>{riskMessage[riskCategory]}</p>
          </div>

          <div className="risk-summary-icon">
            <Activity size={30} />
          </div>
        </div>

        {/* PATIENT MEASUREMENTS */}
        <h3 className="insights-subtitle">
          Recorded Health Measurements
        </h3>

        <div className="measurement-grid">
          {patientMeasurements.map((item) => (
            <div className="measurement-card" key={item.name}>
              <span>{item.name}</span>
              <strong>{item.value}</strong>
              <small>{item.unit}</small>
            </div>
          ))}
        </div>

        {patientMeasurements.length === 0 && (
          <p className="insights-empty">
            No patient measurements are available.
          </p>
        )}

        {/* THINGS TO LIMIT */}
        <div className="precaution-card reduce-card">
          <div className="precaution-heading">
            <TrendingDown size={23} />
            <h3>Things to Limit</h3>
          </div>

          {renderPrecautions(precautions.reduce, "reduce")}
        </div>

        {/* HEALTHY CHOICES */}
        <div className="precaution-card include-card">
          <div className="precaution-heading">
            <CheckCircle size={23} />
            <h3>Healthy Choices to Include</h3>
          </div>

          {renderPrecautions(precautions.include, "include")}
        </div>

        {/* MEDICAL FOLLOW-UP */}
        <div className="precaution-card followup-card">
          <div className="precaution-heading">
            <Stethoscope size={23} />
            <h3>Recommended Professional Follow-up</h3>
          </div>

          {renderPrecautions(precautions.followUp, "followUp")}
        </div>

        {/* DISCLAIMER */}
        <div className="insights-disclaimer">
          <Info size={19} />

          <p>
            These suggestions are for educational awareness only.
            AI risk categories are not medical diagnoses.
            A qualified healthcare professional must interpret
            the measurements and decide on appropriate care.
            Demonstration rules used to display suggestions are
            not clinically validated thresholds.
          </p>
        </div>

      </section>

      {/* EXPLANATION INFORMATION */}
      <section className="explain-grid">

        <div className="explain-small-card">
          <div className="explain-small-icon">
            <Activity size={23} />
          </div>

          <h3>Feature Contribution</h3>

          <p>
            SHAP values indicate how each patient input
            moves the model output relative to its baseline.
          </p>
        </div>

        <div className="explain-small-card">
          <div className="explain-small-icon">
            <CheckCircle size={23} />
          </div>

          <h3>Model Transparency</h3>

          <p>
            These explanations help users understand
            model behaviour and its prediction.
          </p>
        </div>

      </section>

      {/* FOOTER */}
      <footer className="explain-footer">
        <Info size={18} />

        <span>
          SHAP explanations describe model behaviour.
          They do not establish medical causation or
          replace professional clinical judgement.
        </span>
      </footer>

    </div>
  );
}

export default ExplainableAI;
