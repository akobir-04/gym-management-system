<?php
// REST API Endpoint for Gym Members (Soft-Delete History Preservation + Admin Restore)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile     = __DIR__ . "/../data/members.json";
$bookingsFile = __DIR__ . "/../data/bookings.json";
$classesFile  = __DIR__ . "/../data/classes.json";
$usersFile    = __DIR__ . "/../data/users.json";

if (!file_exists($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

$members = json_decode(file_get_contents($dataFile), true) ?? [];
$method  = $_SERVER["REQUEST_METHOD"];
$id      = $_GET["id"] ?? null;
$action  = $_GET["action"] ?? "";
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();
$validStatuses  = ["Active", "Frozen", "Expired"];

switch ($method) {
    case "GET":
        $currentUser = getCurrentUser();

        // Filter out soft-deleted members unless Admin explicitly requests history (?includeDeleted=1)
        $visibleMembers = $includeDeleted
            ? $members
            : array_values(array_filter($members, fn($m) => empty($m["isDeleted"])));

        if ($currentUser !== null && ($currentUser["role"] ?? "") === "member") {
            $ownId = (string)($currentUser["memberId"] ?? "");
            if ($id !== null && (string)$id !== $ownId) {
                http_response_code(403);
                echo json_encode(["error" => "You can only view your own member profile."]);
                exit;
            }
            foreach ($visibleMembers as $member) {
                if ((string)$member["id"] === $ownId) {
                    echo json_encode($id !== null ? $member : [$member]);
                    exit;
                }
            }
            echo json_encode($id !== null ? null : []);
            exit;
        }

        if ($id !== null) {
            foreach ($visibleMembers as $member) {
                if ((string)$member["id"] === (string)$id) {
                    echo json_encode($member);
                    exit;
                }
            }
            http_response_code(404);
            echo json_encode(["error" => "Member not found"]);
            exit;
        }
        echo json_encode($visibleMembers);
        break;

    case "POST":
        requireApiAdmin();
        $input = json_decode(file_get_contents("php://input"), true);
        if (empty($input["name"]) || empty($input["email"]) || empty($input["plan"])) {
            http_response_code(400);
            echo json_encode(["error" => "Name, email, and plan are required."]);
            exit;
        }
        $status = $input["status"] ?? "Active";
        if (!in_array($status, $validStatuses, true)) {
            $status = "Active";
        }
        $newMember = [
            "id"         => uniqid("mem_"),
            "name"       => trim($input["name"]),
            "email"      => trim($input["email"]),
            "plan"       => $input["plan"],
            "status"     => $status,
            "joinedDate" => date("Y-m-d"),
            "isDeleted"  => false
        ];
        $members[] = $newMember;
        file_put_contents($dataFile, json_encode($members, JSON_PRETTY_PRINT));
        http_response_code(201);
        echo json_encode($newMember);
        break;

    case "PUT":
        requireApiAdmin();
        if ($id === null) {
            http_response_code(400);
            echo json_encode(["error" => "Member ID is required for update."]);
            exit;
        }

        // Admin Restore soft-deleted member from history
        if ($action === "restore") {
            foreach ($members as &$member) {
                if ((string)$member["id"] === (string)$id) {
                    $member["isDeleted"] = false;
                    $member["status"]    = $member["previousStatus"] ?? "Active";
                    unset($member["previousStatus"]);
                    $member["deletedAt"] = null;
                    $member["deletedBy"] = null;
                    file_put_contents($dataFile, json_encode($members, JSON_PRETTY_PRINT));

                    if (is_file($usersFile)) {
                        $users = json_decode(file_get_contents($usersFile), true);
                        if (is_array($users)) {
                            foreach ($users as &$u) {
                                if ((string)($u["memberId"] ?? "") === (string)$id) {
                                    $u["isDeleted"] = false;
                                    $u["deletedAt"] = null;
                                }
                            }
                            unset($u);
                            file_put_contents($usersFile, json_encode($users, JSON_PRETTY_PRINT));
                        }
                    }

                    echo json_encode($member);
                    exit;
                }
            }
            unset($member);
            http_response_code(404);
            echo json_encode(["error" => "Archived member not found."]);
            exit;
        }

        $input = json_decode(file_get_contents("php://input"), true);
        foreach ($members as &$member) {
            if ((string)$member["id"] === (string)$id && empty($member["isDeleted"])) {
                $member["name"]  = trim($input["name"] ?? $member["name"]);
                $member["email"] = trim($input["email"] ?? $member["email"]);
                $member["plan"]  = $input["plan"] ?? $member["plan"];
                if (isset($input["status"]) && in_array($input["status"], $validStatuses, true)) {
                    $member["status"] = $input["status"];
                }
                file_put_contents($dataFile, json_encode($members, JSON_PRETTY_PRINT));
                echo json_encode($member);
                exit;
            }
        }
        unset($member);
        http_response_code(404);
        echo json_encode(["error" => "Member not found."]);
        break;

    case "DELETE":
        // Soft Delete: hide from active platform while preserving complete record in data/members.json
        $admin = requireApiAdmin();
        if ($id === null) {
            http_response_code(400);
            echo json_encode(["error" => "Member ID is required for deletion."]);
            exit;
        }

        $found = false;
        $now = date("Y-m-d H:i");
        foreach ($members as &$member) {
            if ((string)$member["id"] === (string)$id && empty($member["isDeleted"])) {
                $member["previousStatus"] = $member["status"] ?? "Active";
                $member["status"]         = "Archived";
                $member["isDeleted"]      = true;
                $member["deletedAt"]      = $now;
                $member["deletedBy"]      = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($member);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Member not found."]);
            exit;
        }
        file_put_contents($dataFile, json_encode($members, JSON_PRETTY_PRINT));

        // Soft-cancel active class bookings & reopen spots (booking history remains in data/bookings.json)
        if (is_file($bookingsFile)) {
            $bookings = json_decode(file_get_contents($bookingsFile), true);
            if (is_array($bookings)) {
                $freedCounts = [];
                foreach ($bookings as &$b) {
                    if ((string)$b["memberId"] === (string)$id && empty($b["isDeleted"])) {
                        $b["isDeleted"]   = true;
                        $b["cancelledAt"] = $now;
                        $b["cancelledBy"] = $admin["name"] ?? "Admin";
                        $cid = (int)$b["classId"];
                        $freedCounts[$cid] = ($freedCounts[$cid] ?? 0) + 1;
                    }
                }
                unset($b);
                file_put_contents($bookingsFile, json_encode($bookings, JSON_PRETTY_PRINT));

                if (!empty($freedCounts) && is_file($classesFile)) {
                    $classes = json_decode(file_get_contents($classesFile), true);
                    if (is_array($classes)) {
                        foreach ($classes as &$c) {
                            $cid = (int)$c["id"];
                            if (isset($freedCounts[$cid])) {
                                $max = (int)($c["spots_total"] ?? 20);
                                $c["spots_left"] = min($max, (int)$c["spots_left"] + $freedCounts[$cid]);
                            }
                        }
                        unset($c);
                        file_put_contents($classesFile, json_encode($classes, JSON_PRETTY_PRINT));
                    }
                }
            }
        }

        // Soft-deactivate linked login account in users.json (preserved in history)
        if (is_file($usersFile)) {
            $users = json_decode(file_get_contents($usersFile), true);
            if (is_array($users)) {
                foreach ($users as &$u) {
                    if ((string)($u["memberId"] ?? "") === (string)$id && empty($u["isDeleted"])) {
                        $u["isDeleted"] = true;
                        $u["deletedAt"] = $now;
                    }
                }
                unset($u);
                file_put_contents($usersFile, json_encode($users, JSON_PRETTY_PRINT));
            }
        }

        echo json_encode(["message" => "Member removed from platform and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, PUT, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
