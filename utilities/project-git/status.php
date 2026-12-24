<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_GET['pid']) ? intval($_GET['pid']) : 0;
if ($projectId <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid project ID.']));
}

$project = new Project();
$projectData = $project->getById($projectId);

if (!$projectData) {
    exit(json_encode(['success' => false, 'message' => 'Project not found.']));
}

$statusData = ProjectGit::getStatus($projectData['repo_path'] ?? '');

echo json_encode([
    'success' => true,
    'data' => $statusData
]);
