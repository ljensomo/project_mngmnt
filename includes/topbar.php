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
$username = trim((string)($currentUser['username'] ?? ''));
if ($displayName === '') {
    $displayName = $username !== '' ? $username : 'User';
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
      <div class="dropdown">
        <button type="button"
                class="user-profile-pill"
                id="topbar-profile-menu"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                aria-label="Account menu">
          <i class="fas fa-user-circle text-primary"></i>
          <span class="d-none d-sm-inline text-muted">Signed in as</span>
          <strong class="text-dark"><?php echo htmlspecialchars($displayName); ?></strong>
          <i class="fas fa-chevron-down text-muted ms-1" style="font-size: 0.65rem;"></i>
        </button>
        <ul class="dropdown-menu dropdown-menu-end pms-row-dropdown mt-1" aria-labelledby="topbar-profile-menu">
          <li class="px-2 py-1">
            <div class="fw-semibold text-dark small"><?php echo htmlspecialchars($displayName); ?></div>
            <?php if ($username !== ''): ?>
              <div class="text-muted" style="font-size: 0.74rem;">@<?php echo htmlspecialchars($username); ?></div>
            <?php endif; ?>
          </li>
          <li><hr class="dropdown-divider my-1"></li>
          <li>
            <a class="dropdown-item text-danger" href="utilities/logout.php" id="topbar-logout-link">
              <i class="fas fa-sign-out-alt me-2" style="width: 14px; text-align: center;"></i>Logout
            </a>
          </li>
        </ul>
      </div>
    </div>
  </div>
</nav>
