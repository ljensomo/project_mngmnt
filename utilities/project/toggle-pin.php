<?php

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id']]);

$project = new Project();
$newPinState = $project->togglePin(intval($_POST['id']));

if ($newPinState !== null) {
    echo json_encode([
        'success' => true,
        'is_pinned' => $newPinState,
        'message' => $newPinState === 1 ? 'Project pinned to top.' : 'Project unpinned.'
    ]);
} else {
    echo json_encode(['success' => false, 'message' => 'Project not found.']);
}
