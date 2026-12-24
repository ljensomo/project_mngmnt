<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$path = $_GET['path'] ?? ($_POST['path'] ?? '');
$info = ProjectGit::inspectPath($path);

echo json_encode([
    'success' => true,
    'data' => $info
]);
