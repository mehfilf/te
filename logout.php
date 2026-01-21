<?php
session_start();
session_destroy();
setcookie(session_name(), '', time() - 3600, '/'); // Çerezi de sil
header("Location: login.php");
exit;
?>