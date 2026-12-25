<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectTech.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['project_id'], $_POST['tech_id'], $_POST['technology'], $_POST['type']]);

$tech = new ProjectTech($_POST['project_id']);
$existing = $tech->getById($_POST['tech_id']);
$existingIcon = $existing['icon'] ?? null;

$iconRes = ProjectTech::resolveIconSubmission(
    $_FILES['tech_icon_file'] ?? null,
    $_POST['icon'] ?? null,
    $existingIcon,
    !empty($_POST['clear_tech_icon'])
);

if (!$iconRes['success']) {
    exit(json_encode(['success' => false, 'message' => $iconRes['message']]));
}

$tech->setId($_POST['tech_id']);
$tech->setTechnology($_POST['technology']);
$tech->setDescription($_POST['description'] ?? '');
$tech->setType($_POST['type']);
$tech->setIcon($iconRes['value']);

if ($tech->update()) {
    echo json_encode(['success' => true, 'message' => 'Technology "' . trim($_POST['technology']) . '" has been updated successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to update technology.']);
}
