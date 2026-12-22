<?php
// REST API Endpoint for Authentication & Role-Based Registration (Owned by Partner 1: Akobir)
// Actions:
//   GET  /api/auth.php                 -> Current logged-in session user
//   POST /api/auth.php?action=login    -> Authenticate existing Admin or Member
//   POST /api/auth.php?action=register -> Register new Member (syncs members.json) or Admin (invite code)
//   POST /api/auth.php?action=logout   -> End current PHP session
//   PUT  /api/auth.php?action=plan     -> Allow logged-in Member to switch/upgrade their membership plan

header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$usersFile   = __DIR__ . "/../data/users.json";
$membersFile = __DIR__ . "/../data/members.json";

function readAuthJson(string $path): array {
    if (!is_file($path)) {
        return [];
    }
    $decoded = json_decode(file_get_contents($path), true);
    return is_array($decoded) ? $decoded : [];
}

function writeAuthJson(string $path, array $data): void {
    file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT));
}

function sanitizeUser(array $user): array {
    return [
        "id"        => $user["id"],
        "name"      => $user["name"],
        "email"     => $user["email"],
        "role"      => $user["role"],
        "memberId"  => $user["memberId"] ?? null,
        "plan"      => $user["plan"] ?? null,
        "createdAt" => $user["createdAt"] ?? null
    ];
}

// Auto-seed default Admin & demo Member with real PHP bcrypt hashes on first run
function loadUsersWithSeed(string $usersFile): array {
    $users = readAuthJson($usersFile);
    if (count($users) === 0) {
        $users = [
            [
                "id"           => "usr_admin_1",
                "name"         => "Akobir Admin",
                "email"        => "admin@ironpulse.gym",
                "passwordHash" => password_hash("admin123", PASSWORD_DEFAULT),
                "role"         => "admin",
                "memberId"     => null,
                "plan"         => null,
                "createdAt"    => "2026-09-01"
            ],
            [
                "id"           => "usr_member_1",
                "name"         => "Mehrowar Bozidov",
                "email"        => "mehr@example.com",
                "passwordHash" => password_hash("member123", PASSWORD_DEFAULT),
                "role"         => "member",
                "memberId"     => "mem_2",
                "plan"         => "Pro",
                "createdAt"    => "2026-10-12"
            ]
        ];
        writeAuthJson($usersFile, $users);
    }
    return $users;
}

$method = $_SERVER["REQUEST_METHOD"];
$action = $_GET["action"] ?? "";

// GET: return current session status
if ($method === "GET") {
    $user = getCurrentUser();
    echo json_encode([
        "authenticated" => $user !== null,
        "user"          => $user
    ]);
    exit;
}

// POST: login, register, logout
if ($method === "POST") {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];

    if ($action === "logout") {
        $_SESSION = [];
        if (ini_get("session.use_cookies")) {
            $params = session_get_cookie_params();
            setcookie(session_name(), "", time() - 42000, $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
        }
        session_destroy();
        echo json_encode(["message" => "Logged out successfully."]);
        exit;
    }

    if ($action === "login") {
        $email    = strtolower(trim((string)($input["email"] ?? "")));
        $password = (string)($input["password"] ?? "");

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $password === "") {
            http_response_code(400);
            echo json_encode(["error" => "Please enter both a valid email and password."]);
            exit;
        }

        $users = loadUsersWithSeed($usersFile);
        $matchedUser = null;
        foreach ($users as $u) {
            if (strtolower($u["email"]) === $email) {
                $matchedUser = $u;
                break;
            }
        }

        if ($matchedUser === null || !password_verify($password, $matchedUser["passwordHash"])) {
            http_response_code(401);
            echo json_encode(["error" => "Invalid email or password."]);
            exit;
        }

        if (!empty($matchedUser["isDeleted"])) {
            http_response_code(403);
            echo json_encode(["error" => "This account has been removed from the platform. Contact gym staff to restore it."]);
            exit;
        }

        // Sync latest plan from members.json if member
        if ($matchedUser["role"] === "member" && !empty($matchedUser["memberId"])) {
            $members = readAuthJson($membersFile);
            foreach ($members as $m) {
                if ((string)$m["id"] === (string)$matchedUser["memberId"]) {
                    $matchedUser["plan"] = $m["plan"] ?? $matchedUser["plan"];
                    $matchedUser["name"] = $m["name"] ?? $matchedUser["name"];
                    break;
                }
            }
        }

        $sessionUser = sanitizeUser($matchedUser);
        $_SESSION["user"] = $sessionUser;

        echo json_encode([
            "user"     => $sessionUser,
            "redirect" => getDefaultHomeForRole($sessionUser)
        ]);
        exit;
    }

    if ($action === "register") {
        $name      = trim((string)($input["name"] ?? ""));
        $email     = strtolower(trim((string)($input["email"] ?? "")));
        $password  = (string)($input["password"] ?? "");
        $role      = strtolower(trim((string)($input["role"] ?? "member")));
        $plan      = trim((string)($input["plan"] ?? ""));
        $adminCode = trim((string)($input["adminCode"] ?? ""));

        if (strlen($name) < 3) {
            http_response_code(400);
            echo json_encode(["error" => "Full name must be at least 3 characters."]);
            exit;
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(["error" => "Please provide a valid email address."]);
            exit;
        }
        if (strlen($password) < 6) {
            http_response_code(400);
            echo json_encode(["error" => "Password must be at least 6 characters."]);
            exit;
        }
        if (!in_array($role, ["member", "admin"], true)) {
            http_response_code(400);
            echo json_encode(["error" => "Invalid account role selected."]);
            exit;
        }

        if ($role === "admin" && $adminCode !== ADMIN_INVITE_CODE) {
            http_response_code(403);
            echo json_encode(["error" => "Invalid Admin Invite Code."]);
            exit;
        }

        $validPlans = ["Basic", "Pro", "VIP"];
        if ($role === "member" && !in_array($plan, $validPlans, true)) {
            http_response_code(400);
            echo json_encode(["error" => "Please choose a valid membership plan (Basic, Pro, or VIP)."]);
            exit;
        }

        $users = loadUsersWithSeed($usersFile);
        foreach ($users as $existing) {
            if (empty($existing["isDeleted"]) && strtolower($existing["email"]) === $email) {
                http_response_code(409);
                echo json_encode(["error" => "An account with this email already exists."]);
                exit;
            }
        }

        $memberId = null;
        if ($role === "member") {
            // Sync with active record in data/members.json or create new
            $members = readAuthJson($membersFile);
            foreach ($members as $m) {
                if (empty($m["isDeleted"]) && strtolower($m["email"]) === $email) {
                    $memberId = $m["id"];
                    break;
                }
            }
            if ($memberId === null) {
                $memberId = uniqid("mem_");
                $members[] = [
                    "id"         => $memberId,
                    "name"       => $name,
                    "email"      => $email,
                    "plan"       => $plan,
                    "status"     => "Active",
                    "joinedDate" => date("Y-m-d")
                ];
                writeAuthJson($membersFile, $members);
            }
        }

        $newUser = [
            "id"           => uniqid("usr_"),
            "name"         => $name,
            "email"        => $email,
            "passwordHash" => password_hash($password, PASSWORD_DEFAULT),
            "role"         => $role,
            "memberId"     => $memberId,
            "plan"         => $role === "member" ? $plan : null,
            "createdAt"    => date("Y-m-d")
        ];

        $users[] = $newUser;
        writeAuthJson($usersFile, $users);

        $sessionUser = sanitizeUser($newUser);
        $_SESSION["user"] = $sessionUser;

        http_response_code(201);
        echo json_encode([
            "user"     => $sessionUser,
            "redirect" => getDefaultHomeForRole($sessionUser)
        ]);
        exit;
    }

    http_response_code(400);
    echo json_encode(["error" => "Unknown auth action."]);
    exit;
}

// PUT: allow logged-in Member to update their own membership plan (for Partner 3's portal.php)
if ($method === "PUT" && $action === "plan") {
    $currentUser = requireApiLogin();
    if (($currentUser["role"] ?? "") !== "member" || empty($currentUser["memberId"])) {
        http_response_code(403);
        echo json_encode(["error" => "Only member accounts can switch membership plans."]);
        exit;
    }

    $input = json_decode(file_get_contents("php://input"), true) ?? [];
    $newPlan = trim((string)($input["plan"] ?? ""));
    if (!in_array($newPlan, ["Basic", "Pro", "VIP"], true)) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid membership plan."]);
        exit;
    }

    // Update members.json
    $members = readAuthJson($membersFile);
    foreach ($members as &$m) {
        if ((string)$m["id"] === (string)$currentUser["memberId"]) {
            $m["plan"] = $newPlan;
            break;
        }
    }
    unset($m);
    writeAuthJson($membersFile, $members);

    // Update users.json
    $users = loadUsersWithSeed($usersFile);
    foreach ($users as &$u) {
        if ((string)$u["id"] === (string)$currentUser["id"]) {
            $u["plan"] = $newPlan;
            break;
        }
    }
    unset($u);
    writeAuthJson($usersFile, $users);

    // Update active session
    $_SESSION["user"]["plan"] = $newPlan;
    echo json_encode([
        "message" => "Membership plan updated to {$newPlan}.",
        "user"    => $_SESSION["user"]
    ]);
    exit;
}

header("Allow: GET, POST, PUT");
http_response_code(405);
echo json_encode(["error" => "Method not allowed."]);
