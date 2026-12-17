// Classes & Live Registration Logic (Search, Filter, Pagination, Details Modal & Enrollment)
import { ClassesAPI, MembersAPI, BookingsAPI } from "../services/api.js";
import { Modal } from "./components/modal.js";

const searchInput = document.getElementById("search-classes");
const categorySelect = document.getElementById("filter-category");
const coachSelect = document.getElementById("filter-coach");
const summaryEl = document.getElementById("classes-summary");
const loadingEl = document.getElementById("classes-loading");
const errorEl = document.getElementById("classes-error");
const classesListEl = document.getElementById("classes-list");
const loadMoreBtn = document.getElementById("load-more-btn");

const detailsModal = new Modal("classModal");
const modalBodyEl = document.querySelector("#classModal [data-modal-body]");

const PAGE_SIZE = 6;
let allClasses = [];
let filteredClasses = [];
let visibleCount = PAGE_SIZE;
let activeClassId = null;

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Populate Coach dropdown dynamically from fetched classes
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

// Render currently visible slice of filtered classes
function renderClasses() {
  if (filteredClasses.length === 0) {
    classesListEl.innerHTML = `<p class="status-message">No classes match your search or filters.</p>`;
    summaryEl.textContent = "Showing 0 classes";
    summaryEl.classList.remove("hidden");
    loadMoreBtn.classList.add("hidden");
    return;
  }

  const visibleItems = filteredClasses.slice(0, visibleCount);
  summaryEl.textContent = `Showing ${visibleItems.length} of ${filteredClasses.length} classes`;
  summaryEl.classList.remove("hidden");

  classesListEl.innerHTML = visibleItems
    .map((item) => {
      const enrolledCount = Math.max(0, item.spots_total - item.spots_left);
      const isLowSpots = item.spots_left <= 3;
      const isFull = item.spots_left <= 0;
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
          </div>
          <div class="card-actions">
            <button type="button" class="btn view-details-btn" data-id="${item.id}">
              View Details &amp; Register
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  if (visibleCount < filteredClasses.length) {
    loadMoreBtn.classList.remove("hidden");
  } else {
    loadMoreBtn.classList.add("hidden");
  }
}

// Filter cached classes by keyword, category, and coach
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

  if (resetPage) {
    visibleCount = PAGE_SIZE;
  }
  renderClasses();
}

// Fetch all classes from the REST API on page load
async function loadClasses(resetPage = true) {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    allClasses = await ClassesAPI.getAll();
    populateCoachFilter(allClasses);
    applyFilters(resetPage);
  } catch (error) {
    errorEl.textContent = `Failed to load classes: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

// Build HTML for the Class Details + Live Registration Modal
function buildModalContent(item, members, bookings, feedback = null) {
  const enrolledMemberIds = new Set(bookings.map((b) => String(b.memberId)));
  const availableMembers = members.filter((m) => !enrolledMemberIds.has(String(m.id)));
  const isFull = item.spots_left <= 0;

  const feedbackHtml = feedback
    ? `<div class="status-message ${feedback.isError ? "error" : "success"}">${escapeHtml(feedback.text)}</div>`
    : "";

  const memberOptionsHtml = availableMembers.length
    ? availableMembers
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)} (${escapeHtml(m.plan)})</option>`
        )
        .join("")
    : `<option value="">All registered members are already enrolled</option>`;

  const enrolledListHtml = bookings.length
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
              Cancel
            </button>
          </li>
        `
        )
        .join("")
    : `<li class="enrolled-empty">No members registered in this session yet.</li>`;

  return `
    <div class="modal-meta">
      <span class="class-category">${escapeHtml(item.category)}</span>
      <span class="meta-pill">${escapeHtml(item.level)}</span>
      <span class="meta-pill ${item.spots_left <= 3 ? "spots-low" : "spots-ok"}">
        ${isFull ? `Class Full (${item.spots_total} / ${item.spots_total})` : `${Math.max(0, item.spots_total - item.spots_left)} / ${item.spots_total} enrolled (${item.spots_left} left)`}
      </span>
    </div>

    <p class="modal-description">${escapeHtml(item.description)}</p>

    <div class="modal-details-grid">
      <p><strong>Coach:</strong> ${escapeHtml(item.coach)}</p>
      <p><strong>Schedule:</strong> ${escapeHtml(item.schedule)}</p>
      <p><strong>Duration:</strong> ${item.duration_mins} min</p>
      <p><strong>Registered:</strong> ${bookings.length} member${bookings.length === 1 ? "" : "s"}</p>
    </div>

    ${feedbackHtml}

    <div class="booking-box">
      <h3>Register a Member for This Class</h3>
      <form id="booking-form" class="booking-form">
        <select id="booking-member-select" ${isFull || !availableMembers.length ? "disabled" : ""}>
          ${memberOptionsHtml}
        </select>
        <button type="submit" id="book-spot-btn" class="btn-primary" ${isFull || !availableMembers.length ? "disabled" : ""}>
          ${isFull ? "Class Full" : "Register Spot"}
        </button>
      </form>
    </div>

    <div class="enrolled-section">
      <h3>Registered Roster (${bookings.length})</h3>
      <ul class="enrolled-list">
        ${enrolledListHtml}
      </ul>
    </div>
  `;
}

// Fetch class details, members list, and current class bookings in parallel with Promise.all()
async function openClassDetails(id, feedback = null) {
  activeClassId = Number(id);

  if (!feedback) {
    detailsModal.open({
      title: "Loading class details...",
      contentHtml: `<p class="status-message">Fetching class schedule &amp; live registrations...</p>`
    });
  }

  try {
    const [item, members, bookings] = await Promise.all([
      ClassesAPI.getById(activeClassId),
      MembersAPI.getAll(),
      BookingsAPI.getByClass(activeClassId)
    ]);

    detailsModal.open({
      title: item.title,
      contentHtml: buildModalContent(item, members, bookings, feedback)
    });
  } catch (error) {
    detailsModal.open({
      title: "Error",
      contentHtml: `<p class="status-message error">Could not load class details: ${escapeHtml(error.message)}</p>`
    });
  }
}

// Handle class registration submission inside modal (Event Delegation)
modalBodyEl.addEventListener("submit", async (event) => {
  if (event.target.id !== "booking-form") return;
  event.preventDefault();

  const selectEl = document.getElementById("booking-member-select");
  const submitBtn = document.getElementById("book-spot-btn");
  const memberId = selectEl?.value;

  if (!memberId || !activeClassId) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Registering...";

  try {
    const result = await BookingsAPI.create({
      memberId,
      classId: activeClassId
    });

    // Update cached spots_left on the grid immediately
    const targetClass = allClasses.find((c) => Number(c.id) === activeClassId);
    if (targetClass && typeof result.spots_left === "number") {
      targetClass.spots_left = result.spots_left;
      renderClasses();
    }

    await openClassDetails(activeClassId, {
      text: `${result.booking.memberName} registered successfully!`,
      isError: false
    });
  } catch (error) {
    await openClassDetails(activeClassId, {
      text: error.message,
      isError: true
    });
  }
});

// Handle booking cancellation inside modal (Event Delegation)
modalBodyEl.addEventListener("click", async (event) => {
  const cancelBtn = event.target.closest(".cancel-booking-btn");
  if (!cancelBtn || !activeClassId) return;

  const bookingId = cancelBtn.dataset.bookingId;
  if (!confirm("Cancel this member's class registration and reopen the spot?")) return;

  cancelBtn.disabled = true;
  cancelBtn.textContent = "Cancelling...";

  try {
    const result = await BookingsAPI.remove(bookingId);

    const targetClass = allClasses.find((c) => Number(c.id) === activeClassId);
    if (targetClass && typeof result.spots_left === "number") {
      targetClass.spots_left = result.spots_left;
      renderClasses();
    }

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

// Page Filter & Card Click Listeners
searchInput.addEventListener("input", () => applyFilters(true));
categorySelect.addEventListener("change", () => applyFilters(true));
coachSelect.addEventListener("change", () => applyFilters(true));

loadMoreBtn.addEventListener("click", () => {
  visibleCount += PAGE_SIZE;
  renderClasses();
});

classesListEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".view-details-btn");
  if (!btn) return;
  openClassDetails(btn.dataset.id);
});

loadClasses();
