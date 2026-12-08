<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectNote.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['project_id'], $_POST['notes']]);

$userId = isset($_SESSION['user']['id']) ? intval($_SESSION['user']['id']) : 1;

$note = new ProjectNote();
$note->setProjectId(intval($_POST['project_id']));
$note->setNotes(trim($_POST['notes']));
$note->setCreatedBy($userId);

if ($note->add()) {
    echo json_encode(['success' => true, 'message' => 'Project note posted successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to post project note.']);
}
