
import { useState, useEffect, useMemo } from "react";
import {
  ArrowLeft,
  HeartPulse,
  User,
  Activity,
  Save,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Mail
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./Assessment.css";

const initialFormData = {
  patientName: "",
  patientEmail: "",
  age: "",
  gender: "",
  pregnancyStatus: "",
  glucose: "",
  bloodPressure: "",
  skinThickness: "",
  insulin: "",
  bmi: "",
  diabetesPedigree: ""
};

// GET LOGGED-IN USER
function getCurrentUser() {
  try {
    const user = JSON.parse(
      localStorage.getItem("healthAIUser") || "null"
    );

    if (!user?.accountId && !user?.email) return null;

    return {
      ...user,
      role: user.role || "doctor"
    };
  } catch {
    return null;
  }
}

// GET REGISTERED USERS
function getRegisteredUsers() {
  try {
    const users = JSON.parse(
      localStorage.getItem("healthAIUsers") || "[]"
    );

    return Array.isArray(users) ? users : [];
  } catch {
    return [];
  }
}
// GET PATIENT PROFILES
function getPatientProfiles() {
  try {
    const profiles = JSON.parse(
      localStorage.getItem("patientProfiles") || "[]"
    );

    return Array.isArray(profiles) ? profiles : [];
  } catch (error) {
    console.error("Unable to load patient profiles:", error);
    return [];
  }
}
// GENERATE PERMANENT PATIENT ID
function generatePatientId(profiles) {
  const currentYear = new Date().getFullYear();

  const existingNumbers = profiles
    .map((profile) => {
      const match = profile.patientId?.match(
        new RegExp(`^PT-${currentYear}-(\\d+)$`)
      );

      return match ? Number(match[1]) : 0;
    });

  const nextNumber = Math.max(0, ...existingNumbers) + 1;

  return `PT-${currentYear}-${String(nextNumber).padStart(3, "0")}`;
}
function Assessment() {
  const navigate = useNavigate();

  const currentUser = useMemo(
    () => getCurrentUser(),
    []
  );

  const [formData, setFormData] = useState(initialFormData);
const [formError, setFormError] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);
const [selectedPatientId, setSelectedPatientId] = useState("");
// PREVIEW NEXT PATIENT ID
const patientIdPreview = selectedPatientId ||
  generatePatientId(getPatientProfiles());
  // ONLY DOCTORS CAN ACCESS ASSESSMENT
  useEffect(() => {
    if (!currentUser) {
      navigate("/", { replace: true });
      return;
    }

    if (currentUser.role !== "doctor") {
      navigate("/patient-dashboard", { replace: true });
    }
  }, [currentUser, navigate]);

  // HANDLE FORM INPUTS
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
      ...(name === "gender" && value !== "Female"
        ? { pregnancyStatus: "" }
        : {})
    }));

    setFormError("");
  };
  // SELECT AN EXISTING PATIENT
const handleExistingPatientChange = (e) => {
  const patientId = e.target.value;

  setSelectedPatientId(patientId);
  setFormError("");

  if (!patientId) {
    setFormData(initialFormData);
    return;
  }

  const profiles = getPatientProfiles();

  const selectedPatient = profiles.find(
    (profile) => profile.patientId === patientId
  );

  if (!selectedPatient) {
    setFormError("Unable to find the selected patient.");
    return;
  }

  setFormData({
    ...initialFormData,
    patientName: selectedPatient.patientName || "",
    patientEmail: selectedPatient.patientEmail || "",
    age: selectedPatient.age?.toString() || "",
    gender: selectedPatient.gender || ""
  });
};

  // VALIDATE OPTIONAL NUMERIC FIELDS
  const validateOptionalNumber = (value, label) => {
    if (value === "") return true;

    if (
      !Number.isFinite(Number(value)) ||
      Number(value) < 0
    ) {
      setFormError(`Please enter a valid ${label}.`);
      return false;
    }

    return true;
  };

  // SUBMIT ASSESSMENT
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!currentUser || currentUser.role !== "doctor") {
      navigate(
        currentUser ? "/patient-dashboard" : "/",
        { replace: true }
      );
      return;
    }

    // VALIDATE PATIENT NAME
    const patientName = formData.patientName.trim();

    if (!patientName) {
      setFormError("Please enter the patient's name.");
      return;
    }

    if (patientName.length > 80) {
      setFormError("Patient name must be 80 characters or fewer.");
      return;
    }

    // OPTIONAL PATIENT ACCOUNT LINK
    // OPTIONAL PATIENT ACCOUNT LINK
const patientEmail = formData.patientEmail.trim().toLowerCase();

let linkedPatient = null;

if (patientEmail) {
  const registeredUsers = getRegisteredUsers();

  linkedPatient = registeredUsers.find(
    (user) =>
      user.role === "patient" &&
      user.email?.trim().toLowerCase() === patientEmail
  );

  if (!linkedPatient) {
    setFormError(
      "No registered patient account was found with this email. Leave it blank if the patient does not have an account."
    );
    return;
  }
}
    // CHECK SELECTED PATIENT PROFILE
const patientProfiles = getPatientProfiles();

let patientProfile = null;

if (selectedPatientId) {
  patientProfile = patientProfiles.find(
    (profile) => profile.patientId === selectedPatientId
  );

  if (!patientProfile) {
    setFormError(
      "Selected patient profile not found. Please select again."
    );
    return;
  }
}

    // VALIDATE AGE
    if (
      !formData.age ||
      !Number.isFinite(Number(formData.age)) ||
      Number(formData.age) < 21 ||
      Number(formData.age) > 120
    ) {
      setFormError("The current diabetes model supports patients aged 21 years and above only.");
      return;
    }

    // VALIDATE GENDER
    if (!formData.gender) {
      setFormError("Please select the patient's gender.");
      return;
    }

    if (formData.gender !== "Female") {
      setFormError(
        "Assessment details can be entered, but a diabetes prediction is unavailable for Male and Other because the current model was trained and evaluated only on a female cohort aged 21 and above."
      );
      return;
    }

    // VALIDATE REQUIRED MEASUREMENTS
    const requiredMeasurements = [
      { name: "glucose", label: "Glucose level" },
      { name: "bloodPressure", label: "Blood pressure" },
      { name: "bmi", label: "BMI" }
    ];

    for (const field of requiredMeasurements) {
      const value = formData[field.name];

      if (
        value === "" ||
        !Number.isFinite(Number(value)) ||
        Number(value) <= 0
      ) {
        setFormError(
          `Please enter a valid ${field.label} greater than zero.`
        );
        return;
      }
    }

    // VALIDATE OPTIONAL MEASUREMENTS
    if (
      !validateOptionalNumber(
        formData.skinThickness,
        "skin thickness"
      ) ||
      !validateOptionalNumber(
        formData.insulin,
        "insulin"
      ) ||
      !validateOptionalNumber(
        formData.diabetesPedigree,
        "diabetes pedigree function"
      )
    ) {
      return;
    }

    setIsSubmitting(true);

    try {
      const apiBase = (
        import.meta.env.VITE_API_URL ||
        "http://127.0.0.1:5000"
      ).replace(/\/$/, "");

      const predictionResponse = await fetch(
        `${apiBase}/predict`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            age: Number(formData.age),
            gender: formData.gender,
            glucose: Number(formData.glucose),
            bloodPressure: Number(formData.bloodPressure),

            skinThickness:
              formData.skinThickness === ""
                ? null
                : Number(formData.skinThickness),

            insulin:
              formData.insulin === ""
                ? null
                : Number(formData.insulin),

            bmi: Number(formData.bmi),

            diabetesPedigree:
              formData.diabetesPedigree === ""
                ? null
                : Number(formData.diabetesPedigree)
          })
        }
      );

      const predictionData = await predictionResponse.json();

      if (!predictionResponse.ok) {
        throw new Error(
          predictionData.error ||
          "The prediction service could not process this assessment."
        );
      }

      if (
        predictionData.prediction === undefined ||
        predictionData.risk_level === undefined
      ) {
        throw new Error(
          "The prediction response is incomplete. Please check the backend response."
        );
      }

      const previousHistory = JSON.parse(
        localStorage.getItem("assessmentHistory") || "[]"
      );

      if (!Array.isArray(previousHistory)) {
        throw new Error("Invalid assessment history.");
      }

     const now = new Date();

// CREATE OR UPDATE PERMANENT PATIENT PROFILE
if (patientProfile) {
  patientProfile = {
    ...patientProfile,
    patientName,
    patientEmail: patientEmail || patientProfile.patientEmail || "",
    patientAccountId:
      linkedPatient?.accountId ||
      patientProfile.patientAccountId ||
      "",
    age: Number(formData.age),
    gender: formData.gender,
    updatedAt: now.toISOString()
  };
} else {
  patientProfile = {
    patientId: generatePatientId(patientProfiles),
    patientName,
    patientEmail,
    patientAccountId: linkedPatient?.accountId || "",
    age: Number(formData.age),
    gender: formData.gender,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

// CREATE ASSESSMENT RECORD
const newAssessment = {
        ...formData,

        patientName,
patientEmail,
patientId: patientProfile.patientId,
patientAccountId: patientProfile.patientAccountId || "",

age: Number(formData.age),
        glucose: Number(formData.glucose),
        bloodPressure: Number(formData.bloodPressure),

        skinThickness:
          formData.skinThickness === ""
            ? null
            : Number(formData.skinThickness),

        insulin:
          formData.insulin === ""
            ? null
            : Number(formData.insulin),

        bmi: Number(formData.bmi),

        diabetesPedigree:
          formData.diabetesPedigree === ""
            ? null
            : Number(formData.diabetesPedigree),

        id: `${now.getTime()}-${Math.random()
          .toString(36)
          .slice(2, 9)}`,

        date: now.toLocaleDateString("en-IN"),
        dateISO: now.toISOString(),
        createdAt: now.toISOString(),

        riskLevel: predictionData.risk_level,
        predictionStatus: "completed",
        prediction: predictionData,

        createdByRole: "doctor",
        createdByEmail: currentUser.email?.trim().toLowerCase() || "",

        // Doctor must add and approve guidance separately
dietaryGuidance: null
      };

      // SAVE CURRENT ASSESSMENT
      // SAVE PATIENT PROFILE
const existingProfileIndex = patientProfiles.findIndex(
  (profile) =>
    profile.patientId === patientProfile.patientId
);

if (existingProfileIndex >= 0) {
  patientProfiles[existingProfileIndex] = patientProfile;
} else {
  patientProfiles.push(patientProfile);
}

localStorage.setItem(
  "patientProfiles",
  JSON.stringify(patientProfiles)
);
      sessionStorage.setItem(
        "patientAssessment",
        JSON.stringify(newAssessment)
      );

      // SAVE ASSESSMENT HISTORY
      localStorage.setItem(
        "assessmentHistory",
        JSON.stringify([
          ...previousHistory,
          newAssessment
        ])
      );

      // SAVE SUCCESS MESSAGE
      sessionStorage.setItem(
        "assessmentSuccess",
        `Prediction completed: ${predictionData.risk_level} estimated risk (${predictionData.risk_percentage ?? "N/A"}%).`
      );

      navigate("/result");

    } catch (error) {
      console.error("Assessment submission error:", error);

      setFormError(
        error.message ||
        "Unable to generate the prediction. Check that the backend is running and the model has been trained."
      );

    } finally {
      setIsSubmitting(false);
    }
  };

  // RESET FORM
const handleReset = () => {
  setFormData(initialFormData);
  setSelectedPatientId("");
  setFormError("");
};

  if (!currentUser || currentUser.role !== "doctor") {
    return null;
  }

  return (
    <div className="assessment-page">

      {/* HEADER */}
      <header className="assessment-header">

        <button
          type="button"
          className="back-button"
          onClick={() => navigate("/dashboard")}
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        <div className="assessment-brand">
          <HeartPulse size={25} />
          <span>
            Health<strong>AI</strong>
          </span>
        </div>

      </header>

      {/* MAIN CONTENT */}
      <main className="assessment-main">

        <div className="assessment-title">

          <span className="assessment-label">
            HEALTHCARE ANALYSIS
          </span>

          <h1>New Patient Assessment</h1>

          <p>
            Enter the patient's name and health parameters
            to generate a preliminary AI risk assessment.
          </p>

        </div>

        <form
          className="assessment-form"
          onSubmit={handleSubmit}
        >

          {/* PATIENT INFORMATION */}
          <section className="form-section">

            <div className="form-section-heading">

              <div className="form-heading-icon">
                <User size={21} />
              </div>

              <div>
                <h2>Patient Information</h2>
                <p>Enter the patient's basic details</p>
              </div>

            </div>

            <div className="form-grid">

  {/* SELECT EXISTING PATIENT */}
  {/* AUTOMATIC PATIENT ID */}
<div className="form-group">
  <label>Patient ID</label>

  <div className="patient-id-copy-row">
    <input type="text" value={patientIdPreview} readOnly />
    <button type="button" className="secondary-button" onClick={async () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(patientIdPreview);
        } else {
          const field = document.createElement("textarea");
          field.value = patientIdPreview;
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
    }}>Copy ID</button>
  </div>

  <small>
    {selectedPatientId
      ? "Existing patient's permanent ID."
      : "Automatically generated for this new patient."}
  </small>
</div>

  {/* PATIENT NAME */}
  <div className="form-group">
                <label htmlFor="patientName">
                  Patient Name *
                </label>

                <input
                  id="patientName"
                  type="text"
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  placeholder="Enter patient's full name"
                  maxLength={80}
                  autoComplete="off"
                  required
                />
              </div>

              {/* OPTIONAL PATIENT EMAIL */}
              <div className="form-group">
                <label htmlFor="patientEmail">
                  Patient Account Email (Optional)
                </label>

                <input
                  id="patientEmail"
                  type="email"
                  name="patientEmail"
                  value={formData.patientEmail}
                  onChange={handleChange}
                  placeholder="Enter registered patient email"
                  autoComplete="off"
                />

                <small>
                  Enter the email only if the patient has a HealthAI patient account. This links the assessment to their dashboard.
                </small>
              </div>

              {/* AGE */}
              <div className="form-group">
                <label htmlFor="age">Age *</label>

                <input
                  id="age"
                  type="number"
                  name="age"
                  value={formData.age}
                  onChange={handleChange}
                  placeholder="Enter age"
                  min="21"
                  max="120"
                  required
                />
              </div>

              {/* GENDER */}
              <div className="form-group">
                <label htmlFor="gender">Gender *</label>

                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select gender</option>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                  <option value="Other">Other</option>
                </select>
                <small>
                  Gender options are available for all patients. The current diabetes prediction model was trained on a female-only dataset of participants aged 21 and above, so predictions are currently available only for Female.
                </small>
              </div>

              {/* PREGNANCY STATUS */}
              {formData.gender === "Female" && (
                <div className="form-group">
                  <label htmlFor="pregnancyStatus">
                    Is the patient pregnant? *
                  </label>

                  <select
                    id="pregnancyStatus"
                    name="pregnancyStatus"
                    value={formData.pregnancyStatus}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select pregnancy status</option>
                    <option value="Yes">Yes</option>
                    <option value="No">No</option>
                  </select>
                  <small>
                    Pregnancy status is saved for patient context only; it is not used as a model feature.
                  </small>
                </div>
              )}

            </div>
          </section>

          {/* HEALTH PARAMETERS */}
          <section className="form-section">

            <div className="form-section-heading">

              <div className="form-heading-icon">
                <Activity size={21} />
              </div>

              <div>
                <h2>Health Parameters</h2>
                <p>Enter the patient's recorded measurements</p>
              </div>

            </div>

            <div className="form-grid">

              <div className="form-group">
                <label htmlFor="glucose">
                  Glucose Level (mg/dL) *
                </label>

                <input
                  id="glucose"
                  type="number"
                  name="glucose"
                  value={formData.glucose}
                  onChange={handleChange}
                  placeholder="e.g. 120"
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="bloodPressure">
                  Blood Pressure (mm Hg) *
                </label>

                <input
                  id="bloodPressure"
                  type="number"
                  name="bloodPressure"
                  value={formData.bloodPressure}
                  onChange={handleChange}
                  placeholder="e.g. 80"
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="skinThickness">
                  Skin Thickness (mm)
                </label>

                <input
                  id="skinThickness"
                  type="number"
                  name="skinThickness"
                  value={formData.skinThickness}
                  onChange={handleChange}
                  placeholder="e.g. 20"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label htmlFor="insulin">
                  Insulin (mu U/mL)
                </label>

                <input
                  id="insulin"
                  type="number"
                  name="insulin"
                  value={formData.insulin}
                  onChange={handleChange}
                  placeholder="e.g. 85"
                  min="0"
                />
              </div>

              <div className="form-group">
                <label htmlFor="bmi">
                  BMI (kg/m²) *
                </label>

                <input
                  id="bmi"
                  type="number"
                  step="0.1"
                  name="bmi"
                  value={formData.bmi}
                  onChange={handleChange}
                  placeholder="e.g. 24.5"
                  min="0"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="diabetesPedigree">
                  Diabetes Pedigree Function
                </label>

                <input
                  id="diabetesPedigree"
                  type="number"
                  step="0.001"
                  name="diabetesPedigree"
                  value={formData.diabetesPedigree}
                  onChange={handleChange}
                  placeholder="e.g. 0.500"
                  min="0"
                />
              </div>

            </div>
          </section>

          {/* INFORMATION NOTE */}
          <div className="form-note">
            <ShieldCheck size={20} />

            <p>
              Academic demonstration only. This model provides
              preliminary risk estimates from structured patient
              data. It is not clinically validated, is not a
              diagnosis, and must not guide treatment or medical
              decisions.
            </p>
          </div>

          {/* ERROR MESSAGE */}
          {formError && (
            <div className="assessment-error">
              <AlertCircle size={18} />
              <span>{formError}</span>
            </div>
          )}

          {/* ACTION BUTTONS */}
          <div className="form-actions">

            <button
              type="button"
              className="reset-button"
              onClick={handleReset}
              disabled={isSubmitting}
            >
              <RotateCcw size={17} />
              Reset Form
            </button>

            <button
              type="submit"
              className="submit-button"
              disabled={isSubmitting}
            >
              <Save size={17} />

              {isSubmitting
                ? "Submitting..."
                : "Submit Assessment"}
            </button>

          </div>

        </form>

      </main>

    </div>
  );
}

export default Assessment;
