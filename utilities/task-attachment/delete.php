<?php

require_once '../../Class/Database.php';
require_once '../../Class/TaskAttachment.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id']]);

$attachment = new TaskAttachment();
if ($attachment->deleteById(intval($_POST['id']))) {
    echo json_encode(['success' => true, 'message' => 'Attachment removed.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to remove attachment.']);
}
