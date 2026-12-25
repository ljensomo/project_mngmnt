<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$id = isset($_POST['id']) ? intval($_POST['id']) : 0;
if ($id <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid backup ID.']));
}

$databaseBackup = new DatabaseBackup();
echo json_encode($databaseBackup->deleteBackupById($id));
