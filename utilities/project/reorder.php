<?php

require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../utilities/utilities.php';

$project = new Project();

if (isset($_POST['id'], $_POST['direction']) && in_array($_POST['direction'], ['up', 'down'], true)) {
    if ($project->moveProjectOrder(intval($_POST['id']), $_POST['direction'])) {
        echo json_encode(['success' => true, 'message' => 'Project order updated.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to update project order.']);
    }
    exit;
}

if (isset($_POST['order']) && is_array($_POST['order'])) {
    if ($project->reorderProjects($_POST['order'])) {
        echo json_encode(['success' => true, 'message' => 'Project order updated.']);
    } else {
        echo json_encode(['success' => false, 'message' => 'Failed to save project order.']);
    }
    exit;
}

echo json_encode(['success' => false, 'message' => 'Invalid order payload.']);
