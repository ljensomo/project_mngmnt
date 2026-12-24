<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$databaseBackup = new DatabaseBackup();

if ($databaseBackup->generateDatabaseDump()) {
    $status = $databaseBackup->getBackupDirectoryStatus();
    echo json_encode([
        'success' => true,
        'message' => 'Database backup saved to ' . $status['path'],
    ]);
} else {
    $err = $databaseBackup->getLastError();
    echo json_encode([
        'success' => false,
        'message' => $err !== '' ? ('Backup failed: ' . $err) : 'Failed to generate database backup.',
    ]);
}
