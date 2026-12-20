<?php
// REST API Endpoint for Billing & Membership Payments (GET, POST, DELETE)
header("Content-Type: application/json; charset=UTF-8");
require_once __DIR__ . "/../includes/auth.php";

$paymentsFile = __DIR__ . "/../data/payments.json";
$membersFile  = __DIR__ . "/../data/members.json";

const PLAN_FEES = [
    "Basic" => 29,
    "Pro"   => 49,
    "VIP"   => 79
];

function readPaymentsJson(string $path): array {
    if (!is_file($path)) {
        file_put_contents($path, json_encode([], JSON_PRETTY_PRINT));
        return [];
    }
    $decoded = json_decode(file_get_contents($path), true);
    return is_array($decoded) ? $decoded : [];
}

$payments = readPaymentsJson($paymentsFile);
$method   = $_SERVER["REQUEST_METHOD"];

switch ($method) {
    case "GET":
        $currentUser = requireApiLogin();
        $memberId = $_GET["memberId"] ?? null;

        // Members can strictly read their own billing history
        if (($currentUser["role"] ?? "") === "member") {
            $memberId = (string)($currentUser["memberId"] ?? "");
        }

        $result = $payments;
        if ($memberId !== null) {
            $result = array_values(array_filter(
                $result,
                fn($p) => (string)$p["memberId"] === (string)$memberId
            ));
        }

        echo json_encode(array_values(array_reverse($result)));
        break;

    case "POST":
        requireApiAdmin();
        $input    = json_decode(file_get_contents("php://input"), true) ?? [];
        $memberId = trim((string)($input["memberId"] ?? ""));
        $payMethod = trim((string)($input["method"] ?? "Card"));
        if (!in_array($payMethod, ["Card", "Cash", "Bank Transfer"], true)) {
            $payMethod = "Card";
        }

        if ($memberId === "") {
            http_response_code(400);
            echo json_encode(["error" => "Member ID is required to record payment."]);
            exit;
        }

        $members = readPaymentsJson($membersFile);
        $foundIndex = null;
        foreach ($members as $idx => $m) {
            if ((string)$m["id"] === $memberId) {
                $foundIndex = $idx;
                break;
            }
        }
        if ($foundIndex === null) {
            http_response_code(404);
            echo json_encode(["error" => "Member not found."]);
            exit;
        }

        $member = $members[$foundIndex];
        $plan   = $member["plan"] ?? "Basic";
        $amount = PLAN_FEES[$plan] ?? 29;

        // Automatically reactivate Expired memberships upon payment
        if (($member["status"] ?? "") === "Expired") {
            $members[$foundIndex]["status"] = "Active";
            file_put_contents($membersFile, json_encode($members, JSON_PRETTY_PRINT));
        }

        $newPayment = [
            "id"           => uniqid("pay_"),
            "memberId"     => $member["id"],
            "memberName"   => $member["name"],
            "plan"         => $plan,
            "amount"       => $amount,
            "method"       => $payMethod,
            "billingMonth" => date("Y-m"),
            "paidAt"       => date("Y-m-d H:i")
        ];

        $payments[] = $newPayment;
        file_put_contents($paymentsFile, json_encode($payments, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newPayment);
        break;

    case "DELETE":
        requireApiAdmin();
        $id = $_GET["id"] ?? null;
        if ($id === null || trim($id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Payment ID is required."]);
            exit;
        }

        $initialCount = count($payments);
        $payments = array_values(array_filter(
            $payments,
            fn($p) => (string)$p["id"] !== (string)$id
        ));

        if (count($payments) === $initialCount) {
            http_response_code(404);
            echo json_encode(["error" => "Payment receipt not found."]);
            exit;
        }

        file_put_contents($paymentsFile, json_encode($payments, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Payment receipt removed."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
