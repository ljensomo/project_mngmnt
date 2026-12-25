<?php require_once 'includes/auth-guard.php'; ?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>View Project | PMS</title>
    <?php include 'includes/css-assets.html'; ?>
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

            <!-- Compact Project Summary Header -->
            <div class="card mb-3">
                <div class="card-body py-3">
                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div class="d-flex align-items-start gap-3" style="min-width: 0; flex: 1;">
                            <div id="project-initials"
                                 class="rounded-3 bg-primary-subtle text-primary border border-primary-subtle d-flex align-items-center justify-content-center fw-bold flex-shrink-0"
                                 style="width: 46px; height: 46px; font-size: 1.05rem; overflow: hidden;">
                                PR
                            </div>
                            <div style="min-width: 0; flex: 1;">
                                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                                    <h4 class="fw-bold text-dark mb-0" id="project-name" style="font-size: 1.2rem;">Loading...</h4>
                                    <span id="project-status"></span>
                                    <span id="project-type-badge"></span>
                                </div>
                                <p class="text-secondary mb-0 pms-desc-clamped" id="project-description" style="font-size: 0.88rem;">Loading...</p>
                                <button type="button" class="btn btn-link btn-sm p-0 mt-1 text-decoration-none fw-medium" id="btn-toggle-description" style="display: none; font-size: 0.78rem;">
                                    Read more
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Slim Quick-Glance Summary Strip -->
                    <div class="pms-header-strip mt-3 pt-2 border-top d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div class="d-flex flex-wrap align-items-center gap-2">
                            <button type="button" class="pms-quick-chip" id="header-phase-pill" data-jump-tab="#overview" data-scroll-target="#project-milestones-stepper" title="View all 7 SDLC phases and dates">
                                <i class="fas fa-route text-primary"></i>
                                <span id="header-phase-text">Phase 1/7</span>
                                <span class="pms-mini-progress" aria-hidden="true">
                                    <span class="pms-mini-progress-bar" id="header-phase-bar" style="width: 14%;"></span>
                                </span>
                            </button>

                            <span class="pms-quick-chip is-active" id="header-work-pill">
                                <i class="fas fa-layer-group text-primary"></i>
                                <span class="d-inline-flex align-items-center flex-wrap gap-1">
                                    <button type="button" class="pms-chip-sublink is-active" data-jump-tab="#tasks" title="View project tasks">
                                        <strong id="tasks-count">0</strong> open tasks
                                    </button>
                                    <span class="text-muted">&middot;</span>
                                    <button type="button" class="pms-chip-sublink" data-jump-tab="#modules" title="View project modules">
                                        <strong id="modules-count">0</strong> modules
                                    </button>
                                    <span class="text-muted">&middot;</span>
                                    <button type="button" class="pms-chip-sublink" data-jump-tab="#features" title="View project features">
                                        <strong id="features-count">0</strong> features
                                    </button>
                                </span>
                            </span>

                            <button type="button" class="pms-quick-chip" id="header-stakeholders-pill" data-jump-tab="#overview" data-scroll-target="#project-stakeholders-list" title="View and manage project stakeholders">
                                <i class="fas fa-user-group text-primary"></i>
                                <span><strong class="text-dark" id="header-stakeholders-count">0</strong> stakeholders</span>
                            </button>

                            <button type="button" class="pms-quick-chip" id="header-repo-pill" data-jump-tab="#overview" data-scroll-target="#project-repo-path-display" title="View local repository setup">
                                <i class="fas fa-folder-tree text-muted"></i>
                                <span id="header-repo-text">No codebase linked</span>
                            </button>
                        </div>

                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 pms-overview-jump-btn" id="btn-header-overview" data-jump-tab="#overview">
                            <i class="fas fa-circle-info me-1 text-primary"></i>Overview &amp; Milestones
                        </button>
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
                                ['id' => '#git', 'target' => 'git-tab', 'label' => 'Git', 'icon' => 'fa-terminal', 'countId' => 'tab-git-count'],
                                ['id' => '#overview', 'target' => 'overview-tab', 'label' => 'Overview', 'icon' => 'fa-circle-info', 'countId' => null],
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
                        <div class="tab-pane fade" id="git"><?php include 'includes/project/git-tab.html'; ?></div>
                        <div class="tab-pane fade" id="overview"><?php include 'includes/project/overview-tab.html'; ?></div>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php
        include 'modals/project-view-edit-modal.php';
        include 'modals/folder-picker-modal.html';
        include 'modals/git-ignore-modal.html';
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
    <script src="assets/js/project/git.js?v=<?= filemtime('assets/js/project/git.js') ?>"></script>
</body>
</html>
