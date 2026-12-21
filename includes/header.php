<?php
// Shared Header & Role-Aware Navigation Frame (Owned by Partner 3: Imomdod)
require_once __DIR__ . '/auth.php';
$currentPage = basename($_SERVER['PHP_SELF']);
$currentUser = getCurrentUser();
$isAdmin     = isAdmin();
$isMember    = isMember();
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>IronPulse Gym Management System</title>
    <script>
        try {
            if (localStorage.getItem("ironpulse-theme") === "dark") {
                document.documentElement.dataset.theme = "dark";
            }
        } catch (error) {
            console.warn("Theme preference could not be loaded.", error);
        }
    </script>
    <link rel="stylesheet" href="css/style.css">
</head>
<body>
    <header class="navbar">
        <div class="container nav-container">
            <a href="<?= $isMember ? 'portal.php' : 'index.php' ?>" class="logo">IronPulse <span>Gym</span></a>

            <nav class="nav-links" aria-label="Primary navigation">
                <?php if ($isAdmin): ?>
                    <a href="index.php" class="<?= $currentPage === 'index.php' ? 'active' : '' ?>">Dashboard</a>
                    <a href="members.php" class="<?= $currentPage === 'members.php' ? 'active' : '' ?>">Members</a>
                    <a href="classes.php" class="<?= $currentPage === 'classes.php' ? 'active' : '' ?>">Classes &amp; Workouts</a>
                    <a href="trainers.php" class="<?= $currentPage === 'trainers.php' ? 'active' : '' ?>">Trainers</a>
                    <a href="equipment.php" class="<?= $currentPage === 'equipment.php' ? 'active' : '' ?>">Equipment</a>
                <?php elseif ($isMember): ?>
                    <a href="portal.php" class="<?= $currentPage === 'portal.php' ? 'active' : '' ?>">My Portal</a>
                    <a href="classes.php" class="<?= $currentPage === 'classes.php' ? 'active' : '' ?>">Classes &amp; Workouts</a>
                    <a href="trainers.php" class="<?= $currentPage === 'trainers.php' ? 'active' : '' ?>">Trainers</a>
                    <a href="equipment.php" class="<?= $currentPage === 'equipment.php' ? 'active' : '' ?>">Equipment</a>
                <?php else: ?>
                    <a href="login.php" class="<?= $currentPage === 'login.php' ? 'active' : '' ?>">Sign In</a>
                    <a href="register.php" class="<?= $currentPage === 'register.php' ? 'active' : '' ?>">Register</a>
                <?php endif; ?>
            </nav>

            <div class="nav-actions">
                <?php if ($currentUser !== null): ?>
                    <div class="user-pill">
                        <span class="user-pill-name"><?= htmlspecialchars($currentUser['name'], ENT_QUOTES, 'UTF-8') ?></span>
                        <span class="role-badge role-<?= htmlspecialchars($currentUser['role'], ENT_QUOTES, 'UTF-8') ?>">
                            <?= strtoupper(htmlspecialchars($currentUser['role'], ENT_QUOTES, 'UTF-8')) ?>
                        </span>
                    </div>
                    <button id="logout-btn" class="btn-outline btn-sm" type="button">Logout</button>
                <?php endif; ?>

                <button
                    id="theme-toggle"
                    class="btn-outline theme-toggle"
                    type="button"
                    aria-label="Switch to dark theme"
                    aria-pressed="false"
                >
                    Dark mode
                </button>
            </div>
        </div>
    </header>
    <main class="container main-content">