<?php
// REST API Endpoint for Member Personal Workout & PR Logs (GET, POST, DELETE)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile = __DIR__ . "/../data/workouts.json";
if (!is_file($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

$workouts = json_decode(file_get_contents($dataFile), true);
if (!is_array($workouts)) {
    $workouts = [];
}

$method      = $_SERVER["REQUEST_METHOD"];
$currentUser = requireApiLogin();
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();

switch ($method) {
    case "GET":
        $memberId = $_GET["memberId"] ?? null;
        if (($currentUser["role"] ?? "") === "member") {
            $memberId = (string)($currentUser["memberId"] ?? "");
        }

        $result = $includeDeleted
            ? $workouts
            : array_values(array_filter($workouts, fn($w) => empty($w["isDeleted"])));
        if ($memberId !== null) {
            $result = array_values(array_filter(
                $result,
                fn($w) => (string)$w["memberId"] === (string)$memberId
            ));
        }

        echo json_encode(array_values(array_reverse($result)));
        break;

    case "POST":
        $input    = json_decode(file_get_contents("php://input"), true) ?? [];
        $memberId = ($currentUser["role"] ?? "") === "member"
            ? (string)($currentUser["memberId"] ?? "")
            : trim((string)($input["memberId"] ?? ""));

        $exercise = trim((string)($input["exercise"] ?? ""));
        $sets     = isset($input["sets"]) ? (int)$input["sets"] : 0;
        $reps     = isset($input["reps"]) ? (int)$input["reps"] : 0;
        $weightKg = isset($input["weightKg"]) ? (float)$input["weightKg"] : 0;
        $notes    = trim((string)($input["notes"] ?? ""));
        $date     = trim((string)($input["date"] ?? date("Y-m-d")));

        if ($memberId === "" || strlen($exercise) < 2 || $sets < 1 || $reps < 1) {
            http_response_code(400);
            echo json_encode(["error" => "Exercise name, sets (>=1), and reps (>=1) are required."]);
            exit;
        }

        $newLog = [
            "id"       => uniqid("wk_"),
            "memberId" => $memberId,
            "exercise" => $exercise,
            "sets"     => min(30, $sets),
            "reps"     => min(200, $reps),
            "weightKg" => max(0, min(500, $weightKg)),
            "notes"    => $notes,
            "date"     => preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) ? $date : date("Y-m-d")
        ];

        $workouts[] = $newLog;
        file_put_contents($dataFile, json_encode($workouts, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newLog);
        break;

    case "DELETE":
        // Soft Delete: hide from portal while preserving history in data/workouts.json
        $id = $_GET["id"] ?? null;
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Workout ID is required."]);
            exit;
        }

        $targetIndex = null;
        foreach ($workouts as $idx => $w) {
            if ((string)$w["id"] === (string)$id && empty($w["isDeleted"])) {
                $targetIndex = $idx;
                break;
            }
        }

        if ($targetIndex === null) {
            http_response_code(404);
            echo json_encode(["error" => "Workout log not found."]);
            exit;
        }

        $target = $workouts[$targetIndex];
        if (($currentUser["role"] ?? "") === "member" && (string)$target["memberId"] !== (string)($currentUser["memberId"] ?? "")) {
            http_response_code(403);
            echo json_encode(["error" => "You can only delete your own workout logs."]);
            exit;
        }

        $workouts[$targetIndex]["isDeleted"] = true;
        $workouts[$targetIndex]["deletedAt"] = date("Y-m-d H:i");
        $workouts[$targetIndex]["deletedBy"] = $currentUser["name"] ?? "User";

        file_put_contents($dataFile, json_encode($workouts, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Workout log removed from platform and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
