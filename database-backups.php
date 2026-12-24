<?php require_once 'includes/auth-guard.php'; ?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Database Backups | PMS</title>

    <?php include 'includes/css-assets.html'; ?>
</head>

<body>
    <?php include 'includes/topbar.php'; ?>
    <div class="sidebar-wrapper">
        <?php include 'includes/sidebar.php'; ?>
    </div>

    <main class="main-content">
        <div class="container-fluid">
            <div class="card">
                <div class="card-header bg-white">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <div class="d-flex align-items-center gap-3">
                            <span class="pms-page-title-icon">
                                <i class="fas fa-database"></i>
                            </span>
                            <div>
                                <h5 class="fw-bold mb-0 text-dark">Database Backups</h5>
                                <p class="text-muted small mb-0">Generate and download SQL snapshots of your system data.</p>
                            </div>
                        </div>
                        <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm" id="btn-generate-backup">
                            <i class="fas fa-plus me-1"></i> New Backup
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    <!-- Storage Directory Config Bar -->
                    <div class="pms-git-toolbar mb-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div class="d-flex flex-wrap align-items-center gap-2 min-w-0">
                            <span class="small fw-bold text-muted text-uppercase" style="font-size: 0.72rem; letter-spacing: 0.05em;">
                                <i class="fas fa-folder-tree me-1 text-primary"></i>Storage Folder:
                            </span>
                            <code id="backup-dir-display" class="bg-white border rounded-2 px-2 py-1 text-dark small text-truncate" style="max-width: 460px;">Loading...</code>
                            <span id="backup-dir-badge"></span>
                        </div>
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3" id="btn-configure-backup-dir">
                            <i class="fas fa-cog me-1 text-primary"></i>Configure Location
                        </button>
                    </div>

                    <div class="table-responsive">
                        <table id="db-backup-table" class="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>File Name</th>
                                    <th>File Size</th>
                                    <th class="text-center">Date Created</th>
                                    <th class="text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php
        include 'modals/folder-picker-modal.html';
        include 'includes/js-assets.html';
    ?>

    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/database-backup.js?v=<?= filemtime('assets/js/database-backup.js') ?>"></script>
</body>

</html>
