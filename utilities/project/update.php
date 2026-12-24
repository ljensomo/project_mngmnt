<?php

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id'], $_POST['name'], $_POST['description']]);

$phaseId = isset($_POST['phase']) && is_numeric($_POST['phase']) && (int) $_POST['phase'] > 0
    ? (int) $_POST['phase']
    : 1;
$status = ($phaseId === 7) ? 3 : 1;
$startDate = isset($_POST['start_date']) && trim($_POST['start_date']) !== '' ? trim($_POST['start_date']) : null;

$projectId = intval($_POST['id']);
$existingProject = (new Project())->getById($projectId);
$existingIcon = $existingProject['project_icon'] ?? null;

$iconRes = Project::resolveIconSubmission(
    $_FILES['project_icon_file'] ?? null,
    $_POST['project_icon'] ?? null,
    $existingIcon,
    !empty($_POST['clear_project_icon'])
);
if (!$iconRes['success']) {
    exit(json_encode(['success' => false, 'message' => $iconRes['message']]));
}

$project = new Project();
$project->setId($projectId);
$project->setName(trim($_POST['name']));
$project->setDescription(trim($_POST['description']));
$project->setProjectType($_POST['project_type'] ?? 'Personal');
$project->setPhaseId($phaseId);
$project->setStatus($status);
$project->setStartDate($startDate);
$project->setRepoPath($_POST['repo_path'] ?? null);
$project->setMainBranch($_POST['main_branch'] ?? 'main');
$project->setProjectIcon($iconRes['value']);

if ($project->update()) {
    echo json_encode(['success' => true, 'message' => 'Project (' . htmlspecialchars($_POST['name']) . ') has been updated successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update project.']);
}
