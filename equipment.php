<?php
// Role-Aware Equipment & Maintenance Tracker (with Professional Report Issue Modal & Admin Alerts)
require_once 'includes/auth.php';
requireLogin();
$isAdmin = isAdmin();
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Gym Equipment &amp; Floor Status</h1>
    <p>
        <?= $isAdmin
            ? 'Track equipment inventory across zones, review member issue reports, and mark repairs resolved.'
            : 'Check live machine availability across gym zones and submit issue reports directly to gym staff.' ?>
    </p>
</section>

<div id="equipment-feedback" class="status-message hidden" role="status"></div>

<?php if ($isAdmin): ?>
<!-- Admin-Only: Live Incoming Member Issue Reports Alert Box -->
<section id="admin-reports-panel" class="card announcement-card hidden" style="margin-bottom: 1.5rem;">
    <div class="attendance-header">
        <h2>Incoming Maintenance &amp; Issue Reports</h2>
        <span id="open-reports-badge" class="role-badge role-admin">0 OPEN</span>
    </div>
    <ul id="admin-reports-list" class="attendance-list"></ul>
</section>
<?php endif; ?>

<div class="<?= $isAdmin ? 'members-layout' : '' ?>">
    <?php if ($isAdmin): ?>
    <!-- Admin-Only: Add New Equipment Form -->
    <section class="card form-section">
        <h2>Add Gym Equipment</h2>
        <form id="equipment-form" novalidate>
            <div class="form-group">
                <label for="eq-name">Equipment Name *</label>
                <input type="text" id="eq-name" placeholder="e.g. StairMaster Gauntlet" required>
                <small class="field-error" id="error-eq-name"></small>
            </div>

            <div class="form-group">
                <label for="eq-zone">Gym Zone *</label>
                <select id="eq-zone" required>
                    <option value="">Select zone...</option>
                    <option value="Cardio Zone">Cardio Zone</option>
                    <option value="Free Weights">Free Weights</option>
                    <option value="Strength Machines">Strength Machines</option>
                    <option value="Functional Studio">Functional Studio</option>
                </select>
                <small class="field-error" id="error-eq-zone"></small>
            </div>

            <div class="form-group">
                <label for="eq-qty">Units / Quantity *</label>
                <input type="number" id="eq-qty" min="1" max="100" value="1" required>
            </div>

            <div class="form-group">
                <label for="eq-status">Initial Status</label>
                <select id="eq-status">
                    <option value="Operational">Operational</option>
                    <option value="Needs Service">Needs Service</option>
                    <option value="Out of Order">Out of Order</option>
                </select>
            </div>

            <div class="form-actions">
                <button type="submit" id="eq-submit-btn" class="btn-primary">Add Equipment</button>
            </div>
        </form>
    </section>
    <?php endif; ?>

    <!-- Filter Bar & Equipment Cards Grid -->
    <section class="list-section">
        <div class="filters-bar card">
            <input type="search" id="search-equipment" placeholder="Search machines, zones, or issue notes...">
            <select id="filter-zone">
                <option value="all">All Zones</option>
                <option value="Cardio Zone">Cardio Zone</option>
                <option value="Free Weights">Free Weights</option>
                <option value="Strength Machines">Strength Machines</option>
                <option value="Functional Studio">Functional Studio</option>
            </select>
            <select id="filter-eq-status">
                <option value="all">All Statuses</option>
                <option value="Operational">Operational</option>
                <option value="Needs Service">Needs Service</option>
                <option value="Out of Order">Out of Order</option>
            </select>
        </div>

        <p id="equipment-summary" class="classes-summary hidden"></p>
        <div id="equipment-loading" class="status-message">Loading gym equipment...</div>
        <div id="equipment-error" class="status-message error hidden"></div>
        <div id="equipment-list" class="cards-grid"></div>
    </section>
</div>

<!-- Professional Issue Report Modal (Replaces native browser prompt) -->
<div id="issueModal" class="modal" hidden>
    <div class="modal-dialog">
        <button class="modal-close" type="button" data-modal-close aria-label="Close modal">&times;</button>
        <h2 data-modal-title>Report Equipment Issue</h2>
        <div data-modal-body></div>
    </div>
</div>

<script type="module" src="js/equipment.js"></script>

<?php require_once 'includes/footer.php'; ?>
