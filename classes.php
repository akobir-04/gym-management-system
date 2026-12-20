<?php
// Role-Aware Classes & Workouts Explorer + Public Wger Exercise Library (Owned by Partner 2: Mehrowar)
require_once 'includes/auth.php';
$currentUser = requireLogin();
$isAdmin = isAdmin();
require_once 'includes/header.php';
?>

<section class="page-header classes-header">
    <h1>Classes &amp; Workouts Explorer</h1>
    <p>
        <?= $isAdmin
            ? 'Create or remove gym sessions, inspect live rosters, and manage member enrollments.'
            : 'Browse classes, filter by category or coach, and enroll yourself with one click.' ?>
    </p>
</section>

<?php if ($isAdmin): ?>
<!-- Admin-Only: Create New Gym Class Form -->
<section class="card form-section" style="margin-bottom: 1.5rem;">
    <div class="attendance-header">
        <h2>Schedule New Gym Class (Admin)</h2>
        <span class="role-badge role-admin">ADMIN ONLY</span>
    </div>
    <div id="class-form-feedback" class="status-message hidden"></div>

    <form id="create-class-form" novalidate>
        <div class="cards-grid" style="margin-top: 0;">
            <div class="form-group">
                <label for="cls-title">Class Title *</label>
                <input type="text" id="cls-title" placeholder="e.g. Evening Powerlifting" required>
                <small class="field-error" id="error-cls-title"></small>
            </div>

            <div class="form-group">
                <label for="cls-category">Category *</label>
                <select id="cls-category" required>
                    <option value="">Select category...</option>
                    <option value="Strength">Strength</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Mobility">Mobility</option>
                    <option value="Combat">Combat</option>
                </select>
                <small class="field-error" id="error-cls-category"></small>
            </div>

            <div class="form-group">
                <label for="cls-coach">Coach / Trainer *</label>
                <select id="cls-coach" required>
                    <option value="">Loading coaches...</option>
                </select>
                <small class="field-error" id="error-cls-coach"></small>
            </div>

            <div class="form-group">
                <label for="cls-schedule">Schedule *</label>
                <input type="text" id="cls-schedule" placeholder="e.g. Mon, Wed - 18:30" required>
                <small class="field-error" id="error-cls-schedule"></small>
            </div>

            <div class="form-group">
                <label for="cls-duration">Duration (mins)</label>
                <input type="number" id="cls-duration" min="15" max="180" value="60">
            </div>

            <div class="form-group">
                <label for="cls-capacity">Max Spots *</label>
                <input type="number" id="cls-capacity" min="1" max="100" value="16" required>
            </div>

            <div class="form-group">
                <label for="cls-level">Difficulty Level</label>
                <select id="cls-level">
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                </select>
            </div>

            <div class="form-group" style="grid-column: 1 / -1;">
                <label for="cls-description">Description</label>
                <textarea id="cls-description" rows="2" placeholder="Brief summary of the workout session..."></textarea>
            </div>
        </div>

        <div class="form-actions">
            <button type="submit" id="cls-submit-btn" class="btn-primary">Create Class</button>
        </div>
    </form>
</section>
<?php endif; ?>


<!-- Search, Category & Coach Filter Controls -->
<section class="filters-bar classes-controls card">
    <input type="search" id="search-classes" placeholder="Search classes, workouts, or coaches...">
    <select id="filter-category">
        <option value="all">All Categories</option>
        <option value="Strength">Strength</option>
        <option value="Cardio">Cardio</option>
        <option value="Mobility">Mobility</option>
        <option value="Combat">Combat</option>
    </select>
    <select id="filter-coach">
        <option value="all">All Coaches</option>
    </select>
</section>

<p id="classes-summary" class="classes-summary hidden"></p>
<div id="classes-loading" class="status-message">Loading classes...</div>
<div id="classes-error" class="status-message error hidden"></div>

<!-- Classes Listing Grid -->
<section id="classes-list" class="classes-grid"></section>

<!-- Pagination / Load More -->
<div class="pagination-controls">
    <button id="load-more-btn" class="btn-outline hidden" type="button">Load More Classes</button>
</div>

<!-- Public Exercise Encyclopedia (Live External Wger REST API) -->
<section id="exercise-library-section" style="margin-top: 3rem;">
    <div class="page-header">
        <h2 style="font-size: 1.5rem;">Exercise Encyclopedia (Live Wger Fitness API)</h2>
        <p>Live exercise reference fetched directly from the public Wger Workout Manager REST API.</p>
    </div>

    <div class="filters-bar card">
        <input type="search" id="search-exercises" placeholder="Search public exercise library by name or category...">
    </div>

    <div id="exercises-loading" class="status-message">Fetching live exercises from Wger API...</div>
    <div id="exercises-error" class="status-message error hidden"></div>
    <div id="exercises-list" class="classes-grid"></div>
</section>

<!-- Details & Role-Aware Registration Modal -->
<div id="classModal" class="modal" hidden>
    <div class="modal-dialog">
        <button class="modal-close" type="button" data-modal-close aria-label="Close modal">&times;</button>
        <h2 data-modal-title>Class Details</h2>
        <div data-modal-body></div>
    </div>
</div>

<script type="module" src="js/classes.js"></script>

<?php require_once 'includes/footer.php'; ?>
