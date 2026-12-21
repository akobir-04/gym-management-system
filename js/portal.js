// Member Personal Portal Logic (Owned by Partner 3: Imomdod)
import {
  AuthAPI,
  MembersAPI,
  BookingsAPI,
  ClassesAPI,
  AttendanceAPI,
  PaymentsAPI,
  WorkoutsAPI,
  AnnouncementsAPI
} from "../services/api.js";
import { MEMBERSHIP_PLANS } from "../config/config.js";

const announcementsBannerEl = document.getElementById("portal-announcements");
const loadingEl = document.getElementById("portal-loading");
const errorEl = document.getElementById("portal-error");
const feedbackEl = document.getElementById("portal-feedback");
const contentEl = document.getElementById("portal-content");

const passNameEl = document.getElementById("pass-name");
const passPlanBadgeEl = document.getElementById("pass-plan-badge");
const passIdEl = document.getElementById("pass-id");
const passEmailEl = document.getElementById("pass-email");
const passStatusEl = document.getElementById("pass-status");
const passJoinedEl = document.getElementById("pass-joined");
const passVisitsEl = document.getElementById("pass-visits");

const planForm = document.getElementById("plan-upgrade-form");
const planSelect = document.getElementById("portal-plan-select");
const planSaveBtn = document.getElementById("plan-save-btn");
const plansComparisonEl = document.getElementById("portal-plans-comparison");

const myBookingsListEl = document.getElementById("my-bookings-list");
const myAttendanceListEl = document.getElementById("my-attendance-list");
const myVisitsBadgeEl = document.getElementById("my-visits-badge");
const myPaymentsListEl = document.getElementById("my-payments-list");
const myPaidTotalBadgeEl = document.getElementById("my-paid-total-badge");

// Workout & PR Elements
const myPrsGridEl = document.getElementById("my-prs-grid");
const myWorkoutsBadgeEl = document.getElementById("my-workouts-badge");
const myWorkoutsListEl = document.getElementById("my-workouts-list");
const workoutFormEl = document.getElementById("workout-log-form");
const wkExerciseInput = document.getElementById("wk-exercise");
const wkWeightInput = document.getElementById("wk-weight");
const wkSetsInput = document.getElementById("wk-sets");
const wkRepsInput = document.getElementById("wk-reps");
const wkNotesInput = document.getElementById("wk-notes");
const wkSubmitBtn = document.getElementById("wk-submit-btn");

let workoutsCache = [];

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("hidden", "error", "success");
  feedbackEl.classList.add(isError ? "error" : "success");
}

function renderPlanComparison(activePlanName) {
  if (!plansComparisonEl) return;
  const tiers = Object.values(MEMBERSHIP_PLANS);

  plansComparisonEl.innerHTML = tiers
    .map((tier) => {
      const isCurrent = tier.name === activePlanName;
      return `
        <div class="plan-tier-card ${isCurrent ? "is-current" : ""}">
          <div class="plan-preview-header">
            <div>
              <strong>${escapeHtml(tier.name)} &mdash; $${tier.price}/mo</strong>
              <small class="enrolled-time">${escapeHtml(tier.tagline)}</small>
            </div>
            ${
              isCurrent
                ? `<span class="role-badge role-member">CURRENT PLAN</span>`
                : tier.badge
                  ? `<span class="badge">${escapeHtml(tier.badge)}</span>`
                  : ""
            }
          </div>
          <ul class="plan-benefits-list">
            ${tier.perks.map((perk) => `<li>&#10003; ${escapeHtml(perk)}</li>`).join("")}
          </ul>
        </div>
      `;
    })
    .join("");
}

function renderAnnouncements(items) {
  if (!announcementsBannerEl) return;
  if (!items.length) {
    announcementsBannerEl.classList.add("hidden");
    return;
  }

  announcementsBannerEl.innerHTML = items
    .slice(0, 3)
    .map(
      (a) => `
      <article class="card announcement-card">
        <div class="member-card-header" style="margin-bottom: 0.35rem;">
          <strong>${escapeHtml(a.title)}</strong>
          <span class="badge">${escapeHtml(a.category)}</span>
        </div>
        <p style="font-size: 0.92rem; color: var(--muted-color);">${escapeHtml(a.message)}</p>
        <small class="attendance-time">Posted ${escapeHtml(a.createdAt)}</small>
      </article>
    `
    )
    .join("");
  announcementsBannerEl.classList.remove("hidden");
}

function renderBookings(bookings, classesById) {
  if (!bookings.length) {
    myBookingsListEl.innerHTML = `<li class="enrolled-empty">You are not enrolled in any classes yet. Visit Classes &amp; Workouts to book a spot!</li>`;
    return;
  }

  myBookingsListEl.innerHTML = bookings
    .map((b) => {
      const cls = classesById[String(b.classId)];
      const scheduleText = cls
        ? `${escapeHtml(cls.schedule)} &bull; Coach ${escapeHtml(cls.coach)}`
        : `Booked: ${escapeHtml(b.bookedAt)}`;
        

      return `
        <li class="enrolled-item">
          <div>
            <strong>${escapeHtml(b.classTitle)}</strong>
            <small class="enrolled-time">${scheduleText}</small>
          </div>
          <button type="button" class="btn-danger btn-sm cancel-my-booking-btn" data-booking-id="${escapeHtml(b.id)}">
            Cancel
          </button>
        </li>
      `;
    })
    .join("");
}

function renderPayments(receipts) {
  if (!myPaymentsListEl || !myPaidTotalBadgeEl) return;
  const totalPaid = receipts.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  myPaidTotalBadgeEl.textContent = `$${totalPaid} paid`;

  if (!receipts.length) {
    myPaymentsListEl.innerHTML = `<li class="enrolled-empty">No billing receipts recorded yet.</li>`;
    return;
  }

  myPaymentsListEl.innerHTML = receipts
    .slice(0, 8)
    .map(
      (p) => `
      <li class="attendance-item">
        <div>
          <strong>${escapeHtml(p.billingMonth)} &mdash; ${escapeHtml(p.plan)} Plan</strong>
          <span class="meta-pill spots-ok">$${p.amount} Paid</span>
        </div>
        <small class="attendance-time">${escapeHtml(p.method)} &bull; ${escapeHtml(p.paidAt)}</small>
      </li>
    `
    )
    .join("");
}

// Compute heaviest Personal Records (PRs) per exercise using ES6 .reduce()
function renderWorkouts(logs) {
  myWorkoutsBadgeEl.textContent = `${logs.length} ${logs.length === 1 ? "log" : "logs"}`;

  const prsByExercise = logs.reduce((acc, w) => {
    const key = String(w.exercise || "").trim();
    const weight = Number(w.weightKg) || 0;
    if (!key || weight <= 0) return acc;
    if (!acc[key] || weight > acc[key]) {
      acc[key] = weight;
    }
    return acc;
  }, {});

  const prEntries = Object.entries(prsByExercise).slice(0, 4);
  myPrsGridEl.innerHTML = prEntries.length
    ? prEntries
        .map(
          ([exercise, maxKg]) => `
        <div class="pr-chip">
          <small>PR &bull; ${escapeHtml(exercise)}</small>
          <strong>${maxKg} kg</strong>
        </div>`
        )
        .join("")
    : "";

  if (!logs.length) {
    myWorkoutsListEl.innerHTML = `<li class="enrolled-empty">No workouts logged yet. Record your first session above!</li>`;
    return;
  }

  myWorkoutsListEl.innerHTML = logs
    .slice(0, 8)
    .map(
      (w) => `
      <li class="attendance-item">
        <div>
          <strong>${escapeHtml(w.exercise)}</strong>
          <span class="meta-pill">${w.sets}&times;${w.reps}${w.weightKg > 0 ? ` @ ${w.weightKg}kg` : " BW"}</span>
          <small class="enrolled-time">${escapeHtml(w.date)}${w.notes ? ` &bull; ${escapeHtml(w.notes)}` : ""}</small>
        </div>
        <button type="button" class="btn-danger btn-sm delete-wk-btn" data-id="${escapeHtml(w.id)}">Remove</button>
      </li>
    `
    )
    .join("");
}

function renderAttendance(logs) {
  const count = logs.length;
  passVisitsEl.textContent = String(count);
  myVisitsBadgeEl.textContent = `${count} ${count === 1 ? "visit" : "visits"}`;

  if (!count) {
    myAttendanceListEl.innerHTML = `<li class="enrolled-empty">No gym visits recorded yet. Check in at the front desk on your next workout!</li>`;
    return;
  }

  myAttendanceListEl.innerHTML = logs
    .slice(0, 10)
    .map(
      (entry) => `
      <li class="attendance-item">
        <span><strong>Gym Check-In</strong></span>
        <small class="attendance-time">${escapeHtml(entry.checkedInAt)}</small>
      </li>
    `
    )
    .join("");
}

async function loadPortal() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const auth = await AuthAPI.me();
    if (!auth.authenticated || !auth.user) {
      window.location.href = "login.php";
      return;
    }

    const user = auth.user;
    const memberId = user.memberId;
    

    const [memberProfile, bookings, allClasses, attendanceLogs, payments, workouts, announcements] =
      await Promise.all([
        memberId ? MembersAPI.getById(memberId) : Promise.resolve(null),
        memberId ? BookingsAPI.getByMember(memberId) : Promise.resolve([]),
        ClassesAPI.getAll(),
        AttendanceAPI.getAll(),
        PaymentsAPI.getAll(),
        WorkoutsAPI.getAll(),
        AnnouncementsAPI.getAll()
      ]);

    const profile = memberProfile || {
      id: memberId || "N/A",
      name: user.name,
      email: user.email,
      plan: user.plan || "Basic",
      status: "Active",
      joinedDate: user.createdAt || "—"
    };

    passNameEl.textContent = profile.name;
    passPlanBadgeEl.textContent = profile.plan;
    passIdEl.textContent = profile.id;
    passEmailEl.textContent = profile.email;
    passStatusEl.textContent = profile.status;
    passStatusEl.className = `meta-pill ${
      String(profile.status).toLowerCase() === "active" ? "spots-ok" : "spots-low"
    }`;
    passJoinedEl.textContent = profile.joinedDate;
    planSelect.value = profile.plan;
    renderPlanComparison(profile.plan);

    const classesById = allClasses.reduce((map, c) => {
      map[String(c.id)] = c;
      return map;
    }, {});

    workoutsCache = workouts;
    renderAnnouncements(announcements);
    renderBookings(bookings, classesById);
    renderPayments(payments);
    renderWorkouts(workoutsCache);
    renderAttendance(attendanceLogs);

    contentEl.classList.remove("hidden");
  } catch (error) {
    errorEl.textContent = `Could not load your member portal: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

// Switch / Upgrade Membership Plan
planForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const newPlan = planSelect.value;

  planSaveBtn.disabled = true;
  planSaveBtn.textContent = "Updating...";

  try {
    const result = await AuthAPI.updatePlan(newPlan);
    passPlanBadgeEl.textContent = result.user.plan;
    renderPlanComparison(result.user.plan);
    showFeedback(result.message, false);
  } catch (error) {
    showFeedback(`Could not update plan: ${error.message}`, true);
  } finally {
    planSaveBtn.disabled = false;
    planSaveBtn.textContent = "Update Plan";
  }
});

// Log Personal Workout
workoutFormEl?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const exercise = wkExerciseInput.value.trim();
  const weightKg = Number(wkWeightInput.value) || 0;
  const sets = Number(wkSetsInput.value) || 0;
  const reps = Number(wkRepsInput.value) || 0;
  const notes = wkNotesInput.value.trim();

  if (exercise.length < 2 || sets < 1 || reps < 1) {
    showFeedback("Please enter an exercise name, sets (>=1), and reps (>=1).", true);
    return;
  }

  wkSubmitBtn.disabled = true;
  wkSubmitBtn.textContent = "Saving...";

  try {
    const created = await WorkoutsAPI.create({ exercise, sets, reps, weightKg, notes });
    workoutsCache = [created, ...workoutsCache];
    renderWorkouts(workoutsCache);
    workoutFormEl.reset();
    wkSetsInput.value = "3";
    wkRepsInput.value = "10";
    wkWeightInput.value = "0";
    showFeedback(`Logged ${created.exercise} (${created.sets}x${created.reps})!`, false);
  } catch (error) {
    showFeedback(`Could not save workout: ${error.message}`, true);
  } finally {
    wkSubmitBtn.disabled = false;
    wkSubmitBtn.textContent = "Log Workout";
  }
});

// Delete Personal Workout Log
myWorkoutsListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest(".delete-wk-btn");
  if (!btn) return;
  if (!confirm("Delete this workout log?")) return;

  try {
    await WorkoutsAPI.remove(btn.dataset.id);
    workoutsCache = workoutsCache.filter((w) => String(w.id) !== String(btn.dataset.id));
    renderWorkouts(workoutsCache);
    showFeedback("Workout log removed.", false);
  } catch (error) {
    showFeedback(`Remove failed: ${error.message}`, true);
  }
});


// Cancel Member's Own Class Booking
myBookingsListEl.addEventListener("click", async (event) => {
  const btn = event.target.closest(".cancel-my-booking-btn");
  if (!btn) return;

  if (!confirm("Cancel your spot in this class?")) return;

  btn.disabled = true;
  btn.textContent = "Cancelling...";

  try {
    await BookingsAPI.remove(btn.dataset.bookingId);
    showFeedback("Your class registration was cancelled and the spot reopened.", false);
    await loadPortal();
  } catch (error) {
    showFeedback(`Cancel failed: ${error.message}`, true);
    btn.disabled = false;
    btn.textContent = "Cancel";
  }
});

loadPortal();
