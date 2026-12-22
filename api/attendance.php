<?php
// REST API Endpoint for Member Front-Desk Check-Ins & Attendance Log (GET, POST)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$attendanceFile = __DIR__ . "/../data/attendance.json";
$membersFile    = __DIR__ . "/../data/members.json";

function readAttendanceJson(string $path): array {
    if (!is_file($path)) {
        file_put_contents($path, json_encode([], JSON_PRETTY_PRINT));
        return [];
    }
    $decoded = json_decode(file_get_contents($path), true);
    return is_array($decoded) ? $decoded : [];
}

$logs   = readAttendanceJson($attendanceFile);
$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {
    case "GET":
        $currentUser = getCurrentUser();
        $memberId = $_GET["memberId"] ?? null;
        $date     = $_GET["date"] ?? null;

        // Regular members can only view their own check-in history
        if ($currentUser !== null && ($currentUser["role"] ?? "") === "member") {
            $memberId = (string)($currentUser["memberId"] ?? "");
        }

        $result = $logs;
        if ($memberId !== null) {
            $result = array_values(array_filter(
                $result,
                fn($entry) => (string)$entry["memberId"] === (string)$memberId
            ));
        }
        if ($date !== null) {
            $result = array_values(array_filter(
                $result,
                fn($entry) => (string)$entry["date"] === (string)$date
            ));
        }

        // Return newest check-ins first
        echo json_encode(array_values(array_reverse($result)));
        break;

    case "POST":
        requireApiAdmin();
        $input    = json_decode(file_get_contents("php://input"), true);
        $memberId = trim((string)($input["memberId"] ?? ""));

        if ($memberId === "") {
            http_response_code(400);
            echo json_encode(["error" => "Member ID is required to check in."]);
            exit;
        }

        // Verify active member exists
        $members = readAttendanceJson($membersFile);
        $foundMember = null;
        foreach ($members as $m) {
            if ((string)$m["id"] === $memberId && empty($m["isDeleted"])) {
                $foundMember = $m;
                break;
            }
        }
        if ($foundMember === null) {
            http_response_code(404);
            echo json_encode(["error" => "Member not found."]);
            exit;
        }

        $nowDate = date("Y-m-d");
        $nowTime = date("Y-m-d H:i");

        // Prevent accidental double-click duplicate within the exact same minute
        foreach ($logs as $entry) {
            if ((string)$entry["memberId"] === $memberId && ($entry["checkedInAt"] ?? "") === $nowTime) {
                http_response_code(409);
                echo json_encode(["error" => "{$foundMember['name']} was already checked in just now."]);
                exit;
            }
        }

        $newLog = [
            "id"          => uniqid("att_"),
            "memberId"    => $foundMember["id"],
            "memberName"  => $foundMember["name"],
            "memberPlan"  => $foundMember["plan"] ?? "Basic",
            "date"        => $nowDate,
            "checkedInAt" => $nowTime
        ];

        $logs[] = $newLog;
        file_put_contents($attendanceFile, json_encode($logs, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newLog);
        break;

    default:
        header("Allow: GET, POST");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
