<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectTech.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['technology'], $_POST['project-id']]);

$iconRes = ProjectTech::resolveIconSubmission(
    $_FILES['tech_icon_file'] ?? null,
    $_POST['icon'] ?? null,
    null,
    !empty($_POST['clear_tech_icon'])
);

if (!$iconRes['success']) {
    exit(json_encode(['success' => false, 'message' => $iconRes['message']]));
}

$tech = new ProjectTech($_POST['project-id']);
$tech->setTechnology($_POST['technology']);
$tech->setDescription($_POST['description'] ?? '');
$tech->setType($_POST['type'] ?? 'Other');
$tech->setIcon($iconRes['value']);

if ($tech->add()) {
    echo json_encode(['success' => true, 'message' => 'Technology "' . trim($_POST['technology']) . '" has been added successfully.']);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to add technology.']);
}
