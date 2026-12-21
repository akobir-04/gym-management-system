// Full Admin Analytics Dashboard Logic (Owned by Partner 3: Imomdod)
import {
  MembersAPI,
  ClassesAPI,
  BookingsAPI,
  AttendanceAPI,
  TrainersAPI,
  PaymentsAPI,
  EquipmentAPI,
  AnnouncementsAPI
} from "../services/api.js";

const loadingEl = document.getElementById("dashboard-loading");
const errorEl = document.getElementById("dashboard-error");
const statsGridEl = document.getElementById("stats-grid");

const totalMembersEl = document.getElementById("stat-total-members");
const activeMembersNoteEl = document.getElementById("stat-active-members-note");
const monthlyRevenueEl = document.getElementById("stat-monthly-revenue");
const collectedPaymentsEl = document.getElementById("stat-collected-payments");
const activeClassesEl = document.getElementById("stat-active-classes");
const totalBookingsEl = document.getElementById("stat-total-bookings");
const todayCheckinsEl = document.getElementById("stat-today-checkins");
const totalTrainersEl = document.getElementById("stat-total-trainers");
const equipmentAlertsEl = document.getElementById("stat-equipment-alerts");

const planBreakdownEl = document.getElementById("plan-breakdown-list");
const recentActivityEl = document.getElementById("recent-activity-list");
const maintenanceQueueEl = document.getElementById("maintenance-queue-list");

// Announcements Admin Elements
const annFormEl = document.getElementById("announcement-form");
const annFeedbackEl = document.getElementById("ann-feedback");
const annTitleInput = document.getElementById("ann-title");
const annCategoryInput = document.getElementById("ann-category");
const annMessageInput = document.getElementById("ann-message");
const annSubmitBtn = document.getElementById("ann-submit-btn");
const adminAnnouncementsListEl = document.getElementById("admin-announcements-list");

let announcementsCache = [];
let equipmentCache = [];

const monthlyPlanFees = {
  Basic: 29,
  Pro: 49,
  VIP: 79
};

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0
});

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getLocalTodayString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function showAnnFeedback(message, isError = false) {
  if (!annFeedbackEl) return;
  annFeedbackEl.textContent = message;
  annFeedbackEl.classList.remove("hidden", "error", "success");
  annFeedbackEl.classList.add(isError ? "error" : "success");
}

function renderPlanBreakdown(members) {
  if (!planBreakdownEl) return;

  const total = members.length;
  const tiers = ["VIP", "Pro", "Basic"];

  planBreakdownEl.innerHTML = tiers
    .map((tier) => {
      const count = members.filter((m) => m.plan === tier).length;
      const revenue = count * monthlyPlanFees[tier];
      const percent = total > 0 ? Math.round((count / total) * 100) : 0;

      return `
        <div class="plan-bar-row">
          <div class="plan-bar-labels">
            <span><strong>${tier}</strong> ($${monthlyPlanFees[tier]}/mo)</span>
            <span>${count} member${count === 1 ? "" : "s"} &bull; ${currencyFormatter.format(revenue)} (${percent}%)</span>
          </div>
          <div class="plan-bar-track">
            <div class="plan-bar-fill" style="width: ${percent}%;"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderRecentActivity(bookings, attendanceLogs, payments, equipment = []) {
  if (!recentActivityEl) return;

  const bookingEvents = bookings.map((b) => ({
    type: "Booking",
    label: `${b.memberName} enrolled in ${b.classTitle}`,
    timestamp: b.bookedAt || ""
  }));

  const checkInEvents = attendanceLogs.map((a) => ({
    type: "Check-In",
    label: `${a.memberName} checked in at front desk`,
    timestamp: a.checkedInAt || ""
  }));

  const paymentEvents = payments.map((p) => ({
    type: "Payment",
    label: `${p.memberName} paid $${p.amount} (${p.plan})`,
    timestamp: p.paidAt || ""
  }));

  const issueEvents = equipment
    .filter((e) => e.status !== "Operational" && e.reportedAt)
    .map((e) => ({
      type: e.severity === "Urgent" ? "Urgent Issue" : "Issue Report",
      label: `${e.reportedBy || "Member"} reported ${e.name}: ${e.issueNote || e.status}`,
      timestamp: e.reportedAt
    }));

  const combined = [...bookingEvents, ...checkInEvents, ...paymentEvents, ...issueEvents]
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
    .slice(0, 7);

  if (!combined.length) {
    recentActivityEl.innerHTML = `<li class="enrolled-empty">No recent gym activity recorded yet.</li>`;
    return;
  }

  recentActivityEl.innerHTML = combined
    .map(
      (item) => `
      <li class="attendance-item">
        <div>
          <span class="badge">${escapeHtml(item.type)}</span>
          <span style="margin-left: 0.4rem;">${escapeHtml(item.label)}</span>
        </div>
        <small class="attendance-time">${escapeHtml(item.timestamp)}</small>
      </li>
    `
    )
    .join("");
}

function renderMaintenanceQueue(equipment) {
  if (!maintenanceQueueEl) return;

  const flagged = equipment.filter((e) => e.status !== "Operational");
  if (equipmentAlertsEl) {
    equipmentAlertsEl.textContent = String(flagged.length);
  }
  if (!flagged.length) {
    maintenanceQueueEl.innerHTML = `<li class="enrolled-empty" style="color: var(--success-color);">All gym equipment is operational!</li>`;
    return;
  }

  maintenanceQueueEl.innerHTML = flagged
    .map((item) => {
      const reporterInfo = item.reportedBy
        ? `Reported by ${escapeHtml(item.reportedBy)}${item.reportedAt ? ` (${escapeHtml(item.reportedAt)})` : ""}`
        : escapeHtml(item.zone);

      return `
        <li class="attendance-item">
          <div style="flex: 1 1 14rem;">
            <div>
              <strong>${escapeHtml(item.name)}</strong>
              <span class="meta-pill spots-low">${escapeHtml(item.status)}</span>
              ${item.severity === "Urgent" ? `<span class="role-badge role-admin">URGENT</span>` : ""}
            </div>
            <small class="enrolled-time">
              ${item.issueCategory ? `[${escapeHtml(item.issueCategory)}] ` : ""}${escapeHtml(item.issueNote || "Inspection requested")}
            </small>
            <small class="attendance-time">${reporterInfo} &bull; ${escapeHtml(item.zone)}</small>
          </div>
          <button type="button" class="btn-success btn-sm dash-resolve-eq-btn" data-id="${escapeHtml(item.id)}">
            Mark Fixed
          </button>
        </li>
      `;
    })
    .join("");
}

function renderAnnouncements(items) {
  if (!adminAnnouncementsListEl) return;

  if (!items.length) {
    adminAnnouncementsListEl.innerHTML = `<li class="enrolled-empty">No announcements posted yet.</li>`;
    return;
  }

  adminAnnouncementsListEl.innerHTML = items
    .map(
      (a) => `
      <li class="attendance-item">
        <div style="flex: 1 1 14rem;">
          <span class="badge">${escapeHtml(a.category)}</span>
          <strong style="margin-left: 0.35rem;">${escapeHtml(a.title)}</strong>
          <small class="enrolled-time">${escapeHtml(a.message)} &bull; ${escapeHtml(a.createdAt)}</small>
        </div>
        <button type="button" class="btn-danger btn-sm delete-ann-btn" data-id="${escapeHtml(a.id)}">Delete</button>
      </li>
    `
    )
    .join("");
}

async function loadDashboard() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  statsGridEl.setAttribute("aria-busy", "true");

  try {
    const [members, classes, bookings, attendanceLogs, trainers, payments, equipment, announcements] =
      await Promise.all([
        MembersAPI.getAll(),
        ClassesAPI.getAll(),
        BookingsAPI.getAll(),
        AttendanceAPI.getAll(),
        TrainersAPI.getAll(),
        PaymentsAPI.getAll(),
        EquipmentAPI.getAll(),
        AnnouncementsAPI.getAll()
      ]);

    const activeMembers = members.filter(
      (member) => String(member.status).toLowerCase() === "active"
    );
    const monthlyRevenue = activeMembers.reduce(
      (total, member) => total + (monthlyPlanFees[member.plan] || 0),
      0
    );
    const collectedTotal = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const todayStr = getLocalTodayString();
    const todayCheckins = attendanceLogs.filter((entry) => entry.date === todayStr).length;
    const flaggedEquipmentCount = equipment.filter((e) => e.status !== "Operational").length;
    

    totalMembersEl.textContent = String(members.length);
    if (activeMembersNoteEl) {
      activeMembersNoteEl.textContent = `${activeMembers.length} active, ${members.length - activeMembers.length} paused/expired`;
    }
    monthlyRevenueEl.textContent = currencyFormatter.format(monthlyRevenue);
    collectedPaymentsEl.textContent = currencyFormatter.format(collectedTotal);
    activeClassesEl.textContent = String(classes.length);
    totalBookingsEl.textContent = String(bookings.length);
    todayCheckinsEl.textContent = String(todayCheckins);
    totalTrainersEl.textContent = String(trainers.length);
    equipmentAlertsEl.textContent = String(flaggedEquipmentCount);

    announcementsCache = announcements;
    equipmentCache = equipment;
    renderPlanBreakdown(members);
    renderRecentActivity(bookings, attendanceLogs, payments, equipmentCache);
    renderMaintenanceQueue(equipmentCache);
    renderAnnouncements(announcementsCache);
  } catch (error) {
    errorEl.textContent = `Failed to load dashboard statistics: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
    statsGridEl.setAttribute("aria-busy", "false");
  }
}

// Post New Gym Announcement
annFormEl?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const title = annTitleInput.value.trim();
  const category = annCategoryInput.value;
  const message = annMessageInput.value.trim();

  if (title.length < 3 || message.length < 5) {
    showAnnFeedback("Enter a title (3+ chars) and message (5+ chars).", true);
    return;
  }

  annSubmitBtn.disabled = true;
  annSubmitBtn.textContent = "Posting...";

  try {
    const created = await AnnouncementsAPI.create({ title, category, message });
    announcementsCache = [created, ...announcementsCache];
    renderAnnouncements(announcementsCache);
    annFormEl.reset();
    showAnnFeedback("Announcement published to all members!", false);
  } catch (error) {
    showAnnFeedback(`Could not publish: ${error.message}`, true);
  } finally {
    annSubmitBtn.disabled = false;
    annSubmitBtn.textContent = "Post Announcement";
  }
});

// Delete Gym Announcement
adminAnnouncementsListEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest(".delete-ann-btn");
  if (!btn) return;
  if (!confirm("Delete this gym announcement?")) return;

  try {
    await AnnouncementsAPI.remove(btn.dataset.id);
    announcementsCache = announcementsCache.filter((a) => String(a.id) !== String(btn.dataset.id));
    renderAnnouncements(announcementsCache);
    showAnnFeedback("Announcement removed.", false);
  } catch (error) {
    showAnnFeedback(`Delete failed: ${error.message}`, true);
  }
});

// 1-Click Resolve Equipment Issue directly from Admin Dashboard
maintenanceQueueEl?.addEventListener("click", async (event) => {
  const btn = event.target.closest(".dash-resolve-eq-btn");
  if (!btn) return;

  const id = btn.dataset.id;
  btn.disabled = true;
  btn.textContent = "Saving...";

  try {
    const updated = await EquipmentAPI.update(id, { status: "Operational" });
    equipmentCache = equipmentCache.map((e) => (String(e.id) === String(id) ? updated : e));
    renderMaintenanceQueue(equipmentCache);
  } catch (error) {
    errorEl.textContent = `Could not resolve equipment issue: ${error.message}`;
    errorEl.classList.remove("hidden");
    renderMaintenanceQueue(equipmentCache);
  }
});

loadDashboard();
