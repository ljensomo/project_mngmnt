<?php

require_once '../../Class/Database.php';
require_once '../../Class/TaskAttachment.php';
require_once '../../utilities/utilities.php';

$taskId = isset($_GET['tid']) ? intval($_GET['tid']) : 0;

$attachment = new TaskAttachment();
$rows = $attachment->getByTaskId($taskId);

$imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
$data = [];
foreach ($rows as $row) {
    $ext = strtolower(pathinfo($row['file_name'] ?? '', PATHINFO_EXTENSION));
    $row['formatted_size'] = formatBytes((int) ($row['file_size'] ?? 0));
    $row['is_image'] = in_array($ext, $imageExts, true);
    $data[] = $row;
}

echo json_encode(['success' => true, 'data' => $data]);
