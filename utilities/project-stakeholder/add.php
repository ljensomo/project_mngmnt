<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectStakeholder.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['project_id'], $_POST['name']]);

$stakeholder = new ProjectStakeholder();
$stakeholder->setProjectId(intval($_POST['project_id']));
$stakeholder->setName(trim($_POST['name']));
$stakeholder->setRole(isset($_POST['role']) && trim($_POST['role']) !== '' ? trim($_POST['role']) : null);
$stakeholder->setEmail(isset($_POST['email']) && trim($_POST['email']) !== '' ? trim($_POST['email']) : null);
$stakeholder->setStatus($_POST['status'] ?? 'Active');

if ($stakeholder->add()) {
    echo json_encode(['success' => true, 'message' => 'Stakeholder added successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to add stakeholder.']);
}
