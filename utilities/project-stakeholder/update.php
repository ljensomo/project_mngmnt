<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectStakeholder.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['id'], $_POST['name']]);

$stakeholder = new ProjectStakeholder();
$stakeholder->setId(intval($_POST['id']));
$stakeholder->setName(trim($_POST['name']));
$stakeholder->setRole(isset($_POST['role']) && trim($_POST['role']) !== '' ? trim($_POST['role']) : null);
$stakeholder->setEmail(isset($_POST['email']) && trim($_POST['email']) !== '' ? trim($_POST['email']) : null);
$stakeholder->setStatus($_POST['status'] ?? 'Active');

if ($stakeholder->update()) {
    echo json_encode(['success' => true, 'message' => 'Stakeholder updated successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update stakeholder.']);
}
