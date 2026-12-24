<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$rawPath = isset($_POST['backup_dir']) ? trim((string) $_POST['backup_dir']) : '';
$databaseBackup = new DatabaseBackup();
$result = $databaseBackup->setConfiguredDumpDir($rawPath);

echo json_encode($result);
