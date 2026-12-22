import { MembersAPI, AttendanceAPI, PaymentsAPI } from "../services/api.js";
import { MEMBERSHIP_PLANS } from "../config/config.js";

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
const statusInput = document.getElementById("status");
const submitBtn = document.getElementById("submit-btn");
const cancelEditBtn = document.getElementById("cancel-edit-btn");

const errorNameEl = document.getElementById("error-name");
const errorEmailEl = document.getElementById("error-email");
const errorPlanEl = document.getElementById("error-plan");
const memberPlanPreviewEl = document.getElementById("member-plan-preview");
const searchInput = document.getElementById("search-members");
const filterPlanInput = document.getElementById("filter-plan");
const filterStatusInput = document.getElementById("filter-status");
const exportCsvBtn = document.getElementById("export-csv-btn");

// Sidebar Feed Elements
const attendanceFeedEl = document.getElementById("attendance-feed");
const todayCheckinsBadgeEl = document.getElementById("today-checkins-badge");
const paymentsFeedEl = document.getElementById("payments-feed");
const totalCollectedBadgeEl = document.getElementById("total-collected-badge");

// 2. Local state caches (allMembersCache includes soft-deleted records for Admin History view)
let membersCache = [];
let archivedMembersCache = [];
let attendanceCache = [];
let paymentsCache = [];

const PLAN_PRICES = { Basic: 29, Pro: 49, VIP: 79 };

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
    if (log.checkedInAt > acc[id].lastCheckIn) {
      acc[id].lastCheckIn = log.checkedInAt;
    }
    return acc;
  }, {});
}

function getCurrentBillingMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

// Aggregate total paid, latest payment date & whether current month is paid
function buildPaymentStats(receipts) {
  const currentMonth = getCurrentBillingMonth();
  return receipts.reduce((acc, p) => {
    const id = String(p.memberId);
    if (!acc[id]) {
      acc[id] = { totalPaid: 0, lastPaidAt: p.paidAt, paidThisMonth: false };
    }
    acc[id].totalPaid += Number(p.amount) || 0;
    if (p.paidAt > acc[id].lastPaidAt) {
      acc[id].lastPaidAt = p.paidAt;
    }
    if (p.billingMonth === currentMonth) {
      acc[id].paidThisMonth = true;
    }
    return acc;
  }, {});
}

// Render the Recent Front-Desk Check-Ins sidebar card
function renderAttendanceFeed(logs) {
  if (!attendanceFeedEl || !todayCheckinsBadgeEl) return;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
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

// Render the Recent Payments & Billing sidebar card
function renderPaymentsFeed(receipts) {
  if (!paymentsFeedEl || !totalCollectedBadgeEl) return;

  const totalCollected = receipts.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  totalCollectedBadgeEl.textContent = `$${totalCollected} collected`;

  const recent = receipts.slice(0, 6);
  if (recent.length === 0) {
    paymentsFeedEl.innerHTML = `<li class="enrolled-empty">No payments recorded yet.</li>`;
    return;
  }

  paymentsFeedEl.innerHTML = recent
    .map(
      (p) => `
      <li class="attendance-item">
        <div>
          <strong>${escapeHtml(p.memberName)}</strong>
          <span class="meta-pill spots-ok">$${p.amount}</span>
        </div>
        <small class="attendance-time">${escapeHtml(p.plan)} &bull; ${escapeHtml(p.paidAt)}</small>
      </li>
    `
    )
    .join("");
}

// 3. Render member cards with Status, Visits, Billing & Action Buttons
function renderMembers(members) {
  if (members.length === 0) {
    membersListEl.innerHTML = `<p class="status-message">No gym members match your filters.</p>`;
    return;
  }

  const statsByMember = buildAttendanceStats(attendanceCache);
  const payByMember = buildPaymentStats(paymentsCache);
  const currentMonth = getCurrentBillingMonth();

  membersListEl.innerHTML = members
    .map((member) => {
      const stats = statsByMember[String(member.id)] || { visits: 0, lastCheckIn: null };
      const billing = payByMember[String(member.id)] || {
        totalPaid: 0,
        lastPaidAt: null,
        paidThisMonth: false
      };
      const visitLabel = `${stats.visits} ${stats.visits === 1 ? "visit" : "visits"}`;
      const lastSeen = stats.lastCheckIn ? escapeHtml(stats.lastCheckIn) : "Not checked in yet";
      const isArchived = Boolean(member.isDeleted);
      const statusLower = String(member.status).toLowerCase();
      const isActive = !isArchived && statusLower === "active";
      const isFrozen = !isArchived && statusLower === "frozen";
      const statusClass = isActive ? "spots-ok" : "spots-low";
      const fee = PLAN_PRICES[member.plan] || 29;

      if (isArchived) {
        return `
          <article class="card member-card" data-id="${escapeHtml(member.id)}" style="opacity: 0.85; border-style: dashed;">
            <div class="member-card-header">
              <h3>${escapeHtml(member.name)}</h3>
              <span class="meta-pill spots-low">Archived</span>
            </div>
            <p><strong>Email:</strong> ${escapeHtml(member.email)}</p>
            <p><strong>Previous Plan:</strong> ${escapeHtml(member.plan)} ($${fee})</p>
            <p><strong>Joined:</strong> ${escapeHtml(member.joinedDate)}</p>
            <p><strong>Preserved History:</strong> ${visitLabel} &bull; $${billing.totalPaid} paid</p>
            <p><strong>Removed:</strong> ${escapeHtml(member.deletedAt || "—")}${member.deletedBy ? ` by ${escapeHtml(member.deletedBy)}` : ""}</p>
            <div class="card-actions">
              <button type="button" class="btn-success btn-sm restore-btn" data-id="${escapeHtml(member.id)}">
                Restore to Platform
              </button>
            </div>
          </article>
        `;
      }

      let payButtonLabel = `Mark Paid ($${fee})`;
      let payButtonDisabled = false;
      let payButtonTitle = `Record ${currentMonth} monthly fee`;
      if (isFrozen) {
        payButtonLabel = "Billing Paused";
        payButtonDisabled = true;
        payButtonTitle = "Unfreeze membership to collect payment";
      } else if (billing.paidThisMonth) {
        payButtonLabel = `Paid (${currentMonth})`;
        payButtonDisabled = true;
        payButtonTitle = `Already paid for ${currentMonth}`;
      }

      return `
        <article class="card member-card" data-id="${escapeHtml(member.id)}">
          <div class="member-card-header">
            <h3>${escapeHtml(member.name)}</h3>
            <span class="badge">${escapeHtml(member.plan)} ($${fee})</span>
          </div>
          <p><strong>Email:</strong> ${escapeHtml(member.email)}</p>
          <p>
            <strong>Status:</strong>
            <span class="meta-pill ${statusClass}">${escapeHtml(member.status)}</span>
            ${
              isFrozen
                ? `<span class="meta-pill">Billing Paused</span>`
                : billing.paidThisMonth
                  ? `<span class="meta-pill spots-ok">Paid ${currentMonth}</span>`
                  : `<span class="meta-pill spots-low">Due ${currentMonth}</span>`
            }
          </p>
          <p><strong>Joined:</strong> ${escapeHtml(member.joinedDate)}</p>
          <p><strong>Visits:</strong> <span class="meta-pill">${visitLabel}</span> &bull; <strong>Total Paid:</strong> $${billing.totalPaid}</p>
          <p><strong>Last Check-In:</strong> ${lastSeen}</p>
          <div class="card-actions">
            <button type="button" class="btn-success btn-sm checkin-btn" data-id="${escapeHtml(member.id)}" ${isActive ? "" : "disabled title='Reactivate membership to check in'"}>
              Check In
            </button>
            <button type="button" class="btn-secondary btn-sm mark-paid-btn" data-id="${escapeHtml(member.id)}" ${payButtonDisabled ? "disabled" : ""} title="${escapeHtml(payButtonTitle)}">
              ${payButtonLabel}
            </button>
            <button type="button" class="btn-outline btn-sm edit-btn" data-id="${escapeHtml(member.id)}">Edit</button>
            <button type="button" class="btn-danger btn-sm delete-btn" data-id="${escapeHtml(member.id)}">Delete</button>
          </div>
        </article>
      `;
    })
    .join("");
}

// Filter cached members by search keyword, plan, and status (or Archived History)
function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedPlan = filterPlanInput.value;
  const selectedStatus = filterStatusInput ? filterStatusInput.value : "all";

  const sourceList = selectedStatus === "Archived" ? archivedMembersCache : membersCache;

  const filtered = sourceList.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query);
    const matchesPlan = selectedPlan === "all" || member.plan === selectedPlan;
    const matchesStatus =
      selectedStatus === "all" ||
      selectedStatus === "Archived" ||
      member.status === selectedStatus;
    return matchesSearch && matchesPlan && matchesStatus;
  });

  renderMembers(filtered);
}

// Export currently cached members directory to CSV file
function exportMembersToCsv() {
  if (!membersCache.length) {
    showFeedback("No members available to export.", true);
    return;
  }
  const statsByMember = buildAttendanceStats(attendanceCache);
  const payByMember = buildPaymentStats(paymentsCache);

  const headers = ["ID", "Name", "Email", "Plan", "Status", "Joined Date", "Total Visits", "Total Paid ($)"];
  const rows = membersCache.map((m) => {
    const visits = statsByMember[String(m.id)]?.visits ?? 0;
    const paid = payByMember[String(m.id)]?.totalPaid ?? 0;
    return [m.id, m.name, m.email, m.plan, m.status, m.joinedDate, visits, paid]
      .map((val) => `"${String(val ?? "").replaceAll('"', '""')}"`)
      .join(",");
  });

  const csvContent = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ironpulse-members-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showFeedback(`Exported ${membersCache.length} member records to CSV.`, false);
}

searchInput.addEventListener("input", applyFilters);
filterPlanInput.addEventListener("change", applyFilters);
filterStatusInput?.addEventListener("change", applyFilters);
exportCsvBtn?.addEventListener("click", exportMembersToCsv);

// 4. Fetch members, attendance & payments in parallel
async function loadMembers() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const [allMembers, logs, receipts] = await Promise.all([
      MembersAPI.getAll(true),
      AttendanceAPI.getAll(),
      PaymentsAPI.getAll()
    ]);
    membersCache = allMembers.filter((m) => !m.isDeleted);
    archivedMembersCache = allMembers.filter((m) => Boolean(m.isDeleted));
    attendanceCache = logs;
    paymentsCache = receipts;

    renderAttendanceFeed(attendanceCache);
    renderPaymentsFeed(paymentsCache);
    applyFilters();
  } catch (error) {
    errorEl.textContent = `Failed to load members: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

function showFeedback(message, isError = false) {
  feedbackEl.textContent = message;
  feedbackEl.classList.remove("hidden", "error", "success");
  feedbackEl.classList.add(isError ? "error" : "success");
}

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

function renderSelectedPlanPerks() {
  if (!memberPlanPreviewEl) return;
  const planObj = MEMBERSHIP_PLANS[planInput.value];
  if (!planObj) {
    memberPlanPreviewEl.classList.add("hidden");
    memberPlanPreviewEl.innerHTML = "";
    return;
  }
  memberPlanPreviewEl.innerHTML = `
    <div class="plan-preview-header">
      <strong>${planObj.name} — $${planObj.price}/mo</strong>
      <small class="attendance-time">${planObj.tagline}</small>
    </div>
    <ul class="plan-benefits-list">
      ${planObj.perks.map((perk) => `<li>&#10003; ${perk}</li>`).join("")}
    </ul>
  `;
  memberPlanPreviewEl.classList.remove("hidden");
}

planInput.addEventListener("change", renderSelectedPlanPerks);

function resetForm() {
  formEl.reset();
  memberIdInput.value = "";
  if (statusInput) statusInput.value = "Active";
  formTitleEl.textContent = "Register New Member";
  submitBtn.textContent = "Save Member";
  cancelEditBtn.classList.add("hidden");
  errorNameEl.textContent = "";
  errorEmailEl.textContent = "";
  errorPlanEl.textContent = "";
  renderSelectedPlanPerks();
}

formEl.addEventListener("submit", async (event) => {
  event.preventDefault();

  const existingId = memberIdInput.value;
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const plan = planInput.value;
  const status = statusInput ? statusInput.value : "Active";

  if (!validateMemberForm(name, email, plan)) {
    showFeedback("Please fix the highlighted errors before saving.", true);
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Saving...";

  try {
    if (existingId) {
      await MembersAPI.update(existingId, { name, email, plan, status });
      showFeedback("Member updated successfully!", false);
    } else {
      await MembersAPI.create({ name, email, plan, status });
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

cancelEditBtn.addEventListener("click", () => {
  resetForm();
  feedbackEl.classList.add("hidden");
});

// Event Delegation: Check In, Mark Paid, Edit & Delete clicks
membersListEl.addEventListener("click", async (event) => {
  const target = event.target;

  // 1. Check In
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

  // 2. Record Monthly Payment (no full-page reload flicker!)
  if (target.classList.contains("mark-paid-btn")) {
    const id = target.dataset.id;
    const member = membersCache.find((m) => m.id === id);
    if (!member) return;

    target.disabled = true;
    target.textContent = "Recording...";

    try {
      const receipt = await PaymentsAPI.record({ memberId: id, method: "Card" });
      paymentsCache = [receipt, ...paymentsCache];
      if (receipt.reactivated) {
        member.status = "Active";
      }
      renderPaymentsFeed(paymentsCache);
      applyFilters();
      showFeedback(
        `Recorded $${receipt.amount} (${receipt.plan}) for ${receipt.memberName} (${receipt.billingMonth}).`,
        false
      );
    } catch (error) {
      showFeedback(`Payment blocked: ${error.message}`, true);
      applyFilters();
    }
    return;
  }

  // 3. Edit Member
  if (target.classList.contains("edit-btn")) {
    const id = target.dataset.id;
    const member = membersCache.find((m) => m.id === id);
    if (!member) return;

    memberIdInput.value = member.id;
    nameInput.value = member.name;
    emailInput.value = member.email;
    planInput.value = member.plan;
    if (statusInput) statusInput.value = member.status || "Active";
    renderSelectedPlanPerks();

    formTitleEl.textContent = `Edit Member: ${member.name}`;
    submitBtn.textContent = "Update Member";
    cancelEditBtn.classList.remove("hidden");
    feedbackEl.classList.add("hidden");
    formEl.scrollIntoView({ behavior: "smooth" });
    return;
  }

  // 4. Soft-Delete Member (removed from platform, preserved in history)
  if (target.classList.contains("delete-btn")) {
    const id = target.dataset.id;
    const confirmed = confirm(
      "Remove this member from the active platform? Their record, visits, and payment history will be preserved in Archived History."
    );
    if (!confirmed) return;

    try {
      await MembersAPI.remove(id);
      showFeedback("Member removed from platform and preserved in Archived History.", false);
      if (memberIdInput.value === id) resetForm();
      await loadMembers();
    } catch (error) {
      showFeedback(`Delete failed: ${error.message}`, true);
    }
    return;
  }

  // 5. Restore Archived Member back to active platform
  if (target.classList.contains("restore-btn")) {
    const id = target.dataset.id;
    target.disabled = true;
    target.textContent = "Restoring...";

    try {
      const restored = await MembersAPI.restore(id);
      showFeedback(`${restored.name} has been restored to the active platform!`, false);
      if (filterStatusInput) filterStatusInput.value = "all";
      await loadMembers();
    } catch (error) {
      showFeedback(`Restore failed: ${error.message}`, true);
      applyFilters();
    }
  }
});

loadMembers();
