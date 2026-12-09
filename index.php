<?php
// Dashboard Page (Owned by Student 3: UI/UX, Analytics & Theme)
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Gym Dashboard Overview</h1>
    <p>Live statistics and quick insights from the Gym REST API.</p>
</section>

<!-- Loading & Error States -->
<div id="dashboard-loading" class="status-message" role="status">Loading dashboard statistics...</div>
<div id="dashboard-error" class="status-message error hidden" role="alert"></div>

<!-- Summary Cards Grid (Populated by js/dashboard.js) -->
<section id="stats-grid" class="stats-grid" aria-label="Gym statistics" aria-busy="true">
    <article class="card stat-card">
        <p class="stat-label">Total Members</p>
        <p id="stat-total-members" class="stat-value">—</p>
        <p class="stat-description">Registered gym members</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Monthly Revenue</p>
        <p id="stat-monthly-revenue" class="stat-value">—</p>
        <p class="stat-description">Recurring revenue from active plans</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Active Classes</p>
        <p id="stat-active-classes" class="stat-value">—</p>
        <p class="stat-description">Available class sessions</p>
    </article>
</section>

<script type="module" src="js/dashboard.js"></script>

<?php require_once 'includes/footer.php'; ?>
