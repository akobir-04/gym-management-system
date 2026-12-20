// Member Personal Portal Logic (Owned by Partner 3: Imomdod)
import { AuthAPI, MembersAPI, BookingsAPI, ClassesAPI, AttendanceAPI } from "../services/api.js";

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

const myBookingsListEl = document.getElementById("my-bookings-list");
const myAttendanceListEl = document.getElementById("my-attendance-list");
const myVisitsBadgeEl = document.getElementById("my-visits-badge");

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

function renderBookings(bookings, classesById) {
  if (!bookings.length) {
    myBookingsListEl.innerHTML = `<li class="enrolled-empty">You are not enrolled in any classes yet. Visit Classes &amp; Workouts to book a spot!</li>`;
    return;
  }

  myBookingsListEl.innerHTML = bookings
    .map((b) => {
      const cls = classesById[String(b.classId)];
      const scheduleText = cls
        ? `${cls.schedule} &bull; Coach ${escapeHtml(cls.coach)}`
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

    const [memberProfile, bookings, allClasses, attendanceLogs] = await Promise.all([
      memberId ? MembersAPI.getById(memberId) : Promise.resolve(null),
      memberId ? BookingsAPI.getByMember(memberId) : Promise.resolve([]),
      ClassesAPI.getAll(),
      AttendanceAPI.getAll()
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
    passJoinedEl.textContent = profile.joinedDate;
    planSelect.value = profile.plan;

    const classesById = allClasses.reduce((map, c) => {
      map[String(c.id)] = c;
      return map;
    }, {});

    renderBookings(bookings, classesById);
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
    showFeedback(result.message, false);
  } catch (error) {
    showFeedback(`Could not update plan: ${error.message}`, true);
  } finally {
    planSaveBtn.disabled = false;
    planSaveBtn.textContent = "Update Plan";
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
