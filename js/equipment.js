// Role-Aware Equipment & Maintenance Tracker Logic (Custom Issue Report Modal + Admin Inbox)
import { AuthAPI, EquipmentAPI } from "../services/api.js";
import { Modal } from "./components/modal.js";

const loadingEl = document.getElementById("equipment-loading");
const errorEl = document.getElementById("equipment-error");
const feedbackEl = document.getElementById("equipment-feedback");
const summaryEl = document.getElementById("equipment-summary");
const listEl = document.getElementById("equipment-list");

const searchInput = document.getElementById("search-equipment");
const zoneFilter = document.getElementById("filter-zone");
const statusFilter = document.getElementById("filter-eq-status");

// Admin-only DOM elements
const formEl = document.getElementById("equipment-form");
const nameInput = document.getElementById("eq-name");
const zoneInput = document.getElementById("eq-zone");
const qtyInput = document.getElementById("eq-qty");
const statusInput = document.getElementById("eq-status");
const submitBtn = document.getElementById("eq-submit-btn");
const adminReportsPanelEl = document.getElementById("admin-reports-panel");
const openReportsBadgeEl = document.getElementById("open-reports-badge");
const adminReportsListEl = document.getElementById("admin-reports-list");

// Custom Issue Report Modal
const issueModal = new Modal("issueModal");
const issueModalBodyEl = document.querySelector("#issueModal [data-modal-body]");

let isAdminUser = false;
let equipmentCache = [];
let activeReportEquipmentId = null;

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

function renderAdminReportsInbox() {
  if (!isAdminUser || !adminReportsPanelEl || !adminReportsListEl || !openReportsBadgeEl) return;

  const flagged = equipmentCache.filter((item) => item.status !== "Operational");
  openReportsBadgeEl.textContent = `${flagged.length} OPEN`;

  if (!flagged.length) {
    adminReportsPanelEl.classList.add("hidden");
    return;
  }

  adminReportsPanelEl.classList.remove("hidden");
  adminReportsListEl.innerHTML = flagged
    .map((item) => {
      const reporterMeta = item.reportedBy
        ? `Reported by <strong>${escapeHtml(item.reportedBy)}</strong>${item.reportedAt ? ` on ${escapeHtml(item.reportedAt)}` : ""}`
        : `Flagged in ${escapeHtml(item.zone)}`;

      return `
        <li class="attendance-item">
          <div style="flex: 1 1 18rem;">
            <div>
              <strong>${escapeHtml(item.name)}</strong>
              <span class="meta-pill spots-low">${escapeHtml(item.status)}</span>
              ${item.issueCategory ? `<span class="badge">${escapeHtml(item.issueCategory)}</span>` : ""}
              ${item.severity === "Urgent" ? `<span class="role-badge role-admin">URGENT</span>` : ""}
            </div>
            <p style="margin-top: 0.3rem; font-size: 0.9rem;">
              ${escapeHtml(item.issueNote || "Maintenance inspection requested.")}
            </p>
            <small class="attendance-time">${reporterMeta} &bull; ${escapeHtml(item.zone)}</small>
          </div>
          <button type="button" class="btn-success btn-sm resolve-report-btn" data-id="${escapeHtml(item.id)}">
            Mark Resolved
          </button>
        </li>
      `;
    })
    .join("");
}

function renderEquipment(items) {
  const operationalCount = equipmentCache.filter((e) => e.status === "Operational").length;
  const serviceCount = equipmentCache.length - operationalCount;
  summaryEl.textContent = `${equipmentCache.length} equipment groups — ${operationalCount} Operational, ${serviceCount} Flagged for Service`;
  summaryEl.classList.remove("hidden");

  renderAdminReportsInbox();

  if (!items.length) {
    listEl.innerHTML = `<p class="status-message">No gym equipment matches your filters.</p>`;
    return;
  }

  listEl.innerHTML = items
    .map((item) => {
      const isOk = item.status === "Operational";
      const statusClass = isOk ? "spots-ok" : "spots-low";

      const issueBoxHtml = item.issueNote
        ? `
          <div style="margin-top: 0.65rem; padding: 0.6rem 0.75rem; border-radius: 0.5rem; background: var(--soft-color); border-left: 3px solid var(--error-color); font-size: 0.86rem;">
            <p style="color: var(--error-color); font-weight: 700;">
              ${item.issueCategory ? `${escapeHtml(item.issueCategory)}` : "Maintenance Note"}${item.severity === "Urgent" ? " (URGENT)" : ""}
            </p>
            <p style="margin-top: 0.2rem;">${escapeHtml(item.issueNote)}</p>
            ${
              item.reportedBy
                ? `<small class="attendance-time">Reported by ${escapeHtml(item.reportedBy)}${item.reportedAt ? ` &bull; ${escapeHtml(item.reportedAt)}` : ""}</small>`
                : ""
            }
          </div>
        `
        : "";

      const adminControls = `
        <div class="card-actions">
          <select class="eq-status-select" data-id="${escapeHtml(item.id)}" aria-label="Change equipment status" style="flex: 1 1 8rem; padding: 0.4rem 0.6rem;">
            <option value="Operational" ${item.status === "Operational" ? "selected" : ""}>Operational</option>
            <option value="Needs Service" ${item.status === "Needs Service" ? "selected" : ""}>Needs Service</option>
            <option value="Out of Order" ${item.status === "Out of Order" ? "selected" : ""}>Out of Order</option>
          </select>
          <button type="button" class="btn-danger btn-sm eq-delete-btn" data-id="${escapeHtml(item.id)}">Remove</button>
        </div>
      `;

      const memberControls = `
        <div class="card-actions">
          <button type="button" class="btn-outline btn-sm eq-report-btn" data-id="${escapeHtml(item.id)}">
            Report Issue
          </button>
        </div>
      `;

      return `
        <article class="card member-card" data-id="${escapeHtml(item.id)}">
          <div class="member-card-header">
            <h3>${escapeHtml(item.name)}</h3>
            <span class="badge">${escapeHtml(item.zone)}</span>
          </div>
          <p><strong>Units:</strong> ${item.quantity}</p>
          <p><strong>Status:</strong> <span class="meta-pill ${statusClass}">${escapeHtml(item.status)}</span></p>
          <p><strong>Last Serviced:</strong> ${escapeHtml(item.lastServiced)}</p>
          ${issueBoxHtml}
          ${isAdminUser ? adminControls : memberControls}
        </article>
      `;
    })
    .join("");
}

function applyFilters() {
  const q = searchInput.value.trim().toLowerCase();
  const zone = zoneFilter.value;
  const status = statusFilter.value;

  const filtered = equipmentCache.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(q) ||
      item.zone.toLowerCase().includes(q) ||
      (item.issueNote || "").toLowerCase().includes(q) ||
      (item.reportedBy || "").toLowerCase().includes(q);
    const matchesZone = zone === "all" || item.zone === zone;
    const matchesStatus = status === "all" || item.status === status;
    return matchesSearch && matchesZone && matchesStatus;
  });

  renderEquipment(filtered);
}

async function loadEquipment() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");

  try {
    const [auth, items] = await Promise.all([AuthAPI.me(), EquipmentAPI.getAll()]);
    isAdminUser = auth.user?.role === "admin";
    equipmentCache = items;
    applyFilters();
  } catch (error) {
    errorEl.textContent = `Failed to load equipment: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
  }
}

// Open Professional Styled Issue Report Modal for Members
function openIssueReportModal(item) {
  activeReportEquipmentId = item.id;
  issueModal.open({
    title: "Report Equipment Issue",
    contentHtml: `
      <div class="modal-meta" style="margin-bottom: 1rem;">
        <span class="badge">${escapeHtml(item.zone)}</span>
        <span class="meta-pill">${escapeHtml(item.name)}</span>
      </div>

      <div id="issue-modal-error" class="status-message error hidden" style="margin-bottom: 0.85rem;"></div>

      <form id="issue-report-form" novalidate>
        <div class="form-group">
          <label for="issue-category">Issue Category *</label>
          <select id="issue-category" required>
            <option value="Mechanical / Cable">Mechanical / Cable</option>
            <option value="Electrical / Display">Electrical / Display</option>
            <option value="Safety Hazard">Safety Hazard</option>
            <option value="Missing Part / Loose Bolt">Missing Part / Loose Bolt</option>
            <option value="Other">Other</option>
          </select>
        </div>

        <div class="form-group">
          <label for="issue-severity">Urgency *</label>
          <select id="issue-severity" required>
            <option value="Normal">Normal — Needs Service (Still usable with care)</option>
            <option value="Urgent">Urgent — Out of Order / Unsafe to use</option>
          </select>
        </div>

        <div class="form-group">
          <label for="issue-description">Describe the Problem * (min 5 characters)</label>
          <textarea id="issue-description" rows="4" placeholder="e.g. Right cable pulley sticks halfway down during lat pulldowns..." required></textarea>
          <small class="field-error" id="error-issue-desc"></small>
        </div>

        <div class="form-actions" style="margin-top: 1rem;">
          <button type="submit" id="submit-issue-btn" class="btn-primary">Submit Report to Admin</button>
          <button type="button" id="cancel-issue-btn" class="btn-outline">Cancel</button>
        </div>
      </form>
    `
  });

  setTimeout(() => document.getElementById("issue-description")?.focus(), 40);
}

// Handle Issue Report Modal Form Submit
issueModalBodyEl?.addEventListener("submit", async (event) => {
  if (event.target.id !== "issue-report-form") return;
  event.preventDefault();

  const categoryEl = document.getElementById("issue-category");
  const severityEl = document.getElementById("issue-severity");
  const descEl = document.getElementById("issue-description");
  const errDescEl = document.getElementById("error-issue-desc");
  const modalErrEl = document.getElementById("issue-modal-error");
  const submitIssueBtn = document.getElementById("submit-issue-btn");

  errDescEl.textContent = "";
  modalErrEl.classList.add("hidden");

  const issueNote = descEl.value.trim();
  const issueCategory = categoryEl.value;
  const severity = severityEl.value;

  if (issueNote.length < 5) {
    errDescEl.textContent = "Please enter at least 5 characters describing the issue.";
    descEl.focus();
    return;
  }

  submitIssueBtn.disabled = true;
  submitIssueBtn.textContent = "Sending report...";

  try {
    const updated = await EquipmentAPI.update(activeReportEquipmentId, {
      issueCategory,
      severity,
      issueNote
    });

    equipmentCache = equipmentCache.map((item) =>
      String(item.id) === String(activeReportEquipmentId) ? updated : item
    );
    issueModal.close();
    applyFilters();
    showFeedback(
      `Issue report sent to Admin for "${updated.name}" (marked as ${updated.status}). Thank you!`,
      false
    );
  } catch (error) {
    modalErrEl.textContent = error.message;
    modalErrEl.classList.remove("hidden");
    submitIssueBtn.disabled = false;
    submitIssueBtn.textContent = "Submit Report to Admin";
  }
});

issueModalBodyEl?.addEventListener("click", (event) => {
  if (event.target.id === "cancel-issue-btn") {
    issueModal.close();
  }
});

// Admin: 1-Click Resolve directly from Incoming Reports Alert Box
adminReportsListEl?.addEventListener("click", async (event) => {
  const resolveBtn = event.target.closest(".resolve-report-btn");
  if (!resolveBtn || !isAdminUser) return;

  const id = resolveBtn.dataset.id;
  resolveBtn.disabled = true;
  resolveBtn.textContent = "Resolving...";

  try {
    const updated = await EquipmentAPI.update(id, { status: "Operational" });
    equipmentCache = equipmentCache.map((item) =>
      String(item.id) === String(id) ? updated : item
    );
    applyFilters();
    showFeedback(`Marked "${updated.name}" as Operational and cleared the issue report.`, false);
  } catch (error) {
    showFeedback(`Could not resolve report: ${error.message}`, true);
    applyFilters();
  }
});

if (formEl) {
  formEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    const errName = document.getElementById("error-eq-name");
    const errZone = document.getElementById("error-eq-zone");
    errName.textContent = "";
    errZone.textContent = "";

    const name = nameInput.value.trim();
    const zone = zoneInput.value;
    const quantity = Number(qtyInput.value) || 1;
    const status = statusInput.value;

    let isValid = true;
    if (name.length < 3) {
      errName.textContent = "Equipment name must be at least 3 characters.";
      isValid = false;
    }
    if (!zone) {
      errZone.textContent = "Select a gym zone.";
      isValid = false;
    }
    if (!isValid) return;

    submitBtn.disabled = true;
    submitBtn.textContent = "Adding...";

    try {
      const created = await EquipmentAPI.create({ name, zone, quantity, status });
      equipmentCache = [...equipmentCache, created];
      formEl.reset();
      qtyInput.value = "1";
      applyFilters();
      showFeedback(`Added ${created.name} to ${created.zone}.`, false);
    } catch (error) {
      showFeedback(`Could not add equipment: ${error.message}`, true);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Add Equipment";
    }
  });
}

// Admin Status Dropdown Change
listEl.addEventListener("change", async (event) => {
  const select = event.target.closest(".eq-status-select");
  if (!select || !isAdminUser) return;

  const id = select.dataset.id;
  const newStatus = select.value;

  try {
    const updated = await EquipmentAPI.update(id, { status: newStatus });
    equipmentCache = equipmentCache.map((item) =>
      String(item.id) === String(id) ? updated : item
    );
    applyFilters();
    showFeedback(`Updated ${updated.name} status to "${updated.status}".`, false);
  } catch (error) {
    showFeedback(`Status update failed: ${error.message}`, true);
    applyFilters();
  }
});

// Admin Delete OR Member Open Professional Issue Report Modal
listEl.addEventListener("click", async (event) => {
  const deleteBtn = event.target.closest(".eq-delete-btn");
  if (deleteBtn && isAdminUser) {
    const id = deleteBtn.dataset.id;
    if (!confirm("Remove this equipment item from inventory?")) return;
    try {
      await EquipmentAPI.remove(id);
      equipmentCache = equipmentCache.filter((item) => String(item.id) !== String(id));
      applyFilters();
      showFeedback("Equipment removed from inventory.", false);
    } catch (error) {
      showFeedback(`Remove failed: ${error.message}`, true);
    }
    return;
  }

  const reportBtn = event.target.closest(".eq-report-btn");
  if (reportBtn && !isAdminUser) {
    const item = equipmentCache.find((e) => String(e.id) === String(reportBtn.dataset.id));
    if (item) openIssueReportModal(item);
  }
});

searchInput.addEventListener("input", applyFilters);
zoneFilter.addEventListener("change", applyFilters);
statusFilter.addEventListener("change", applyFilters);

loadEquipment();
