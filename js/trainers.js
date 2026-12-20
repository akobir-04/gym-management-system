// Role-Aware Trainers & Coaches Logic (Owned by Partner 2: Mehrowar)
import { AuthAPI, TrainersAPI, ClassesAPI } from "../services/api.js";

const loadingEl = document.getElementById("trainers-loading");
const errorEl = document.getElementById("trainers-error");
const trainersListEl = document.getElementById("trainers-list");
const searchInput = document.getElementById("search-trainers");
const specialtyFilter = document.getElementById("filter-specialty");

const formEl = document.getElementById("trainer-form");
const feedbackEl = document.getElementById("trainer-feedback");
const submitBtn = document.getElementById("trainer-submit-btn");

const nameInput = document.getElementById("trainer-name");
const emailInput = document.getElementById("trainer-email");
const specialtyInput = document.getElementById("trainer-specialty");
const experienceInput = document.getElementById("trainer-experience");
const certInput = document.getElementById("trainer-cert");
const availabilityInput = document.getElementById("trainer-availability");
const bioInput = document.getElementById("trainer-bio");

const errName = document.getElementById("error-trainer-name");
const errEmail = document.getElementById("error-trainer-email");
const errSpecialty = document.getElementById("error-trainer-specialty");
const errExperience = document.getElementById("error-trainer-experience");

let isAdminUser = false;
let trainersCache = [];
let classesCache = [];

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getInitials(name) {
  return String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function showFeedback(message, isError = false) {
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("hidden", "error", "success");
  feedbackEl.classList.add(isError ? "error" : "success");
}

function renderTrainers(trainers) {
  if (trainers.length === 0) {
    trainersListEl.innerHTML = `<p class="status-message">No trainers match your search or specialty filter.</p>`;
    return;
  }

  trainersListEl.innerHTML = trainers
    .map((trainer) => {
      const assignedClasses = classesCache.filter(
        (c) => String(c.coach).toLowerCase() === String(trainer.name).toLowerCase()
      );

      const classesHtml = assignedClasses.length
        ? `<ul class="trainer-classes-list">
            ${assignedClasses
          .map(
            (c) => `
              <li>
                <strong>${escapeHtml(c.title)}</strong>
                <span>${escapeHtml(c.schedule)}</span>
              </li>`
          )
          .join("")}
          </ul>`
        : `<p class="enrolled-empty">No classes currently assigned.</p>`;

      return `
        <article class="card trainer-card" data-id="${escapeHtml(trainer.id)}">
          <div class="member-card-header">
            <div class="trainer-identity">
              <div class="trainer-avatar" aria-hidden="true">${escapeHtml(getInitials(trainer.name))}</div>
              <div>
                <h3>${escapeHtml(trainer.name)}</h3>
                <small class="attendance-time">${escapeHtml(trainer.certification)}</small>
              </div>
            </div>
            <span class="badge">${escapeHtml(trainer.specialty)}</span>
          </div>

          <p class="trainer-bio">${escapeHtml(trainer.bio)}</p>

          <div class="class-meta-row">
            <span class="meta-pill">${trainer.experienceYears} yr${trainer.experienceYears === 1 ? "" : "s"} exp</span>
            <span class="meta-pill">${assignedClasses.length} class${assignedClasses.length === 1 ? "" : "es"}</span>
          </div>

          <p class="trainer-info-line"><strong>Availability:</strong> ${escapeHtml(trainer.availability)}</p>
          <p class="trainer-info-line"><strong>Email:</strong> ${escapeHtml(trainer.email)}</p>


          <div class="trainer-classes-box">
            <h4>Assigned Classes</h4>
            ${classesHtml}
          </div>

          <div class="card-actions">
            <a href="classes.php" class="btn-outline btn-sm">View Schedule</a>
            ${isAdminUser
          ? `<button type="button" class="btn-danger btn-sm remove-trainer-btn" data-id="${escapeHtml(trainer.id)}">Remove</button>`
          : ""
        }
          </div>
        </article>
      `;
    })
    .join("");
}

function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const specialty = specialtyFilter.value;

  const filtered = trainersCache.filter((t) => {
    const matchesSearch =
      t.name.toLowerCase().includes(query) ||
      t.specialty.toLowerCase().includes(query) ||
      (t.certification || "").toLowerCase().includes(query);
    const matchesSpecialty = specialty === "all" || t.specialty === specialty;
    return matchesSearch && matchesSpecialty;
  });

  renderTrainers(filtered);
}

async function loadTrainers() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const [auth, trainers, classes] = await Promise.all([
      AuthAPI.me(),
      TrainersAPI.getAll(),
      ClassesAPI.getAll()
    ]);
    isAdminUser = auth.user?.role === "admin";
    trainersCache = trainers;
    classesCache = classes;
    applyFilters();
  } catch (error) {
    errorEl.textContent = `Failed to load trainers: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

function validateTrainerForm(name, email, specialty, experienceYears) {
  errName.textContent = "";
  errEmail.textContent = "";
  errSpecialty.textContent = "";
  errExperience.textContent = "";

  let isValid = true;
  if (name.length < 3) {
    errName.textContent = "Full name must be at least 3 characters.";
    isValid = false;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errEmail.textContent = "Please enter a valid email address.";
    isValid = false;
  }
  if (!specialty) {
    errSpecialty.textContent = "Please select a primary specialty.";
    isValid = false;
  }
  if (Number.isNaN(experienceYears) || experienceYears < 0 || experienceYears > 50) {
    errExperience.textContent = "Enter experience between 0 and 50 years.";
    isValid = false;
  }
  return isValid;
}

if (formEl) {
  formEl.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const specialty = specialtyInput.value;
    const experienceYears = Number(experienceInput.value);
    const certification = certInput.value.trim();
    const availability = availabilityInput.value.trim();
    const bio = bioInput.value.trim();

    if (!validateTrainerForm(name, email, specialty, experienceYears)) {
      showFeedback("Please fix the highlighted fields before adding a trainer.", true);
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Adding...";

    try {
      await TrainersAPI.create({
        name,
        email,
        specialty,
        experienceYears,
        certification,
        availability,
        bio
      });
      formEl.reset();
      experienceInput.value = "2";
      showFeedback(`${name} added to the coaching team!`, false);
      await loadTrainers();
    } catch (error) {
      showFeedback(`Could not add trainer: ${error.message}`, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Add Trainer";
    }
  });
}

trainersListEl.addEventListener("click", async (event) => {
  const removeBtn = event.target.closest(".remove-trainer-btn");
  if (!removeBtn || !isAdminUser) return;

  const id = removeBtn.dataset.id;
  if (!confirm("Remove this trainer from the coaching staff?")) return;


  try {
    await TrainersAPI.remove(id);
    showFeedback("Trainer removed successfully.", false);
    await loadTrainers();
  } catch (error) {
    showFeedback(`Remove failed: ${error.message}`, true);
  }
});

searchInput.addEventListener("input", applyFilters);
specialtyFilter.addEventListener("change", applyFilters);

loadTrainers();
