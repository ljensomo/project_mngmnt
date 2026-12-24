<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectVersion.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_POST['project_id']) ? intval($_POST['project_id']) : 0;
$versionId = isset($_POST['version_id']) ? intval($_POST['version_id']) : 0;

if ($projectId <= 0 || $versionId <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid project or version ID.']));
}

$versionModel = new ProjectVersion($projectId);
$versionData = $versionModel->getById($versionId);
if (!$versionData || intval($versionData['project_id'] ?? 0) !== $projectId) {
    exit(json_encode(['success' => false, 'message' => 'Version not found for this project.']));
}

$versionNumber = trim((string) ($versionData['version_number'] ?? ''));
$mergeRequested = !isset($_POST['merge_to_main']) || !empty($_POST['merge_to_main']);
$requestedSourceBranch = isset($_POST['source_branch']) ? trim((string) $_POST['source_branch']) : '';

$projectModel = new Project();
$projectData = $projectModel->getById($projectId);
if (!$projectData) {
    exit(json_encode(['success' => false, 'message' => 'Project not found.']));
}

$mainBranch = trim((string) ($projectData['main_branch'] ?? ''));
if ($mainBranch === '') {
    $mainBranch = 'main';
}

$repoPath = trim((string) ($projectData['repo_path'] ?? ''));
$repoInfo = ProjectGit::inspectPath($repoPath);

$gitMerged = false;
$gitNotice = null;
$gitOutput = '';
$resolvedSourceBranch = $requestedSourceBranch;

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
        $gitOutput = $mergeRes['output'] ?? '';

        if (empty($mergeRes['success'])) {
            echo json_encode([
                'success' => false,
                'message' => $mergeRes['message'] ?? 'Git merge failed. Version was not released.',
                'git_output' => $gitOutput,
            ]);
            exit;
        }

        $gitMerged = empty($mergeRes['already_on_target']);
        if (!empty($mergeRes['already_on_target'])) {
            $gitNotice = $mergeRes['message'];
        }
    }
}

$versionModel->deactivateOtherVersions();
$versionModel->setId($versionId);
$versionModel->setRemarks($versionData['remarks'] ?? '');
$versionModel->setTargetDateRelease($versionData['target_date_release'] ?: null);
$existingReleaseDate = trim((string) ($versionData['date_released'] ?? ''));
$releaseDate = ($existingReleaseDate !== '' && $existingReleaseDate !== '0000-00-00')
    ? $existingReleaseDate
    : date('Y-m-d');
$versionModel->setReleaseDate($releaseDate);
$versionModel->setStatus(3); // Active / Released

if (!$versionModel->update()) {
    echo json_encode(['success' => false, 'message' => 'Failed to mark version as released in database.']);
    exit;
}

if ($gitMerged) {
    $msg = "Version v{$versionNumber} released and merged \"{$resolvedSourceBranch}\" into \"{$mainBranch}\".";
    $title = 'Released & Merged';
} elseif ($gitNotice !== null) {
    $msg = "Version v{$versionNumber} marked Active (Released). {$gitNotice}";
    $title = 'Version Released';
} else {
    $msg = "Version v{$versionNumber} marked Active (Released).";
    $title = 'Version Released';
}

echo json_encode([
    'success' => true,
    'title' => $title,
    'message' => $msg,
    'version_number' => $versionNumber,
    'main_branch' => $mainBranch,
    'source_branch' => $resolvedSourceBranch,
    'git_merged' => $gitMerged,
    'git_output' => $gitOutput,
]);
