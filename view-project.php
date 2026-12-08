<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>View Project | PMS</title>
    <?php include 'includes/css-assets.html'; ?>
    <style>
        .hover-primary:hover { color: var(--bs-primary) !important; }
        .breadcrumb-item.active { color: var(--bs-primary) !important; }
        #projectTabs .nav-link {
            color: #64748b;
            transition: all 0.2s ease;
            font-size: 0.85rem;
            font-weight: 600;
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
        }
        #projectTabs .nav-link.active {
            background-color: #ffffff !important;
            color: var(--bs-primary) !important;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
        }
        #projectTabs .nav-link:hover:not(.active) {
            color: var(--bs-primary);
            background-color: rgba(13, 110, 253, 0.06);
        }
        .project-meta-box {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 0.75rem 1rem;
            height: 100%;
        }
        .project-meta-label {
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #64748b;
            margin-bottom: 0.25rem;
        }
        .phase-stepper {
            display: grid;
            grid-template-columns: repeat(7, minmax(110px, 1fr));
            gap: 0.65rem;
            overflow-x: auto;
            padding-bottom: 0.25rem;
        }
        .phase-step {
            position: relative;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 0.65rem 0.75rem;
            transition: border-color 0.15s ease, background-color 0.15s ease;
        }
        .phase-step.is-done {
            background-color: #f0fdf4;
            border-color: #bbf7d0;
        }
        .phase-step.is-current {
            background-color: #eff6ff;
            border-color: #93c5fd;
            box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08);
        }
        .stakeholder-chip {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 999px;
            padding: 0.3rem 0.55rem 0.3rem 0.35rem;
            font-size: 0.82rem;
        }
        .stakeholder-avatar {
            width: 26px;
            height: 26px;
            border-radius: 50%;
            background-color: #dbeafe;
            color: #1d4ed8;
            font-size: 0.7rem;
            font-weight: 700;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
        }
        .btn-remove-stakeholder {
            border: 0;
            background: transparent;
            color: #94a3b8;
            padding: 0 0.2rem;
            line-height: 1;
            font-size: 0.8rem;
        }
        .btn-remove-stakeholder:hover {
            color: #dc2626;
        }
        .note-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 0.9rem 1rem;
        }
    </style>
</head>
<body>
    <?php include 'includes/topbar.php'; ?>

    <div class="sidebar-wrapper">
        <?php include 'includes/sidebar.php'; ?>
    </div>

    <main class="main-content">
        <input type="hidden" id="project-id" value="<?php echo isset($_GET['id']) ? intval($_GET['id']) : 0; ?>">

        <div class="container-fluid">
            <!-- Breadcrumb & Primary Actions -->
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <nav aria-label="breadcrumb">
                    <ol class="breadcrumb bg-white border rounded-pill px-3 py-2 mb-0">
                        <li class="breadcrumb-item d-flex align-items-center">
                            <a href="projects.php" class="text-decoration-none text-muted d-flex align-items-center hover-primary">
                                <i class="fas fa-chevron-left me-2" style="font-size: 0.7rem;"></i>
                                Projects
                            </a>
                        </li>
                        <li class="breadcrumb-item active text-primary fw-semibold" id="breadcrumb-project-name" aria-current="page">
                            Project Details
                        </li>
                    </ol>
                </nav>

                <div class="d-flex align-items-center gap-2">
                    <a href="project-document.php?id=<?php echo isset($_GET['id']) ? intval($_GET['id']) : 0; ?>"
                       class="btn btn-sm btn-primary rounded-pill px-3 shadow-sm">
                        <i class="fas fa-file-pdf me-1"></i> Document / PDF
                    </a>
                    <button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-3 bg-white" id="btn-edit-project">
                        <i class="fas fa-pen-to-square me-1"></i> Edit Project
                    </button>
                </div>
            </div>

            <!-- Project Summary Card -->
            <div class="card mb-3">
                <div class="card-body">
                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                        <div class="d-flex align-items-start gap-3" style="min-width: 0; flex: 1;">
                            <div id="project-initials"
                                 class="rounded-3 bg-primary-subtle text-primary border border-primary-subtle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                                 style="width: 48px; height: 48px; font-size: 1.05rem;">
                                PR
                            </div>
                            <div style="min-width: 0;">
                                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                    <h4 class="fw-bold text-dark mb-0" id="project-name">Loading...</h4>
                                    <span id="project-status"></span>
                                    <span id="project-type-badge"></span>
                                </div>
                                <p class="text-secondary mb-0" id="project-description" style="font-size: 0.92rem;">Loading...</p>
                            </div>
                        </div>
                    </div>

                    <!-- Key Metadata Grid -->
                    <div class="row g-2 mb-3">
                        <div class="col-6 col-lg-3">
                            <div class="project-meta-box">
                                <div class="project-meta-label">
                                    <i class="far fa-calendar-check me-1 text-primary"></i>Project Start
                                </div>
                                <div class="fw-semibold text-dark small" id="project-start-date">Not set</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="project-meta-box">
                                <div class="project-meta-label">
                                    <i class="far fa-clock me-1 text-primary"></i>Date Created
                                </div>
                                <div class="fw-semibold text-dark small" id="project-date-created">Loading...</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="project-meta-box">
                                <div class="project-meta-label">
                                    <i class="far fa-user me-1 text-primary"></i>Created By
                                </div>
                                <div id="project-created-by" class="small">Loading...</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="project-meta-box">
                                <div class="project-meta-label" id="project-summary-label">
                                    <i class="fas fa-chart-simple me-1 text-primary"></i>Work Summary
                                </div>
                                <div class="fw-semibold text-dark small" id="project-summary-value">
                                    <span id="tasks-count">0</span> open tasks &middot;
                                    <span id="modules-count">0</span> modules &middot;
                                    <span id="features-count">0</span> features
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Stakeholders Row -->
                    <div class="pt-3 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <span class="small fw-bold text-muted text-uppercase me-1" style="font-size: 0.72rem; letter-spacing: 0.05em;">
                                <i class="fas fa-user-group me-1 text-primary"></i>Stakeholders:
                            </span>
                            <div id="project-stakeholders-list" class="d-flex flex-wrap align-items-center gap-2">
                                <span class="text-muted small">Loading...</span>
                            </div>
                        </div>
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3" data-bs-toggle="modal" data-bs-target="#stakeholder-modal">
                            <i class="fas fa-plus me-1 text-primary"></i>Add Stakeholder
                        </button>
                    </div>
                </div>
            </div>

            <!-- Horizontal SDLC Phase Progress Card -->
            <div class="card mb-3">
                <div class="card-header bg-white d-flex justify-content-between align-items-center">
                    <h6 class="fw-bold mb-0 text-dark">
                        <i class="fas fa-route me-2 text-primary"></i>Phase Progress
                    </h6>
                    <button type="button" id="btn-milestone-update" class="btn btn-sm btn-light border rounded-pill px-3">
                        <i class="fas fa-calendar-alt me-1 text-primary"></i>Manage Dates
                    </button>
                </div>
                <div class="card-body">
                    <div class="phase-stepper" id="project-milestones-stepper">
                        <div class="text-muted small">Loading phases...</div>
                    </div>
                </div>
            </div>

            <!-- Workspace Tabs Card -->
            <div class="card">
                <div class="card-header bg-white">
                    <ul class="nav nav-pills bg-light p-1 rounded-pill flex-wrap" id="projectTabs" style="width: fit-content; gap: 4px;">
                        <?php
                            $tabs = [
                                ['id' => '#tasks', 'target' => 'tasks-tab', 'label' => 'Tasks', 'icon' => 'fa-tasks', 'countId' => 'tab-tasks-count'],
                                ['id' => '#modules', 'target' => 'modules-tab', 'label' => 'Modules', 'icon' => 'fa-cubes', 'countId' => 'tab-modules-count'],
                                ['id' => '#features', 'target' => 'features-tab', 'label' => 'Features', 'icon' => 'fa-rocket', 'countId' => 'tab-features-count'],
                                ['id' => '#versions', 'target' => 'versions-tab', 'label' => 'Versions', 'icon' => 'fa-code-branch', 'countId' => null],
                                ['id' => '#technologies', 'target' => 'technologies-tab', 'label' => 'Technologies', 'icon' => 'fa-microchip', 'countId' => null],
                                ['id' => '#notes', 'target' => 'notes-tab', 'label' => 'Notes &amp; Comments', 'icon' => 'fa-comments', 'countId' => 'tab-notes-count'],
                            ];
                            foreach ($tabs as $tab):
                        ?>
                        <li class="nav-item">
                            <a class="nav-link rounded-pill px-3 <?= ($tab['id'] === '#tasks') ? 'active' : '' ?> project-nav-link"
                               data-bs-toggle="pill"
                               data-tab-target="<?= $tab['target'] ?>"
                               href="<?= $tab['id'] ?>">
                                <i class="fas <?= $tab['icon'] ?>"></i>
                                <span><?= $tab['label'] ?></span>
                                <?php if ($tab['countId']): ?>
                                    <span class="badge bg-primary-subtle text-primary rounded-pill ms-1" id="<?= $tab['countId'] ?>" style="font-size: 0.68rem !important; padding: 0.25em 0.55em !important;">0</span>
                                <?php endif; ?>
                            </a>
                        </li>
                        <?php endforeach; ?>
                    </ul>
                </div>
                <div class="card-body">
                    <div class="tab-content">
                        <div class="tab-pane fade show active" id="tasks"><?php include 'includes/project/tasks-tab.html'; ?></div>
                        <div class="tab-pane fade" id="modules"><?php include 'includes/project/modules-tab.html'; ?></div>
                        <div class="tab-pane fade" id="features"><?php include 'includes/project/features-tab.html'; ?></div>
                        <div class="tab-pane fade" id="versions"><?php include 'includes/project/version-tab.html'; ?></div>
                        <div class="tab-pane fade" id="technologies"><?php include 'includes/project/technologies-tab.html'; ?></div>
                        <div class="tab-pane fade" id="notes"><?php include 'includes/project/notes-tab.html'; ?></div>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php
        include 'modals/project-view-edit-modal.php';
        include 'modals/project-task-modals.html';
        include 'modals/project-module-modals.html';
        include 'modals/project-feature-modals.html';
        include 'modals/project-version-modals.html';
        include 'modals/project-technologies-modals.html';
        include 'includes/js-assets.html';
    ?>

    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/view-project.js?v=<?= filemtime('assets/js/view-project.js') ?>"></script>
    <script src="assets/js/project/task.js?v=<?= filemtime('assets/js/project/task.js') ?>"></script>
    <script src="assets/js/project/module.js?v=<?= filemtime('assets/js/project/module.js') ?>"></script>
    <script src="assets/js/project/feature.js?v=<?= filemtime('assets/js/project/feature.js') ?>"></script>
    <script src="assets/js/project/version.js?v=<?= filemtime('assets/js/project/version.js') ?>"></script>
    <script src="assets/js/project/technology.js?v=<?= filemtime('assets/js/project/technology.js') ?>"></script>
</body>
</html>
