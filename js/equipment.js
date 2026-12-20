// Role-Aware Equipment & Maintenance Tracker Logic (Owned by Partner 2: Mehrowar)
import { AuthAPI, EquipmentAPI } from "../services/api.js";

const loadingEl = document.getElementById("equipment-loading");
const errorEl = document.getElementById("equipment-error");
const feedbackEl = document.getElementById("equipment-feedback");
const summaryEl = document.getElementById("equipment-summary");
const listEl = document.getElementById("equipment-list");

const searchInput = document.getElementById("search-equipment");
const zoneFilter = document.getElementById("filter-zone");
const statusFilter = document.getElementById("filter-eq-status");

const formEl = document.getElementById("equipment-form");
const nameInput = document.getElementById("eq-name");
const zoneInput = document.getElementById("eq-zone");
const qtyInput = document.getElementById("eq-qty");
const statusInput = document.getElementById("eq-status");
const submitBtn = document.getElementById("eq-submit-btn");

let isAdminUser = false;
let equipmentCache = [];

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

function renderEquipment(items) {
    const operationalCount = equipmentCache.filter((e) => e.status === "Operational").length;
    const serviceCount = equipmentCache.length - operationalCount;
    summaryEl.textContent = `${equipmentCache.length} equipment groups — ${operationalCount} Operational, ${serviceCount} Flagged for Service`;
    summaryEl.classList.remove("hidden");

    if (!items.length) {
        listEl.innerHTML = `<p class="status-message">No gym equipment matches your filters.</p>`;
        return;
    }

    listEl.innerHTML = items
        .map((item) => {
            const isOk = item.status === "Operational";
            const statusClass = isOk ? "spots-ok" : "spots-low";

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
          ${item.issueNote
                    ? `<p style="margin-top: 0.5rem; color: var(--error-color); font-size: 0.88rem;"><strong>Note:</strong> ${escapeHtml(item.issueNote)}</p>`
                    : ""
                }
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
            (item.issueNote || "").toLowerCase().includes(q);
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

// Admin Delete OR Member Report Issue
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
        const id = reportBtn.dataset.id;
        const note = prompt("Describe the issue with this machine (at least 5 characters):");
        if (note === null) return;


        try {
            const updated = await EquipmentAPI.update(id, { issueNote: note });
            equipmentCache = equipmentCache.map((item) =>
                String(item.id) === String(id) ? updated : item
            );
            applyFilters();
            showFeedback(`Issue reported for ${updated.name}. Staff have been notified!`, false);
        } catch (error) {
            showFeedback(`Could not report issue: ${error.message}`, true);
        }
    }
});

searchInput.addEventListener("input", applyFilters);
zoneFilter.addEventListener("change", applyFilters);
statusFilter.addEventListener("change", applyFilters);

loadEquipment();
