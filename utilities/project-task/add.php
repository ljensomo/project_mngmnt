<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectTask.php';
require_once '../../Class/Project.php';
require_once '../../Class/TaskAttachment.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['task'], $_POST['type'], $_POST['description']]);

$project_id = intval($_POST['project-id']);
$userId = isset($_SESSION['user']['id']) ? intval($_SESSION['user']['id']) : 1;
$typeId = intval($_POST['type']);
$isCodeTask = in_array($typeId, [1, 2, 3], true); // 1=Feature, 2=Bug, 3=Improvement

$project = new Project();
$project->setId($project_id);
$task_project = $project->getById($project_id);

$task = new ProjectTask($project_id);
$task->setPhaseId($task_project ? $task_project['phase_id'] : 1);
$task->setType($typeId);
$task->setModuleId($isCodeTask ? ($_POST['module_id'] ?? null) : null);
$task->setFeatureId($isCodeTask ? ($_POST['feature_id'] ?? null) : null);
$task->setTaskName(trim($_POST['task']));
$task->setDescription(trim($_POST['description']));
$task->setStatus(1);
$task->setAssignedTo($_POST['assign-to'] ?? null);
$task->setReportedBy($_POST['reported_by'] ?? null);
$task->setCreatedBy($userId);

if ($task->add()) {
    $taskId = $task->getLastInsertedId();
    $uploadResult = ['saved' => 0, 'errors' => []];

    if (!empty($_FILES['attachments'])) {
        $uploadResult = TaskAttachment::handleUploads($taskId, $_FILES['attachments'], $userId);
    }

    $msg = 'Task (' . htmlspecialchars($_POST['task']) . ') has been created successfully.';
    if ($uploadResult['saved'] > 0) {
        $msg .= ' ' . $uploadResult['saved'] . ' attachment' . ($uploadResult['saved'] > 1 ? 's' : '') . ' saved.';
    }
    if (!empty($uploadResult['errors'])) {
        $msg .= ' Skipped files: ' . implode(' ', $uploadResult['errors']);
    }

    echo json_encode(['success' => true, 'message' => $msg]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to create task.']);
}
