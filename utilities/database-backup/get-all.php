<?php

require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';
require_once '../../utilities/utilities.php';

$databaseBackup = new DatabaseBackup();
$backups = $databaseBackup->getBackups();

foreach ($backups as &$backup) {
    $diskPath = DatabaseBackup::resolveBackupFilePath(
        (string) ($backup['file_path'] ?? ''),
        (string) ($backup['file_name'] ?? '')
    );
    $backup['file_size'] = formatBytes((float) ($backup['file_size'] ?? 0));
    $backup['file_exists'] = ($diskPath !== null && is_file($diskPath));
    $backup['storage_dir'] = dirname((string) ($backup['file_path'] ?? 'database_dumps'));
    $backup['download_url'] = 'utilities/database-backup/download.php?id=' . intval($backup['id']);
}

echo json_encode(['data' => $backups]);
