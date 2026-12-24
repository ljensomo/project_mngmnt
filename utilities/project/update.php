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

$project = new Project();
$project->setId(intval($_POST['id']));
$project->setName(trim($_POST['name']));
$project->setDescription(trim($_POST['description']));
$project->setProjectType($_POST['project_type'] ?? 'Personal');
$project->setPhaseId($phaseId);
$project->setStatus($status);
$project->setStartDate($startDate);
$project->setRepoPath($_POST['repo_path'] ?? null);
$project->setMainBranch($_POST['main_branch'] ?? 'main');

if ($project->update()) {
    echo json_encode(['success' => true, 'message' => 'Project (' . htmlspecialchars($_POST['name']) . ') has been updated successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update project.']);
}
