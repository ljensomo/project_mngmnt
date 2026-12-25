<?php

ob_start();
session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectVersion.php';
require_once '../../Class/ProjectGit.php';

header('Content-Type: application/json; charset=utf-8');

/**
 * Append a structured entry to logs/release_errors.log when error logging is enabled.
 */
function logReleaseFailure(bool $enabled, array $context): ?string {
    $detailText = trim((string) ($context['error_detail'] ?? ''));
    error_log('[PMS Release Error] ' . ($context['message'] ?? 'Unknown error') . ($detailText !== '' ? ' | ' . $detailText : ''));

    if (!$enabled) {
        return null;
    }

    $logDir = dirname(__DIR__, 2) . DIRECTORY_SEPARATOR . 'logs';
    if (!is_dir($logDir)) {
        @mkdir($logDir, 0775, true);
    }

    $logFile = $logDir . DIRECTORY_SEPARATOR . 'release_errors.log';
    $lines = [
        '[' . date('Y-m-d H:i:s') . '] RELEASE FAILED',
        'Project ID: ' . ($context['project_id'] ?? 0) . ' | Version ID: ' . ($context['version_id'] ?? 0) . ' | Version: v' . ($context['version_number'] ?? ''),
        'Source Branch: ' . ($context['source_branch'] ?? '') . ' -> Main Branch: ' . ($context['main_branch'] ?? ''),
        'Message: ' . ($context['message'] ?? ''),
    ];
    if ($detailText !== '') {
        $lines[] = "Details:\n" . $detailText;
    }
    $lines[] = str_repeat('-', 60);

    $written = @file_put_contents($logFile, implode(PHP_EOL, $lines) . PHP_EOL, FILE_APPEND);
    return $written !== false ? 'logs/release_errors.log' : null;
}

function sendReleaseJson(array $payload): void {
    $stray = trim((string) ob_get_clean());
    if ($stray !== '' && empty($payload['success'])) {
        $existing = trim((string) ($payload['error_detail'] ?? ''));
        $payload['error_detail'] = $existing !== '' ? ($existing . "\n" . $stray) : $stray;
    }
    echo json_encode($payload);
    exit;
}

$logEnabled = !isset($_POST['log_errors']) || !empty($_POST['log_errors']);
$projectId = isset($_POST['project_id']) ? intval($_POST['project_id']) : 0;
$versionId = isset($_POST['version_id']) ? intval($_POST['version_id']) : 0;
$versionNumber = '';
$mainBranch = 'main';
$resolvedSourceBranch = isset($_POST['source_branch']) ? trim((string) $_POST['source_branch']) : '';

try {
    if (!hasValidSession()) {
        sendReleaseJson(['success' => false, 'message' => 'Unauthorized access. Please log in again.']);
    }

    if ($projectId <= 0 || $versionId <= 0) {
        sendReleaseJson(['success' => false, 'message' => 'Invalid project or version ID.']);
    }

    $versionModel = new ProjectVersion($projectId);
    $versionData = $versionModel->getById($versionId);
    if (!$versionData || intval($versionData['project_id'] ?? 0) !== $projectId) {
        sendReleaseJson(['success' => false, 'message' => 'Version not found for this project.']);
    }

    $currentStatus = intval($versionData['status'] ?? 0);
    if ($currentStatus === 4) {
        sendReleaseJson(['success' => false, 'message' => 'Archived versions cannot be released.']);
    }
    if ($currentStatus === 3) {
        sendReleaseJson(['success' => false, 'message' => 'This version is already Active (Released).']);
    }

    $versionNumber = trim((string) ($versionData['version_number'] ?? ''));
    $mergeRequested = !isset($_POST['merge_to_main']) || !empty($_POST['merge_to_main']);
    $pushRequested = !isset($_POST['push_to_remote']) || !empty($_POST['push_to_remote']);

    $projectModel = new Project();
    $projectData = $projectModel->getById($projectId);
    if (!$projectData) {
        sendReleaseJson(['success' => false, 'message' => 'Project not found.']);
    }

    $mainBranch = trim((string) ($projectData['main_branch'] ?? ''));
    if ($mainBranch === '') {
        $mainBranch = 'main';
    }

    $repoPath = trim((string) ($projectData['repo_path'] ?? ''));
    $repoInfo = ProjectGit::inspectPath($repoPath);

    $gitMerged = false;
    $gitPushed = false;
    $gitNotice = null;
    $gitOutput = '';

    if ($mergeRequested) {
        if (!$repoInfo['is_git']) {
            $gitNotice = $repoInfo['configured']
                ? $repoInfo['message']
                : 'No Git repository configured; released in database only.';
        } else {
            $resolvedPath = $repoInfo['resolved_path'];
            if ($resolvedSourceBranch === '') {
                $candidates = [
                    'v' . ltrim($versionNumber, 'vV'),
                    $versionNumber,
                    'release/v' . ltrim($versionNumber, 'vV'),
                ];
                foreach ($candidates as $cand) {
                    if (ProjectGit::branchExists($resolvedPath, $cand)) {
                        $resolvedSourceBranch = $cand;
                        break;
                    }
                }
                if ($resolvedSourceBranch === '') {
                    $headRes = ProjectGit::execGit($resolvedPath, ['rev-parse', '--abbrev-ref', 'HEAD']);
                    $resolvedSourceBranch = trim((string) ($headRes['stdout'] ?? ''));
                }
            }

            $mergeRes = ProjectGit::mergeBranch(
                $resolvedPath,
                $resolvedSourceBranch,
                $mainBranch,
                "Release v{$versionNumber}: merge {$resolvedSourceBranch} into {$mainBranch}"
            );
            $gitOutput = trim((string) ($mergeRes['output'] ?? ''));

            if (empty($mergeRes['success'])) {
                $errMsg = $mergeRes['message'] ?? 'Git merge failed. Version was not released.';
                $logPath = logReleaseFailure($logEnabled, [
                    'project_id' => $projectId,
                    'version_id' => $versionId,
                    'version_number' => $versionNumber,
                    'source_branch' => $resolvedSourceBranch,
                    'main_branch' => $mainBranch,
                    'message' => $errMsg,
                    'error_detail' => $gitOutput,
                ]);
                sendReleaseJson([
                    'success' => false,
                    'message' => $errMsg,
                    'git_output' => $gitOutput,
                    'error_detail' => $gitOutput,
                    'logged' => $logPath !== null,
                    'log_path' => $logPath,
                ]);
            }

            $gitMerged = empty($mergeRes['already_on_target']);
            if (!empty($mergeRes['already_on_target'])) {
                $gitNotice = $mergeRes['message'];
            }

            if ($pushRequested) {
                $pushRes = ProjectGit::pushBranch($resolvedPath, $mainBranch);
                $pushOut = trim((string) ($pushRes['output'] ?? ''));
                if ($pushOut !== '') {
                    $gitOutput = trim($gitOutput . ($gitOutput !== '' ? "\n" : '') . $pushOut);
                }

                if (empty($pushRes['success'])) {
                    $errMsg = $pushRes['message'] ?? "Git push of \"{$mainBranch}\" failed. Version was not released.";
                    $logPath = logReleaseFailure($logEnabled, [
                        'project_id' => $projectId,
                        'version_id' => $versionId,
                        'version_number' => $versionNumber,
                        'source_branch' => $resolvedSourceBranch,
                        'main_branch' => $mainBranch,
                        'message' => $errMsg,
                        'error_detail' => $gitOutput,
                    ]);
                    sendReleaseJson([
                        'success' => false,
                        'message' => $errMsg,
                        'git_output' => $gitOutput,
                        'error_detail' => $gitOutput,
                        'logged' => $logPath !== null,
                        'log_path' => $logPath,
                    ]);
                }

                $gitPushed = !empty($pushRes['pushed']);
                if (!empty($pushRes['no_remote'])) {
                    $gitNotice = trim(($gitNotice ? $gitNotice . ' ' : '') . ($pushRes['message'] ?? ''));
                }
            }
        }
    }

    $conn = $versionModel->getConnection();
    $archiveStmt = $conn->prepare('UPDATE project_versions SET status = 4 WHERE project_id = ? AND status = 3 AND id != ?');
    $archiveStmt->execute([$projectId, $versionId]);

    $existingReleaseDate = trim((string) ($versionData['date_released'] ?? ''));
    $releaseDate = ($existingReleaseDate !== '' && $existingReleaseDate !== '0000-00-00')
        ? $existingReleaseDate
        : date('Y-m-d');

    $releaseStmt = $conn->prepare('UPDATE project_versions SET status = 3, date_released = ? WHERE id = ? AND project_id = ?');
    $updated = $releaseStmt->execute([$releaseDate, $versionId, $projectId]);

    if (!$updated) {
        $errMsg = 'Failed to mark version as released in database.';
        $logPath = logReleaseFailure($logEnabled, [
            'project_id' => $projectId,
            'version_id' => $versionId,
            'version_number' => $versionNumber,
            'source_branch' => $resolvedSourceBranch,
            'main_branch' => $mainBranch,
            'message' => $errMsg,
            'error_detail' => $gitOutput,
        ]);
        sendReleaseJson([
            'success' => false,
            'message' => $errMsg,
            'git_output' => $gitOutput,
            'error_detail' => $gitOutput,
            'logged' => $logPath !== null,
            'log_path' => $logPath,
        ]);
    }

    if ($gitMerged && $gitPushed) {
        $msg = "Version v{$versionNumber} released, merged \"{$resolvedSourceBranch}\" into \"{$mainBranch}\", and pushed to remote.";
        $title = 'Released, Merged & Pushed';
    } elseif ($gitPushed) {
        $msg = "Version v{$versionNumber} released and pushed \"{$mainBranch}\" to remote." . ($gitNotice ? " {$gitNotice}" : '');
        $title = 'Released & Pushed';
    } elseif ($gitMerged) {
        $msg = "Version v{$versionNumber} released and merged \"{$resolvedSourceBranch}\" into \"{$mainBranch}\"." . ($gitNotice ? " {$gitNotice}" : '');
        $title = 'Released & Merged';
    } elseif ($gitNotice !== null) {
        $msg = "Version v{$versionNumber} marked Active (Released). {$gitNotice}";
        $title = 'Version Released';
    } else {
        $msg = "Version v{$versionNumber} marked Active (Released).";
        $title = 'Version Released';
    }

    sendReleaseJson([
        'success' => true,
        'title' => $title,
        'message' => $msg,
        'version_number' => $versionNumber,
        'main_branch' => $mainBranch,
        'source_branch' => $resolvedSourceBranch,
        'git_merged' => $gitMerged,
        'git_pushed' => $gitPushed,
        'git_output' => $gitOutput,
    ]);
} catch (Throwable $e) {
    $errMsg = 'Release error: ' . $e->getMessage();
    $detail = $e->getFile() . ':' . $e->getLine() . "\n" . $e->getTraceAsString();
    $logPath = logReleaseFailure($logEnabled, [
        'project_id' => $projectId,
        'version_id' => $versionId,
        'version_number' => $versionNumber,
        'source_branch' => $resolvedSourceBranch,
        'main_branch' => $mainBranch,
        'message' => $errMsg,
        'error_detail' => $detail,
    ]);
    sendReleaseJson([
        'success' => false,
        'message' => $errMsg,
        'error_detail' => $detail,
        'logged' => $logPath !== null,
        'log_path' => $logPath,
    ]);
}
