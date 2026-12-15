
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Activity,
  HeartPulse,
  ShieldCheck,
  AlertTriangle,
  Download,
  RotateCcw,
  CheckCircle,
  User,
  BrainCircuit
} from "lucide-react";
import "./Result.css";

// GET LOGGED-IN USER
function getCurrentUser() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user) return null;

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
function formatAssessmentDate(patient) {
  const value =
    patient?.dateISO ||
    patient?.createdAt ||
    patient?.date;

  if (!value) return "Not available";

  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return patient.date || "Not available";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}
// DEFAULT EDUCATIONAL FOOD GUIDANCE
function getDefaultFoodGuidance(riskLevel) {
  return {
    recommendedFoods: [
      "Non-starchy vegetables",
      "Whole grains such as oats and millets",
      "Pulses, beans and lentils",
      "Suitable protein sources",
      "Whole fruits in appropriate portions"
    ],
    foodsToLimit: [
      "Sugar-sweetened beverages",
      "Frequent sweets and desserts",
      "Highly refined grains",
      "Frequent heavily processed snacks"
    ],
    notes:
      "General educational suggestions. Review individual nutritional needs before approval."
  };
}
function Result() {
  const navigate = useNavigate();

  const currentUser = useMemo(
    () => getCurrentUser(),
    []
  );

  // GET CURRENT ASSESSMENT
  let patient = {};

  try {
    patient = JSON.parse(
      sessionStorage.getItem("patientAssessment") || "{}"
    );

    if (!patient || typeof patient !== "object") {
      patient = {};
    }
  } catch (error) {
    console.error("Unable to read patient assessment:", error);
    patient = {};
  }

  const prediction = patient.prediction;
  // FOOD GUIDANCE STATE
const defaultGuidance = getDefaultFoodGuidance(
  prediction?.risk_level
);

const [recommendedFoods, setRecommendedFoods] = useState(
  defaultGuidance.recommendedFoods.join("\n")
);

const [foodsToLimit, setFoodsToLimit] = useState(
  defaultGuidance.foodsToLimit.join("\n")
);

const [guidanceNotes, setGuidanceNotes] = useState(
  defaultGuidance.notes
);

const [guidanceMessage, setGuidanceMessage] = useState("");
  const completed =
    patient.predictionStatus === "completed" &&
    Boolean(prediction);

  const explanation = Array.isArray(prediction?.explanation)
    ? prediction.explanation
    : [];

  const assessmentDate = formatAssessmentDate(patient);

  const dashboardPath =
    currentUser?.role === "patient"
      ? "/patient-dashboard"
      : "/dashboard";

  const hasAssessment = Boolean(patient.id);

  // CHECK ASSESSMENT OWNERSHIP
  const isAuthorized =
    currentUser?.role === "doctor" ||
    (
      currentUser?.role === "patient" &&
      Boolean(patient.patientEmail) &&
      Boolean(currentUser.email) &&
      patient.patientEmail.toLowerCase() ===
        currentUser.email.toLowerCase()
    );

  // REDIRECT UNAUTHENTICATED USERS
  useEffect(() => {
    if (!currentUser) {
      navigate("/", { replace: true });
    }
  }, [currentUser, navigate]);

  // PREVENT UNAUTHORIZED PATIENT ACCESS
  useEffect(() => {
    if (
      currentUser?.role === "patient" &&
      !isAuthorized
    ) {
      navigate("/patient-dashboard", {
        replace: true
      });
    }
  }, [currentUser, isAuthorized, navigate]);

  // REDIRECT IF NO ASSESSMENT EXISTS
  useEffect(() => {
    if (
      currentUser &&
      isAuthorized &&
      !hasAssessment
    ) {
      navigate(dashboardPath, {
        replace: true
      });
    }
  }, [
    currentUser,
    isAuthorized,
    hasAssessment,
    dashboardPath,
    navigate
  ]);

  // NAVIGATION
  const handleBack = () => {
    navigate(dashboardPath);
  };

  const handleNewAssessment = () => {
    navigate("/assessment");
  };
  // SAVE DOCTOR-APPROVED FOOD GUIDANCE
const handleApproveGuidance = () => {
  if (currentUser?.role !== "doctor") return;

  if (!completed || !patient.id) {
    setGuidanceMessage("A completed assessment is required.");
    return;
  }

  const guidance = {
    recommendedFoods: recommendedFoods
      .split("\n")
      .map((food) => food.trim())
      .filter(Boolean),

    foodsToLimit: foodsToLimit
      .split("\n")
      .map((food) => food.trim())
      .filter(Boolean),

    notes: guidanceNotes.trim(),
    approved: true,
    approvedBy: currentUser.email,
    approvedAt: new Date().toISOString()
  };

  if (
    guidance.recommendedFoods.length === 0 ||
    guidance.foodsToLimit.length === 0
  ) {
    setGuidanceMessage(
      "Please enter both recommended foods and foods to limit."
    );
    return;
  }

  try {
    const history = JSON.parse(
      localStorage.getItem("assessmentHistory") || "[]"
    );

    const recordExists = history.some(
      (record) => record.id === patient.id
    );

    if (!recordExists) {
      setGuidanceMessage("Assessment record was not found.");
      return;
    }

    const updatedPatient = {
      ...patient,
      dietaryGuidance: guidance
    };

    const updatedHistory = history.map((record) =>
      record.id === patient.id ? updatedPatient : record
    );

    localStorage.setItem(
      "assessmentHistory",
      JSON.stringify(updatedHistory)
    );

    sessionStorage.setItem(
      "patientAssessment",
      JSON.stringify(updatedPatient)
    );

    setGuidanceMessage(
      "Food guidance saved and approved successfully."
    );

  } catch (error) {
    console.error("Unable to save food guidance:", error);

    setGuidanceMessage(
      "Unable to save guidance. Please try again."
    );
  }
};
// ADD THE COMPLETE handleApproveGuidance FUNCTION HERE

  // WAIT FOR AUTHORIZATION
  if (
    !currentUser ||
    !isAuthorized ||
    !hasAssessment
  ) {
    return null;
  }

  return (
    <div className="result-page">

      {/* HEADER */}
      <header className="result-header">

        <button
          type="button"
          className="back-button"
          onClick={handleBack}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="result-brand">
          <HeartPulse size={25} />
          <span>HealthPredict AI</span>
        </div>

      </header>

      <main className="result-container">

        {/* PAGE HEADING */}
        <div className="result-heading">

          <span className="result-eyebrow">
            AI HEALTH ANALYSIS
          </span>

          <h1>Prediction Results</h1>

          <p>
            Review the submitted assessment and model output.
          </p>

        </div>

        {/* RISK CARD */}
        <section className="risk-card">

          <div className="risk-icon">
            <ShieldCheck size={32} />
          </div>

          <div className="risk-details">

            <span>Prediction Status</span>

            <h2>
              {completed
                ? `${prediction.risk_level} Model Probability Band`
                : "Prediction Unavailable"}
            </h2>

            <p>
              {completed
                ? prediction.result ||
                  "Prediction completed successfully."
                : "No prediction is available. Submit an assessment after starting the backend and training the model."}
            </p>

          </div>

          <div className="risk-score">

            <strong>
              {completed
                ? `${prediction.risk_percentage}%`
                : "--"}
            </strong>

            <span>Estimated probability</span>

          </div>

        </section>

        {/* RISK ASSESSMENT */}
        {completed && (
          <section className="recommendation-card">

            <h3>
              <CheckCircle size={21} />
              Risk Assessment
            </h3>

            <p>
              The model's estimated probability band is:
              <strong> {prediction.risk_level}</strong>.
              This is an educational model output, not a medical diagnosis.
            </p>

          </section>
        )}

        {/* PATIENT DETAILS */}
        <section className="patient-details-card">

          <div className="patient-card-heading">

            <div className="patient-heading-icon">
              <User size={21} />
            </div>

            <div>
              <h3>Patient Information</h3>
              <p>Submitted assessment details</p>
            </div>

          </div>

          <div className="patient-details-grid">

            {[
  ["Patient ID", patient.patientId],
  ["Patient Name", patient.patientName],
  ["Age", patient.age],
  ["Gender", patient.gender],
  ["Pregnancy Status", patient.pregnancyStatus],
  ["Assessment Date", assessmentDate],
  [
    "Glucose",
    patient.glucose == null
      ? null
      : `${patient.glucose} mg/dL`
  ],
  [
    "Blood Pressure",
    patient.bloodPressure == null
      ? null
      : `${patient.bloodPressure} mm Hg`
  ],
  [
    "Skin Thickness",
    patient.skinThickness == null
      ? null
      : `${patient.skinThickness} mm`
  ],
  [
    "Insulin",
    patient.insulin == null
      ? null
      : `${patient.insulin} mu U/mL`
  ],
  ["BMI", patient.bmi],
  ["Diabetes Pedigree Function", patient.diabetesPedigree]
].map(([label, value]) => (
  <div key={label}>
    <span>{label}</span>
    <strong>{value ?? "Not provided"}</strong>
  </div>
))}

          </div>

        </section>
        {currentUser?.role === "doctor" && patient.patientId && (
  <div className="recommendation-card">
    <h3>
      <CheckCircle size={21} />
      Patient Registration Successful
    </h3>

    <p>
      Please share this permanent Patient ID with the patient.
      They can use it when accessing their HealthAI account.
    </p>

    <h2>{patient.patientId}</h2>

    <button
      type="button"
      className="primary-result-button"
      onClick={async () => {
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(patient.patientId);
          } else {
            const field = document.createElement("textarea");
            field.value = patient.patientId;
            field.style.position = "fixed";
            field.style.opacity = "0";
            document.body.appendChild(field);
            field.select();
            const copied = document.execCommand("copy");
            document.body.removeChild(field);
            if (!copied) throw new Error("Copy failed");
          }
          window.alert("Patient ID copied successfully.");
        } catch {
          window.alert("Unable to copy. Please copy the Patient ID manually.");
        }
      }}
    >
      Copy Patient ID
    </button>
  </div>
)}
        {/* SHAP EXPLANATION */}
        {completed && (
          <section className="recommendation-card">

            <h3>
              <BrainCircuit size={21} />
              Individual Prediction Explanation (SHAP)
            </h3>

            {explanation.length > 0 ? (

              <ul>
                {explanation.slice(0, 8).map((item, index) => {

                  const impact = Number(item.impact);

                  return (
                    <li key={`${item.feature}-${index}`}>

                      <strong>
                        {item.feature}
                      </strong>:

                      {" "}
                      contribution{" "}

                      {Number.isFinite(impact)
                        ? impact.toFixed(4)
                        : "Not available"}

                      {impact > 0
                        ? " (positive contribution)"
                        : impact < 0
                        ? " (negative contribution)"
                        : " (no contribution)"}

                    </li>
                  );
                })}
              </ul>

            ) : (

              <p>
                SHAP explanation could not be generated
                for this prediction.
              </p>

            )}

          </section>
        )}
        {/* FOOD AND DIETARY GUIDANCE */}
{completed && currentUser?.role === "doctor" && (
  <section className="recommendation-card">

    <h3>
      <HeartPulse size={21} />
      Food & Dietary Guidance
    </h3>

    <p>
      Review and edit these general educational suggestions
      before approving them for the patient.
    </p>

    <div className="food-guidance-editor">

      <label>
        Recommended Foods
      </label>

      <textarea
        rows={6}
        value={recommendedFoods}
        onChange={(e) => {
          setRecommendedFoods(e.target.value);
          setGuidanceMessage("");
        }}
        placeholder="Enter one food per line"
      />

      <label>
        Foods to Limit
      </label>

      <textarea
        rows={5}
        value={foodsToLimit}
        onChange={(e) => {
          setFoodsToLimit(e.target.value);
          setGuidanceMessage("");
        }}
        placeholder="Enter one food per line"
      />

      <label>
        Additional Instructions
      </label>

      <textarea
        rows={3}
        value={guidanceNotes}
        onChange={(e) => {
          setGuidanceNotes(e.target.value);
          setGuidanceMessage("");
        }}
        placeholder="Enter additional educational guidance"
      />

      <button
        type="button"
        className="primary-result-button"
        onClick={handleApproveGuidance}
      >
        <ShieldCheck size={18} />
        Approve & Save Food Guidance
      </button>

      {guidanceMessage && (
        <p role="status">
          {guidanceMessage}
        </p>
      )}

    </div>

  </section>
)}
        {/* RESULT INFORMATION */}

        <section className="result-grid">

          <div className="result-info-card">

            <div className="info-card-icon">
              <Activity size={22} />
            </div>

            <h3>Prediction Summary</h3>

            <p>
              The percentage is the model-estimated probability
              for the positive diabetes class in the selected
              dataset, not a diagnosis.
            </p>

          </div>

          <div className="result-info-card">

            <div className="info-card-icon">
              <AlertTriangle size={22} />
            </div>

            <h3>Health Guidance</h3>

            <p>
              This academic prototype is not clinically validated.
              Consult a qualified healthcare professional for
              assessment and medical decisions.
            </p>

          </div>

        </section>

        {/* ACTION BUTTONS */}
        <div className="result-actions">

          <button
            type="button"
            className="secondary-result-button"
            onClick={handleNewAssessment}
          >
            <RotateCcw size={18} />
            New Assessment
          </button>

          <button
            type="button"
            className="primary-result-button"
            onClick={() => window.print()}
          >
            <Download size={18} />
            Print Result
          </button>

        </div>

        {/* DISCLAIMER */}
        <p className="result-disclaimer">
          Disclaimer: Educational demonstration only. The model was trained on 768 women aged 21 and above of Pima Indian heritage. It is not validated for men, people under 21, pregnant patients, or other populations. The displayed probability bands are illustrative, not clinically validated, and must not be used for diagnosis, treatment, or clinical decisions.
        </p>

      </main>

    </div>
  );
}

export default Result;
