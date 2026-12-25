<?php
    $current = basename($_SERVER['PHP_SELF']);
    $projectPages = ['projects.php', 'view-project.php', 'task-view.php'];
    $settingsPages = ['phase-requirements.php', 'project-status.php', 'database-backups.php'];
    $isSettingsOpen = in_array($current, $settingsPages, true);

    if (!function_exists('isSidebarActive')) {
        function isSidebarActive($pages, $currentPage) {
            $pages = is_array($pages) ? $pages : [$pages];
            return in_array($currentPage, $pages, true) ? 'active' : '';
        }
    }
?>
<nav class="sidebar" id="app-sidebar" aria-label="Main navigation">
    <div class="sidebar-brand">
        <a href="dashboard.php" class="sidebar-brand-link">
            <span class="sidebar-brand-icon">
                <img src="assets/img/logo-lj.svg?v=<?= filemtime(__DIR__ . '/../assets/img/logo-lj.svg') ?>" alt="DevPanel Logo" width="30" height="30">
            </span>
            <span class="sidebar-brand-title">DevPanel</span>
        </a>
        <button type="button" class="btn-sidebar-close d-lg-none" id="sidebar-close-btn" aria-label="Close navigation">
            <i class="fas fa-times"></i>
        </button>
    </div>

    <div class="sidebar-body">
        <ul class="nav flex-column sidebar-nav">
            <li class="nav-item">
                <a class="nav-link <?= isSidebarActive(['dashboard.php', 'index.php'], $current) ?>" href="dashboard.php" title="Dashboard">
                    <span class="sidebar-icon"><i class="fas fa-tachometer-alt"></i></span>
                    <span class="sidebar-label">Dashboard</span>
                </a>
            </li>
            <li class="nav-item">
                <a class="nav-link <?= isSidebarActive($projectPages, $current) ?>" href="projects.php" title="Projects">
                    <span class="sidebar-icon"><i class="fas fa-folder-open"></i></span>
                    <span class="sidebar-label">Projects</span>
                </a>
            </li>
            <li class="nav-item">
                <a class="nav-link <?= isSidebarActive('users.php', $current) ?>" href="users.php" title="Users">
                    <span class="sidebar-icon"><i class="fas fa-users"></i></span>
                    <span class="sidebar-label">Users</span>
                </a>
            </li>
        </ul>

        <div class="sidebar-divider"></div>

        <ul class="nav flex-column sidebar-nav">
            <li class="nav-item">
                <a class="nav-link sidebar-collapse-toggle <?= $isSettingsOpen ? 'is-parent-active' : 'collapsed' ?>"
                   data-bs-toggle="collapse"
                   href="#settingsSubmenu"
                   role="button"
                   aria-expanded="<?= $isSettingsOpen ? 'true' : 'false' ?>"
                   aria-controls="settingsSubmenu"
                   title="Settings">
                    <span class="sidebar-icon"><i class="fas fa-cog"></i></span>
                    <span class="sidebar-label">Settings</span>
                    <i class="fas fa-chevron-down sidebar-chevron ms-auto"></i>
                </a>
                <div class="collapse <?= $isSettingsOpen ? 'show' : '' ?>" id="settingsSubmenu">
                    <ul class="nav flex-column sidebar-submenu">
                        <li class="nav-item">
                            <a class="nav-link <?= isSidebarActive('phase-requirements.php', $current) ?>" href="phase-requirements.php">
                                <span class="sidebar-label">Phase Requirements</span>
                            </a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link <?= isSidebarActive('project-status.php', $current) ?>" href="project-status.php">
                                <span class="sidebar-label">Project Status</span>
                            </a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link <?= isSidebarActive('database-backups.php', $current) ?>" href="database-backups.php">
                                <span class="sidebar-label">Database Backups</span>
                            </a>
                        </li>
                        <li class="nav-item">
                            <a class="nav-link" href="#">
                                <span class="sidebar-label">Technologies</span>
                            </a>
                        </li>
                    </ul>
                </div>
            </li>
        </ul>
    </div>

    <div class="sidebar-footer">
        <a class="nav-link sidebar-logout-link" href="utilities/logout.php" title="Logout">
            <span class="sidebar-icon"><i class="fas fa-sign-out-alt"></i></span>
            <span class="sidebar-label">Logout</span>
        </a>
    </div>
</nav>
<div class="sidebar-backdrop" id="sidebar-backdrop"></div>
