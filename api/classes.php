<?php
header("Content-Type: application/json; charset=UTF-8");

$dataFile = __DIR__ . "/../data/classes.json";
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

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    header("Allow: GET");
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed."]);
    exit;
}

$id = $_GET["id"] ?? null;
if ($id !== null) {
    foreach ($classes as $gymClass) {
        if (isset($gymClass["id"]) && (string)$gymClass["id"] === (string)$id) {
            echo json_encode($gymClass);
            exit;
        }
    }

    http_response_code(404);
    echo json_encode(["error" => "Class not found."]);
    exit;
}

echo json_encode($classes);