<?php require_once 'includes/auth-guard.php'; ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Phase Requirements | PMS</title>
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
                                <i class="fas fa-sliders"></i>
                            </span>
                            <div>
                                <h5 class="fw-bold mb-0 text-dark">Phase Requirements</h5>
                                <p class="text-muted small mb-0">Configure global workflow requirements across project lifecycle stages.</p>
                            </div>
                        </div>
                        <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm">
                            <i class="fas fa-save me-1"></i> Save Configuration
                        </button>
                    </div>
                </div>

                <div class="card-body">
                    <ul class="nav pms-settings-tabs mb-3" id="phaseTabs" role="tablist">
                        <li class="nav-item" role="presentation">
                            <button type="button" class="nav-link active" data-bs-toggle="tab" data-bs-target="#tab-planning" role="tab">Planning</button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button type="button" class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-design" role="tab">Design</button>
                        </li>
                        <li class="nav-item" role="presentation">
                            <button type="button" class="nav-link" data-bs-toggle="tab" data-bs-target="#tab-dev" role="tab">Development</button>
                        </li>
                    </ul>

                    <div class="table-responsive">
                        <table class="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Task Type</th>
                                    <th class="text-center">Enabled</th>
                                    <th class="text-center">Mandatory</th>
                                    <th class="text-end">Ordering</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td class="fw-semibold text-dark">Meeting</td>
                                    <td class="text-center"><input type="checkbox" class="form-check-input" aria-label="Enable Meeting requirement" checked></td>
                                    <td class="text-center"><input type="checkbox" class="form-check-input" aria-label="Mandatory Meeting requirement" checked></td>
                                    <td class="text-end"><i class="fas fa-grip-vertical text-muted"></i></td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php 
        include 'modals/project-modals.html';
        include 'includes/js-assets.html'; 
    ?>

    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/project.js"></script>
</body>
</html>