<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectNote.php';

$projectId = isset($_GET['pid']) ? intval($_GET['pid']) : 0;

$note = new ProjectNote();
$notes = $note->getByProjectId($projectId);

echo json_encode(['success' => true, 'data' => $notes]);
