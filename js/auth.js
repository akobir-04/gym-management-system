// Authentication Frontend Logic for login.php & register.php (Owned by Partner 1: Akobir)
import { AuthAPI } from "../services/api.js";
import { MEMBERSHIP_PLANS } from "../config/config.js";

const feedbackEl = document.getElementById("auth-feedback");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function showAuthFeedback(message, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("hidden", "error", "success");
  feedbackEl.classList.add(isError ? "error" : "success");
}

// ==========================================
// 1. LOGIN PAGE LOGIC
// ==========================================
const loginForm = document.getElementById("login-form");
if (loginForm) {
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const submitBtn = document.getElementById("login-submit-btn");
  const errEmail = document.getElementById("error-login-email");
  const errPassword = document.getElementById("error-login-password");

  const demoAdminBtn = document.getElementById("demo-admin-btn");
  const demoMemberBtn = document.getElementById("demo-member-btn");

  demoAdminBtn?.addEventListener("click", () => {
    emailInput.value = "admin@ironpulse.gym";
    passwordInput.value = "admin123";
    feedbackEl?.classList.add("hidden");
  });

  demoMemberBtn?.addEventListener("click", () => {
    emailInput.value = "mehr@example.com";
    passwordInput.value = "member123";
    feedbackEl?.classList.add("hidden");
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    errEmail.textContent = "";
    errPassword.textContent = "";

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let isValid = true;

    if (!emailPattern.test(email)) {
      errEmail.textContent = "Please enter a valid email address.";
      isValid = false;
    }
    if (!password) {
      errPassword.textContent = "Please enter your password.";
      isValid = false;
    }

    if (!isValid) {
      showAuthFeedback("Please fix the errors above to sign in.", true);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Signing in...";

    try {
      const result = await AuthAPI.login({ email, password });
      showAuthFeedback(`Welcome back, ${result.user.name}! Redirecting...`, false);
      window.location.href = result.redirect || "index.php";
    } catch (error) {
      showAuthFeedback(error.message, true);
      submitBtn.disabled = false;
      submitBtn.textContent = "Sign In";
    }
  });
}

// ==========================================
// 2. REGISTER PAGE LOGIC (Member vs Admin)
// ==========================================
const registerForm = document.getElementById("register-form");
if (registerForm) {
  const roleSelect = document.getElementById("reg-role");
  const nameInput = document.getElementById("reg-name");
  const emailInput = document.getElementById("reg-email");
  const planSelect = document.getElementById("reg-plan");
  const adminCodeInput = document.getElementById("reg-admin-code");
  const passwordInput = document.getElementById("reg-password");
  const confirmInput = document.getElementById("reg-confirm");
  const submitBtn = document.getElementById("register-submit-btn");

  const memberPlanGroup = document.getElementById("member-plan-group");
  const adminCodeGroup = document.getElementById("admin-code-group");
  const planPreviewEl = document.getElementById("reg-plan-preview");

  const errName = document.getElementById("error-reg-name");
  const errEmail = document.getElementById("error-reg-email");
  const errPlan = document.getElementById("error-reg-plan");
  const errAdminCode = document.getElementById("error-reg-admin-code");
  const errPassword = document.getElementById("error-reg-password");
  const errConfirm = document.getElementById("error-reg-confirm");

  function renderPlanPreview() {
    if (!planPreviewEl) return;
    const planObj = MEMBERSHIP_PLANS[planSelect.value];
    if (!planObj) {
      planPreviewEl.classList.add("hidden");
      planPreviewEl.innerHTML = "";
      return;
    }
    planPreviewEl.innerHTML = `
      <div class="plan-preview-header">
        <strong>${planObj.name} Plan — $${planObj.price}/mo</strong>
        <span class="badge">${planObj.tagline}</span>
      </div>
      <ul class="plan-benefits-list">
        ${planObj.perks.map((perk) => `<li>&#10003; ${perk}</li>`).join("")}
      </ul>
    `;
    planPreviewEl.classList.remove("hidden");
  }

  function toggleRoleFields() {
    const isAdminRole = roleSelect.value === "admin";
    memberPlanGroup.classList.toggle("hidden", isAdminRole);
    adminCodeGroup.classList.toggle("hidden", !isAdminRole);
    errPlan.textContent = "";
    errAdminCode.textContent = "";
    if (!isAdminRole) renderPlanPreview();
  }

  roleSelect.addEventListener("change", toggleRoleFields);
  planSelect.addEventListener("change", renderPlanPreview);
  toggleRoleFields();

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    errName.textContent = "";
    errEmail.textContent = "";
    errPlan.textContent = "";
    errAdminCode.textContent = "";
    errPassword.textContent = "";
    errConfirm.textContent = "";

    const role = roleSelect.value;
    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const plan = planSelect.value;
    const adminCode = adminCodeInput.value.trim();
    const password = passwordInput.value;
    const confirmPassword = confirmInput.value;

    let isValid = true;
    if (name.length < 3) {
      errName.textContent = "Full name must be at least 3 characters.";
      isValid = false;
    }
    if (!emailPattern.test(email)) {
      errEmail.textContent = "Please enter a valid email address.";
      isValid = false;
    }
    if (role === "member" && !plan) {
      errPlan.textContent = "Please choose a membership plan.";
      isValid = false;
    }
    if (role === "admin" && !adminCode) {
      errAdminCode.textContent = "Admin Invite Code is required for staff registration.";
      isValid = false;
    }
    if (password.length < 6) {
      errPassword.textContent = "Password must be at least 6 characters.";
      isValid = false;
    }
    if (password !== confirmPassword) {
      errConfirm.textContent = "Passwords do not match.";
      isValid = false;
    }

    if (!isValid) {
      showAuthFeedback("Please fix the highlighted errors.", true);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Creating account...";

    try {
      const result = await AuthAPI.register({
        role,
        name,
        email,
        plan,
        adminCode,
        password
      });
      showAuthFeedback(`Account created! Welcome, ${result.user.name}. Redirecting...`, false);
      window.location.href = result.redirect || "index.php";
    } catch (error) {
      showAuthFeedback(error.message, true);
      submitBtn.disabled = false;
      submitBtn.textContent = "Create Account";
    }
  });
}
