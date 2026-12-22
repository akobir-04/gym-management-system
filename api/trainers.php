<?php
// REST API Endpoint for Gym Trainers & Coaches (Soft-Delete History Preservation)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$dataFile = __DIR__ . "/../data/trainers.json";
if (!is_file($dataFile)) {
    file_put_contents($dataFile, json_encode([], JSON_PRETTY_PRINT));
}

$trainers = json_decode(file_get_contents($dataFile), true);
if (!is_array($trainers)) {
    $trainers = [];
}

$method = $_SERVER["REQUEST_METHOD"];
$id     = $_GET["id"] ?? null;
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();

switch ($method) {
    case "GET":
        $visible = $includeDeleted
            ? $trainers
            : array_values(array_filter($trainers, fn($t) => empty($t["isDeleted"])));

        if ($id !== null) {
            foreach ($visible as $trainer) {
                if ((string)$trainer["id"] === (string)$id) {
                    echo json_encode($trainer);
                    exit;
                }
            }
            http_response_code(404);
            echo json_encode(["error" => "Trainer not found."]);
            exit;
        }
        echo json_encode($visible);
        break;

    case "POST":
        requireApiAdmin();
        $input = json_decode(file_get_contents("php://input"), true);
        $name          = trim((string)($input["name"] ?? ""));
        $specialty     = trim((string)($input["specialty"] ?? ""));
        $email         = trim((string)($input["email"] ?? ""));
        $certification = trim((string)($input["certification"] ?? "Certified Coach"));
        $availability  = trim((string)($input["availability"] ?? "Flexible"));
        $bio           = trim((string)($input["bio"] ?? ""));
        $experience    = isset($input["experienceYears"]) ? (int)$input["experienceYears"] : 0;

        if (strlen($name) < 3 || $specialty === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            http_response_code(400);
            echo json_encode(["error" => "Valid name, specialty, and email are required."]);
            exit;
        }

        if ($experience < 0 || $experience > 50) {
            http_response_code(400);
            echo json_encode(["error" => "Experience must be between 0 and 50 years."]);
            exit;
        }

        foreach ($trainers as $existing) {
            if (empty($existing["isDeleted"]) && strtolower($existing["email"]) === strtolower($email)) {
                http_response_code(409);
                echo json_encode(["error" => "An active trainer with this email already exists."]);
                exit;
            }
        }

        $newTrainer = [
            "id"              => uniqid("tr_"),
            "name"            => $name,
            "specialty"       => $specialty,
            "experienceYears" => $experience,
            "certification"   => $certification !== "" ? $certification : "Certified Coach",
            "email"           => $email,
            "availability"    => $availability !== "" ? $availability : "Flexible",
            "bio"             => $bio !== "" ? $bio : "Dedicated IronPulse fitness coach.",
            "isDeleted"       => false
        ];

        $trainers[] = $newTrainer;
        file_put_contents($dataFile, json_encode($trainers, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newTrainer);
        break;

    case "DELETE":
        // Soft Delete: hide from active platform while preserving trainer record in data/trainers.json
        $admin = requireApiAdmin();
        if ($id === null || trim($id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Trainer ID is required."]);
            exit;
        }

        $found = false;
        foreach ($trainers as &$t) {
            if ((string)$t["id"] === (string)$id && empty($t["isDeleted"])) {
                $t["isDeleted"] = true;
                $t["deletedAt"] = date("Y-m-d H:i");
                $t["deletedBy"] = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($t);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Trainer not found."]);
            exit;
        }

        file_put_contents($dataFile, json_encode($trainers, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Trainer removed from platform and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
