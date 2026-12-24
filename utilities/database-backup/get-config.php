<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$databaseBackup = new DatabaseBackup();

echo json_encode([
    'success' => true,
    'data' => $databaseBackup->getBackupDirectoryStatus(),
]);
