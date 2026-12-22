<?php
// REST API Endpoint for Live Class Bookings (Soft-Cancel History Preservation)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$bookingsFile = __DIR__ . "/../data/bookings.json";
$classesFile  = __DIR__ . "/../data/classes.json";
$membersFile  = __DIR__ . "/../data/members.json";

function readJsonFile(string $path): array {
    if (!is_file($path)) {
        file_put_contents($path, json_encode([], JSON_PRETTY_PRINT));
        return [];
    }
    $decoded = json_decode(file_get_contents($path), true);
    return is_array($decoded) ? $decoded : [];
}

function writeJsonFile(string $path, array $data): void {
    file_put_contents($path, json_encode($data, JSON_PRETTY_PRINT));
}

$bookings = readJsonFile($bookingsFile);
$method   = $_SERVER["REQUEST_METHOD"];
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();

switch ($method) {
    case "GET":
        $classId  = $_GET["classId"] ?? null;
        $memberId = $_GET["memberId"] ?? null;

        $result = $includeDeleted
            ? $bookings
            : array_values(array_filter($bookings, fn($b) => empty($b["isDeleted"])));

        if ($classId !== null) {
            $result = array_values(array_filter(
                $result,
                fn($b) => (string)$b["classId"] === (string)$classId
            ));
        }
        if ($memberId !== null) {
            $result = array_values(array_filter(
                $result,
                fn($b) => (string)$b["memberId"] === (string)$memberId
            ));
        }
        echo json_encode($result);
        break;

    case "POST":
        $currentUser = requireApiLogin();
        $input    = json_decode(file_get_contents("php://input"), true);
        $memberId = ($currentUser["role"] ?? "") === "member"
            ? trim((string)($currentUser["memberId"] ?? ""))
            : trim((string)($input["memberId"] ?? ""));
        $classId  = isset($input["classId"]) ? (int)$input["classId"] : 0;

        if ($memberId === "" || $classId <= 0) {
            http_response_code(400);
            echo json_encode(["error" => "Both memberId and classId are required."]);
            exit;
        }

        // 1. Verify active member exists
        $members = readJsonFile($membersFile);
        $foundMember = null;
        foreach ($members as $m) {
            if ((string)$m["id"] === $memberId && empty($m["isDeleted"])) {
                $foundMember = $m;
                break;
            }
        }
        if ($foundMember === null) {
            http_response_code(404);
            echo json_encode(["error" => "Selected member does not exist."]);
            exit;
        }

        // 2. Prevent double-booking among active bookings
        foreach ($bookings as $b) {
            if (empty($b["isDeleted"]) && (string)$b["memberId"] === $memberId && (int)$b["classId"] === $classId) {
                http_response_code(409);
                echo json_encode(["error" => "{$foundMember['name']} is already enrolled in this class."]);
                exit;
            }
        }

        // 3. Verify active class exists & has available spots
        $classes = readJsonFile($classesFile);
        $classIndex = null;
        foreach ($classes as $idx => $c) {
            if ((int)$c["id"] === $classId && empty($c["isDeleted"])) {
                $classIndex = $idx;
                break;
            }
        }
        if ($classIndex === null) {
            http_response_code(404);
            echo json_encode(["error" => "Class not found."]);
            exit;
        }
        if ((int)$classes[$classIndex]["spots_left"] <= 0) {
            http_response_code(400);
            echo json_encode(["error" => "This class is currently full."]);
            exit;
        }

        // 4. Decrement spots_left and save both JSON files
        $classes[$classIndex]["spots_left"] = max(0, (int)$classes[$classIndex]["spots_left"] - 1);
        writeJsonFile($classesFile, $classes);

        $newBooking = [
            "id"         => uniqid("bk_"),
            "memberId"   => $foundMember["id"],
            "memberName" => $foundMember["name"],
            "memberPlan" => $foundMember["plan"] ?? "Basic",
            "classId"    => $classId,
            "classTitle" => $classes[$classIndex]["title"],
            "bookedAt"   => date("Y-m-d H:i"),
            "isDeleted"  => false
        ];
        $bookings[] = $newBooking;
        writeJsonFile($bookingsFile, $bookings);

        http_response_code(201);
        echo json_encode([
            "booking"    => $newBooking,
            "spots_left" => $classes[$classIndex]["spots_left"]
        ]);
        break;

    case "DELETE":
        // Soft-Cancel: preserve booking record in data/bookings.json history while freeing the spot
        $currentUser = requireApiLogin();
        $id = $_GET["id"] ?? null;
        if ($id === null || trim($id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Booking ID is required."]);
            exit;
        }

        $targetIndex = null;
        foreach ($bookings as $idx => $b) {
            if ((string)$b["id"] === (string)$id && empty($b["isDeleted"])) {
                $targetIndex = $idx;
                break;
            }
        }

        if ($targetIndex === null) {
            http_response_code(404);
            echo json_encode(["error" => "Booking not found."]);
            exit;
        }

        $removedBooking = $bookings[$targetIndex];

        if (($currentUser["role"] ?? "") === "member" && (string)$removedBooking["memberId"] !== (string)($currentUser["memberId"] ?? "")) {
            http_response_code(403);
            echo json_encode(["error" => "You can only cancel your own class registrations."]);
            exit;
        }

        $bookings[$targetIndex]["isDeleted"]   = true;
        $bookings[$targetIndex]["cancelledAt"] = date("Y-m-d H:i");
        $bookings[$targetIndex]["cancelledBy"] = $currentUser["name"] ?? "User";

        // Restore 1 spot back to classes.json
        $classes = readJsonFile($classesFile);
        $updatedSpots = null;
        foreach ($classes as &$c) {
            if ((int)$c["id"] === (int)$removedBooking["classId"]) {
                $maxSpots = (int)($c["spots_total"] ?? 20);
                $c["spots_left"] = min($maxSpots, (int)$c["spots_left"] + 1);
                $updatedSpots = $c["spots_left"];
                break;
            }
        }
        unset($c);

        writeJsonFile($classesFile, $classes);
        writeJsonFile($bookingsFile, $bookings);

        echo json_encode([
            "message"    => "Booking cancelled and archived in history.",
            "spots_left" => $updatedSpots
        ]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
