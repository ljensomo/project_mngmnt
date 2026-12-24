<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_POST['id']) ? intval($_POST['id']) : 0;
if ($projectId <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid project ID.']));
}

$rawBranch = isset($_POST['main_branch']) ? trim((string) $_POST['main_branch']) : '';
$mainBranch = $rawBranch !== '' ? $rawBranch : 'main';

if (!ProjectGit::isValidBranchName($mainBranch)) {
    exit(json_encode(['success' => false, 'message' => 'Invalid branch name. Use letters, numbers, ., _, /, or -.']));
}

$project = new Project();
if ($project->updateMainBranch($projectId, $mainBranch)) {
    echo json_encode([
        'success' => true,
        'message' => "Main branch set to \"{$mainBranch}\".",
        'main_branch' => $mainBranch,
    ]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update main branch setting.']);
}
