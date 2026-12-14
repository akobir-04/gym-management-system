import { MembersAPI, AttendanceAPI } from "../services/api.js";

// 1. Grab the HTML elements we need from members.php
const loadingEl = document.getElementById("members-loading");
const errorEl = document.getElementById("members-error");
const membersListEl = document.getElementById("members-list");

// Form & Validation Elements
const formEl = document.getElementById("member-form");
const formTitleEl = document.getElementById("form-title");
const feedbackEl = document.getElementById("form-feedback");
const memberIdInput = document.getElementById("member-id");
const nameInput = document.getElementById("full-name");
const emailInput = document.getElementById("email");
const planInput = document.getElementById("plan");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

const errorNameEl = document.getElementById("error-name");
const errorEmailEl = document.getElementById("error-email");
const errorPlanEl = document.getElementById("error-plan");
const searchInput = document.getElementById("search-members");
const filterPlanInput = document.getElementById("filter-plan");

// Attendance Feed Elements
const attendanceFeedEl = document.getElementById("attendance-feed");
const todayCheckinsBadgeEl = document.getElementById("today-checkins-badge");

// 2. Local state caches so we don't make unnecessary repeated API calls
let membersCache = [];
let attendanceCache = [];

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Aggregate total visits & latest check-in timestamp per member using ES6 .reduce()
function buildAttendanceStats(logs) {
  return logs.reduce((acc, log) => {
    const id = String(log.memberId);
    if (!acc[id]) {
      acc[id] = { visits: 0, lastCheckIn: log.checkedInAt };
    }
    acc[id].visits += 1;
    // logs come newest-first, so keep the newest timestamp
    if (log.checkedInAt > acc[id].lastCheckIn) {
      acc[id].lastCheckIn = log.checkedInAt;
    }
    return acc;
  }, {});
}

// Render the Recent Front-Desk Check-Ins sidebar card
function renderAttendanceFeed(logs) {
  if (!attendanceFeedEl || !todayCheckinsBadgeEl) return;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const todayCount = logs.filter((entry) => entry.date === todayStr).length;
  todayCheckinsBadgeEl.textContent = `${todayCount} today`;

  const recentLogs = logs.slice(0, 6);
  if (recentLogs.length === 0) {
    attendanceFeedEl.innerHTML = `<li class="enrolled-empty">No check-ins recorded yet.</li>`;
    return;
  }

  attendanceFeedEl.innerHTML = recentLogs
    .map(
      (entry) => `
      <li class="attendance-item">
        <div>
          <strong>${escapeHtml(entry.memberName)}</strong>
          <span class="badge">${escapeHtml(entry.memberPlan || "Member")}</span>
        </div>
        <small class="attendance-time">${escapeHtml(entry.checkedInAt)}</small>
      </li>
    `
    )
    .join("");
}

// 3. Function to turn the members array into HTML cards on the screen
function renderMembers(members) {
  if (members.length === 0) {
    membersListEl.innerHTML = `<p class="status-message">No gym members found.</p>`;
    return;
  }

  const statsByMember = buildAttendanceStats(attendanceCache);

  membersListEl.innerHTML = members
    .map((member) => {
      const stats = statsByMember[String(member.id)] || { visits: 0, lastCheckIn: null };
      const visitLabel = `${stats.visits} ${stats.visits === 1 ? "visit" : "visits"}`;
      const lastSeen = stats.lastCheckIn ? escapeHtml(stats.lastCheckIn) : "Not checked in yet";

      return `
        <article class="card member-card" data-id="${escapeHtml(member.id)}">
          <div class="member-card-header">
            <h3>${escapeHtml(member.name)}</h3>
            <span class="badge">${escapeHtml(member.plan)}</span>
          </div>
          <p><strong>Email:</strong> ${escapeHtml(member.email)}</p>
          <p><strong>Status:</strong> ${escapeHtml(member.status)}</p>
          <p><strong>Joined:</strong> ${escapeHtml(member.joinedDate)}</p>
          <p><strong>Visits:</strong> <span class="meta-pill spots-ok">${visitLabel}</span></p>
          <p><strong>Last Check-In:</strong> ${lastSeen}</p>
          <div class="card-actions">
            <button type="button" class="btn-success checkin-btn" data-id="${escapeHtml(member.id)}">Check In</button>
            <button type="button" class="btn-outline edit-btn" data-id="${escapeHtml(member.id)}">Edit</button>
            <button type="button" class="btn-danger delete-btn" data-id="${escapeHtml(member.id)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

// Filter cached members by search keyword and selected plan
function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedPlan = filterPlanInput.value;

  const filtered = membersCache.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query);
    const matchesPlan = selectedPlan === "all" || member.plan === selectedPlan;
    return matchesSearch && matchesPlan;
  });

  renderMembers(filtered);
}

searchInput.addEventListener("input", applyFilters);
filterPlanInput.addEventListener("change", applyFilters);

// 4. Async function to fetch members & attendance in parallel from our PHP REST API
async function loadMembers() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const [members, logs] = await Promise.all([
      MembersAPI.getAll(),
      AttendanceAPI.getAll()
    ]);
    membersCache = members;
    attendanceCache = logs;
    renderAttendanceFeed(attendanceCache);
    applyFilters();
  } catch (error) {
    errorEl.textContent = `Failed to load members: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

// Show green success or red error banner above the form
function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("hidden", "error", "success");
  feedbackEl.classList.add(isError ? "error" : "success");
}

// Validate form inputs before calling the API
function validateMemberForm(name, email, plan) {
  errorNameEl.textContent = "";
  errorEmailEl.textContent = "";
  errorPlanEl.textContent = "";

  let isValid = true;

  if (name.length < 3) {
    errorNameEl.textContent = "Full name must be at least 3 characters.";
    isValid = false;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    errorEmailEl.textContent = "Please enter a valid email address.";
    isValid = false;
  }

  if (!plan) {
    errorPlanEl.textContent = "Please select a membership plan.";
    isValid = false;
  }

  return isValid;
}

// Reset form back to "Create New Member" mode
function resetForm() {
  formEl.reset();
  memberIdInput.value = "";
  formTitleEl.textContent = "Register New Member";
  submitBtn.textContent = "Save Member";
  cancelEditBtn.classList.add("hidden");
  errorNameEl.textContent = "";
  errorEmailEl.textContent = "";
  errorPlanEl.textContent = "";
}

// Handle Create (POST) and Update (PUT) on form submit
formEl.addEventListener("submit", async (event) => {
  event.preventDefault();

  const existingId = memberIdInput.value;
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const plan = planInput.value;

  if (!validateMemberForm(name, email, plan)) {
    showFeedback("Please fix the highlighted errors before saving.", true);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Saving...";

  try {
    if (existingId) {
      await MembersAPI.update(existingId, { name, email, plan });
      showFeedback("Member updated successfully!", false);
    } else {
      await MembersAPI.create({ name, email, plan });
      showFeedback("New member registered successfully!", false);
    }

    resetForm();
    await loadMembers();
  } catch (error) {
    showFeedback(`Operation failed: ${error.message}`, true);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = memberIdInput.value ? "Update Member" : "Save Member";
  }
});

// Cancel Edit button resets the form
cancelEditBtn.addEventListener("click", () => {
  resetForm();
  feedbackEl.classList.add("hidden");
});

// Event Delegation: Handle Check In, Edit & Delete clicks on member cards
membersListEl.addEventListener("click", async (event) => {
  const target = event.target;

  // 1. Check In Button Clicked
  if (target.classList.contains("checkin-btn")) {
    const id = target.dataset.id;
    target.disabled = true;
    target.textContent = "Checking in...";

    try {
      const newLog = await AttendanceAPI.checkIn(id);
      attendanceCache = [newLog, ...attendanceCache];
      renderAttendanceFeed(attendanceCache);
      applyFilters();
      showFeedback(`${newLog.memberName} checked in at ${newLog.checkedInAt}!`, false);
    } catch (error) {
      showFeedback(`Check-in failed: ${error.message}`, true);
      target.disabled = false;
      target.textContent = "Check In";
    }
    return;
  }

  // 2. Edit Button Clicked
  if (target.classList.contains("edit-btn")) {
    const id = target.dataset.id;
    const member = membersCache.find((m) => m.id === id);
    if (!member) return;

    memberIdInput.value = member.id;
    nameInput.value = member.name;
    emailInput.value = member.email;
    planInput.value = member.plan;

    formTitleEl.textContent = `Edit Member: ${member.name}`;
    submitBtn.textContent = "Update Member";
    cancelEditBtn.classList.remove("hidden");
    feedbackEl.classList.add("hidden");
    formEl.scrollIntoView({ behavior: "smooth" });
    return;
  }

  // 3. Delete Button Clicked
  if (target.classList.contains("delete-btn")) {
    const id = target.dataset.id;
    const confirmed = confirm("Are you sure you want to delete this member?");
    if (!confirmed) return;

    try {
      await MembersAPI.remove(id);
      showFeedback("Member deleted successfully.", false);
      if (memberIdInput.value === id) resetForm();
      await loadMembers();
    } catch (error) {
      showFeedback(`Delete failed: ${error.message}`, true);
    }
  }
});

// 5. Run loadMembers() as soon as the page loads
loadMembers();
