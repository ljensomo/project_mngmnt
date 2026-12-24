<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectStatus.php';
require_once '../../Class/ProjectTask.php';
require_once '../../Class/PhaseRequirement.php';
require_once '../../Class/ProjectMilestone.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['name'], $_POST['description']]);

$isFinished = !empty($_POST['is_finished']);
$phaseId = isset($_POST['phase']) && is_numeric($_POST['phase']) && (int) $_POST['phase'] > 0
    ? (int) $_POST['phase']
    : 1;

if ($isFinished) {
    $phaseId = 7; // Closed
}

$isCompletedProject = $isFinished || $phaseId === 7;
$status = $isCompletedProject ? 3 : 1;
$dateCompleted = $isCompletedProject ? date('Y-m-d H:i:s') : null;
$startDate = isset($_POST['start_date']) && trim($_POST['start_date']) !== '' ? trim($_POST['start_date']) : null;

$iconRes = Project::resolveIconSubmission(
    $_FILES['project_icon_file'] ?? null,
    $_POST['project_icon'] ?? null,
    null,
    !empty($_POST['clear_project_icon'])
);
if (!$iconRes['success']) {
    exit(json_encode(['success' => false, 'message' => $iconRes['message']]));
}

$project = new Project();
$project->setName($_POST['name']);
$project->setDescription($_POST['description']);
$project->setProjectType($_POST['project_type'] ?? 'Personal');
$project->setPhaseId($phaseId);
$project->setStatus($status);
$project->setIsPinned(!empty($_POST['is_pinned']));
$project->setSortOrder($project->getNextTopSortOrder());
$project->setStartDate($startDate);
$project->setRepoPath($_POST['repo_path'] ?? null);
$project->setMainBranch($_POST['main_branch'] ?? 'main');
$project->setProjectIcon($iconRes['value']);
$project->setDateCompleted($dateCompleted);
$project->setCreatedBy($_SESSION['user']['id']);

if ($project->add()) {
    $projectId = $project->getLastInsertedId();

    if (!$isCompletedProject) {
        $requirement = new PhaseRequirement();
        $requirement->setPhaseId($phaseId);
        $requirement->generateTasksForPhase($projectId);
    }

    $milestone = new ProjectMilestone($projectId);
    $milestone->generateMilestones($phaseId, $isCompletedProject);

    $projectStatus = new ProjectStatus();
    $phaseInfo = $projectStatus->getById($phaseId);
    $phaseName = $phaseInfo ? $phaseInfo['phase'] : ($isCompletedProject ? 'Closed' : 'Planning');

    echo json_encode([
        'success' => true,
        'message' => 'Project "' . htmlspecialchars($_POST['name']) . '" has been created with status "' . htmlspecialchars($phaseName) . '".'
    ]);
} else {
    echo json_encode([
        'success' => false,
        'message' => 'Unable to initialize project. Please verify that all required fields are provided and try again.'
    ]);
}
