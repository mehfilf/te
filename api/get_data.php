<?php
session_start(); // <--- BU SATIR EKLENDİ
require '../config.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['proposals' => [], 'clients' => [], 'error' => 'Unauthorized']);
    exit;
}

try {
    // Teklifleri Çek
    $stmt = $pdo->prepare("SELECT data FROM proposals WHERE user_id = ? ORDER BY updated_at DESC");
    $stmt->execute([$_SESSION['user_id']]);
    $proposals = [];
    while ($row = $stmt->fetch()) {
        $item = json_decode($row['data'], true);
        if ($item) $proposals[] = $item;
    }

    // Müşterileri Çek
    $stmt = $pdo->prepare("SELECT data FROM clients WHERE user_id = ? ORDER BY updated_at DESC");
    $stmt->execute([$_SESSION['user_id']]);
    $clients = [];
    while ($row = $stmt->fetch()) {
        $item = json_decode($row['data'], true);
        if ($item) $clients[] = $item;
    }

    echo json_encode(['proposals' => $proposals, 'clients' => $clients]);

} catch (PDOException $e) {
    error_log("Get Data Error: " . $e->getMessage());
    echo json_encode(['proposals' => [], 'clients' => []]);
}