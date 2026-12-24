<?php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once __DIR__ . '/../utilities/utilities.php';

if (!hasValidSession()) {
    $_SESSION['access_error'] = true;
    header('Location: login.php');
    exit;
}
