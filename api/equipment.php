<?php
// REST API Endpoint for Gym Equipment & Maintenance Tracker (GET, POST, PUT, DELETE)
// Admin: full CRUD + status updates; Member: view equipment + report broken machine issues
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
$validStatuses = ["Operational", "Needs Service", "Out of Order"];

switch ($method) {
    case "GET":
        echo json_encode($equipment);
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
            "id"           => uniqid("eq_"),
            "name"         => $name,
            "zone"         => $zone,
            "quantity"     => max(1, min(100, $quantity)),
            "status"       => $status,
            "lastServiced" => date("Y-m-d"),
            "issueNote"    => trim((string)($input["issueNote"] ?? ""))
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
                            $item["lastServiced"] = date("Y-m-d");
                            $item["issueNote"] = "";
                        }
                    }
                    if (isset($input["issueNote"])) {
                        $item["issueNote"] = trim((string)$input["issueNote"]);
                    }
                    if (isset($input["quantity"])) {
                        $item["quantity"] = max(1, min(100, (int)$input["quantity"]));
                    }
                } else {
                    // Member reporting an equipment issue
                    $note = trim((string)($input["issueNote"] ?? ""));
                    if (strlen($note) < 5) {
                        http_response_code(400);
                        echo json_encode(["error" => "Please describe the issue (at least 5 characters)."]);
                        exit;
                    }
                    $item["status"] = "Needs Service";
                    $item["issueNote"] = "Reported by {$currentUser['name']} (" . date("Y-m-d") . "): {$note}";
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
        requireApiAdmin();
        if ($id === null || trim((string)$id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Equipment ID is required."]);
            exit;
        }

        $initialCount = count($equipment);
        $equipment = array_values(array_filter(
            $equipment,
            fn($e) => (string)$e["id"] !== (string)$id
        ));

        if (count($equipment) === $initialCount) {
            http_response_code(404);
            echo json_encode(["error" => "Equipment item not found."]);
            exit;
        }

        file_put_contents($dataFile, json_encode($equipment, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Equipment item removed."]);
        break;

    default:
        header("Allow: GET, POST, PUT, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
