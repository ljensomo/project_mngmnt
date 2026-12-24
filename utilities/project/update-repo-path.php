<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectGit.php';
require_once '../../utilities/utilities.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_POST['id']) ? intval($_POST['id']) : 0;
if ($projectId <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid project ID.']));
}

$rawPath = isset($_POST['repo_path']) ? trim((string) $_POST['repo_path']) : '';
$repoPath = $rawPath !== '' ? $rawPath : null;

$project = new Project();
$updated = $project->updateRepoPath($projectId, $repoPath);

if ($updated) {
    $status = ProjectGit::inspectPath($repoPath ?? '');
    $msg = $repoPath === null
        ? 'Local repository path cleared.'
        : ($status['is_git']
            ? 'Local Git repository folder configured.'
            : 'Local folder path saved.');
    echo json_encode([
        'success' => true,
        'message' => $msg,
        'repo_path' => $repoPath,
        'repo_status' => $status,
    ]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update local repository path.']);
}
