<?php
session_start();

require_once 'utilities/utilities.php';

if (!hasValidSession()) {
    $_SESSION['access_error'] = true;
    header("Location: login.php");
    exit;
}

require_once 'Class/Database.php';
require_once 'Class/Project.php';
require_once 'Class/ProjectStakeholder.php';
require_once 'Class/ProjectMilestone.php';
require_once 'Class/ProjectModule.php';
require_once 'Class/ProjectFeature.php';
require_once 'Class/ProjectTask.php';
require_once 'Class/ProjectVersion.php';
require_once 'Class/ProjectTech.php';
require_once 'Class/ProjectNote.php';

$projectId = isset($_GET['id']) ? intval($_GET['id']) : 0;

$projectModel = new Project();
$projectData = $projectId > 0 ? $projectModel->getById($projectId) : null;

$stakeholders = [];
$milestones = [];
$modules = [];
$featuresByModule = [];
$orphanFeatures = [];
$tasks = [];
$versions = [];
$technologies = [];
$notes = [];
$totalFeatures = 0;

if ($projectData) {
    $stakeholderModel = new ProjectStakeholder();
    $stakeholders = $stakeholderModel->getByProjectId($projectId) ?: [];

    $milestoneModel = new ProjectMilestone($projectId);
    $milestones = $milestoneModel->getProjectMilestones() ?: [];

    $moduleModel = new ProjectModule($projectId);
    $modules = $moduleModel->getProjectModules() ?: [];

    $featureModel = new ProjectFeature($projectId);
    $features = $featureModel->getProjectFeatures() ?: [];
    $totalFeatures = count($features);

    $moduleIds = [];
    foreach ($modules as $mod) {
        $moduleIds[(int) $mod['id']] = true;
    }
    foreach ($features as $feat) {
        $mid = (int) ($feat['module_id'] ?? 0);
        if (isset($moduleIds[$mid])) {
            $featuresByModule[$mid][] = $feat;
        } else {
            $orphanFeatures[] = $feat;
        }
    }

    $taskModel = new ProjectTask($projectId);
    $tasks = $taskModel->getProjectTasks() ?: [];

    $versionModel = new ProjectVersion($projectId);
    $versions = $versionModel->getProjectVersions() ?: [];

    $techModel = new ProjectTech($projectId);
    $technologies = $techModel->getProjectTechs() ?: [];

    $noteModel = new ProjectNote();
    $notes = $noteModel->getByProjectId($projectId) ?: [];
}

function docEsc($value) {
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES, 'UTF-8');
}

function docDate($value, $fallback = 'Not set') {
    $raw = trim((string) ($value ?? ''));
    if ($raw === '' || $raw === '0000-00-00' || $raw === '0000-00-00 00:00:00') {
        return $fallback;
    }
    return docEsc($raw);
}

$docTitle = $projectData ? $projectData['project_name'] . ' - Project Document' : 'Project Document';
$generatedBy = trim(($_SESSION['user']['first_name'] ?? '') . ' ' . ($_SESSION['user']['last_name'] ?? ''));
$generatedAt = date('Y-m-d H:i');
$currentPhaseId = $projectData ? (int) ($projectData['phase_id'] ?? 1) : 1;
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= docEsc($docTitle) ?></title>
    <?php include 'includes/css-assets.html'; ?>
    <style>
        body {
            background-color: #e2e8f0;
            color: #1e293b;
            margin: 0;
            padding: 0;
        }

        /* Top non-printable toolbar */
        .doc-toolbar {
            position: sticky;
            top: 0;
            z-index: 1030;
            background-color: #ffffff;
            border-bottom: 1px solid #cbd5e1;
            box-shadow: 0 2px 10px rgba(15, 23, 42, 0.06);
            padding: 0.75rem 1.5rem;
        }

        .doc-container {
            max-width: 920px;
            margin: 1.5rem auto 3rem;
            padding: 0 1rem;
        }

        /* Printable A4 Document Sheet */
        .doc-sheet {
            background-color: #ffffff;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            box-shadow: 0 12px 32px -8px rgba(15, 23, 42, 0.14);
            padding: 2.5rem 2.75rem;
        }

        .doc-header {
            border-bottom: 2px solid #0f172a;
            padding-bottom: 1.25rem;
            margin-bottom: 1.5rem;
        }

        .doc-eyebrow {
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.1em;
            text-transform: uppercase;
            color: #2563eb;
            margin-bottom: 0.35rem;
        }

        .doc-title {
            font-size: 1.65rem;
            font-weight: 700;
            color: #0f172a;
            line-height: 1.25;
            margin-bottom: 0.5rem;
        }

        .doc-meta-panel {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 0.75rem 1rem;
            font-size: 0.8rem;
            min-width: 210px;
        }

        .doc-section {
            margin-bottom: 1.75rem;
        }

        .doc-section-title {
            font-size: 0.92rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #0f172a;
            border-bottom: 1px solid #cbd5e1;
            padding-bottom: 0.4rem;
            margin-bottom: 0.9rem;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .doc-kv-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.65rem;
        }

        .doc-kv-item {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 0.6rem 0.8rem;
        }

        .doc-kv-label {
            font-size: 0.68rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: #64748b;
            margin-bottom: 0.15rem;
        }

        .doc-kv-value {
            font-size: 0.86rem;
            font-weight: 600;
            color: #0f172a;
        }

        .doc-module-block {
            border: 1px solid #cbd5e1;
            border-radius: 10px;
            margin-bottom: 1rem;
            overflow: hidden;
            break-inside: avoid;
        }

        .doc-module-head {
            background-color: #f8fafc;
            border-bottom: 1px solid #e2e8f0;
            padding: 0.75rem 1rem;
        }

        .doc-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.82rem;
        }

        .doc-table th {
            background-color: #f8fafc;
            color: #475569;
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.04em;
            padding: 0.5rem 0.7rem;
            border-bottom: 1px solid #cbd5e1;
            text-align: left;
        }

        .doc-table td {
            padding: 0.55rem 0.7rem;
            border-bottom: 1px solid #eef2f6;
            vertical-align: top;
            color: #1e293b;
        }

        .doc-table tr:last-child td {
            border-bottom: 0;
        }

        .doc-pill {
            display: inline-block;
            padding: 0.15rem 0.55rem;
            border-radius: 999px;
            font-size: 0.7rem;
            font-weight: 600;
            border: 1px solid #cbd5e1;
            background-color: #f8fafc;
            color: #334155;
            white-space: nowrap;
        }

        .doc-pill-primary {
            background-color: #eff6ff;
            border-color: #bfdbfe;
            color: #1d4ed8;
        }

        .doc-pill-success {
            background-color: #f0fdf4;
            border-color: #bbf7d0;
            color: #15803d;
        }

        .doc-note-item {
            border: 1px solid #e2e8f0;
            background-color: #f8fafc;
            border-radius: 8px;
            padding: 0.65rem 0.85rem;
            margin-bottom: 0.5rem;
            break-inside: avoid;
        }

        .doc-footer {
            border-top: 1px solid #cbd5e1;
            padding-top: 0.75rem;
            margin-top: 1.5rem;
            font-size: 0.75rem;
            color: #64748b;
            display: flex;
            justify-content: space-between;
        }

        @media (max-width: 767.98px) {
            .doc-sheet {
                padding: 1.5rem 1.25rem;
            }
            .doc-kv-grid {
                grid-template-columns: repeat(2, 1fr);
            }
        }

        @page {
            size: A4;
            margin: 12mm 13mm;
        }

        @media print {
            body {
                background-color: #ffffff !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .doc-toolbar {
                display: none !important;
            }
            .doc-container {
                max-width: 100% !important;
                margin: 0 !important;
                padding: 0 !important;
            }
            .doc-sheet {
                border: 0 !important;
                border-radius: 0 !important;
                box-shadow: none !important;
                padding: 0 !important;
            }
            .doc-section-title {
                break-after: avoid;
            }
            .doc-kv-item,
            .doc-table tr,
            .doc-note-item {
                break-inside: avoid;
            }
        }
    </style>
</head>
<body>
    <!-- Non-Printable Document Action Bar -->
    <div class="doc-toolbar">
        <div class="container-fluid d-flex flex-wrap justify-content-between align-items-center gap-2" style="max-width: 1100px;">
            <div class="d-flex align-items-center gap-2">
                <?php if ($projectData): ?>
                    <a href="view-project.php?id=<?= $projectId ?>" class="btn btn-sm btn-light border rounded-pill px-3">
                        <i class="fas fa-arrow-left me-1"></i> Back to Project
                    </a>
                <?php endif; ?>
                <a href="projects.php" class="btn btn-sm btn-link text-decoration-none text-secondary">
                    All Projects
                </a>
            </div>

            <?php if ($projectData): ?>
            <div class="d-flex flex-wrap align-items-center gap-3">
                <div class="d-none d-md-flex align-items-center gap-2 small text-secondary">
                    <span class="fw-semibold text-muted">Sections:</span>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-milestones" checked> Phases
                    </label>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-modules" checked> Modules &amp; Features
                    </label>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-tasks" checked> Tasks
                    </label>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-versions" checked> Versions
                    </label>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-tech" checked> Tech
                    </label>
                    <label class="form-check-label d-inline-flex align-items-center gap-1" style="cursor:pointer;">
                        <input type="checkbox" class="form-check-input doc-section-toggle mt-0" data-target="#sec-notes" checked> Notes
                    </label>
                </div>

                <button type="button" id="btn-download-pdf" class="btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm">
                    <i class="fas fa-file-pdf me-2"></i>Download PDF
                </button>
            </div>
            <?php endif; ?>
        </div>
    </div>

    <div class="doc-container">
        <?php if (!$projectData): ?>
            <div class="doc-sheet text-center py-5">
                <i class="fas fa-folder-open fa-2x text-muted mb-3"></i>
                <h5 class="fw-bold text-dark">Project Not Found</h5>
                <p class="text-muted small mb-3">The requested project does not exist or could not be loaded.</p>
                <a href="projects.php" class="btn btn-primary btn-sm rounded-pill px-4">Return to Projects</a>
            </div>
        <?php else: ?>
            <article class="doc-sheet" id="project-document-sheet">
                <!-- Document Header -->
                <header class="doc-header d-flex flex-wrap justify-content-between align-items-start gap-3">
                    <div class="d-flex align-items-start gap-3" style="flex: 1; min-width: 260px;">
                        <?php
                            $docIconVal = trim((string) ($projectData['project_icon'] ?? ''));
                            $docNameWords = array_values(array_filter(explode(' ', trim((string) ($projectData['project_name'] ?? 'Project')))));
                            $docInitials = strtoupper(substr(implode('', array_map(fn($w) => $w[0], $docNameWords)), 0, 2)) ?: 'PR';
                        ?>
                        <div class="rounded-3 border bg-light d-flex align-items-center justify-content-center fw-bold text-primary flex-shrink-0 overflow-hidden" style="width: 48px; height: 48px; font-size: 1.05rem;">
                            <?php if (strpos($docIconVal, 'icon:fa-') === 0): ?>
                                <i class="fas <?= docEsc(preg_replace('/[^a-z0-9-]/i', '', substr($docIconVal, 5))) ?>"></i>
                            <?php elseif ($docIconVal !== '' && is_file(__DIR__ . '/' . ltrim($docIconVal, '/\\'))): ?>
                                <img src="<?= docEsc($docIconVal) ?>" alt="<?= docEsc($docInitials) ?>" style="width: 100%; height: 100%; object-fit: cover;">
                            <?php else: ?>
                                <?= docEsc($docInitials) ?>
                            <?php endif; ?>
                        </div>
                        <div style="flex: 1; min-width: 0;">
                            <div class="doc-eyebrow">Project Specification &amp; Status Report</div>
                            <h1 class="doc-title"><?= docEsc($projectData['project_name']) ?></h1>
                            <p class="text-secondary mb-0" style="font-size: 0.9rem; line-height: 1.55;">
                                <?= nl2br(docEsc($projectData['description'] ?: 'No description provided.')) ?>
                            </p>
                        </div>
                    </div>
                    <div class="doc-meta-panel">
                        <div class="mb-1"><span class="text-muted">Project ID:</span> <strong>#<?= $projectId ?></strong></div>
                        <div class="mb-1"><span class="text-muted">Type:</span> <span class="doc-pill"><?= docEsc($projectData['project_type'] ?: 'Personal') ?></span></div>
                        <div class="mb-1"><span class="text-muted">Status:</span> <span class="doc-pill doc-pill-primary"><?= docEsc($projectData['phase'] ?: 'Planning') ?></span></div>
                        <div class="mb-1"><span class="text-muted">Generated:</span> <strong><?= docEsc($generatedAt) ?></strong></div>
                        <div><span class="text-muted">Prepared By:</span> <strong><?= docEsc($generatedBy ?: 'System User') ?></strong></div>
                    </div>
                </header>

                <!-- 1. Project Overview & Stakeholders -->
                <section class="doc-section">
                    <h2 class="doc-section-title">
                        <span>1. Project Overview</span>
                    </h2>
                    <div class="doc-kv-grid mb-3">
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Current Phase</div>
                            <div class="doc-kv-value"><?= docEsc($projectData['phase'] ?: 'Planning') ?></div>
                        </div>
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Project Start</div>
                            <div class="doc-kv-value"><?= docDate($projectData['start_date']) ?></div>
                        </div>
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Date Created</div>
                            <div class="doc-kv-value"><?= docDate($projectData['date_created']) ?></div>
                        </div>
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Date Completed</div>
                            <div class="doc-kv-value"><?= docDate($projectData['date_completed'], 'Ongoing') ?></div>
                        </div>
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Project Owner</div>
                            <div class="doc-kv-value"><?= docEsc($projectData['created_by_name'] ?: 'Unknown') ?></div>
                        </div>
                        <div class="doc-kv-item">
                            <div class="doc-kv-label">Scope Summary</div>
                            <div class="doc-kv-value"><?= count($modules) ?> Modules &middot; <?= $totalFeatures ?> Features &middot; <?= count($tasks) ?> Tasks</div>
                        </div>
                    </div>

                    <div>
                        <div class="doc-kv-label mb-2">Project Stakeholders (<?= count($stakeholders) ?>)</div>
                        <?php if (empty($stakeholders)): ?>
                            <p class="text-muted small mb-0 fst-italic">No stakeholders recorded for this project.</p>
                        <?php else: ?>
                            <div class="border rounded-3 overflow-hidden">
                                <table class="doc-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Role / Title</th>
                                            <th>Email / Contact</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <?php foreach ($stakeholders as $s): ?>
                                            <?php $stakeStatus = (strtolower(trim((string)($s['status'] ?? 'Active'))) === 'inactive') ? 'Inactive' : 'Active'; ?>
                                            <tr>
                                                <td class="fw-semibold"><?= docEsc($s['name']) ?></td>
                                                <td><?= docEsc($s['role'] ?: '—') ?></td>
                                                <td><?= docEsc($s['email'] ?: '—') ?></td>
                                                <td><?= docEsc($stakeStatus) ?></td>
                                            </tr>
                                        <?php endforeach; ?>
                                    </tbody>
                                </table>
                            </div>
                        <?php endif; ?>
                    </div>
                </section>

                <!-- 2. Phase Milestones -->
                <section class="doc-section" id="sec-milestones">
                    <h2 class="doc-section-title">
                        <span>2. Phase Progress &amp; Milestones</span>
                    </h2>
                    <?php if (empty($milestones)): ?>
                        <p class="text-muted small mb-0 fst-italic">No phase milestones recorded.</p>
                    <?php else: ?>
                        <div class="border rounded-3 overflow-hidden">
                            <table class="doc-table">
                                <thead>
                                    <tr>
                                        <th>Phase</th>
                                        <th>Progress Status</th>
                                        <th>Target Date</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($milestones as $idx => $ms):
                                        $pId = (int) ($ms['phase_id'] ?? ($idx + 1));
                                        $isDone = ((int) $ms['is_completed'] === 1) || $pId < $currentPhaseId || $currentPhaseId === 7;
                                        $isCurrent = !$isDone && $pId === $currentPhaseId;
                                    ?>
                                        <tr>
                                            <td class="fw-semibold"><?= docEsc($ms['phase']) ?></td>
                                            <td>
                                                <?php if ($isDone): ?>
                                                    <span class="doc-pill doc-pill-success">Completed</span>
                                                <?php elseif ($isCurrent): ?>
                                                    <span class="doc-pill doc-pill-primary">In Progress</span>
                                                <?php else: ?>
                                                    <span class="doc-pill">Upcoming</span>
                                                <?php endif; ?>
                                            </td>
                                            <td><?= docDate($ms['due_date']) ?></td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>
                </section>

                <!-- 3. Modules & Features -->
                <section class="doc-section" id="sec-modules">
                    <h2 class="doc-section-title">
                        <span>3. Modules &amp; Features</span>
                        <span class="text-muted fw-normal" style="font-size: 0.78rem; text-transform: none; letter-spacing: 0;">
                            <?= count($modules) ?> module(s) &middot; <?= $totalFeatures ?> feature(s)
                        </span>
                    </h2>

                    <?php if (empty($modules) && empty($orphanFeatures)): ?>
                        <p class="text-muted small mb-0 fst-italic">No modules or features have been added yet.</p>
                    <?php else: ?>
                        <?php foreach ($modules as $mIndex => $mod):
                            $modId = (int) $mod['id'];
                            $modFeatures = $featuresByModule[$modId] ?? [];
                        ?>
                            <div class="doc-module-block">
                                <div class="doc-module-head">
                                    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
                                        <div class="fw-bold text-dark" style="font-size: 0.95rem;">
                                            3.<?= $mIndex + 1 ?> <?= docEsc($mod['module']) ?>
                                        </div>
                                        <div class="d-flex align-items-center gap-2">
                                            <?php if (!empty($mod['version_number'])): ?>
                                                <span class="doc-pill">v<?= docEsc($mod['version_number']) ?></span>
                                            <?php endif; ?>
                                            <span class="doc-pill doc-pill-primary"><?= docEsc($mod['status_name'] ?: 'Planned') ?></span>
                                        </div>
                                    </div>
                                    <?php if (!empty($mod['description'])): ?>
                                        <div class="text-secondary small" style="line-height: 1.45;">
                                            <?= nl2br(docEsc($mod['description'])) ?>
                                        </div>
                                    <?php endif; ?>
                                </div>

                                <?php if (empty($modFeatures)): ?>
                                    <div class="px-3 py-2 text-muted small fst-italic">
                                        No features listed under this module.
                                    </div>
                                <?php else: ?>
                                    <table class="doc-table">
                                        <thead>
                                            <tr>
                                                <th style="width: 36px;">#</th>
                                                <th style="width: 28%;">Feature</th>
                                                <th>Description</th>
                                                <th style="width: 90px;">Version</th>
                                                <th style="width: 110px;">Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <?php foreach ($modFeatures as $fIndex => $feat): ?>
                                                <tr>
                                                    <td class="text-muted"><?= $fIndex + 1 ?></td>
                                                    <td class="fw-semibold"><?= docEsc($feat['feature']) ?></td>
                                                    <td class="text-secondary"><?= nl2br(docEsc($feat['description'] ?: '—')) ?></td>
                                                    <td><?= !empty($feat['version_number']) ? 'v' . docEsc($feat['version_number']) : '—' ?></td>
                                                    <td><span class="doc-pill"><?= docEsc($feat['status_name'] ?: 'Planned') ?></span></td>
                                                </tr>
                                            <?php endforeach; ?>
                                        </tbody>
                                    </table>
                                <?php endif; ?>
                            </div>
                        <?php endforeach; ?>

                        <?php if (!empty($orphanFeatures)): ?>
                            <div class="doc-module-block">
                                <div class="doc-module-head fw-bold text-dark">Additional Features</div>
                                <table class="doc-table">
                                    <thead>
                                        <tr>
                                            <th style="width: 36px;">#</th>
                                            <th style="width: 28%;">Feature</th>
                                            <th>Description</th>
                                            <th style="width: 90px;">Version</th>
                                            <th style="width: 110px;">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <?php foreach ($orphanFeatures as $fIndex => $feat): ?>
                                            <tr>
                                                <td class="text-muted"><?= $fIndex + 1 ?></td>
                                                <td class="fw-semibold"><?= docEsc($feat['feature']) ?></td>
                                                <td class="text-secondary"><?= nl2br(docEsc($feat['description'] ?: '—')) ?></td>
                                                <td><?= !empty($feat['version_number']) ? 'v' . docEsc($feat['version_number']) : '—' ?></td>
                                                <td><span class="doc-pill"><?= docEsc($feat['status_name'] ?: 'Planned') ?></span></td>
                                            </tr>
                                        <?php endforeach; ?>
                                    </tbody>
                                </table>
                            </div>
                        <?php endif; ?>
                    <?php endif; ?>
                </section>

                <!-- 4. Tasks -->
                <section class="doc-section" id="sec-tasks">
                    <h2 class="doc-section-title">
                        <span>4. Project Tasks (<?= count($tasks) ?>)</span>
                    </h2>
                    <?php if (empty($tasks)): ?>
                        <p class="text-muted small mb-0 fst-italic">No tasks recorded for this project.</p>
                    <?php else: ?>
                        <div class="border rounded-3 overflow-hidden">
                            <table class="doc-table">
                                <thead>
                                    <tr>
                                        <th>Task</th>
                                        <th style="width: 105px;">Type</th>
                                        <th style="width: 130px;">Assignee</th>
                                        <th style="width: 105px;">Status</th>
                                        <th style="width: 135px;">Date Created</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($tasks as $t):
                                        $assignee = trim(($t['first_name'] ?? '') . ' ' . ($t['last_name'] ?? ''));
                                    ?>
                                        <tr>
                                            <td>
                                                <div class="fw-semibold"><?= docEsc($t['task']) ?></div>
                                                <?php if (!empty($t['description'])): ?>
                                                    <div class="text-secondary small"><?= docEsc($t['description']) ?></div>
                                                <?php endif; ?>
                                            </td>
                                            <td><span class="doc-pill"><?= docEsc($t['task_type_name'] ?: 'Task') ?></span></td>
                                            <td><?= docEsc($assignee !== '' ? $assignee : 'Unassigned') ?></td>
                                            <td><span class="doc-pill"><?= docEsc($t['status_name'] ?: 'Open') ?></span></td>
                                            <td class="text-secondary"><?= docDate($t['date_created']) ?></td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>
                </section>

                <!-- 5. Versions -->
                <section class="doc-section" id="sec-versions">
                    <h2 class="doc-section-title">
                        <span>5. Versions &amp; Releases (<?= count($versions) ?>)</span>
                    </h2>
                    <?php if (empty($versions)): ?>
                        <p class="text-muted small mb-0 fst-italic">No versions recorded for this project.</p>
                    <?php else: ?>
                        <div class="border rounded-3 overflow-hidden">
                            <table class="doc-table">
                                <thead>
                                    <tr>
                                        <th style="width: 100px;">Version</th>
                                        <th style="width: 120px;">Status</th>
                                        <th style="width: 115px;">Target Release</th>
                                        <th style="width: 115px;">Date Released</th>
                                        <th>Remarks</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($versions as $v): ?>
                                        <tr>
                                            <td class="fw-bold">v<?= docEsc($v['version_number']) ?></td>
                                            <td><span class="doc-pill"><?= docEsc($v['status_name'] ?: 'Development') ?></span></td>
                                            <td><?= docDate($v['target_date_release']) ?></td>
                                            <td><?= docDate($v['date_released'], 'Pending') ?></td>
                                            <td class="text-secondary"><?= nl2br(docEsc($v['remarks'] ?: '—')) ?></td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>
                </section>

                <!-- 6. Technology Stack -->
                <section class="doc-section" id="sec-tech">
                    <h2 class="doc-section-title">
                        <span>6. Technology Stack (<?= count($technologies) ?>)</span>
                    </h2>
                    <?php if (empty($technologies)): ?>
                        <p class="text-muted small mb-0 fst-italic">No technologies recorded for this project.</p>
                    <?php else: ?>
                        <div class="border rounded-3 overflow-hidden">
                            <table class="doc-table">
                                <thead>
                                    <tr>
                                        <th style="width: 28%;">Technology</th>
                                        <th style="width: 120px;">Type</th>
                                        <th>Description</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <?php foreach ($technologies as $tech):
                                        $techIcon = trim((string) ($tech['icon'] ?? ''));
                                        $isTechImg = $techIcon !== '' && strpos($techIcon, 'uploads/tech_icons/') === 0;
                                        $isTechFa = $techIcon !== '' && preg_match('/^(fas|far|fab|fa-solid|fa-regular|fa-brands)\s+fa-[a-z0-9-]+$/', $techIcon);
                                    ?>
                                        <tr>
                                            <td class="fw-semibold">
                                                <span class="d-inline-flex align-items-center gap-2">
                                                    <?php if ($isTechImg): ?>
                                                        <img src="<?= docEsc($techIcon) ?>" alt="" style="width: 18px; height: 18px; object-fit: cover; border-radius: 4px;">
                                                    <?php elseif ($isTechFa): ?>
                                                        <i class="<?= docEsc($techIcon) ?> text-primary"></i>
                                                    <?php endif; ?>
                                                    <span><?= docEsc($tech['technology']) ?></span>
                                                </span>
                                            </td>
                                            <td><span class="doc-pill"><?= docEsc($tech['type'] ?: 'Other') ?></span></td>
                                            <td class="text-secondary"><?= nl2br(docEsc($tech['description'] ?: '—')) ?></td>
                                        </tr>
                                    <?php endforeach; ?>
                                </tbody>
                            </table>
                        </div>
                    <?php endif; ?>
                </section>

                <!-- 7. Project Notes & Comments -->
                <section class="doc-section mb-0" id="sec-notes">
                    <h2 class="doc-section-title">
                        <span>7. Project Notes &amp; Comments (<?= count($notes) ?>)</span>
                    </h2>
                    <?php if (empty($notes)): ?>
                        <p class="text-muted small mb-0 fst-italic">No notes or comments recorded for this project.</p>
                    <?php else: ?>
                        <?php foreach ($notes as $n): ?>
                            <div class="doc-note-item">
                                <div class="d-flex justify-content-between align-items-center mb-1">
                                    <strong class="small text-dark"><?= docEsc($n['author_name'] ?: 'System User') ?></strong>
                                    <small class="text-muted"><?= docDate($n['date_created']) ?></small>
                                </div>
                                <div class="small text-secondary" style="white-space: pre-wrap;"><?= docEsc($n['notes']) ?></div>
                            </div>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </section>

                <footer class="doc-footer">
                    <span>Project Management System &mdash; <?= docEsc($projectData['project_name']) ?></span>
                    <span>Generated on <?= docEsc($generatedAt) ?></span>
                </footer>
            </article>
        <?php endif; ?>
    </div>

    <?php include 'includes/js-assets.html'; ?>
    <script>
        $(function() {
            $("#btn-download-pdf").on("click", function() {
                window.print();
            });

            $(".doc-section-toggle").on("change", function() {
                const target = $(this).data("target");
                if (target) {
                    $(target).toggle(this.checked);
                }
            });
        });
    </script>
</body>
</html>
