<?php
// Veritabanı Ayarları
define('DB_HOST', 'localhost');
define('DB_NAME', 'mehameco_teklifler');
define('DB_USER', 'mehameco_kullanici_teklifler');
define('DB_PASS', 'QPCJhq=@Xv^kt46$');

try {
    $pdo = new PDO(
        "mysql:host=".DB_HOST.";dbname=".DB_NAME.";charset=utf8mb4",
        DB_USER,
        DB_PASS,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, // Hataları yakala
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC, // Varsayılan olarak dizi döndür
            PDO::ATTR_EMULATE_PREPARES => false, // SQL Injection korumasını güçlendir
        ]
    );
} catch (PDOException $e) {
    // Gerçek hatayı kullanıcıya gösterme, logla (güvenlik için)
    error_log($e->getMessage());
    die('Veritabanı bağlantı hatası. Lütfen yönetici ile iletişime geçin.');
}