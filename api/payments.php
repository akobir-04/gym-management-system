<?php
// REST API Endpoint for Billing & Membership Payments (GET, POST, DELETE)
// Enforces: 1 payment per billing month per member, blocks Frozen accounts, reactivates Expired accounts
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
$includeDeleted = (($_GET["includeDeleted"] ?? "") === "1") && isAdmin();

switch ($method) {
    case "GET":
        $currentUser = requireApiLogin();
        $memberId = $_GET["memberId"] ?? null;

        // Members can strictly read their own billing history
        if (($currentUser["role"] ?? "") === "member") {
            $memberId = (string)($currentUser["memberId"] ?? "");
        }

        $result = $includeDeleted
            ? $payments
            : array_values(array_filter($payments, fn($p) => empty($p["isDeleted"])));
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
        $input     = json_decode(file_get_contents("php://input"), true) ?? [];
        $memberId  = trim((string)($input["memberId"] ?? ""));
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
            if ((string)$m["id"] === $memberId && empty($m["isDeleted"])) {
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

        // Rule 1: Do not charge Frozen (paused) memberships
        if (strtolower((string)($member["status"] ?? "")) === "frozen") {
            http_response_code(400);
            echo json_encode(["error" => "Cannot collect payment while {$member['name']}'s account is Frozen."]);
            exit;
        }

        $currentMonth = date("Y-m");

        // Rule 2: Prevent duplicate charges in the same billing month (among non-voided payments)
        foreach ($payments as $existing) {
            if (empty($existing["isDeleted"]) && (string)$existing["memberId"] === $memberId && ($existing["billingMonth"] ?? "") === $currentMonth) {
                http_response_code(409);
                echo json_encode(["error" => "{$member['name']} has already paid for {$currentMonth}."]);
                exit;
            }
        }

        $plan   = $member["plan"] ?? "Basic";
        $amount = PLAN_FEES[$plan] ?? 29;

        // Rule 3: Automatically reactivate Expired memberships upon payment
        $reactivated = false;
        if (strtolower((string)($member["status"] ?? "")) === "expired") {
            $members[$foundIndex]["status"] = "Active";
            file_put_contents($membersFile, json_encode($members, JSON_PRETTY_PRINT));
            $reactivated = true;
        }

        $newPayment = [
            "id"           => uniqid("pay_"),
            "memberId"     => $member["id"],
            "memberName"   => $member["name"],
            "plan"         => $plan,
            "amount"       => $amount,
            "method"       => $payMethod,
            "billingMonth" => $currentMonth,
            "paidAt"       => date("Y-m-d H:i"),
            "reactivated"  => $reactivated
        ];

        $payments[] = $newPayment;
        file_put_contents($paymentsFile, json_encode($payments, JSON_PRETTY_PRINT));

        http_response_code(201);
        echo json_encode($newPayment);
        break;

    case "DELETE":
        // Soft-Void: preserve payment receipt in data/payments.json audit history
        $admin = requireApiAdmin();
        $id = $_GET["id"] ?? null;
        if ($id === null || trim($id) === "") {
            http_response_code(400);
            echo json_encode(["error" => "Payment ID is required."]);
            exit;
        }

        $found = false;
        foreach ($payments as &$p) {
            if ((string)$p["id"] === (string)$id && empty($p["isDeleted"])) {
                $p["isDeleted"] = true;
                $p["deletedAt"] = date("Y-m-d H:i");
                $p["deletedBy"] = $admin["name"] ?? "Admin";
                $found = true;
                break;
            }
        }
        unset($p);

        if (!$found) {
            http_response_code(404);
            echo json_encode(["error" => "Payment receipt not found."]);
            exit;
        }

        file_put_contents($paymentsFile, json_encode($payments, JSON_PRETTY_PRINT));
        echo json_encode(["message" => "Payment receipt voided and archived in history."]);
        break;

    default:
        header("Allow: GET, POST, DELETE");
        http_response_code(405);
        echo json_encode(["error" => "Method not allowed."]);
}
