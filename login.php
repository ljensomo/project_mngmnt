<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Login | DevPanel PMS</title>

    <?php include 'includes/css-assets.html'; ?>
</head>

<body class="pms-login-body">
    <div class="container d-flex align-items-center justify-content-center min-vh-100 py-4">
        <div class="col-11 col-sm-9 col-md-6 col-lg-4">

            <?php if (isset($_SESSION['access_error'])): ?>
                <div class="alert alert-danger alert-dismissible fade show shadow-sm border-0 rounded-3 small mb-3" role="alert">
                    <i class="fas fa-exclamation-circle me-2"></i> Access denied. Please sign in to continue.
                    <button type="button" class="btn-close shadow-none" data-bs-dismiss="alert" aria-label="Close"></button>
                    <?php unset($_SESSION['access_error']); ?>
                </div>
            <?php endif; ?>

            <div class="card pms-login-card overflow-hidden">
                <div class="card-body p-4 p-sm-5">
                    <div class="text-center mb-4">
                        <div class="pms-login-brand-badge mb-3">
                            <img src="assets/img/logo-lj.svg?v=<?= filemtime(__DIR__ . '/assets/img/logo-lj.svg') ?>" alt="DevPanel Logo" width="52" height="52">
                        </div>
                        <h4 class="fw-bold text-dark mb-1">DevPanel PMS</h4>
                        <p class="text-muted small mb-0">Sign in to manage projects, tasks, and releases</p>
                    </div>

                    <form action="" method="POST" id="login-form">
                        <div class="mb-3">
                            <label for="username" class="form-label text-muted small fw-bold text-uppercase">Username</label>
                            <div class="input-group">
                                <span class="input-group-text bg-light border-end-0 text-muted">
                                    <i class="fas fa-user"></i>
                                </span>
                                <input type="text"
                                       class="form-control bg-light border-start-0 py-2 shadow-none"
                                       id="username"
                                       name="username"
                                       placeholder="Enter your username"
                                       autocomplete="username"
                                       required>
                            </div>
                        </div>

                        <div class="mb-4">
                            <label for="password" class="form-label text-muted small fw-bold text-uppercase">Password</label>
                            <div class="input-group">
                                <span class="input-group-text bg-light border-end-0 text-muted">
                                    <i class="fas fa-lock"></i>
                                </span>
                                <input type="password"
                                       class="form-control bg-light border-start-0 py-2 shadow-none"
                                       id="password"
                                       name="password"
                                       placeholder="Enter your password"
                                       autocomplete="current-password"
                                       required>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary w-100 py-2 rounded-pill fw-semibold shadow-sm">
                            <i class="fas fa-right-to-bracket me-2"></i>Sign In
                        </button>
                    </form>
                </div>

                <div class="card-footer bg-light bg-opacity-75 text-center py-3 border-top">
                    <small class="text-muted">Project Management System &middot; <strong class="text-dark">LJ Ensomo</strong></small>
                </div>
            </div>
        </div>
    </div>

    <?php include 'includes/js-assets.html'; ?>
    <script src="assets/js/login.js?v=<?= filemtime('assets/js/login.js') ?>"></script>
</body>

</html>
