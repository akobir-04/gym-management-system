// Dashboard Logic (Owned by Student 3: Analytics Cards & UI Theme)
import { MembersAPI, ClassesAPI } from "../services/api.js";

const loadingEl = document.getElementById("dashboard-loading");
const errorEl = document.getElementById("dashboard-error");
const statsGridEl = document.getElementById("stats-grid");
const totalMembersEl = document.getElementById("stat-total-members");
const monthlyRevenueEl = document.getElementById("stat-monthly-revenue");
const activeClassesEl = document.getElementById("stat-active-classes");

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

function calculateStats(members, classes) {
  if (!Array.isArray(members) || !Array.isArray(classes)) {
    throw new Error("The dashboard APIs returned data in an unexpected format.");
  }

  const activeMembers = members.filter(
    (member) => String(member.status).toLowerCase() === "active"
  );
  const monthlyRevenue = activeMembers.reduce((total, member) => {
    if (!Object.prototype.hasOwnProperty.call(monthlyPlanFees, member.plan)) {
      throw new Error(`Unknown membership plan: ${member.plan}`);
    }
    const monthlyFee = monthlyPlanFees[member.plan];
    return total + monthlyFee;
  }, 0);
  const activeClasses = classes.filter(
    (gymClass) =>
      gymClass.status === undefined ||
      gymClass.status === null ||
      String(gymClass.status).toLowerCase() === "active"
  ).length;

  return {
    totalMembers: members.length,
    monthlyRevenue,
    activeClasses
  };
}

async function loadDashboard() {
  loadingEl.classList.remove("hidden");
  errorEl.classList.add("hidden");
  statsGridEl.setAttribute("aria-busy", "true");

  try {
    const [members, classes] = await Promise.all([
      MembersAPI.getAll(),
      ClassesAPI.getAll()
    ]);
    const stats = calculateStats(members, classes);

    totalMembersEl.textContent = String(stats.totalMembers);
    monthlyRevenueEl.textContent = currencyFormatter.format(stats.monthlyRevenue);
    activeClassesEl.textContent = String(stats.activeClasses);
  } catch (error) {
    errorEl.textContent = `Failed to load dashboard statistics: ${error.message}`;
    errorEl.classList.remove("hidden");
  } finally {
    loadingEl.classList.add("hidden");
    statsGridEl.setAttribute("aria-busy", "false");
  }
}

loadDashboard();
