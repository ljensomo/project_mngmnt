<?php require_once 'includes/auth-guard.php'; ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Projects | PMS</title>
    <?php include 'includes/css-assets.html'; ?>
</head>

<body>
    <?php include 'includes/topbar.php'; ?>

    <div class="sidebar-wrapper">
        <?php include 'includes/sidebar.php'; ?>
    </div>

    <main class="main-content">
        <div class="container-fluid">
            <!-- Projects KPI Summary Bar -->
            <div class="row g-3 mb-3" id="project-kpi-bar">
                <div class="col-6 col-xl-3">
                    <button type="button" class="pms-kpi-card is-active" data-kpi-filter="" aria-pressed="true">
                        <div>
                            <div class="pms-kpi-label">Total Projects</div>
                            <div class="pms-kpi-value" id="kpi-total-projects">0</div>
                            <div class="pms-kpi-sub" id="kpi-type-split">0 Personal &middot; 0 Freelance</div>
                        </div>
                        <span class="pms-kpi-icon bg-primary-subtle text-primary border border-primary-subtle">
                            <i class="fas fa-folder-open"></i>
                        </span>
                    </button>
                </div>
                <div class="col-6 col-xl-3">
                    <button type="button" class="pms-kpi-card" data-kpi-filter="active" aria-pressed="false">
                        <div>
                            <div class="pms-kpi-label">Active / In Progress</div>
                            <div class="pms-kpi-value" id="kpi-active-projects">0</div>
                            <div class="pms-kpi-sub">Ongoing lifecycle stages</div>
                        </div>
                        <span class="pms-kpi-icon bg-info-subtle text-info border border-info-subtle">
                            <i class="fas fa-code-branch"></i>
                        </span>
                    </button>
                </div>
                <div class="col-6 col-xl-3">
                    <button type="button" class="pms-kpi-card" data-kpi-filter="completed" aria-pressed="false">
                        <div>
                            <div class="pms-kpi-label">Completed</div>
                            <div class="pms-kpi-value" id="kpi-completed-projects">0</div>
                            <div class="pms-kpi-sub">Marked as closed</div>
                        </div>
                        <span class="pms-kpi-icon bg-success-subtle text-success border border-success-subtle">
                            <i class="fas fa-check-circle"></i>
                        </span>
                    </button>
                </div>
                <div class="col-6 col-xl-3">
                    <button type="button" class="pms-kpi-card" data-kpi-filter="pinned" aria-pressed="false">
                        <div>
                            <div class="pms-kpi-label">Pinned</div>
                            <div class="pms-kpi-value" id="kpi-pinned-projects">0</div>
                            <div class="pms-kpi-sub">Priority workspaces</div>
                        </div>
                        <span class="pms-kpi-icon bg-warning-subtle text-warning border border-warning-subtle">
                            <i class="fas fa-thumbtack"></i>
                        </span>
                    </button>
                </div>
            </div>

            <div class="card">
                <div class="card-header bg-white">
                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <div class="d-flex align-items-center gap-3">
                            <span class="pms-page-title-icon">
                                <i class="fas fa-folder-open"></i>
                            </span>
                            <div>
                                <h5 class="fw-bold mb-0 text-dark">Projects</h5>
                                <p class="text-muted small mb-0">Manage workspaces, lifecycle phases, and local repositories.</p>
                            </div>
                        </div>
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <div class="input-group input-group-sm pms-filter-pill" style="width: auto;">
                                <span class="input-group-text rounded-start-pill px-3">
                                    <i class="fas fa-filter"></i>
                                </span>
                                <select id="project-type-filter" class="form-select form-select-sm rounded-end-pill pe-4 shadow-none" aria-label="Filter by project type" style="min-width: 138px;">
                                    <option value="">All Types</option>
                                    <option value="Personal">Personal</option>
                                    <option value="Freelance">Freelance</option>
                                </select>
                            </div>
                            <button type="button" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm" data-bs-toggle="modal" data-bs-target="#project-modal">
                                <i class="fas fa-plus me-1"></i> New Project
                            </button>
                        </div>
                    </div>
                </div>

                <div class="card-body">
                    <div class="table-responsive">
                        <table id="project-table" class="table table-hover align-middle mb-0">
                            <thead class="text-muted small text-uppercase">
                                <tr>
                                    <th class="border-0">ID</th>
                                    <th class="border-0 text-center" style="width: 68px;">Order</th>
                                    <th class="border-0">Project</th>
                                    <th class="border-0">Status</th>
                                    <th class="border-0">Date Added</th>
                                    <th class="border-0 text-nowrap">Created By</th>
                                    <th class="border-0 text-center">Actions</th>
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
        include 'modals/project-modals.html';
        include 'modals/folder-picker-modal.html';
        include 'includes/js-assets.html'; 
    ?>

    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/project.js?v=<?= filemtime('assets/js/project.js') ?>"></script>
</body>
</html>