// Admin Analytics Dashboard Logic (Owned by Partner 3: Imomdod)
import {
  MembersAPI,
  ClassesAPI,
  BookingsAPI,
  AttendanceAPI,
  TrainersAPI
} from "../services/api.js";

const loadingEl = document.getElementById("dashboard-loading");
const errorEl = document.getElementById("dashboard-error");
const statsGridEl = document.getElementById("stats-grid");

const totalMembersEl = document.getElementById("stat-total-members");
const monthlyRevenueEl = document.getElementById("stat-monthly-revenue");
const activeClassesEl = document.getElementById("stat-active-classes");
const totalBookingsEl = document.getElementById("stat-total-bookings");
const todayCheckinsEl = document.getElementById("stat-today-checkins");
const totalTrainersEl = document.getElementById("stat-total-trainers");

const planBreakdownEl = document.getElementById("plan-breakdown-list");
const recentActivityEl = document.getElementById("recent-activity-list");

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

function renderRecentActivity(bookings, attendanceLogs) {
  if (!recentActivityEl) return;

  const bookingEvents = bookings.map((b) => ({
    type: "Class Booking",
    label: `${b.memberName} enrolled in ${b.classTitle}`,
    timestamp: b.bookedAt || ""
  }));

  const checkInEvents = attendanceLogs.map((a) => ({
    type: "Check-In",
    label: `${a.memberName} checked in at front desk`,
    timestamp: a.checkedInAt || ""
  }));

  const combined = [...bookingEvents, ...checkInEvents]
    .sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))
    .slice(0, 7);

  if (!combined.length) {
    recentActivityEl.innerHTML = `<li class="enrolled-empty">No check-ins or class bookings recorded yet.</li>`;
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

async function loadDashboard() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  statsGridEl.setAttribute("aria-busy", "true");

  try {
    const [members, classes, bookings, attendanceLogs, trainers] = await Promise.all([
      MembersAPI.getAll(),
      ClassesAPI.getAll(),
      BookingsAPI.getAll(),
      AttendanceAPI.getAll(),
      TrainersAPI.getAll()
    ]);
    

    const activeMembers = members.filter(
      (member) => String(member.status).toLowerCase() === "active"
    );
    const monthlyRevenue = activeMembers.reduce(
      (total, member) => total + (monthlyPlanFees[member.plan] || 0),
      0
    );
    const todayStr = getLocalTodayString();
    const todayCheckins = attendanceLogs.filter((entry) => entry.date === todayStr).length;

    totalMembersEl.textContent = String(members.length);
    monthlyRevenueEl.textContent = currencyFormatter.format(monthlyRevenue);
    activeClassesEl.textContent = String(classes.length);
    totalBookingsEl.textContent = String(bookings.length);
    todayCheckinsEl.textContent = String(todayCheckins);
    totalTrainersEl.textContent = String(trainers.length);

    renderPlanBreakdown(members);
    renderRecentActivity(bookings, attendanceLogs);
  } catch (error) {
    errorEl.textContent = `Failed to load dashboard statistics: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
    statsGridEl.setAttribute("aria-busy", "false");
  }
}

loadDashboard();
