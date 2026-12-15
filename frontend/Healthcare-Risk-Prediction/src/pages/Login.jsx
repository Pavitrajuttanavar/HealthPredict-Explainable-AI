
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  HeartPulse,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Activity,
  BrainCircuit,
  User,
  UserPlus,
  LogIn,
  CheckCircle,
  KeyRound,
  ArrowLeft,
  Stethoscope,
  Users,
  AlertCircle,
  IdCard
} from "lucide-react";

import "./Login.css";

function Login() {
  const [role, setRole] = useState("doctor");
  const navigate = useNavigate();

  const [authMode, setAuthMode] = useState("login");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [patientId, setPatientId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [forgotEmail, setForgotEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const [loginError, setLoginError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [rememberMe, setRememberMe] = useState(false);

  // GET REGISTERED USERS
  const getRegisteredUsers = () => {
    try {
      const users = JSON.parse(
        localStorage.getItem("healthAIUsers") || "[]"
      );

      return Array.isArray(users) ? users : [];
    } catch {
      return [];
    }
  };

  // GET DOCTOR-CREATED PATIENT PROFILES
  const getPatientProfiles = () => {
    try {
      const profiles = JSON.parse(
        localStorage.getItem("patientProfiles") || "[]"
      );

      return Array.isArray(profiles) ? profiles : [];
    } catch {
      return [];
    }
  };

  // SWITCH AUTHENTICATION MODE
  const switchMode = (mode) => {
    setAuthMode(mode);

    setLoginError("");
    setSuccessMessage("");

    setPassword("");
    setConfirmPassword("");
    setNewPassword("");
    setConfirmNewPassword("");

    setShowPassword(false);
    setShowConfirmPassword(false);

    if (mode === "signup") {
      setName("");
      setPatientId("");
    }
  };

  // OPEN FORGOT PASSWORD
  const openForgotPassword = () => {
    setForgotEmail(email);
    setNewPassword("");
    setConfirmNewPassword("");

    setLoginError("");
    setSuccessMessage("");

    setShowPassword(false);
    setShowConfirmPassword(false);

    setAuthMode("forgot");
  };

  // ROLE SELECTION
  const handleRoleChange = (selectedRole) => {
    if (!["doctor", "patient"].includes(selectedRole)) return;

    setRole(selectedRole);
    setLoginError("");
    setSuccessMessage("");
  };

  // SIGN IN
  const handleLogin = (e) => {
    e.preventDefault();
    setLoginError("");
    setSuccessMessage("");

    const normalizedName = name.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPatientId = patientId.trim().toUpperCase();

    if (!password) {
      setLoginError("Please enter your password.");
      return;
    }

    if (role === "patient" && !normalizedPatientId) {
      setLoginError("Please enter your Patient ID.");
      return;
    }

    if (role === "doctor" && (!normalizedName || !normalizedEmail)) {
      setLoginError("Please enter your name, email address and password.");
      return;
    }

    try {
      const users = getRegisteredUsers();
      console.log("Selected role:", role);
console.log("Entered name:", normalizedName);
console.log("Entered Patient ID:", normalizedPatientId);
console.log("Registered users:", users);
      const registeredUser = users.find((user) => {
        const userRole = user.role || "doctor";

        const nameMatches = role === "patient"
          ? true
          : user.name?.trim().toLowerCase() === normalizedName;

        const passwordMatches = user.password === password;
        const roleMatches = userRole === role;
        const emailMatches = role === "patient"
          ? true
          : user.email?.trim().toLowerCase() === normalizedEmail;
        const patientIdMatches = role === "patient"
          ? String(user.patientId || "").trim().toUpperCase() === normalizedPatientId
          : true;

        return nameMatches && passwordMatches && roleMatches && emailMatches && patientIdMatches;
      });

      if (!registeredUser) {
        setLoginError(
          role === "patient"
            ? "Account not found or incorrect Patient ID or password."
            : "Account not found or incorrect name, email address or password."
        );
        return;
      }

      const loggedInUser = {
        ...registeredUser,
        role: registeredUser.role || "doctor",
        rememberMe
      };

      // REMOVE PASSWORD FROM ACTIVE SESSION
      delete loggedInUser.password;

      // PRESERVE EXISTING PROFILE PHOTO
      const normalizedUserEmail =
        registeredUser.email?.trim().toLowerCase();

      const profileKey = normalizedUserEmail
        ? `healthAIProfile_${normalizedUserEmail}`
        : `healthAIProfile_${registeredUser.accountId}`;

      let savedProfile = {};

      try {
        savedProfile = JSON.parse(
          localStorage.getItem(profileKey) || "{}"
        ) || {};
      } catch {
        savedProfile = {};
      }

      loggedInUser.name =
        savedProfile.name || registeredUser.name || "";

      loggedInUser.photo =
        savedProfile.photo || registeredUser.photo || "";

      localStorage.setItem(
        "healthAIUser",
        JSON.stringify(loggedInUser)
      );

      navigate(
        loggedInUser.role === "patient"
          ? "/patient-dashboard"
          : "/dashboard",
        { replace: true }
      );

    } catch (error) {
      console.error("Login error:", error);
      setLoginError("Unable to sign in. Please try again.");
    }
  };

  // SIGN UP
  const handleSignup = (e) => {
    e.preventDefault();

    setLoginError("");
    setSuccessMessage("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPatientId = patientId.trim().toUpperCase();

    if (!normalizedName || !password || !confirmPassword) {
      setLoginError("Name and password fields are required.");
      return;
    }

    if (role === "patient" && !normalizedPatientId) {
      setLoginError("Patient ID is required for patient registration.");
      return;
    }

    if (normalizedName.length > 80) {
      setLoginError("Name must contain fewer than 80 characters.");
      return;
    }

    if (
      normalizedEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      setLoginError("Please enter a valid email address.");
      return;
    }

    if (password.length < 6) {
      setLoginError("Password must contain at least 6 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setLoginError("Passwords do not match.");
      return;
    }

    try {
      const users = getRegisteredUsers();
      const profiles = getPatientProfiles();

      // CHECK DUPLICATE NAME
      const nameExists = users.some(
        (user) =>
          (user.role || "doctor") === role &&
          user.name?.trim().toLowerCase() ===
            normalizedName.toLowerCase()
      );

      if (nameExists) {
        setLoginError(
          "An account with this name already exists for this role. Please sign in."
        );
        return;
      }

      // CHECK DUPLICATE EMAIL
      const emailExists =
        normalizedEmail &&
        users.some(
          (user) =>
            user.email?.trim().toLowerCase() === normalizedEmail
        );

      if (emailExists) {
        setLoginError(
          "This email is already registered. Please sign in instead."
        );
        return;
      }

      // CHECK DUPLICATE PATIENT ID
      const patientIdExists =
        role === "patient" &&
        users.some(
          (user) =>
            user.role === "patient" &&
            user.patientId?.trim().toUpperCase() ===
              normalizedPatientId
        );

      if (patientIdExists) {
        setLoginError(
          "This Patient ID is already linked to an account."
        );
        return;
      }

      let linkedProfile = null;

      // VERIFY PATIENT ID AGAINST DOCTOR-CREATED PROFILE
      if (role === "patient") {
        linkedProfile = profiles.find(
          (profile) =>
            profile.patientId?.trim().toUpperCase() ===
            normalizedPatientId
        );

        if (!linkedProfile) {
          setLoginError(
            "Patient ID not found. Please check the ID provided by your doctor."
          );
          return;
        }

        // VERIFY PATIENT NAME
        if (
          linkedProfile.patientName?.trim().toLowerCase() !==
          normalizedName.toLowerCase()
        ) {
          setLoginError(
            "The name does not match the patient record. Please check your details."
          );
          return;
        }

        // VERIFY EMAIL WHEN BOTH RECORD AND SIGNUP HAVE ONE
        if (
          normalizedEmail &&
          linkedProfile.patientEmail &&
          linkedProfile.patientEmail.trim().toLowerCase() !==
            normalizedEmail
        ) {
          setLoginError(
            "The email does not match the patient record."
          );
          return;
        }

        // PREVENT LINKING ANOTHER PATIENT'S ACCOUNT
        if (linkedProfile.patientAccountId) {
          setLoginError(
            "This patient record is already linked to an account."
          );
          return;
        }
      }

      // CREATE UNIQUE ACCOUNT ID
      const accountId =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `account-${Date.now()}`;

      // CREATE USER ACCOUNT
      const newUser = {
        accountId,
        name: normalizedName,
        email: normalizedEmail,
        patientId:
          role === "patient"
            ? linkedProfile?.patientId || ""
            : "",
        password,
        role,
        photo: ""
      };

      // LINK VERIFIED PATIENT PROFILE
      if (linkedProfile) {
        const profileIndex = profiles.findIndex(
          (profile) =>
            profile.patientId === linkedProfile.patientId
        );

        profiles[profileIndex] = {
          ...profiles[profileIndex],
          patientAccountId: accountId,
          patientEmail:
            normalizedEmail ||
            profiles[profileIndex].patientEmail ||
            "",
          updatedAt: new Date().toISOString()
        };

        localStorage.setItem(
          "patientProfiles",
          JSON.stringify(profiles)
        );
      }

      // SAVE USER
      users.push(newUser);

      localStorage.setItem(
        "healthAIUsers",
        JSON.stringify(users)
      );

      // RETURN TO LOGIN
      setAuthMode("login");

      setPassword("");
      setConfirmPassword("");
      setName("");
      setPatientId("");
      setEmail(normalizedEmail);

      setShowPassword(false);
      setShowConfirmPassword(false);

      setSuccessMessage(
        `${role === "doctor" ? "Doctor" : "Patient"} account created successfully! You can now sign in.`
      );

    } catch (error) {
      console.error("Signup error:", error);

      setLoginError(
        "Unable to create your account. Please try again."
      );
    }
  };

  // FORGOT PASSWORD
  const handleForgotPassword = (e) => {
    e.preventDefault();

    setLoginError("");
    setSuccessMessage("");

    const normalizedEmail = forgotEmail.trim().toLowerCase();

    if (!normalizedEmail || !newPassword || !confirmNewPassword) {
      setLoginError("Please fill in all the required fields.");
      return;
    }

    if (newPassword.length < 6) {
      setLoginError(
        "Your new password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setLoginError("New passwords do not match.");
      return;
    }

    try {
      const users = getRegisteredUsers();

      const userIndex = users.findIndex(
        (user) =>
          user.email?.trim().toLowerCase() === normalizedEmail
      );

      if (userIndex === -1) {
        setLoginError(
          "No account found with this email address."
        );
        return;
      }

      users[userIndex] = {
        ...users[userIndex],
        password: newPassword
      };

      localStorage.setItem(
        "healthAIUsers",
        JSON.stringify(users)
      );

      setEmail(normalizedEmail);
      setPassword("");
      setNewPassword("");
      setConfirmNewPassword("");

      setShowPassword(false);
      setShowConfirmPassword(false);

      setAuthMode("login");

      setSuccessMessage(
        "Password updated successfully! Please sign in with your new password."
      );

    } catch (error) {
      console.error("Password reset error:", error);

      setLoginError(
        "Unable to reset your password. Please try again."
      );
    }
  };

  return (
    <div className="login-page">

      {/* LEFT VISUAL SECTION */}
      <section className="login-visual">

        <div className="login-brand">
          <div className="login-brand-icon">
            <HeartPulse size={26} />
          </div>

          <span>
            Health<span>AI</span>
          </span>
        </div>

        <div className="visual-content">

          <span className="visual-tag">
            <Activity size={14} />
            INTELLIGENT HEALTHCARE
          </span>

          <h1>
            Smarter insights.
            <br />
            <span>Better healthcare.</span>
          </h1>

          <p>
            An AI-powered platform for preliminary disease
            risk assessment and explainable healthcare insights.
          </p>

          <div className="visual-feature">
            <div>
              <BrainCircuit size={20} />
            </div>

            <section>
              <strong>AI-powered analysis</strong>
              <p>
                Explore health indicators with intelligent analytics.
              </p>
            </section>
          </div>

          <div className="visual-feature">
            <div>
              <ShieldCheck size={20} />
            </div>

            <section>
              <strong>Explainable predictions</strong>
              <p>
                Understand the factors behind model predictions.
              </p>
            </section>
          </div>

        </div>

        <div className="login-decoration">

          <div className="decoration-circle decoration-circle-one">
            <HeartPulse size={48} />
          </div>

          <div className="decoration-circle decoration-circle-two">
            <Activity size={30} />
          </div>

          <div className="decoration-circle decoration-circle-three">
            <ShieldCheck size={25} />
          </div>

        </div>

        <div className="visual-footer">
          AI-assisted healthcare research platform
        </div>

      </section>

      {/* RIGHT AUTHENTICATION SECTION */}
      <section className="login-form-section">

        <div className="login-form-container">

          <div className="mobile-brand">
            <HeartPulse size={25} />
            HealthAI
          </div>

          <div className="welcome-text">

            <span>
              {authMode === "login"
                ? "WELCOME BACK"
                : authMode === "signup"
                ? "JOIN HEALTHAI"
                : "ACCOUNT RECOVERY"}
            </span>

            <h2>
              {authMode === "login"
                ? "Sign in to your account"
                : authMode === "signup"
                ? "Create your account"
                : "Reset your password"}
            </h2>

            <p>
              {authMode === "login"
                ? role === "patient"
                  ? "Enter your Patient ID and password to access your dashboard."
                  : "Enter your name, registered email and password to access your dashboard."
                : authMode === "signup"
                ? role === "patient"
                  ? "Register using your name, Patient ID and password. Email is optional."
                  : "Register using your name and password. Email is optional."
                : "Enter your registered email and choose a new password."}
            </p>

          </div>

          {/* LOGIN AND SIGNUP TABS */}
          {authMode !== "forgot" && (
            <div className="auth-tabs">

              <button
                type="button"
                className={authMode === "login" ? "auth-tab active" : "auth-tab"}
                onClick={() => switchMode("login")}
              >
                <LogIn size={17} />
                Sign In
              </button>

              <button
                type="button"
                className={authMode === "signup" ? "auth-tab active" : "auth-tab"}
                onClick={() => switchMode("signup")}
              >
                <UserPlus size={17} />
                Sign Up
              </button>

            </div>
          )}

          {/* ROLE SELECTION */}
          {authMode !== "forgot" && (
            <div className="role-selection">

              <label className="role-selection-label">
                Continue as
              </label>

              <div className="auth-tabs role-tabs">

                <button
                  type="button"
                  className={role === "doctor" ? "auth-tab active" : "auth-tab"}
                  onClick={() => handleRoleChange("doctor")}
                >
                  <Stethoscope size={18} />
                  Doctor
                </button>

                <button
                  type="button"
                  className={role === "patient" ? "auth-tab active" : "auth-tab"}
                  onClick={() => handleRoleChange("patient")}
                >
                  <Users size={18} />
                  Patient
                </button>

              </div>

            </div>
          )}

          {/* ERROR AND SUCCESS MESSAGES */}
          {loginError && (
            <div className="login-error" role="alert">
              <AlertCircle size={17} />
              {loginError}
            </div>
          )}

          {successMessage && (
            <div className="login-success" role="status">
              <CheckCircle size={17} />
              {successMessage}
            </div>
          )}

          {/* SIGN IN FORM */}
          {authMode === "login" && (
            <form onSubmit={handleLogin}>

              {role === "patient" ? (
                // PATIENT SIGN IN: Patient ID and password only.
                <>
                  <label htmlFor="patient-login-id">Patient ID *</label>
                  <div className="login-input">
                    <IdCard size={18} />
                    <input
                      id="patient-login-id"
                      name="patientId"
                      type="text"
                      placeholder="Enter your Patient ID"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value.toUpperCase())}
                      autoComplete="username"
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <label>Full Name *</label>
                  <div className="login-input">
                    <User size={18} />
                    <input
                      type="text"
                      placeholder="Enter your registered name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      autoComplete="name"
                      required
                    />
                  </div>
                  <label>Email Address *</label>
                  <div className="login-input">
                    <Mail size={18} />
                    <input
                      type="email"
                      placeholder="Enter your registered email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      required
                    />
                  </div>
                </>
              )}

              <div className="password-label">
                <label>Password</label>
                <span className="password-hint">Secure sign in</span>
              </div>

              <div className="login-input">
                <Lock size={18} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div className="login-options">

                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Remember me
                </label>

                <button
                  type="button"
                  className="forgot-password-button"
                  onClick={openForgotPassword}
                >
                  Forgot Password?
                </button>

              </div>

              <button type="submit" className="login-submit">
                Sign In
                <ArrowRight size={18} />
              </button>

            </form>
          )}

          {/* SIGN UP FORM */}
          {authMode === "signup" && (
            <form onSubmit={handleSignup}>

              <label>Full Name</label>

              <div className="login-input">
                <User size={18} />

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  maxLength={80}
                  required
                />
              </div>

              {role === "patient" && (
                <>
                  <label>Patient ID *</label>

                  <div className="login-input">
                    <IdCard size={18} />

                    <input
                      type="text"
                      placeholder="Enter your Patient ID"
                      value={patientId}
                      onChange={(e) => setPatientId(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              <label>Email Address (Optional)</label>

              <div className="login-input">
                <Mail size={18} />

                <input
                  type="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>

              <label>Password</label>

              <div className="login-input">
                <Lock size={18} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label>Confirm Password</label>

              <div className="login-input">
                <Lock size={18} />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button type="submit" className="login-submit">
                Create Account
                <UserPlus size={18} />
              </button>

            </form>
          )}

          {/* FORGOT PASSWORD FORM */}
          {authMode === "forgot" && (
            <form onSubmit={handleForgotPassword}>

              <label>Registered Email Address</label>

              <div className="login-input">
                <Mail size={18} />

                <input
                  type="email"
                  placeholder="Enter your registered email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>

              <label>New Password</label>

              <div className="login-input">
                <KeyRound size={18} />

                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label="Toggle new password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <label>Confirm New Password</label>

              <div className="login-input">
                <Lock size={18} />

                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your new password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  aria-label="Toggle confirm new password visibility"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <button type="submit" className="login-submit">
                Reset Password
                <CheckCircle size={18} />
              </button>

              <button
                type="button"
                className="back-to-login"
                onClick={() => switchMode("login")}
              >
                <ArrowLeft size={16} />
                Back to Sign In
              </button>

            </form>
          )}

          {/* SWITCH LOGIN / SIGNUP */}
          {authMode !== "forgot" && (
            <p className="auth-switch-text">
              {authMode === "login"
                ? "Don't have an account?"
                : "Already registered?"}

              <button
                type="button"
                onClick={() =>
                  switchMode(authMode === "login" ? "signup" : "login")
                }
              >
                {authMode === "login" ? "Sign Up" : "Sign In"}
              </button>
            </p>
          )}

          <div className="login-security">
            <ShieldCheck size={17} />
            Secure access to your healthcare workspace
          </div>

          <p className="login-disclaimer">
            Academic project prototype. Not intended for clinical use.
          </p>

        </div>

      </section>

    </div>
  );
}

export default Login;
