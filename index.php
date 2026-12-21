<?php
// Admin Analytics Dashboard Page (Admin Only — Owned by Partner 3: Imomdod)
require_once 'includes/auth.php';
requireAdmin();
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Admin Analytics Dashboard</h1>
    <p>Real-time revenue, collected billing, class enrollments, equipment alerts, and gym announcements.</p>
</section>

<!-- Loading & Error States -->
<div id="dashboard-loading" class="status-message" role="status">Loading dashboard statistics...</div>
<div id="dashboard-error" class="status-message error hidden" role="alert"></div>

<!-- 8 Live KPI Summary Cards -->
<section id="stats-grid" class="stats-grid" aria-label="Gym statistics" aria-busy="true">
    <article class="card stat-card">
        <p class="stat-label">Total Members</p>
        <p id="stat-total-members" class="stat-value">—</p>
        <p id="stat-active-members-note" class="stat-description">Registered gym members</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Est. Monthly Revenue</p>
        <p id="stat-monthly-revenue" class="stat-value">—</p>
        <p class="stat-description">Recurring revenue from active plans</p>
    </article>
    <article class="card stat-card">
        <p class="stat-label">Collected Payments</p>
        <p id="stat-collected-payments" class="stat-value">—</p>
        <p class="stat-description">Verified receipts recorded</p>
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
    <article class="card stat-card">
        <p class="stat-label">Equipment Alerts</p>
        <p id="stat-equipment-alerts" class="stat-value">—</p>
        <p class="stat-description">Machines needing service or repair</p>
    </article>
</section>

<!-- Row 1: Tier Breakdown & Recent Activity -->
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

<!-- Row 2: Gym Announcements Manager & Equipment Maintenance Queue -->
<section class="dashboard-panels">
    <article class="card">
        <div class="attendance-header">
            <h2>Gym Announcements Board</h2>
            <span class="role-badge role-admin">VISIBLE TO ALL MEMBERS</span>
        </div>

        <div id="ann-feedback" class="status-message hidden" style="margin-bottom: 0.75rem;"></div>
        

        <form id="announcement-form" novalidate style="margin-bottom: 1.25rem;">
            <div class="form-group">
                <label for="ann-title">Title *</label>
                <input type="text" id="ann-title" placeholder="e.g. Holiday Gym Hours Update" required>
            </div>
            <div class="form-group">
                <label for="ann-category">Category</label>
                <select id="ann-category">
                    <option value="Info">Info</option>
                    <option value="Schedule Alert">Schedule Alert</option>
                    <option value="Event">Event</option>
                </select>
            </div>
            <div class="form-group">
                <label for="ann-message">Message *</label>
                <textarea id="ann-message" rows="2" placeholder="Write notice for gym members..." required></textarea>
            </div>
            <button type="submit" id="ann-submit-btn" class="btn-primary btn-sm">Post Announcement</button>
        </form>

        <ul id="admin-announcements-list" class="attendance-list">
            <li class="enrolled-empty">Loading announcements...</li>
        </ul>
    </article>

    <article class="card">
        <div class="attendance-header">
            <h2>Equipment Maintenance Queue</h2>
            <a href="equipment.php" class="btn-outline btn-sm">Open Equipment</a>
        </div>
        <ul id="maintenance-queue-list" class="attendance-list">
            <li class="enrolled-empty">Checking gym floor equipment...</li>
        </ul>
    </article>
</section>

<script type="module" src="js/dashboard.js"></script>

<?php require_once 'includes/footer.php'; ?>
