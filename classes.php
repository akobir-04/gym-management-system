<?php
// Classes & Workouts Page (Owned by Student 2: Search, Filter, Pagination & Details Modal)
require_once 'includes/header.php';
?>

<section class="page-header classes-header">
    <h1>Classes & Workouts Explorer</h1>
    <p>Search, filter by category or coach, and inspect detailed schedules for gym sessions.</p>
</section>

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

<!-- Results Count Summary -->
<p id="classes-summary" class="classes-summary hidden"></p>

<!-- Loading & Error States -->
<div id="classes-loading" class="status-message">Loading classes...</div>
<div id="classes-error" class="status-message error hidden"></div>

<!-- Classes Listing Grid -->
<section id="classes-list" class="classes-grid"></section>

<!-- Pagination / Load More -->
<div class="pagination-controls">
    <button id="load-more-btn" class="btn-outline hidden" type="button">Load More Classes</button>
</div>

<!-- Details Modal (Connected to Modal class in js/components/modal.js) -->
<div id="classModal" class="modal" hidden>
    <div class="modal-dialog">
        <button class="modal-close" type="button" data-modal-close aria-label="Close modal">&times;</button>
        <h2 data-modal-title>Class Details</h2>
        <div data-modal-body></div>
    </div>
</div>

<script type="module" src="js/classes.js"></script>

<?php require_once 'includes/footer.php'; ?>
