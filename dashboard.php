<?php
require_once 'includes/auth-guard.php';
$dashUser = is_array($_SESSION['user'] ?? null) ? $_SESSION['user'] : [];
$dashFirstName = trim((string) ($dashUser['first_name'] ?? ''));
if ($dashFirstName === '') {
    $dashFirstName = (string) ($dashUser['username'] ?? 'there');
}
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard | PMS</title>
    <?php include 'includes/css-assets.html'; ?>
</head>

<body>
    <?php include 'includes/topbar.php'; ?>

    <div class="sidebar-wrapper">
        <?php include 'includes/sidebar.php'; ?>
    </div>

    <main class="main-content">
        <div class="container-fluid">
            <!-- Welcome & Quick Actions Header -->
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div class="d-flex align-items-center gap-3">
                    <span class="pms-page-title-icon">
                        <i class="fas fa-tachometer-alt"></i>
                    </span>
                    <div>
                        <h5 class="fw-bold mb-0 text-dark">Welcome back, <?= htmlspecialchars($dashFirstName) ?></h5>
                        <p class="text-muted small mb-0">System overview, project progress, and recent workspace activities.</p>
                    </div>
                </div>
                <div class="d-flex flex-wrap align-items-center gap-2">
                    <button type="button" class="btn btn-sm btn-light border rounded-pill px-3" id="btn-refresh-dashboard">
                        <i class="fas fa-sync-alt me-1 text-primary"></i> Refresh
                    </button>
                    <a href="projects.php" class="btn btn-sm btn-primary rounded-pill px-3 fw-semibold shadow-sm">
                        <i class="fas fa-folder-open me-1"></i> Open Projects
                    </a>
                </div>
            </div>

            <!-- System KPI Row -->
            <div class="row g-3 mb-3">
                <div class="col-6 col-xl-3">
                    <a href="projects.php" class="pms-kpi-card text-decoration-none">
                        <div>
                            <div class="pms-kpi-label">Projects</div>
                            <div class="pms-kpi-value" id="dash-projects-total">0</div>
                            <div class="pms-kpi-sub" id="dash-projects-sub">Loading...</div>
                        </div>
                        <span class="pms-kpi-icon bg-primary-subtle text-primary border border-primary-subtle">
                            <i class="fas fa-folder-open"></i>
                        </span>
                    </a>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="pms-kpi-card pms-kpi-card-static">
                        <div>
                            <div class="pms-kpi-label">Open Tasks</div>
                            <div class="pms-kpi-value" id="dash-tasks-open">0</div>
                            <div class="pms-kpi-sub" id="dash-tasks-sub">Loading...</div>
                        </div>
                        <span class="pms-kpi-icon bg-warning-subtle text-warning-emphasis border border-warning-subtle">
                            <i class="fas fa-tasks"></i>
                        </span>
                    </div>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="pms-kpi-card pms-kpi-card-static">
                        <div>
                            <div class="pms-kpi-label">Modules &amp; Features</div>
                            <div class="pms-kpi-value" id="dash-mf-total">0</div>
                            <div class="pms-kpi-sub" id="dash-mf-sub">Loading...</div>
                        </div>
                        <span class="pms-kpi-icon bg-info-subtle text-info border border-info-subtle">
                            <i class="fas fa-cubes"></i>
                        </span>
                    </div>
                </div>

                <div class="col-6 col-xl-3">
                    <div class="pms-kpi-card pms-kpi-card-static">
                        <div>
                            <div class="pms-kpi-label">Releases &amp; Team</div>
                            <div class="pms-kpi-value" id="dash-versions-total">0</div>
                            <div class="pms-kpi-sub" id="dash-team-sub">Loading...</div>
                        </div>
                        <span class="pms-kpi-icon bg-success-subtle text-success border border-success-subtle">
                            <i class="fas fa-code-branch"></i>
                        </span>
                    </div>
                </div>
            </div>

            <!-- Main Two-Column Workspace -->
            <div class="row g-3">
                <!-- Left: Recent Activities -->
                <div class="col-lg-7">
                    <div class="card h-100">
                        <div class="card-header bg-white">
                            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <div class="d-flex align-items-center gap-2">
                                    <h6 class="fw-bold mb-0 text-dark">
                                        <i class="fas fa-clock-rotate-left me-2 text-primary"></i>Recent Activities
                                    </h6>
                                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle" id="dash-activity-count">0</span>
                                </div>
                                <span class="text-muted small">Latest events across all projects</span>
                            </div>

                            <div class="d-flex flex-wrap gap-1" id="dash-activity-filters">
                                <button type="button" class="btn btn-xs btn-primary rounded-pill px-3 py-1 dash-filter-btn active" data-filter="all" style="font-size: 0.76rem;">All</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="tasks" style="font-size: 0.76rem;">Tasks</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="projects" style="font-size: 0.76rem;">Projects</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="modules" style="font-size: 0.76rem;">Modules &amp; Features</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="versions" style="font-size: 0.76rem;">Versions</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="notes" style="font-size: 0.76rem;">Notes</button>
                                <button type="button" class="btn btn-xs btn-light border rounded-pill px-3 py-1 dash-filter-btn" data-filter="backups" style="font-size: 0.76rem;">Backups</button>
                            </div>
                        </div>

                        <div class="card-body p-0">
                            <div id="dash-activity-list" class="pms-activity-list">
                                <div class="text-center text-muted py-5 small">
                                    <i class="fas fa-spinner fa-spin me-1 text-primary"></i> Loading recent activities...
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right: Spotlight Projects, Phase Breakdown & Open Tasks -->
                <div class="col-lg-5 d-flex flex-column gap-3">
                    <div class="card">
                        <div class="card-header bg-white d-flex justify-content-between align-items-center">
                            <h6 class="fw-bold mb-0 text-dark">
                                <i class="fas fa-thumbtack me-2 text-warning"></i>Priority Projects
                            </h6>
                            <a href="projects.php" class="small text-decoration-none fw-semibold">View all</a>
                        </div>
                        <div class="card-body">
                            <div id="dash-spotlight-projects" class="d-flex flex-column gap-2">
                                <div class="text-muted small text-center py-3">Loading projects...</div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header bg-white">
                            <h6 class="fw-bold mb-0 text-dark">
                                <i class="fas fa-route me-2 text-primary"></i>Projects by SDLC Phase
                            </h6>
                        </div>
                        <div class="card-body">
                            <div id="dash-phase-breakdown" class="d-flex flex-column gap-2">
                                <div class="text-muted small text-center py-3">Loading phases...</div>
                            </div>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header bg-white">
                            <h6 class="fw-bold mb-0 text-dark">
                                <i class="fas fa-list-check me-2 text-primary"></i>Recent Open Tasks
                            </h6>
                        </div>
                        <div class="card-body">
                            <div id="dash-open-tasks-list" class="d-flex flex-column gap-2">
                                <div class="text-muted small text-center py-3">Loading open tasks...</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php include 'includes/js-assets.html'; ?>
    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/dashboard.js?v=<?= filemtime('assets/js/dashboard.js') ?>"></script>
</body>

</html>
