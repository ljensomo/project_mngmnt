<?php
if (session_status() === PHP_SESSION_NONE && !headers_sent()) {
    session_start();
}

require_once 'utilities/utilities.php';

if (!hasValidSession()) {
    $_SESSION['access_error'] = true;
    if (!headers_sent()) {
        header('Location: login.php');
        exit;
    }
    echo '<script>window.location.href = "login.php";</script>';
    exit;
}

$currentUser = is_array($_SESSION['user'] ?? null) ? $_SESSION['user'] : [];
$displayName = trim((string)($currentUser['first_name'] ?? '') . ' ' . (string)($currentUser['last_name'] ?? ''));
if ($displayName === '') {
    $displayName = (string)($currentUser['username'] ?? 'User');
}
?>
<nav class="navbar navbar-expand-lg fixed-top shadow-sm">
  <div class="container-fluid">
    <div class="d-flex align-items-center gap-3">
      <button type="button" class="btn btn-sidebar-toggle" id="sidebar-toggle-btn" aria-label="Toggle sidebar">
        <i class="fas fa-bars"></i>
      </button>
      <a class="navbar-brand mb-0" href="projects.php">Project Management System</a>
    </div>

    <div class="d-flex align-items-center">
      <div class="user-profile-pill">
        <i class="fas fa-user-circle text-primary"></i>
        <span class="d-none d-sm-inline text-muted">Signed in as</span>
        <strong class="text-dark">
          <?php echo htmlspecialchars($displayName); ?>
        </strong>
      </div>
    </div>
  </div>
</nav>
