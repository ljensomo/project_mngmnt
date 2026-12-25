<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectVersion.php';
require_once '../../Class/ProjectGit.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['project-id']]);

$projectId = intval($_POST['project-id']);
$version = new ProjectVersion($projectId);
$versionType = $_POST['version_bump_type'] ?? 3; // Default to patch if not provided
$version->setVersionType($versionType);

$targetVersionNumber = '1.0.0';

if ($version->hasVersion()) {
    $latestVersion = $version->getLatestVersion();

    if (in_array($latestVersion['status'], [1, 2])) {
        switch ($latestVersion['status']) {
            case 1:
                $message = 'Cannot create version. The latest version is still in development.';
                break;
            case 2:
                $message = 'Cannot create version. The latest version is ready for release.';
                break;
        }
        echo json_encode(['success' => false, 'message' => $message]);
        exit;
    }

    $currentVersionNumber = $latestVersion['version_number'];
    $vParts = explode('.', $currentVersionNumber);

    $major = (int)($vParts[0] ?? 0);
    $minor = (int)($vParts[1] ?? 0);
    $patch = (int)($vParts[2] ?? 0);

    switch (strtolower((string)$versionType)) {
        case '1': // Major version increment
            $major++;
            $minor = 0;
            $patch = 0;
            break;

        case '2': // Minor version increment
            $minor++;
            $patch = 0;
            break;

        case '3': // Patch version increment
        default:
            $patch++;
            break;
    }

    $targetVersionNumber = "{$major}.{$minor}.{$patch}";
}

$version->setVersionNumber($targetVersionNumber);
$version->setTargetDateRelease($_POST['release_date'] ?? '');
$version->setRemarks($_POST['remarks'] ?? '');
$statusVal = isset($_POST['status']) && $_POST['status'] !== '' ? intval($_POST['status']) : 1;
$version->setStatus($statusVal);

if (!$version->add()) {
    echo json_encode(['success' => false, 'message' => 'Failed to create version.']);
    exit;
}

$createBranchRequested = !empty($_POST['create_git_branch']);
$requestedBranch = isset($_POST['git_branch']) ? trim((string)$_POST['git_branch']) : '';
$branchName = $requestedBranch !== '' ? $requestedBranch : ('v' . $targetVersionNumber);

$gitCreated = false;
$gitWarning = null;
$gitOutput = '';

if ($createBranchRequested) {
    $projectModel = new Project();
    $projectData = $projectModel->getById($projectId);
    $repoPath = trim((string)($projectData['repo_path'] ?? ''));
    $repoInfo = ProjectGit::inspectPath($repoPath);

    if (!$repoInfo['configured'] || !$repoInfo['is_git']) {
        $gitWarning = $repoInfo['configured']
            ? $repoInfo['message']
            : 'No local Git repository is configured for this project.';
    } elseif (!ProjectGit::isValidBranchName($branchName)) {
        $gitWarning = "Invalid Git branch name \"{$branchName}\". Branch creation skipped.";
    } elseif (ProjectGit::branchExists($repoInfo['resolved_path'], $branchName)) {
        $gitWarning = "Git branch \"{$branchName}\" already exists.";
    } else {
        $gitRes = ProjectGit::runAction($repoInfo['resolved_path'], 'create_branch', ['branch' => $branchName]);
        $gitOutput = $gitRes['output'] ?? '';
        if (!empty($gitRes['success'])) {
            $gitCreated = true;
        } else {
            $gitWarning = $gitOutput !== '' ? $gitOutput : ($gitRes['message'] ?? 'Failed to create Git branch.');
        }
    }
}

$response = [
    'success' => true,
    'version_number' => $targetVersionNumber,
    'git_branch' => $createBranchRequested ? $branchName : null,
    'git_created' => $gitCreated,
    'git_warning' => $gitWarning,
];

if ($gitCreated) {
    $response['title'] = 'Version & Branch Created';
    $response['message'] = "Version v{$targetVersionNumber} created and checked out branch \"{$branchName}\".";
} elseif ($gitWarning !== null) {
    $response['toastType'] = 'warning';
    $response['title'] = 'Version Saved (Git Notice)';
    $response['message'] = "Version v{$targetVersionNumber} saved, but Git branch was not created: {$gitWarning}";
} else {
    $response['message'] = "Version v{$targetVersionNumber} created successfully.";
}

echo json_encode($response);
