import { MembersAPI } from "../services/api.js";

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

// 2. Local state cache so we don't make unnecessary repeated API calls
let membersCache = [];

// 3. Function to turn the members array into HTML cards on the screen
function renderMembers(members) {
  if (members.length === 0) {
    membersListEl.innerHTML = `<p class="status-message">No gym members registered yet.</p>`;
    return;
  }

  membersListEl.innerHTML = members
    .map(
      (member) => `
      <article class="card member-card" data-id="${member.id}">
        <div class="member-card-header">
          <h3>${member.name}</h3>
          <span class="badge">${member.plan}</span>
        </div>
        <p><strong>Email:</strong> ${member.email}</p>
        <p><strong>Status:</strong> ${member.status}</p>
        <p><strong>Joined:</strong> ${member.joinedDate}</p>
        <div class="card-actions">
          <button type="button" class="btn-outline edit-btn" data-id="${member.id}">Edit</button>
          <button type="button" class="btn-danger delete-btn" data-id="${member.id}">Delete</button>
        </div>
      </article>
    `
    )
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

// 4. Async function to fetch members from our PHP REST API
async function loadMembers() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const members = await MembersAPI.getAll();
    membersCache = members;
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
  // Clear old error messages first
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

// Event Delegation: Handle Edit & Delete clicks on member cards
membersListEl.addEventListener("click", async (event) => {
  const target = event.target;

  // 1. Edit Button Clicked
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
  }

  // 2. Delete Button Clicked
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
loadMembers();