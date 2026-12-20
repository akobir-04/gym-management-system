<?php
// Admin Analytics Dashboard Page (Admin Only — Owned by Partner 3: Imomdod)
require_once 'includes/auth.php';
requireAdmin();
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Admin Analytics Dashboard</h1>
    <p>Real-time gym revenue, membership breakdown, class enrollments, and front-desk activity.</p>
</section>

<!-- Loading & Error States -->
<div id="dashboard-loading" class="status-message" role="status">Loading dashboard statistics...</div>
<div id="dashboard-error" class="status-message error hidden" role="alert"></div>

<!-- 6 Live KPI Summary Cards -->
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
        <p class="stat-description">Scheduled group sessions</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Class Enrollments</p>
        <p id="stat-total-bookings" class="stat-value">—</p>
        <p class="stat-description">Active member spots booked</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Check-Ins Today</p>
        <p id="stat-today-checkins" class="stat-value">—</p>
        <p class="stat-description">Front-desk visits logged today</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Coaching Staff</p>
        <p id="stat-total-trainers" class="stat-value">—</p>
        <p class="stat-description">Certified IronPulse trainers</p>
    </article>
</section>

<!-- Secondary Analytics Panels -->
<section class="dashboard-panels">
    <article class="card">
        <div class="attendance-header">
            <h2>Membership Tier Breakdown</h2>
            <a href="members.php" class="btn-outline btn-sm">Manage Members</a>
        </div>
        <div id="plan-breakdown-list" class="plan-breakdown-list">
            <p class="enrolled-empty">Loading membership breakdown...</p>
        </div>
    </article>

    <article class="card">
        <div class="attendance-header">
            <h2>Recent Gym Activity</h2>
            <a href="classes.php" class="btn-outline btn-sm">View Classes</a>
        </div>
        <ul id="recent-activity-list" class="attendance-list">
            <li class="enrolled-empty">Loading recent activity...</li>
        </ul>
    </article>
</section>

<script type="module" src="js/dashboard.js"></script>

<?php require_once 'includes/footer.php'; ?>
