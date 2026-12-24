<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/DatabaseBackup.php';

if (!hasValidSession()) {
    http_response_code(401);
    exit('Unauthorized access.');
}

$id = isset($_GET['id']) ? intval($_GET['id']) : 0;
if ($id <= 0) {
    http_response_code(400);
    exit('Invalid backup ID.');
}

$databaseBackup = new DatabaseBackup();
$record = $databaseBackup->getById($id);

if (!$record) {
    http_response_code(404);
    exit('Backup record not found.');
}

$diskPath = DatabaseBackup::resolveBackupFilePath(
    (string) ($record['file_path'] ?? ''),
    (string) ($record['file_name'] ?? '')
);

if (!$diskPath || !is_file($diskPath)) {
    http_response_code(404);
    exit('Backup file does not exist on disk.');
}

$downloadName = basename((string) ($record['file_name'] ?: $diskPath));
header('Content-Description: File Transfer');
header('Content-Type: application/sql');
header('Content-Disposition: attachment; filename="' . str_replace('"', '', $downloadName) . '"');
header('Content-Length: ' . filesize($diskPath));
header('Cache-Control: no-store, must-revalidate');
readfile($diskPath);
exit;
