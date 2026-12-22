<?php
// Members Management Page (Admin Only — Owned by Partner 1: Members CRUD, Billing, Check-In & CSV Export)
require_once 'includes/auth.php';
requireAdmin();
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Gym Members Management</h1>
    <p>Register, edit, freeze/reactivate memberships, record monthly payments, log check-ins, and export CSV reports.</p>
</section>

<div class="members-layout">
    <!-- Left Column: Form + Front-Desk Check-Ins + Recent Billing -->
    <div class="members-sidebar">
        <section class="card form-section">
            <h2 id="form-title">Register New Member</h2>
            <div id="form-feedback" class="status-message hidden"></div>

            <form id="member-form" novalidate>
                <input type="hidden" id="member-id" value="">

                <div class="form-group">
                    <label for="full-name">Full Name *</label>
                    <input type="text" id="full-name" placeholder="e.g. Alex Johnson" required>
                    <small class="field-error" id="error-name"></small>
                </div>

                <div class="form-group">
                    <label for="email">Email Address *</label>
                    <input type="email" id="email" placeholder="e.g. alex@example.com" required>
                    <small class="field-error" id="error-email"></small>
                </div>

                <div class="form-group">
                    <label for="plan">Membership Plan *</label>
                    <select id="plan" required>
                        <option value="">Select a plan...</option>
                        <option value="Basic">Basic ($29/mo)</option>
                        <option value="Pro">Pro ($49/mo) — Most Popular</option>
                        <option value="VIP">VIP ($79/mo) — All-Access</option>
                    </select>
                    <small class="field-error" id="error-plan"></small>
                    <div id="member-plan-preview" class="plan-benefits-box hidden"></div>
                </div>

                <div class="form-group">
                    <label for="status">Membership Status *</label>
                    <select id="status" required>
                        <option value="Active">Active</option>
                        <option value="Frozen">Frozen (Paused)</option>
                        <option value="Expired">Expired</option>
                    </select>
                </div>

                <div class="form-actions">
                    <button type="submit" id="submit-btn" class="btn-primary">Save Member</button>
                    <button type="button" id="cancel-edit-btn" class="btn-outline hidden">Cancel Edit</button>
                </div>
            </form>
        </section>

        <!-- Recent Front-Desk Check-Ins Panel -->
        <section class="card attendance-panel">
            <div class="attendance-header">
                <h2>Recent Check-Ins</h2>
                <span id="today-checkins-badge" class="badge">0 today</span>
            </div>
            <ul id="attendance-feed" class="attendance-list">
                <li class="enrolled-empty">Loading check-in history...</li>
            </ul>
        </section>

        <!-- Recent Billing & Payments Panel -->
        <section class="card attendance-panel">
            <div class="attendance-header">
                <h2>Recent Payments</h2>
                <span id="total-collected-badge" class="badge">$0 collected</span>
            </div>
            <ul id="payments-feed" class="attendance-list">
                <li class="enrolled-empty">Loading payment receipts...</li>
            </ul>
        </section>
    </div>

    <!-- Right Column: Filter Bar, Export CSV & Members List -->
    <section class="list-section">
        <div class="filters-bar card">
            <input type="search" id="search-members" placeholder="Search by name or email...">
            <select id="filter-plan">
                <option value="all">All Plans</option>
                <option value="Basic">Basic</option>
                <option value="Pro">Pro</option>
                <option value="VIP">VIP</option>
            </select>
            <select id="filter-status">
                <option value="all">All Active Directory</option>
                <option value="Active">Active</option>
                <option value="Frozen">Frozen</option>
                <option value="Expired">Expired</option>
                <option value="Archived">Archived (Deleted History)</option>
            </select>
            <button type="button" id="export-csv-btn" class="btn-outline btn-sm">Export CSV</button>
        </div>

        <div id="members-loading" class="status-message">Loading members...</div>
        <div id="members-error" class="status-message error hidden"></div>
        <div id="members-list" class="cards-grid"></div>
    </section>
</div>

<script type="module" src="js/members.js"></script>

<?php require_once 'includes/footer.php'; ?>
