<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectStakeholder.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id']]);

$stakeholder = new ProjectStakeholder();
if ($stakeholder->deleteById(intval($_POST['id']))) {
    echo json_encode(['success' => true, 'message' => 'Stakeholder removed successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to remove stakeholder.']);
}
