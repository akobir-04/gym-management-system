import { MembersAPI } from "../services/api.js";

// 1. Grab the HTML elements we need from members.php
const loadingEl = document.getElementById("members-loading");
const errorEl = document.getElementById("members-error");
const membersListEl = document.getElementById("members-list");

// 2. Local state cache so we don't make unnecessary repeated API calls
let membersCache = [];

// 3. Function to turn the members array into HTML cards on the screen
function renderMembers(members) {
    if (members.length === 0) {
        membersListEl.innerHTML = `<p class="status-message">No gym members registered yet.</p>`;
        return;
    }

    membersListEl.innerHTML = members
        .map(
            (member) => `
      <article class="card member-card" data-id="${member.id}">
        <div class="member-card-header">
          <h3>${member.name}</h3>
          <span class="badge">${member.plan}</span>
        </div>
        <p><strong>Email:</strong> ${member.email}</p>
        <p><strong>Status:</strong> ${member.status}</p>
        <p><strong>Joined:</strong> ${member.joinedDate}</p>
        <div class="card-actions">
          <button type="button" class="btn-outline edit-btn" data-id="${member.id}">Edit</button>
          <button type="button" class="btn-danger delete-btn" data-id="${member.id}">Delete</button>
        </div>
      </article>
    `
        )
        .join("");
}

// 4. Async function to fetch members from our PHP REST API
async function loadMembers() {
    loadingEl.classList.remove("hidden");
    errorEl.classList.add("hidden");

    try {
        const members = await MembersAPI.getAll();
        membersCache = members;
        renderMembers(membersCache);
    } catch (error) {
        errorEl.textContent = `Failed to load members: ${error.message}`;
        errorEl.classList.remove("hidden");
    } finally {
        loadingEl.classList.add("hidden");
    }
}

// 5. Run loadMembers() as soon as the page loads
loadMembers();