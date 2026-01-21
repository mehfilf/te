<?php
session_start(); // <--- BU SATIR EKLENDİ
require '../config.php';

header('Content-Type: application/json');

// Oturum ve Yetki Kontrolü
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Oturum süresi doldu. Lütfen tekrar giriş yapın.']);
    exit;
}

// CSRF Kontrolü (Header üzerinden gelen token)
$headers = getallheaders();
$clientToken = $headers['X-CSRF-Token'] ?? '';

if (!$clientToken || $clientToken !== $_SESSION['csrf_token']) {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Güvenlik doğrulaması başarısız (CSRF). Sayfayı yenileyin.']);
    exit;
}

$input = json_decode(file_get_contents("php://input"), true);

if (!$input) {
    echo json_encode(['success' => false, 'message' => 'Geçersiz veri formatı']);
    exit;
}

$type = $_GET['type'] ?? 'proposal';

try {
    if ($type === 'proposal') {
        // SQL Injection'a karşı prepare kullanımı zaten mevcuttu, korundu.
        $stmt = $pdo->prepare("
            INSERT INTO proposals (id, user_id, client_name, title, data) 
            VALUES (?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            client_name = VALUES(client_name), 
            title = VALUES(title), 
            data = VALUES(data),
            updated_at = CURRENT_TIMESTAMP
        ");
        
        $stmt->execute([
            $input['id'],
            $_SESSION['user_id'],
            $input['client'] ?? '',
            $input['title'] ?? '',
            json_encode($input, JSON_UNESCAPED_UNICODE)
        ]);

    } elseif ($type === 'client') {
        $stmt = $pdo->prepare("
            INSERT INTO clients (id, user_id, name, data) 
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
            name = VALUES(name), 
            data = VALUES(data),
            updated_at = CURRENT_TIMESTAMP
        ");
        
        $stmt->execute([
            $input['id'],
            $_SESSION['user_id'],
            $input['name'],
            json_encode($input, JSON_UNESCAPED_UNICODE)
        ]);
    }
    
    echo json_encode(['success' => true]);

} catch (PDOException $e) {
    error_log("Save Error: " . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Veritabanı kayıt hatası.']);
}