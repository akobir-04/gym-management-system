<?php
// REST API Endpoint for Gym Equipment & Maintenance Tracker (GET, POST, PUT, DELETE)
// Admin: full CRUD + resolve reports; Member: submit structured issue reports with category & severity
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile = __DIR__ . "/../data/equipment.json";
if (!is_file($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

$equipment = json_decode(file_get_contents($dataFile), true);
if (!is_array($equipment)) {
    $equipment = [];
}

$method = $_SERVER["REQUEST_METHOD"];
$id     = $_GET["id"] ?? null;
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();
$validStatuses   = ["Operational", "Needs Service", "Out of Order"];
$validCategories = ["Mechanical / Cable", "Electrical / Display", "Safety Hazard", "Missing Part / Loose Bolt", "Other"];

switch ($method) {
    case "GET":
        $visible = $includeDeleted
            ? $equipment
            : array_values(array_filter($equipment, fn($e) => empty($e["isDeleted"])));
        echo json_encode($visible);
        break;

    case "POST":
        requireApiAdmin();
        $input = json_decode(file_get_contents("php://input"), true) ?? [];
        $name     = trim((string)($input["name"] ?? ""));
        $zone     = trim((string)($input["zone"] ?? ""));
        $quantity = isset($input["quantity"]) ? (int)$input["quantity"] : 1;
        $status   = trim((string)($input["status"] ?? "Operational"));

        if (strlen($name) < 3 || $zone === "") {
            http_response_code(400);
            echo json_encode(["error" => "Equipment name and zone are required."]);
            exit;
        }
        if (!in_array($status, $validStatuses, true)) {
            $status = "Operational";
        }

        $newItem = [
            "id"            => uniqid("eq_"),
            "name"          => $name,
            "zone"          => $zone,
            "quantity"      => max(1, min(100, $quantity)),
            "status"        => $status,
            "lastServiced"  => date("Y-m-d"),
            "issueNote"     => trim((string)($input["issueNote"] ?? "")),
            "issueCategory" => "",
            "severity"      => "",
            "reportedBy"    => "",
            "reportedAt"    => ""
        ];

        $equipment[] = $newItem;
        file_put_contents($dataFile, json_encode($equipment, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newItem);
        break;

    case "PUT":
        $currentUser = requireApiLogin();
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Equipment ID is required."]);
            exit;
        }

        $input = json_decode(file_get_contents("php://input"), true) ?? [];

        foreach ($equipment as &$item) {
            if ((string)$item["id"] === (string)$id) {
                if (($currentUser["role"] ?? "") === "admin") {
                    if (isset($input["status"]) && in_array($input["status"], $validStatuses, true)) {
                        $item["status"] = $input["status"];
                        if ($input["status"] === "Operational") {
                            $item["lastServiced"]  = date("Y-m-d");
                            $item["issueNote"]     = "";
                            $item["issueCategory"] = "";
                            $item["severity"]      = "";
                            $item["reportedBy"]    = "";
                            $item["reportedAt"]    = "";
                        }
                    }
                    if (isset($input["issueNote"])) {
                        $item["issueNote"] = trim((string)$input["issueNote"]);
                    }
                    if (isset($input["quantity"])) {
                        $item["quantity"] = max(1, min(100, (int)$input["quantity"]));
                    }
                } else {
                    // Member submitting a structured issue report
                    $note     = trim((string)($input["issueNote"] ?? ""));
                    $category = trim((string)($input["issueCategory"] ?? "Other"));
                    $severity = trim((string)($input["severity"] ?? "Normal"));

                    if (strlen($note) < 5) {
                        http_response_code(400);
                        echo json_encode(["error" => "Please describe the issue (at least 5 characters)."]);
                        exit;
                    }
                    if (!in_array($category, $validCategories, true)) {
                        $category = "Other";
                    }
                    $isUrgent = strtolower($severity) === "urgent";

                    $item["status"]        = $isUrgent ? "Out of Order" : "Needs Service";
                    $item["issueCategory"] = $category;
                    $item["severity"]      = $isUrgent ? "Urgent" : "Normal";
                    $item["reportedBy"]    = $currentUser["name"] ?? "Gym Member";
                    $item["reportedAt"]    = date("Y-m-d H:i");
                    $item["issueNote"]     = $note;
                }

                file_put_contents($dataFile, json_encode($equipment, JSON_PRETTY_PRINT));
                echo json_encode($item);
                exit;
            }
        }
        unset($item);

        http_response_code(404);
        echo json_encode(["error" => "Equipment item not found."]);
        break;

    case "DELETE":
        // Soft Delete: hide from active floor list while keeping record in data/equipment.json
        $admin = requireApiAdmin();
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Equipment ID is required."]);
            exit;
        }

        $found = false;
        foreach ($equipment as &$e) {
            if ((string)$e["id"] === (string)$id && empty($e["isDeleted"])) {
                $e["previousStatus"] = $e["status"] ?? "Operational";
                $e["status"]         = "Archived";
                $e["isDeleted"]      = true;
                $e["deletedAt"]      = date("Y-m-d H:i");
                $e["deletedBy"]      = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($e);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Equipment item not found."]);
            exit;
        }

        file_put_contents($dataFile, json_encode($equipment, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Equipment removed from platform and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, PUT, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
