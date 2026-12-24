<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_POST['project_id']) ? intval($_POST['project_id']) : 0;
$action = isset($_POST['action']) ? trim($_POST['action']) : '';

if ($projectId <= 0 || $action === '') {
    exit(json_encode(['success' => false, 'message' => 'Invalid Git request.']));
}

$project = new Project();
$projectData = $project->getById($projectId);
if (!$projectData) {
    exit(json_encode(['success' => false, 'message' => 'Project not found.']));
}

$params = [
    'files' => isset($_POST['files']) && is_array($_POST['files']) ? $_POST['files'] : [],
    'file' => $_POST['file'] ?? '',
    'untracked' => !empty($_POST['untracked']),
    'message' => $_POST['message'] ?? '',
    'stage_all' => !empty($_POST['stage_all']),
    'branch' => $_POST['branch'] ?? ''
];

$result = ProjectGit::runAction($projectData['repo_path'] ?? '', $action, $params);
echo json_encode($result);
