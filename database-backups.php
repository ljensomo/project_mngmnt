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
                    <div class="table-responsive">
                        <table id="db-backup-table" class="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>File Name</th>
                                    <th>File Size</th>
                                    <th>Date Created</th>
                                    <th>Actions</th>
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
        
        include 'includes/js-assets.html'; 
    ?>

    <!-- custom scripts -->
    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/database-backup.js?v=<?= filemtime('assets/js/database-backup.js') ?>"></script>
    
</body>

</html>