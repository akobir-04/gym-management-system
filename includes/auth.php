<?php
// Centralized PHP Session & Role-Based Access Control (Owned by Partner 1: Akobir)
date_default_timezone_set("Asia/Bishkek");

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

const ADMIN_INVITE_CODE = "IRONPULSE-ADMIN";

function getCurrentUser(): ?array {
    return isset($_SESSION["user"]) && is_array($_SESSION["user"])
        ? $_SESSION["user"]
        : null;
}

function isLoggedIn(): bool {
    return getCurrentUser() !== null;
}

function isAdmin(): bool {
    $user = getCurrentUser();
    return $user !== null && ($user["role"] ?? "") === "admin";
}

function isMember(): bool {
    $user = getCurrentUser();
    return $user !== null && ($user["role"] ?? "") === "member";
}

function getDefaultHomeForRole(?array $user): string {
    if ($user === null) {
        return "login.php";
    }
    if (($user["role"] ?? "") === "admin") {
        return "index.php";
    }
    // Redirect members to My Portal once built by Partner 3, otherwise Classes Explorer
    return is_file(__DIR__ . "/../portal.php") ? "portal.php" : "classes.php";
}

/**
 * Page guard: requires any authenticated user (Admin or Member).
 */
function requireLogin(): array {
    $user = getCurrentUser();
    if ($user === null) {
        header("Location: login.php");
        exit;
    }
    return $user;
}

/**
 * Page guard: requires an Admin account. Redirects Members back to their portal.
 */
function requireAdmin(): array {
    $user = requireLogin();
    if (($user["role"] ?? "") !== "admin") {
        header("Location: " . getDefaultHomeForRole($user));
        exit;
    }
    return $user;
}

/**
 * API guard: returns HTTP 401 JSON if not logged in.
 */
function requireApiLogin(): array {
    $user = getCurrentUser();
    if ($user === null) {
        http_response_code(401);
        echo json_encode(["error" => "Authentication required. Please log in."]);
        exit;
    }
    return $user;
}

/**
 * API guard: returns HTTP 403 JSON if not an Admin.
 */
function requireApiAdmin(): array {
    $user = requireApiLogin();
    if (($user["role"] ?? "") !== "admin") {
        http_response_code(403);
        echo json_encode(["error" => "Admin privileges are required for this action."]);
        exit;
    }
    return $user;
}
