<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/TaskAttachment.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['task_id']]);

$taskId = intval($_POST['task_id']);
$userId = isset($_SESSION['user']['id']) ? intval($_SESSION['user']['id']) : 1;

if (empty($_FILES['attachments'])) {
    echo json_encode(['success' => false, 'message' => 'Please select at least one file to upload.']);
    exit;
}

$result = TaskAttachment::handleUploads($taskId, $_FILES['attachments'], $userId);

if ($result['saved'] > 0) {
    $msg = $result['saved'] . ' file' . ($result['saved'] > 1 ? 's' : '') . ' attached.';
    if (!empty($result['errors'])) {
        $msg .= ' Skipped: ' . implode(' ', $result['errors']);
    }
    echo json_encode(['success' => true, 'message' => $msg]);
} else {
    $errMsg = !empty($result['errors']) ? implode(' ', $result['errors']) : 'No files were uploaded.';
    echo json_encode(['success' => false, 'message' => $errMsg]);
}
