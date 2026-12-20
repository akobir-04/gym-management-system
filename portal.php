<?php
// Member Personal Portal (Member Only — Owned by Partner 3: Imomdod)
require_once 'includes/auth.php';
$user = requireLogin();

if (($user['role'] ?? '') === 'admin') {
    header("Location: index.php");
    exit;
}

require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Welcome, <?= htmlspecialchars($user['name'], ENT_QUOTES, 'UTF-8') ?></h1>
    <p>Manage your IronPulse membership pass, enrolled classes, and personal visit history.</p>
</section>

<div id="portal-loading" class="status-message" role="status">Loading your member portal...</div>
<div id="portal-error" class="status-message error hidden" role="alert"></div>
<div id="portal-feedback" class="status-message hidden" role="status"></div>

<section id="portal-content" class="portal-grid hidden">
    <!-- Left Column: Digital Gym Pass & Plan Switcher -->
    <div class="members-sidebar">
        <article class="card member-pass-card">
            <div class="member-card-header">
                <div>
                    <p class="pass-kicker">IRONPULSE DIGITAL PASS</p>
                    <h2 id="pass-name">—</h2>
                </div>
                <span id="pass-plan-badge" class="badge">—</span>
            </div>
            <div class="pass-meta">
                <p><strong>Member ID:</strong> <code id="pass-id">—</code></p>
                <p><strong>Email:</strong> <span id="pass-email">—</span></p>
                <p><strong>Status:</strong> <span id="pass-status" class="meta-pill spots-ok">—</span></p>
                <p><strong>Member Since:</strong> <span id="pass-joined">—</span></p>
                <p><strong>Total Gym Visits:</strong> <strong id="pass-visits">0</strong></p>
            </div>
        </article>

        <article class="card">
            <h2 style="font-size: 1.15rem; margin-bottom: 0.75rem;">Switch / Upgrade Plan</h2>
            <p class="stat-description" style="margin-bottom: 0.85rem;">
                Update your active monthly membership tier anytime.
            </p>
            <form id="plan-upgrade-form" class="booking-form">
                <select id="portal-plan-select" aria-label="Select membership plan">
                    <option value="Basic">Basic ($29/mo)</option>
                    <option value="Pro">Pro ($49/mo)</option>
                    <option value="VIP">VIP ($79/mo)</option>
                </select>
                <button type="submit" id="plan-save-btn" class="btn-primary">Update Plan</button>
            </form>
        </article>
    </div>

    <!-- Right Column: My Enrolled Classes & Personal Check-In History -->
    <div class="members-sidebar">
        <article class="card">
            <div class="attendance-header">
                <h2>My Enrolled Classes</h2>
                <a href="classes.php" class="btn-outline btn-sm">Browse Classes</a>
            </div>
            <ul id="my-bookings-list" class="enrolled-list">
                <li class="enrolled-empty">No enrolled classes yet.</li>
            </ul>
        </article>

        <article class="card">
            <div class="attendance-header">
                <h2>My Check-In History</h2>
                <span id="my-visits-badge" class="badge">0 visits</span>
            </div>
            <ul id="my-attendance-list" class="attendance-list">
                <li class="enrolled-empty">No check-ins recorded yet.</li>
            </ul>
        </article>
    </div>
</section>

<script type="module" src="js/portal.js"></script>

<?php require_once 'includes/footer.php'; ?>
