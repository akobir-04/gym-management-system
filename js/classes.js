// Classes Page Logic (Owned by Student 2: Search, Filter, Pagination & Details Modal)
import { ClassesAPI } from "../services/api.js";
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

const PAGE_SIZE = 6;
let allClasses = [];
let filteredClasses = [];
let visibleCount = PAGE_SIZE;

// Populate the Coach dropdown dynamically from the API data
function populateCoachFilter(classes) {
    const uniqueCoaches = [...new Set(classes.map((item) => item.coach))];
    coachSelect.innerHTML =
        `<option value="all">All Coaches</option>` +
        uniqueCoaches.map((coach) => `<option value="${coach}">${coach}</option>`).join("");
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
        .map(
            (item) => `
      <article class="card class-card" data-id="${item.id}">
        <div class="class-card-header">
          <h2>${item.title}</h2>
          <span class="class-category">${item.category}</span>
        </div>
        <p class="class-instructor"><strong>Coach:</strong> ${item.coach}</p>
        <p class="class-schedule"><strong>Schedule:</strong> ${item.schedule} (${item.duration_mins} min)</p>
        <p class="class-description">${item.description}</p>
        <p><strong>Level:</strong> ${item.level} &bull; <strong>Spots left:</strong> ${item.spots_left}/${item.spots_total}</p>
        <div class="card-actions">
          <button type="button" class="btn view-details-btn" data-id="${item.id}">View Details</button>
        </div>
      </article>
    `
        )
        .join("");

    if (visibleCount < filteredClasses.length) {
        loadMoreBtn.classList.remove("hidden");
    } else {
        loadMoreBtn.classList.add("hidden");
    }
}

// Filter cached classes by keyword, category, and coach
function applyFilters() {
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

    visibleCount = PAGE_SIZE;
    renderClasses();
}

// Fetch all classes from the REST API on page load
async function loadClasses() {
    loadingEl.classList.remove("hidden");
    errorEl.classList.add("hidden");

    try {
        allClasses = await ClassesAPI.getAll();
        populateCoachFilter(allClasses);
        applyFilters();
    } catch (error) {
        errorEl.textContent = `Failed to load classes: ${error.message}`;
        errorEl.classList.remove("hidden");
    } finally {
        loadingEl.classList.add("hidden");
    }
}

// Fetch single class details by ID and open modal
async function openClassDetails(id) {
    detailsModal.open({
        title: "Loading class details...",
        contentHtml: `<p class="status-message">Fetching class information from API...</p>`
    });

    try {
        const item = await ClassesAPI.getById(id);
        detailsModal.open({
            title: item.title,
            contentHtml: `
        <p style="margin-top: 0.75rem;"><span class="class-category">${item.category}</span> &nbsp; <strong>${item.level}</strong></p>
        <p style="margin-top: 0.75rem;">${item.description}</p>
        <hr style="margin: 1rem 0; border-color: var(--border-color);">
        <p><strong>Coach / Trainer:</strong> ${item.coach}</p>
        <p><strong>Schedule:</strong> ${item.schedule}</p>
        <p><strong>Duration:</strong> ${item.duration_mins} minutes</p>
        <p><strong>Availability:</strong> ${item.spots_left} spots left out of ${item.spots_total}</p>
      `
        });
    } catch (error) {
        detailsModal.open({
            title: "Error",
            contentHtml: `<p class="status-message error">Could not load class details: ${error.message}</p>`
        });
    }
}

// Event Listeners
searchInput.addEventListener("input", applyFilters);
categorySelect.addEventListener("change", applyFilters);
coachSelect.addEventListener("change", applyFilters);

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
