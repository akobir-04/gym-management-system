// Role-Aware Classes Explorer, Admin Class CRUD, Live Booking & Wger Public Exercise API (Partner 2: Mehrowar)
import {
  AuthAPI,
  ClassesAPI,
  MembersAPI,
  BookingsAPI,
  TrainersAPI,
  ExerciseLibraryAPI
} from "../services/api.js";
import { Modal } from "./components/modal.js";

const searchInput = document.getElementById("search-classes");
const categorySelect = document.getElementById("filter-category");
const coachSelect = document.getElementById("filter-coach");
const summaryEl = document.getElementById("classes-summary");
const loadingEl = document.getElementById("classes-loading");
const errorEl = document.getElementById("classes-error");
const classesListEl = document.getElementById("classes-list");
const loadMoreBtn = document.getElementById("load-more-btn");

// Admin Create Class Form elements (only present for Admin)
const createFormEl = document.getElementById("create-class-form");
const classFormFeedbackEl = document.getElementById("class-form-feedback");
const clsTitleInput = document.getElementById("cls-title");
const clsCategoryInput = document.getElementById("cls-category");
const clsCoachInput = document.getElementById("cls-coach");
const clsScheduleInput = document.getElementById("cls-schedule");
const clsDurationInput = document.getElementById("cls-duration");
const clsCapacityInput = document.getElementById("cls-capacity");
const clsLevelInput = document.getElementById("cls-level");
const clsDescriptionInput = document.getElementById("cls-description");
const clsSubmitBtn = document.getElementById("cls-submit-btn");

// Public Exercise Library elements
const searchExercisesInput = document.getElementById("search-exercises");
const exercisesLoadingEl = document.getElementById("exercises-loading");
const exercisesErrorEl = document.getElementById("exercises-error");
const exercisesListEl = document.getElementById("exercises-list");

const detailsModal = new Modal("classModal");
const modalBodyEl = document.querySelector("#classModal [data-modal-body]");

const PAGE_SIZE = 6;
let currentUser = null;
let allClasses = [];
let filteredClasses = [];
let myBookings = [];
let allExercises = [];
let visibleCount = PAGE_SIZE;
let activeClassId = null;

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showClassFormFeedback(message, isError = false) {
  if (!classFormFeedbackEl) return;
  classFormFeedbackEl.textContent = message;
  classFormFeedbackEl.classList.remove("hidden", "error", "success");
  classFormFeedbackEl.classList.add(isError ? "error" : "success");
}

function populateCoachFilter(classes) {
  const currentValue = coachSelect.value;
  const uniqueCoaches = [...new Set(classes.map((item) => item.coach))];
  coachSelect.innerHTML =
    `<option value="all">All Coaches</option>` +
    uniqueCoaches
      .map((coach) => `<option value="${escapeHtml(coach)}">${escapeHtml(coach)}</option>`)
      .join("");
  if (uniqueCoaches.includes(currentValue)) {
    coachSelect.value = currentValue;
  }
}

async function populateAdminCoachDropdown() {
  if (!clsCoachInput) return;
  try {
    const trainers = await TrainersAPI.getAll();
    clsCoachInput.innerHTML =
      `<option value="">Select coach...</option>` +
      trainers
        .map(
          (t) =>
            `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)} (${escapeHtml(t.specialty)})</option>`
        )
        .join("");
  } catch {
    clsCoachInput.innerHTML = `<option value="Daniel Brooks">Daniel Brooks</option>`;
  }
}

function renderClasses() {
  if (filteredClasses.length === 0) {
    classesListEl.innerHTML = `<p class="status-message">No classes match your search or filters.</p>`;
    summaryEl.textContent = "Showing 0 classes";
    summaryEl.classList.remove("hidden");
    loadMoreBtn.classList.add("hidden");
    return;
  }


  const isAdmin = currentUser?.role === "admin";
  const myEnrolledClassIds = new Set(myBookings.map((b) => Number(b.classId)));
  const visibleItems = filteredClasses.slice(0, visibleCount);
  summaryEl.textContent = `Showing ${visibleItems.length} of ${filteredClasses.length} classes`;
  summaryEl.classList.remove("hidden");

  classesListEl.innerHTML = visibleItems
    .map((item) => {
      const enrolledCount = Math.max(0, item.spots_total - item.spots_left);
      const isLowSpots = item.spots_left <= 3;
      const isFull = item.spots_left <= 0;
      const isMeEnrolled = !isAdmin && myEnrolledClassIds.has(Number(item.id));
      const spotsText = isFull
        ? `Class Full (${item.spots_total} / ${item.spots_total})`
        : `${enrolledCount} / ${item.spots_total} enrolled`;

      return `
        <article class="card class-card" data-id="${item.id}">
          <div class="class-card-header">
            <h2>${escapeHtml(item.title)}</h2>
            <span class="class-category">${escapeHtml(item.category)}</span>
          </div>
          <p class="class-instructor"><strong>Coach:</strong> ${escapeHtml(item.coach)}</p>
          <p class="class-schedule"><strong>Schedule:</strong> ${escapeHtml(item.schedule)} (${item.duration_mins} min)</p>
          <p class="class-description">${escapeHtml(item.description)}</p>
          <div class="class-meta-row">
            <span class="meta-pill">${escapeHtml(item.level)}</span>
            <span class="meta-pill ${isLowSpots ? "spots-low" : "spots-ok"}">${spotsText}</span>
            ${isMeEnrolled ? `<span class="role-badge role-member">ENROLLED</span>` : ""}
          </div>
          <div class="card-actions">
            <button type="button" class="btn view-details-btn" data-id="${item.id}">
              ${isAdmin ? "Manage Roster" : isMeEnrolled ? "View / Cancel Spot" : "View & Enroll"}
            </button>
            ${isAdmin
          ? `<button type="button" class="btn-danger btn-sm delete-class-btn" data-id="${item.id}">Delete</button>`
          : ""
        }
          </div>
        </article>
      `;
    })
    .join("");

  loadMoreBtn.classList.toggle("hidden", visibleCount >= filteredClasses.length);
}

function applyFilters(resetPage = true) {
  const query = searchInput.value.trim().toLowerCase();
  const category = categorySelect.value;
  const coach = coachSelect.value;

  filteredClasses = allClasses.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(query) ||
      item.coach.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query);
    const matchesCategory = category === "all" || item.category === category;
    const matchesCoach = coach === "all" || item.coach === coach;
    return matchesSearch && matchesCategory && matchesCoach;
  });

  if (resetPage) visibleCount = PAGE_SIZE;
  renderClasses();
}

async function loadClasses(resetPage = true) {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const auth = await AuthAPI.me();
    currentUser = auth.user;

    const requests = [ClassesAPI.getAll()];
    if (currentUser?.role === "member" && currentUser.memberId) {
      requests.push(BookingsAPI.getByMember(currentUser.memberId));
    }

    const [classes, memberBookings] = await Promise.all(requests);
    allClasses = classes;
    myBookings = Array.isArray(memberBookings) ? memberBookings : [];

    populateCoachFilter(allClasses);
    applyFilters(resetPage);
  } catch (error) {
    errorEl.textContent = `Failed to load classes: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

// Build role-aware modal content (Admin: full roster + member dropdown; Member: 1-click self-enroll)
function buildModalContent(item, bookings, members = [], feedback = null) {
  const isAdmin = currentUser?.role === "admin";
  const isFull = item.spots_left <= 0;
  const enrolledCount = Math.max(0, item.spots_total - item.spots_left);


  const feedbackHtml = feedback
    ? `<div class="status-message ${feedback.isError ? "error" : "success"}">${escapeHtml(feedback.text)}</div>`
    : "";

  let actionSectionHtml = "";

  if (isAdmin) {
    const enrolledIds = new Set(bookings.map((b) => String(b.memberId)));
    const availableMembers = members.filter((m) => !enrolledIds.has(String(m.id)));
    const optionsHtml = availableMembers.length
      ? availableMembers
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.plan)})</option>`
        )
        .join("")
      : `<option value="">All registered members are already enrolled</option>`;

    const rosterHtml = bookings.length
      ? bookings
        .map(
          (b) => `
          <li class="enrolled-item">
            <div>
              <strong>${escapeHtml(b.memberName)}</strong>
              <span class="badge">${escapeHtml(b.memberPlan || "Member")}</span>
              <small class="enrolled-time">Registered: ${escapeHtml(b.bookedAt)}</small>
            </div>
            <button type="button" class="btn-danger btn-sm cancel-booking-btn" data-booking-id="${escapeHtml(b.id)}">
              Remove
            </button>
          </li>`
        )
        .join("")
      : `<li class="enrolled-empty">No members registered in this session yet.</li>`;

    actionSectionHtml = `
      <div class="booking-box">
        <h3>Enroll a Gym Member (Admin)</h3>
        <form id="booking-form" class="booking-form">
          <select id="booking-member-select" ${isFull || !availableMembers.length ? "disabled" : ""}>
            ${optionsHtml}
          </select>
          <button type="submit" id="book-spot-btn" class="btn-primary" ${isFull || !availableMembers.length ? "disabled" : ""}>
            ${isFull ? "Class Full" : "Register Spot"}
          </button>
        </form>
      </div>
      <div class="enrolled-section">
        <h3>Registered Roster (${bookings.length})</h3>
        <ul class="enrolled-list">${rosterHtml}</ul>
      </div>
    `;
  } else {
    // Member Self-Service View
    const myBooking = bookings.find(
      (b) => String(b.memberId) === String(currentUser?.memberId)
    );

    if (myBooking) {
      actionSectionHtml = `
        <div class="booking-box">
          <h3>Your Registration Status</h3>
          <p style="margin-bottom: 0.75rem; color: var(--success-color); font-weight: 600;">
            You are enrolled in this class (booked ${escapeHtml(myBooking.bookedAt)}).
          </p>
          <button type="button" class="btn-danger cancel-booking-btn" data-booking-id="${escapeHtml(myBooking.id)}">
            Cancel My Registration
          </button>
        </div>
      `;
    } else {
      actionSectionHtml = `
        <div class="booking-box">
          <h3>Reserve Your Spot</h3>
          <form id="member-self-book-form">
            <button type="submit" id="book-spot-btn" class="btn-primary" ${isFull ? "disabled" : ""}>
              ${isFull ? "Class Full" : "Enroll Myself (1-Click)"}
            </button>
          </form>
        </div>
      `;
    }
  }

  return `
    <div class="modal-meta">
      <span class="class-category">${escapeHtml(item.category)}</span>
      <span class="meta-pill">${escapeHtml(item.level)}</span>
      <span class="meta-pill ${item.spots_left <= 3 ? "spots-low" : "spots-ok"}">
        ${isFull ? `Class Full (${item.spots_total} / ${item.spots_total})` : `${enrolledCount} / ${item.spots_total} enrolled (${item.spots_left} left)`}
      </span>
    </div>

    <p class="modal-description">${escapeHtml(item.description)}</p>

    <div class="modal-details-grid">
      <p><strong>Coach:</strong> ${escapeHtml(item.coach)}</p>
      <p><strong>Schedule:</strong> ${escapeHtml(item.schedule)}</p>
      <p><strong>Duration:</strong> ${item.duration_mins} min</p>
      <p><strong>Enrolled:</strong> ${enrolledCount} member${enrolledCount === 1 ? "" : "s"}</p>
    </div>

    ${feedbackHtml}
    ${actionSectionHtml}
  `;
}


async function openClassDetails(id, feedback = null) {
  activeClassId = Number(id);

  if (!feedback) {
    detailsModal.open({
      title: "Loading class details...",
      contentHtml: `<p class="status-message">Fetching class schedule &amp; registrations...</p>`
    });
  }

  try {
    const isAdmin = currentUser?.role === "admin";
    const [item, bookings, members] = await Promise.all([
      ClassesAPI.getById(activeClassId),
      BookingsAPI.getByClass(activeClassId),
      isAdmin ? MembersAPI.getAll() : Promise.resolve([])
    ]);

    detailsModal.open({
      title: item.title,
      contentHtml: buildModalContent(item, bookings, members, feedback)
    });
  } catch (error) {
    detailsModal.open({
      title: "Error",
      contentHtml: `<p class="status-message error">Could not load class details: ${escapeHtml(error.message)}</p>`
    });
  }
}

// Admin Create Class Submission
if (createFormEl) {
  createFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errTitle = document.getElementById("error-cls-title");
    const errCat = document.getElementById("error-cls-category");
    const errCoach = document.getElementById("error-cls-coach");
    const errSched = document.getElementById("error-cls-schedule");

    errTitle.textContent = "";
    errCat.textContent = "";
    errCoach.textContent = "";
    errSched.textContent = "";

    const title = clsTitleInput.value.trim();
    const category = clsCategoryInput.value;
    const coach = clsCoachInput.value;
    const schedule = clsScheduleInput.value.trim();
    const duration_mins = Number(clsDurationInput.value) || 60;
    const spots_total = Number(clsCapacityInput.value) || 16;
    const level = clsLevelInput.value;
    const description = clsDescriptionInput.value.trim();

    let isValid = true;
    if (title.length < 3) {
      errTitle.textContent = "Class title must be at least 3 characters.";
      isValid = false;
    }
    if (!category) {
      errCat.textContent = "Select a category.";
      isValid = false;
    }
    if (!coach) {
      errCoach.textContent = "Select a coach.";
      isValid = false;
    }
    if (schedule.length < 3) {
      errSched.textContent = "Enter a schedule (e.g. Mon, Wed - 18:30).";
      isValid = false;
    }
    if (!isValid) {
      showClassFormFeedback("Please fix the highlighted errors.", true);
      return;
    }

    clsSubmitBtn.disabled = true;
    clsSubmitBtn.textContent = "Creating...";

    try {
      await ClassesAPI.create({
        title,
        category,
        coach,
        schedule,
        duration_mins,
        spots_total,
        level,
        description
      });
      createFormEl.reset();
      clsDurationInput.value = "60";
      clsCapacityInput.value = "16";
      showClassFormFeedback(`Class "${title}" scheduled successfully!`, false);
      await loadClasses(false);
    } catch (error) {
      showClassFormFeedback(`Could not create class: ${error.message}`, true);
    } finally {
      clsSubmitBtn.disabled = false;
      clsSubmitBtn.textContent = "Create Class";
    }
  });
}

// Modal Registration Submit (Both Admin & Member 1-Click)
modalBodyEl.addEventListener("submit", async (event) => {
  if (event.target.id !== "booking-form" && event.target.id !== "member-self-book-form") return;
  event.preventDefault();

  const submitBtn = document.getElementById("book-spot-btn");
  const isAdmin = currentUser?.role === "admin";
  const memberId = isAdmin
    ? document.getElementById("booking-member-select")?.value
    : currentUser?.memberId;

  if (!activeClassId || (isAdmin && !memberId)) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Enrolling...";

  try {
    const result = await BookingsAPI.create({
      memberId,
      classId: activeClassId
    });


    const targetClass = allClasses.find((c) => Number(c.id) === activeClassId);
    if (targetClass && typeof result.spots_left === "number") {
      targetClass.spots_left = result.spots_left;
    }
    if (!isAdmin && result.booking) {
      myBookings = [...myBookings, result.booking];
    }
    renderClasses();

    await openClassDetails(activeClassId, {
      text: `${result.booking.memberName} enrolled successfully!`,
      isError: false
    });
  } catch (error) {
    await openClassDetails(activeClassId, {
      text: error.message,
      isError: true
    });
  }
});

// Modal Cancel Booking
modalBodyEl.addEventListener("click", async (event) => {
  const cancelBtn = event.target.closest(".cancel-booking-btn");
  if (!cancelBtn || !activeClassId) return;

  const bookingId = cancelBtn.dataset.bookingId;
  if (!confirm("Cancel this class registration and reopen the spot?")) return;

  cancelBtn.disabled = true;
  cancelBtn.textContent = "Cancelling...";

  try {
    const result = await BookingsAPI.remove(bookingId);

    const targetClass = allClasses.find((c) => Number(c.id) === activeClassId);
    if (targetClass && typeof result.spots_left === "number") {
      targetClass.spots_left = result.spots_left;
    }
    myBookings = myBookings.filter((b) => String(b.id) !== String(bookingId));
    renderClasses();

    await openClassDetails(activeClassId, {
      text: "Registration cancelled and spot reopened.",
      isError: false
    });
  } catch (error) {
    await openClassDetails(activeClassId, {
      text: `Cancel failed: ${error.message}`,
      isError: true
    });
  }
});

// Card Click Delegation (View Details & Admin Delete Class)
classesListEl.addEventListener("click", async (event) => {
  const detailsBtn = event.target.closest(".view-details-btn");
  if (detailsBtn) {
    openClassDetails(detailsBtn.dataset.id);
    return;
  }

  const deleteBtn = event.target.closest(".delete-class-btn");
  if (deleteBtn) {
    const id = deleteBtn.dataset.id;
    if (!confirm("Delete this gym class and cancel all its bookings?")) return;
    try {
      await ClassesAPI.remove(id);
      await loadClasses(false);
    } catch (error) {
      errorEl.textContent = `Could not delete class: ${error.message}`;
      errorEl.classList.remove("hidden");
    }
  }
});

// Public External Wger Exercise API Loader
function renderExercises(list) {
  if (!exercisesListEl) return;
  if (!list.length) {
    exercisesListEl.innerHTML = `<p class="status-message">No exercises match your search.</p>`;
    return;
  }

  exercisesListEl.innerHTML = list
    .map(
      (ex) => `
      <article class="card class-card">
        <div class="class-card-header">
          <h2>${escapeHtml(ex.name)}</h2>
          <span class="class-category">${escapeHtml(ex.category)}</span>
        </div>
        <p class="class-description">${escapeHtml(ex.description.slice(0, 150))}${ex.description.length > 150 ? "..." : ""}</p>
        <div class="class-meta-row">
          ${ex.equipment.length ? `<span class="meta-pill">${escapeHtml(ex.equipment.join(", "))}</span>` : `<span class="meta-pill">Bodyweight</span>`}
          ${ex.muscles.length ? `<span class="meta-pill spots-ok">${escapeHtml(ex.muscles.slice(0, 2).join(", "))}</span>` : ""}
        </div>
      </article>
    `
    )
    .join("");
}

async function loadPublicExercises() {
  if (!exercisesLoadingEl) return;
  exercisesLoadingEl.classList.remove("hidden");
  exercisesErrorEl.classList.add("hidden");

  try {
    allExercises = await ExerciseLibraryAPI.fetchExercises();
    renderExercises(allExercises);
  } catch (error) {
    exercisesErrorEl.textContent = `Public Wger Exercise API temporarily unavailable: ${error.message}`;
    exercisesErrorEl.classList.remove("hidden");
  } finally {
    exercisesLoadingEl.classList.add("hidden");
  }
}


searchExercisesInput?.addEventListener("input", () => {
  const q = searchExercisesInput.value.trim().toLowerCase();
  const filtered = allExercises.filter(
    (ex) =>
      ex.name.toLowerCase().includes(q) ||
      ex.category.toLowerCase().includes(q) ||
      ex.equipment.some((e) => e.toLowerCase().includes(q))
  );
  renderExercises(filtered);
});

searchInput.addEventListener("input", () => applyFilters(true));
categorySelect.addEventListener("change", () => applyFilters(true));
coachSelect.addEventListener("change", () => applyFilters(true));
loadMoreBtn.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderClasses();
});

populateAdminCoachDropdown();
loadClasses();
loadPublicExercises();
