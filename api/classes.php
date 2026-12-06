<?php
require_once __DIR__ . '/includes/header.php';

$dataFile = __DIR__ . '/data/classes.json';
$classes = [];

if (file_exists($dataFile)) {
    $decoded = json_decode(file_get_contents($dataFile), true);
    if (is_array($decoded)) {
        $classes = $decoded;
    }
}

$categories = [];
foreach ($classes as $gymClass) {
    if (!empty($gymClass['category'])) {
        $categories[$gymClass['category']] = $gymClass['category'];
    }
}
ksort($categories);

$searchQuery = trim($_GET['q'] ?? '');
$selectedCategory = trim($_GET['category'] ?? '');
$currentPage = max(1, (int)($_GET['page'] ?? 1));
$perPage = 6;

$filteredClasses = array_values(array_filter($classes, function ($gymClass) use ($searchQuery, $selectedCategory) {
    if ($selectedCategory !== '' && strcasecmp($gymClass['category'] ?? '', $selectedCategory) !== 0) {
        return false;
    }

    if ($searchQuery !== '') {
        $haystack = strtolower(
            ($gymClass['name'] ?? '') . ' ' .
            ($gymClass['instructor'] ?? '') . ' ' .
            ($gymClass['category'] ?? '') . ' ' .
            ($gymClass['description'] ?? '')
        );
        if (strpos($haystack, strtolower($searchQuery)) === false) {
            return false;
        }
    }

    return true;
}));

$totalItems = count($filteredClasses);
$totalPages = max(1, (int)ceil($totalItems / $perPage));
$currentPage = min($currentPage, $totalPages);
$offset = ($currentPage - 1) * $perPage;
$visibleClasses = array_slice($filteredClasses, $offset, $perPage);
?>

<main class="container classes-page">
  <section class="classes-header">
    <h1>Classes Explorer</h1>
    <p>Browse available sessions, filter by category, search by title or coach, and inspect class details.</p>
  </section>

  <form id="classesFilterForm" class="classes-controls" method="GET" action="classes.php">
    <input
      type="search"
      id="classSearchInput"
      name="q"
      value="<?= htmlspecialchars($searchQuery, ENT_QUOTES, 'UTF-8') ?>"
      placeholder="Search classes or instructors..."
      aria-label="Search classes"
    >

    <select id="classCategorySelect" name="category" aria-label="Filter by category">
      <option value="">All Categories</option>
      <?php foreach ($categories as $category): ?>
        <option
          value="<?= htmlspecialchars($category, ENT_QUOTES, 'UTF-8') ?>"
          <?= strcasecmp($selectedCategory, $category) === 0 ? 'selected' : '' ?>
        >
          <?= htmlspecialchars($category, ENT_QUOTES, 'UTF-8') ?>
        </option>
      <?php endforeach; ?>
    </select>

    <button type="submit" class="btn">Filter</button>
    <button type="button" id="resetFiltersBtn" class="btn btn-secondary">Reset</button>
  </form>

  <p id="classesSummary" class="classes-summary">
    Showing <?= count($visibleClasses) ?> of <?= $totalItems ?> matching classes
  </p>

  <div id="classesGrid" class="classes-grid">
    <?php if (empty($visibleClasses)): ?>
      <p class="empty-state">No classes match your current search or filter.</p>
    <?php else: ?>
      <?php foreach ($visibleClasses as $gymClass): ?>
        <?php $classId = (int)($gymClass['id'] ?? 0); ?>
        <article class="class-card" data-class-id="<?= $classId ?>">
          <div class="class-card-header">
            <span class="class-category"><?= htmlspecialchars($gymClass['category'] ?? 'General', ENT_QUOTES, 'UTF-8') ?></span>
            <span class="class-schedule"><?= htmlspecialchars($gymClass['schedule'] ?? '', ENT_QUOTES, 'UTF-8') ?></span>
          </div>
          <h2><?= htmlspecialchars($gymClass['name'] ?? 'Untitled Class', ENT_QUOTES, 'UTF-8') ?></h2>
          <p class="class-instructor">Coach: <?= htmlspecialchars($gymClass['instructor'] ?? 'TBA', ENT_QUOTES, 'UTF-8') ?></p>
          <p class="class-description"><?= htmlspecialchars($gymClass['description'] ?? '', ENT_QUOTES, 'UTF-8') ?></p>
          <button
            type="button"
            class="btn view-details-btn"
            data-class-id="<?= $classId ?>"
          >
            View Details
          </button>
        </article>
      <?php endforeach; ?>
    <?php endif; ?>
  </div>

  <div id="paginationControls" class="pagination-controls" data-current-page="<?= $currentPage ?>" data-total-pages="<?= $totalPages ?>">
    <?php if ($totalPages > 1): ?>
      <?php for ($p = 1; $p <= $totalPages; $p++): ?>
        <?php
        $queryParams = array_filter([
            'q' => $searchQuery !== '' ? $searchQuery : null,
            'category' => $selectedCategory !== '' ? $selectedCategory : null,
            'page' => $p > 1 ? $p : null,
        ]);
        $pageUrl = 'classes.php' . (!empty($queryParams) ? '?' . http_build_query($queryParams) : '');
        ?>
        <a
          href="<?= htmlspecialchars($pageUrl, ENT_QUOTES, 'UTF-8') ?>"
          class="page-link <?= $p === $currentPage ? 'is-active' : '' ?>"
          data-page="<?= $p ?>"
        >
          <?= $p ?>
        </a>
      <?php endfor; ?>
    <?php endif; ?>
  </div>
</main>

<div id="classModal" class="modal" hidden>
  <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="classModalTitle">
    <button type="button" class="modal-close" data-modal-close aria-label="Close modal">&times;</button>
    <h2 id="classModalTitle" data-modal-title></h2>
    <div data-modal-body></div>
  </div>
</div>

<script type="module" src="js/classes.js"></script>

<?php
require_once __DIR__ . '/includes/footer.php';
?>