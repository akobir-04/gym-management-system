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
    <p>Manage your membership pass, enrolled classes, personal workout PRs, and billing receipts.</p>
</section>

<!-- Pinned Gym Announcements Banner -->
<section id="portal-announcements" class="announcements-banner hidden" aria-label="Gym announcements"></section>

<div id="portal-loading" class="status-message" role="status">Loading your member portal...</div>
<div id="portal-error" class="status-message error hidden" role="alert"></div>
<div id="portal-feedback" class="status-message hidden" role="status"></div>

<section id="portal-content" class="portal-grid hidden">
    <!-- Left Column: Digital Gym Pass, Plan Switcher & Billing Receipts -->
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
            <h2 style="font-size: 1.15rem; margin-bottom: 0.45rem;">Membership Plans &amp; Included Benefits</h2>
            <p class="stat-description" style="margin-bottom: 0.9rem;">
                Compare what is included in each tier and switch or upgrade your plan anytime.
            </p>
            <div id="portal-plans-comparison" class="plan-tiers-list"></div>
            <form id="plan-upgrade-form" class="booking-form" style="margin-top: 1rem;">
                <select id="portal-plan-select" aria-label="Select membership plan">
                    <option value="Basic">Basic ($29/mo)</option>
                    <option value="Pro">Pro ($49/mo) — Most Popular</option>
                    <option value="VIP">VIP ($79/mo) — All-Access</option>
                </select>
                <button type="submit" id="plan-save-btn" class="btn-primary">Update Plan</button>
            </form>
        </article>

        <article class="card">
            <div class="attendance-header">
                <h2>My Billing &amp; Receipts</h2>
                <span id="my-paid-total-badge" class="badge">$0 paid</span>
            </div>
            <ul id="my-payments-list" class="attendance-list">
                <li class="enrolled-empty">No payment receipts yet.</li>
            </ul>
        </article>
    </div>

    <!-- Right Column: My Enrolled Classes, Personal Workout & PR Tracker, and Check-In History -->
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
                <h2>Personal Workout &amp; PR Log</h2>
                <span id="my-workouts-badge" class="badge">0 logs</span>
            </div>

            <!-- Auto-Calculated Personal Records -->
            <div id="my-prs-grid" class="pr-grid" style="margin-bottom: 1rem;"></div>
            

            <form id="workout-log-form" novalidate style="margin-bottom: 1rem;">
                <div class="workout-form-grid">
                    <div class="form-group">
                        <label for="wk-exercise">Exercise *</label>
                        <input type="text" id="wk-exercise" placeholder="e.g. Bench Press" required>
                    </div>
                    <div class="form-group">
                        <label for="wk-weight">Weight (kg)</label>
                        <input type="number" id="wk-weight" min="0" max="500" step="0.5" value="0">
                    </div>
                    <div class="form-group">
                        <label for="wk-sets">Sets *</label>
                        <input type="number" id="wk-sets" min="1" max="30" value="3" required>
                    </div>
                    <div class="form-group">
                        <label for="wk-reps">Reps *</label>
                        <input type="number" id="wk-reps" min="1" max="200" value="10" required>
                    </div>
                </div>
                <div class="form-group">
                    <label for="wk-notes">Notes</label>
                    <input type="text" id="wk-notes" placeholder="Optional workout note (e.g. Felt strong)">
                </div>
                <button type="submit" id="wk-submit-btn" class="btn-primary btn-sm">Log Workout</button>
            </form>

            <ul id="my-workouts-list" class="attendance-list">
                <li class="enrolled-empty">No workouts logged yet.</li>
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
