<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectNote.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id']]);

$note = new ProjectNote();
if ($note->deleteById(intval($_POST['id']))) {
    echo json_encode(['success' => true, 'message' => 'Note deleted successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to delete note.']);
}
