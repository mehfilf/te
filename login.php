<?php
// Hata raporlamayı aç
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Session klasörünün yazılabilir olup olmadığını kontrol et
if (!is_writable(session_save_path())) {
    echo 'HATA: Session klasörü yazılabilir değil! (' . session_save_path() . ')';
    exit;
}
session_start();
require "config.php";

// CSRF Token Oluştur
if (empty($_SESSION['csrf_token'])) {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

$error = "";

// Form gönderildi mi?
if ($_SERVER["REQUEST_METHOD"] === "POST") {
    
    // 1. Debugging: Formun ulaştığını teyit edelim (Sorun çözülünce bu satırı silebilirsiniz)
    // error_log("Form POST isteği alındı."); 

    // 2. CSRF Kontrolü
    if (!hash_equals($_SESSION['csrf_token'], $_POST['csrf_token'] ?? '')) {
        $error = "Güvenlik oturumu zaman aşımına uğradı. Lütfen sayfayı yenileyip tekrar deneyin.";
    } 
    else {
        $username = trim($_POST["username"] ?? '');
        $password = $_POST["password"] ?? '';

        if (empty($username) || empty($password)) {
            $error = "Lütfen kullanıcı adı ve şifre alanlarını doldurun.";
        } else {
            // Kullanıcıyı veritabanından çek
            $stmt = $pdo->prepare("SELECT id, password FROM users WHERE username = ?");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            // Şifre doğrulama
if ($user && password_verify($password, $user["password"])) {
    // Giriş Başarılı
    session_regenerate_id(true);
    $_SESSION["user_id"] = $user["id"];
    
    // YÖNLENDİRME (Düzeltildi)
    // Ekrana yazı basmak yerine direkt panele atıyoruz
    header("Location: index.php");
    exit;
} else {
    $error = "Girdiğiniz bilgiler hatalı.";
}
        }
    }
}
?>
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <title>OM Film | Giriş</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Montserrat:wght@600;700&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="style.css">
    <style>
        body.login-page {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: radial-gradient(circle at center, #1a1a1c 0%, #000000 100%);
            padding: 20px;
            margin: 0;
            font-family: 'Inter', sans-serif;
        }
        .login-container {
            width: 100%;
            max-width: 400px;
            background: rgba(31, 31, 34, 0.6);
            backdrop-filter: blur(20px);
            -webkit-backdrop-filter: blur(20px);
            border: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 24px;
            padding: 40px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            text-align: center;
        }
        .login-brand { margin-bottom: 32px; }
        .login-brand img { height: 48px; margin: 0 auto; filter: drop-shadow(0 0 20px rgba(255, 255, 255, 0.1)); display: block; }
        .form-group { margin-bottom: 20px; text-align: left; }
        .form-control {
            width: 100%;
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #fff;
            padding: 14px 16px;
            border-radius: 12px;
            font-size: 15px;
            box-sizing: border-box;
            transition: all 0.3s ease;
        }
        .form-control:focus {
            border-color: #e50914;
            box-shadow: 0 0 0 4px rgba(229, 9, 20, 0.1);
            background: rgba(0, 0, 0, 0.5);
            outline: none;
        }
        .btn-login {
            width: 100%;
            padding: 16px;
            background: #e50914;
            color: white;
            border: none;
            border-radius: 12px;
            font-weight: 600;
            font-size: 15px;
            cursor: pointer;
            transition: all 0.3s ease;
            margin-top: 10px;
        }
        .btn-login:hover {
            background: #b20710;
            transform: translateY(-2px);
            box-shadow: 0 10px 20px -10px rgba(229, 9, 20, 0.4);
        }
        .error-msg {
            background: rgba(239, 68, 68, 0.15);
            color: #ff8080;
            padding: 14px;
            border-radius: 12px;
            font-size: 14px;
            margin-bottom: 24px;
            border: 1px solid rgba(239, 68, 68, 0.3);
            font-weight: 500;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        .copyright { margin-top: 30px; color: rgba(255, 255, 255, 0.3); font-size: 12px; }
    </style>
</head>
<body class="login-page">

<div class="login-container">
    <div class="login-brand">
        <img src="https://www.mehame.com/wp-content/uploads/2026/01/om-film-white.svg" alt="OM Film">
    </div>

    <?php if (!empty($error)): ?>
        <div class="error-msg">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <?= htmlspecialchars($error) ?>
        </div>
    <?php endif; ?>

    <form method="post" action="">
        <input type="hidden" name="csrf_token" value="<?= $_SESSION['csrf_token'] ?>">
        
        <div class="form-group">
            <input type="text" name="username" class="form-control" placeholder="Kullanıcı Adı" required autocomplete="off">
        </div>
        
        <div class="form-group">
            <input type="password" name="password" class="form-control" placeholder="Şifre" required>
        </div>

        <button type="submit" class="btn-login">Giriş Yap</button>
    </form>

    <div class="copyright">
        &copy; <?= date('Y') ?> OM Film Prodüksiyon Sistemi v3.0
    </div>
</div>

</body>
</html>