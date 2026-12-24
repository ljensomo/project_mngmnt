<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/ProjectStakeholder.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_GET['pid']) ? intval($_GET['pid']) : 0;

$stakeholder = new ProjectStakeholder();
$suggestions = $stakeholder->getSuggestions($projectId);

echo json_encode([
    'success' => true,
    'data' => $suggestions
]);
