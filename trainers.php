<?php
// Role-Aware Trainers & Coaches Directory (Owned by Partner 2: Mehrowar)
require_once 'includes/auth.php';
requireLogin();
$isAdmin = isAdmin();
require_once 'includes/header.php';
?>

<section class="page-header">
    <h1>Trainers &amp; Coaches</h1>
    <p>
        <?= $isAdmin
            ? 'Manage the IronPulse coaching staff, inspect live assigned classes, and add or remove trainers.'
            : 'Meet the certified IronPulse coaches, explore their specialties, and see the classes they lead.' ?>
    </p>
</section>

<div class="<?= $isAdmin ? 'members-layout' : '' ?>">
    <?php if ($isAdmin): ?>
    <!-- Admin-Only: Add New Trainer Form -->
    <section class="card form-section">
        <h2>Add New Trainer</h2>
        <div id="trainer-feedback" class="status-message hidden"></div>

        <form id="trainer-form" novalidate>
            <div class="form-group">
                <label for="trainer-name">Full Name *</label>
                <input type="text" id="trainer-name" placeholder="e.g. Jordan Patel" required>
                <small class="field-error" id="error-trainer-name"></small>
            </div>

            <div class="form-group">
                <label for="trainer-email">Email Address *</label>
                <input type="email" id="trainer-email" placeholder="e.g. jordan@ironpulse.gym" required>
                <small class="field-error" id="error-trainer-email"></small>
            </div>

            <div class="form-group">
                <label for="trainer-specialty">Primary Specialty *</label>
                <select id="trainer-specialty" required>
                    <option value="">Select specialty...</option>
                    <option value="Strength">Strength</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Mobility">Mobility</option>
                    <option value="Combat">Combat</option>
                </select>
                <small class="field-error" id="error-trainer-specialty"></small>
            </div>

            <div class="form-group">
                <label for="trainer-experience">Years of Experience *</label>
                <input type="number" id="trainer-experience" min="0" max="50" value="2" required>
                <small class="field-error" id="error-trainer-experience"></small>
            </div>

            <div class="form-group">
                <label for="trainer-cert">Certifications</label>
                <input type="text" id="trainer-cert" placeholder="e.g. NASM-CPT, CSCS">
            </div>

            <div class="form-group">
                <label for="trainer-availability">Availability</label>
                <input type="text" id="trainer-availability" placeholder="e.g. Mon–Fri, Evenings">
            </div>

            <div class="form-group">
                <label for="trainer-bio">Short Bio</label>
                <textarea id="trainer-bio" rows="3" placeholder="Brief coaching background and focus..."></textarea>
            </div>

            <div class="form-actions">
                <button type="submit" id="trainer-submit-btn" class="btn-primary">Add Trainer</button>
            </div>
        </form>
    </section>
    <?php endif; ?>

    <!-- Filter Bar & Trainers Grid -->
    <section class="list-section">
        <div class="filters-bar card">
            <input type="search" id="search-trainers" placeholder="Search trainers by name, specialty, or certification...">
            <select id="filter-specialty">
                <option value="all">All Specialties</option>
                <option value="Strength">Strength</option>
                <option value="Cardio">Cardio</option>
                <option value="Mobility">Mobility</option>
                <option value="Combat">Combat</option>
            </select>
        </div>


        <div id="trainers-loading" class="status-message">Loading trainers...</div>
        <div id="trainers-error" class="status-message error hidden"></div>
        <div id="trainers-list" class="trainers-grid"></div>
    </section>
</div>

<script type="module" src="js/trainers.js"></script>

<?php require_once 'includes/footer.php'; ?>
