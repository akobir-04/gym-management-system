<?php
// REST API Endpoint for Gym Classes (Soft-Delete History Preservation)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile     = __DIR__ . "/../data/classes.json";
$bookingsFile = __DIR__ . "/../data/bookings.json";

if (!is_file($dataFile) || !is_readable($dataFile)) {
    http_response_code(500);
    echo json_encode(["error" => "Class data is unavailable."]);
    exit;
}

$classData = file_get_contents($dataFile);
if ($classData === false) {
    http_response_code(500);
    echo json_encode(["error" => "Class data could not be read."]);
    exit;
}

$classes = json_decode($classData, true);
if (json_last_error() !== JSON_ERROR_NONE || !is_array($classes)) {
    http_response_code(500);
    echo json_encode(["error" => "Class data is invalid."]);
    exit;
}

$method = $_SERVER["REQUEST_METHOD"];
$id     = $_GET["id"] ?? null;
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();

switch ($method) {
    case "GET":
        $visible = $includeDeleted
            ? $classes
            : array_values(array_filter($classes, fn($c) => empty($c["isDeleted"])));

        if ($id !== null) {
            foreach ($visible as $gymClass) {
                if (isset($gymClass["id"]) && (string)$gymClass["id"] === (string)$id) {
                    echo json_encode($gymClass);
                    exit;
                }
            }
            http_response_code(404);
            echo json_encode(["error" => "Class not found."]);
            exit;
        }
        echo json_encode($visible);
        break;

    case "POST":
        requireApiAdmin();
        $input = json_decode(file_get_contents("php://input"), true) ?? [];

        $title       = trim((string)($input["title"] ?? ""));
        $category    = trim((string)($input["category"] ?? ""));
        $coach       = trim((string)($input["coach"] ?? ""));
        $schedule    = trim((string)($input["schedule"] ?? ""));
        $duration    = isset($input["duration_mins"]) ? (int)$input["duration_mins"] : 60;
        $spotsTotal  = isset($input["spots_total"]) ? (int)$input["spots_total"] : 15;
        $level       = trim((string)($input["level"] ?? "All Levels"));
        $description = trim((string)($input["description"] ?? ""));

        if (strlen($title) < 3 || $category === "" || $coach === "" || $schedule === "") {
            http_response_code(400);
            echo json_encode(["error" => "Title, category, coach, and schedule are required."]);
            exit;
        }
        if ($spotsTotal < 1 || $spotsTotal > 100) {
            http_response_code(400);
            echo json_encode(["error" => "Class capacity must be between 1 and 100."]);
            exit;
        }

        $maxId = 0;
        foreach ($classes as $c) {
            if ((int)$c["id"] > $maxId) {
                $maxId = (int)$c["id"];
            }
        }

        $newClass = [
            "id"            => $maxId + 1,
            "title"         => $title,
            "category"      => $category,
            "coach"         => $coach,
            "schedule"      => $schedule,
            "duration_mins" => max(15, min(180, $duration)),
            "spots_total"   => $spotsTotal,
            "spots_left"    => $spotsTotal,
            "level"         => $level !== "" ? $level : "All Levels",
            "description"   => $description !== "" ? $description : "Coach-led IronPulse group training session.",
            "isDeleted"     => false
        ];

        $classes[] = $newClass;
        file_put_contents($dataFile, json_encode($classes, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newClass);
        break;

    case "DELETE":
        // Soft Delete: hide from active platform while preserving record & bookings history
        $admin = requireApiAdmin();
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Class ID is required for deletion."]);
            exit;
        }

        $found = false;
        $now = date("Y-m-d H:i");
        foreach ($classes as &$c) {
            if ((string)$c["id"] === (string)$id && empty($c["isDeleted"])) {
                $c["isDeleted"] = true;
                $c["deletedAt"] = $now;
                $c["deletedBy"] = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($c);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Class not found."]);
            exit;
        }

        file_put_contents($dataFile, json_encode($classes, JSON_PRETTY_PRINT));

        // Soft-cancel bookings belonging to the archived class (history preserved in bookings.json)
        if (is_file($bookingsFile)) {
            $bookings = json_decode(file_get_contents($bookingsFile), true);
            if (is_array($bookings)) {
                foreach ($bookings as &$b) {
                    if ((string)$b["classId"] === (string)$id && empty($b["isDeleted"])) {
                        $b["isDeleted"]   = true;
                        $b["cancelledAt"] = $now;
                        $b["cancelledBy"] = $admin["name"] ?? "Admin";
                    }
                }
                unset($b);
                file_put_contents($bookingsFile, json_encode($bookings, JSON_PRETTY_PRINT));
            }
        }

        echo json_encode(["message" => "Class removed from platform and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
