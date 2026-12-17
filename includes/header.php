<?php
// Shared Header & Navigation Frame (Owned by Student 3)
$currentPage = basename($_SERVER['PHP_SELF']);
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
            <a href="index.php" class="logo">IronPulse <span>Gym</span></a>
            <nav class="nav-links">
                <a href="index.php" class="<?= $currentPage === 'index.php' ? 'active' : '' ?>">Dashboard</a>
                <a href="members.php" class="<?= $currentPage === 'members.php' ? 'active' : '' ?>">Members</a>
                <a href="classes.php" class="<?= $currentPage === 'classes.php' ? 'active' : '' ?>">Classes & Workouts</a>
                <a href="trainers.php" class="<?= $currentPage === 'trainers.php' ? 'active' : '' ?>">Trainers</a>
            </nav>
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
    </header>
    <main class="container main-content">
