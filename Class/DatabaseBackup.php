<?php

class DatabaseBackup extends Database {

    const TABLE_NAME = 'database_backups';
    const COLUMNS = [
        'id',
        'file_name',
        'file_path',
        'file_size',
    ];
    const SETTING_KEY_BACKUP_DIR = 'backup_directory';

    private $id;
    private $file_name;
    private $file_path;
    private $file_size;
    private $lastError = '';

    public function __construct() {
        parent::__construct(self::TABLE_NAME, self::COLUMNS);
    }

    public function setId($id) {
        $this->id = $id;
    }

    public function setFileName($file_name) {
        $this->file_name = $file_name;
    }

    public function setFilePath($file_path) {
        $this->file_path = $file_path;
    }

    public function setFileSize($file_size) {
        $this->file_size = $file_size;
    }

    public function getLastError(): string {
        return $this->lastError;
    }

    public static function getDefaultDumpDir(): string {
        return dirname(__DIR__) . DIRECTORY_SEPARATOR . 'database_dumps';
    }

    private function ensureSettingsTable(): void {
        if (!$this->conn) $this->connect();
        $this->conn->exec("
            CREATE TABLE IF NOT EXISTS system_settings (
                setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
                setting_value TEXT NULL,
                updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        ");
    }

    public function getConfiguredDumpDir(): ?string {
        $this->ensureSettingsTable();
        $stmt = $this->conn->prepare('SELECT setting_value FROM system_settings WHERE setting_key = ? LIMIT 1');
        $stmt->execute([self::SETTING_KEY_BACKUP_DIR]);
        $val = $stmt->fetchColumn();
        if ($val === false || $val === null || trim((string) $val) === '') {
            return null;
        }
        return trim((string) $val);
    }

    public function getBackupDirectoryStatus(): array {
        $defaultDir = self::getDefaultDumpDir();
        $configured = $this->getConfiguredDumpDir();
        $activeDir = $configured ?: $defaultDir;
        $isDefault = ($configured === null);

        if ($isDefault && !is_dir($defaultDir)) {
            @mkdir($defaultDir, 0775, true);
        }

        $resolved = realpath($activeDir) ?: $activeDir;
        $exists = is_dir($resolved);
        $writable = $exists && is_writable($resolved);

        if (!$exists) {
            $message = 'Configured backup directory does not exist.';
        } elseif (!$writable) {
            $message = 'Configured backup directory is not writable.';
        } else {
            $message = $isDefault ? 'Using default project backup folder.' : 'Using custom backup folder.';
        }

        return [
            'configured' => !$isDefault,
            'is_default' => $isDefault,
            'path' => $resolved,
            'default_path' => realpath($defaultDir) ?: $defaultDir,
            'exists' => $exists,
            'writable' => $writable,
            'message' => $message,
        ];
    }

    public function setConfiguredDumpDir(?string $path): array {
        $this->ensureSettingsTable();
        $trimmed = trim((string) ($path ?? ''));

        if ($trimmed === '') {
            $stmt = $this->conn->prepare('DELETE FROM system_settings WHERE setting_key = ?');
            $stmt->execute([self::SETTING_KEY_BACKUP_DIR]);
            return [
                'success' => true,
                'message' => 'Backup storage reset to default folder.',
                'data' => $this->getBackupDirectoryStatus(),
            ];
        }

        $resolved = realpath($trimmed);
        if (!$resolved || !is_dir($resolved)) {
            return [
                'success' => false,
                'message' => 'Selected folder does not exist on this machine.',
            ];
        }

        if (!is_writable($resolved)) {
            return [
                'success' => false,
                'message' => 'Selected folder is not writable by the server.',
            ];
        }

        $stmt = $this->conn->prepare('
            INSERT INTO system_settings (setting_key, setting_value)
            VALUES (?, ?)
            ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
        ');
        $ok = $stmt->execute([self::SETTING_KEY_BACKUP_DIR, $resolved]);

        return [
            'success' => (bool) $ok,
            'message' => $ok ? 'Backup storage folder updated.' : 'Failed to save backup folder setting.',
            'data' => $this->getBackupDirectoryStatus(),
        ];
    }

    public static function resolveBackupFilePath(string $storedPath, string $fileName = ''): ?string {
        $storedPath = trim($storedPath);
        if ($storedPath !== '' && is_file($storedPath)) {
            return realpath($storedPath) ?: $storedPath;
        }

        $projectRoot = dirname(__DIR__);
        if ($storedPath !== '') {
            $candidate = $projectRoot . DIRECTORY_SEPARATOR . ltrim(str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $storedPath), DIRECTORY_SEPARATOR);
            if (is_file($candidate)) {
                return realpath($candidate) ?: $candidate;
            }
        }

        if ($fileName !== '') {
            $fallback = self::getDefaultDumpDir() . DIRECTORY_SEPARATOR . basename($fileName);
            if (is_file($fallback)) {
                return realpath($fallback) ?: $fallback;
            }
        }

        return null;
    }

    private function resolveMysqlDumpBinary(): string {
        if (PHP_OS_FAMILY === 'Windows') {
            $candidates = [
                'C:\\xampp\\mysql\\bin\\mysqldump.exe',
                'C:\\xampp\\mariadb\\bin\\mysqldump.exe',
            ];
            foreach ($candidates as $bin) {
                if (is_file($bin)) {
                    return $bin;
                }
            }
        }
        return 'mysqldump';
    }

    function generateDatabaseDump(): bool {
        $this->lastError = '';
        $dirStatus = $this->getBackupDirectoryStatus();

        if (!$dirStatus['exists'] || !$dirStatus['writable']) {
            $this->lastError = $dirStatus['message'];
            return false;
        }

        $targetDir = $dirStatus['path'];
        $filename = 'backup_' . date('Ymd_His') . '.sql';
        $fullPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
        $mysqlDump = $this->resolveMysqlDumpBinary();

        $cmd = [
            $mysqlDump,
            '-h', $this->getHost(),
            '-u', $this->getUsername(),
        ];
        if ((string) $this->getPassword() !== '') {
            $cmd[] = '--password=' . $this->getPassword();
        }
        $cmd[] = '--result-file=' . $fullPath;
        $cmd[] = $this->getDatabaseName();

        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w'],
        ];
        $proc = @proc_open($cmd, $descriptors, $pipes, $targetDir);
        if (!is_resource($proc)) {
            $this->lastError = 'Unable to start mysqldump process.';
            return false;
        }

        fclose($pipes[0]);
        $stdout = stream_get_contents($pipes[1]);
        $stderr = stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $exitCode = proc_close($proc);

        if ($exitCode === 0 && is_file($fullPath)) {
            $storedPath = $dirStatus['is_default']
                ? ('database_dumps/' . $filename)
                : $fullPath;
            $this->saveBackupRecord($filename, $storedPath, (int) filesize($fullPath));
            return true;
        }

        @unlink($fullPath);
        $this->lastError = trim($stderr ?: $stdout) ?: 'mysqldump exited with an error.';
        error_log("Database dump failed. Return Code: $exitCode. Output: " . $this->lastError);
        return false;
    }

    public function saveBackupRecord($file_name, $storedPath = null, $fileSize = null) {
        $resolvedPath = $storedPath ?: ('database_dumps/' . $file_name);
        $diskPath = self::resolveBackupFilePath($resolvedPath, $file_name);
        $size = $fileSize !== null ? (int) $fileSize : ($diskPath ? (int) filesize($diskPath) : 0);

        return $this->sqlInsert([
            'file_name' => $file_name,
            'file_path' => $resolvedPath,
            'file_size' => $size,
        ]);
    }

    public function getBackups() {
        return $this->sqlSelect([
            self::TABLE_NAME . '.id',
            self::TABLE_NAME . '.file_name',
            self::TABLE_NAME . '.file_path',
            self::TABLE_NAME . '.file_size',
            self::TABLE_NAME . '.date_created',
        ])->orderBy(self::TABLE_NAME . '.id', 'DESC')->getAll();
    }

    public function getById($id) {
        $this->setDefaultQuery();
        return $this->sqlFetchById($id);
    }

    public function deleteBackupById(int $id): array {
        $record = $this->getById($id);
        if (!$record) {
            return ['success' => false, 'message' => 'Backup record not found.'];
        }

        $fileName = (string) ($record['file_name'] ?? ('#' . $id));
        $diskPath = self::resolveBackupFilePath(
            (string) ($record['file_path'] ?? ''),
            (string) ($record['file_name'] ?? '')
        );

        if ($diskPath !== null && is_file($diskPath)) {
            if (strtolower(pathinfo($diskPath, PATHINFO_EXTENSION)) !== 'sql') {
                return ['success' => false, 'message' => 'Refused to delete non-SQL file from disk.'];
            }
            if (!@unlink($diskPath) && is_file($diskPath)) {
                return ['success' => false, 'message' => 'Unable to delete backup file from disk.'];
            }
        }

        if ($this->sqlDelete($id)) {
            return [
                'success' => true,
                'message' => 'Backup "' . $fileName . '" deleted successfully.',
            ];
        }

        return ['success' => false, 'message' => 'Failed to delete backup record.'];
    }
}
