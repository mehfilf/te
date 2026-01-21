<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Oturum kapalı']);
    exit;
}

require '../config.php';

$input = json_decode(file_get_contents("php://input"), true);

if (!$input || !isset($input['id']) || !isset($input['type'])) {
    echo json_encode(['success' => false, 'message' => 'Eksik veri']);
    exit;
}

try {
    if ($input['type'] === 'proposal') {
        $stmt = $pdo->prepare("DELETE FROM proposals WHERE id = ? AND user_id = ?");
        $stmt->execute([$input['id'], $_SESSION['user_id']]);
    } elseif ($input['type'] === 'client') {
        $stmt = $pdo->prepare("DELETE FROM clients WHERE id = ? AND user_id = ?");
        $stmt->execute([$input['id'], $_SESSION['user_id']]);
    } else {
        throw new Exception('Geçersiz tip');
    }

    echo json_encode(['success' => true]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'message' => 'Veritabanı hatası']);
}
?>