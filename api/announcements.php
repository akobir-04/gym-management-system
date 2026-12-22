<?php
// REST API Endpoint for Gym Notice Board & Announcements (GET for all; POST & DELETE for Admin)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile = __DIR__ . "/../data/announcements.json";
if (!is_file($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

$announcements = json_decode(file_get_contents($dataFile), true);
if (!is_array($announcements)) {
    $announcements = [];
}

$method = $_SERVER["REQUEST_METHOD"];
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();
$validCategories = ["Info", "Schedule Alert", "Event"];

switch ($method) {
    case "GET":
        $visible = $includeDeleted
            ? $announcements
            : array_values(array_filter($announcements, fn($a) => empty($a["isDeleted"])));
        echo json_encode(array_values(array_reverse($visible)));
        break;

    case "POST":
        $admin = requireApiAdmin();
        $input = json_decode(file_get_contents("php://input"), true) ?? [];
        $title    = trim((string)($input["title"] ?? ""));
        $category = trim((string)($input["category"] ?? "Info"));
        $message  = trim((string)($input["message"] ?? ""));

        if (strlen($title) < 3 || strlen($message) < 5) {
            http_response_code(400);
            echo json_encode(["error" => "Announcement title and message are required."]);
            exit;
        }
        if (!in_array($category, $validCategories, true)) {
            $category = "Info";
        }

        $newItem = [
            "id"        => uniqid("ann_"),
            "title"     => $title,
            "category"  => $category,
            "message"   => $message,
            "postedBy"  => $admin["name"] ?? "Admin",
            "createdAt" => date("Y-m-d H:i")
        ];

        $announcements[] = $newItem;
        file_put_contents($dataFile, json_encode($announcements, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newItem);
        break;

    case "DELETE":
        // Soft Delete: hide announcement from live board while preserving history
        $admin = requireApiAdmin();
        $id = $_GET["id"] ?? null;
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Announcement ID is required."]);
            exit;
        }

        $found = false;
        foreach ($announcements as &$a) {
            if ((string)$a["id"] === (string)$id && empty($a["isDeleted"])) {
                $a["isDeleted"] = true;
                $a["deletedAt"] = date("Y-m-d H:i");
                $a["deletedBy"] = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($a);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Announcement not found."]);
            exit;
        }

        file_put_contents($dataFile, json_encode($announcements, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Announcement removed from board and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
