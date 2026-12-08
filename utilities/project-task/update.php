<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectTask.php';
require_once '../../Class/TaskHistory.php';
require_once '../../Class/TaskAttachment.php';
require_once '../../utilities/utilities.php';
require_once '../../Class/TaskStatus.php';

isValidRequest([$_POST['task_id'], $_POST['task'], $_POST['description']]);

$project_id = isset($_POST['project_id']) ? intval($_POST['project_id']) : null;
$userId = isset($_SESSION['user']['id']) ? intval($_SESSION['user']['id']) : 1;
$assignee = isset($_POST['assignee']) && trim($_POST['assignee']) !== '' ? intval($_POST['assignee']) : null;
$reportedBy = isset($_POST['reported_by']) && trim($_POST['reported_by']) !== '' ? trim($_POST['reported_by']) : null;
$typeId = intval($_POST['type']);
$isCodeTask = in_array($typeId, [1, 2, 3], true); // 1=Feature, 2=Bug, 3=Improvement
$moduleId = $isCodeTask && isset($_POST['module_id']) && trim($_POST['module_id']) !== '' ? intval($_POST['module_id']) : null;
$featureId = $isCodeTask && isset($_POST['feature_id']) && trim($_POST['feature_id']) !== '' ? intval($_POST['feature_id']) : null;

$task = new ProjectTask($project_id);
$task->setId($_POST['task_id']);
$task->setType($typeId);
$task->setModuleId($moduleId);
$task->setFeatureId($featureId);
$task->setTaskName($_POST['task']);
$task->setDescription($_POST['description']);
$task->setAssignedTo($assignee);
$task->setReportedBy($reportedBy);
$task->setStatus($_POST['status']);

// old task data for history
$oldTask = new ProjectTask();
$taskData = $oldTask->getById($_POST['task_id']);

if ($task->update()) {
    if ($_POST['task'] != $taskData['task']) {
        $history = new TaskHistory($_POST['task_id']);
        $history->setDescription('Task name changed from "' . $taskData['task'] . '" to "' . $_POST['task'] . '".');
        $history->setType(2);
        $history->setCreatedBy($userId);
        $history->add();
    }

    if ($_POST['description'] != $taskData['description']) {
        $history = new TaskHistory($_POST['task_id']);
        $history->setDescription('Task description changed from "' . $taskData['description'] . '" to "' . $_POST['description'] . '".');
        $history->setType(2);
        $history->setCreatedBy($userId);
        $history->add();
    }

    if ($assignee != $taskData['assigned_to']) {
        $history = new TaskHistory($_POST['task_id']);
        $fromUser = $taskData['assigned_to'] ? 'user#' . $taskData['assigned_to'] : 'Unassigned';
        $toUser = $assignee ? 'user#' . $assignee : 'Unassigned';
        $history->setDescription('Task assigned to changed from ' . $fromUser . ' to ' . $toUser . '.');
        $history->setType(2);
        $history->setCreatedBy($userId);
        $history->add();
    }

    if ($reportedBy != ($taskData['reported_by'] ?? null)) {
        $history = new TaskHistory($_POST['task_id']);
        $fromRep = !empty($taskData['reported_by']) ? $taskData['reported_by'] : 'None';
        $toRep = $reportedBy ? $reportedBy : 'None';
        $history->setDescription('Reported by changed from "' . $fromRep . '" to "' . $toRep . '".');
        $history->setType(2);
        $history->setCreatedBy($userId);
        $history->add();
    }

    if ($_POST['status'] != $taskData['status']) {
        $history = new TaskHistory($_POST['task_id']);
        $history->setDescription('Task status changed from "' . getStatusName($taskData['status']) . '" to "' . getStatusName($_POST['status']) . '".');
        $history->setType(2);
        $history->setCreatedBy($userId);
        $history->add();
    }

    if (!empty($_FILES['attachments'])) {
        TaskAttachment::handleUploads(intval($_POST['task_id']), $_FILES['attachments'], $userId);
    }

    echo json_encode(['success' => true, 'message' => 'Task (' . htmlspecialchars($_POST['task']) . ') has been updated successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update task.']);
}
