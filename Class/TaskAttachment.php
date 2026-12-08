<?php

class TaskAttachment extends Database {

    const TABLE_NAME = 'task_attachments';
    const COLUMNS = [
        'id',
        'task_id',
        'file_name',
        'file_path',
        'file_size',
        'uploaded_by',
        'date_created'
    ];

    const ALLOWED_EXTENSIONS = [
        'jpg', 'jpeg', 'png', 'gif', 'webp',
        'pdf', 'txt', 'md', 'csv', 'log', 'json', 'sql',
        'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip'
    ];

    const MAX_FILE_SIZE = 10485760; // 10 MB

    private $id;
    private $task_id;
    private $file_name;
    private $file_path;
    private $file_size;
    private $uploaded_by;

    public function __construct($task_id = null) {
        parent::__construct(self::TABLE_NAME, self::COLUMNS);
        if ($task_id !== null) {
            $this->task_id = $task_id;
        }
    }

    public function setTaskId($task_id) {
        $this->task_id = $task_id;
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

    public function setUploadedBy($uploaded_by) {
        $this->uploaded_by = $uploaded_by;
    }

    public function add() {
        return $this->sqlInsert([
            'task_id' => $this->task_id,
            'file_name' => $this->file_name,
            'file_path' => $this->file_path,
            'file_size' => $this->file_size,
            'uploaded_by' => $this->uploaded_by
        ]);
    }

    public function getByTaskId($task_id) {
        return $this->sqlSelect([
                'CONCAT(users.first_name, " ", users.last_name) AS uploaded_by_name'
            ])
            ->join('users', 'users.id = task_attachments.uploaded_by', 'LEFT JOIN')
            ->where([
                'column_name' => 'task_attachments.task_id',
                'operator' => '=',
                'value' => $task_id
            ])
            ->orderBy('task_attachments.id', 'DESC')
            ->getAll();
    }

    public function getById($id) {
        return $this->sqlFetchById($id);
    }

    public function deleteById($id) {
        $record = $this->getById($id);
        if ($record && !empty($record['file_path'])) {
            $fullPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $record['file_path']);
            if (is_file($fullPath)) {
                @unlink($fullPath);
            }
        }
        return $this->sqlDelete($id);
    }

    /**
     * Processes one or more uploaded files from $_FILES for a task.
     *
     * @param int $taskId
     * @param array $filesInput $_FILES['attachments'] entry
     * @param int $uploadedBy
     * @return array{saved: int, errors: string[]}
     */
    public static function handleUploads($taskId, $filesInput, $uploadedBy = 1) {
        $saved = 0;
        $errors = [];

        if (empty($filesInput) || empty($filesInput['name'])) {
            return ['saved' => 0, 'errors' => []];
        }

        $names = is_array($filesInput['name']) ? $filesInput['name'] : [$filesInput['name']];
        $tmpNames = is_array($filesInput['tmp_name']) ? $filesInput['tmp_name'] : [$filesInput['tmp_name']];
        $errCodes = is_array($filesInput['error']) ? $filesInput['error'] : [$filesInput['error']];
        $sizes = is_array($filesInput['size']) ? $filesInput['size'] : [$filesInput['size']];

        $uploadRelDir = 'uploads/task_attachments';
        $uploadAbsDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'task_attachments';
        if (!is_dir($uploadAbsDir)) {
            mkdir($uploadAbsDir, 0755, true);
        }

        foreach ($names as $idx => $origName) {
            $err = $errCodes[$idx] ?? UPLOAD_ERR_NO_FILE;
            if ($err === UPLOAD_ERR_NO_FILE || trim((string) $origName) === '') {
                continue;
            }
            if ($err !== UPLOAD_ERR_OK) {
                $errors[] = $origName . ': upload error.';
                continue;
            }

            $size = (int) ($sizes[$idx] ?? 0);
            if ($size > self::MAX_FILE_SIZE) {
                $errors[] = $origName . ': exceeds 10 MB limit.';
                continue;
            }

            $baseName = basename($origName);
            $ext = strtolower(pathinfo($baseName, PATHINFO_EXTENSION));
            if (!in_array($ext, self::ALLOWED_EXTENSIONS, true)) {
                $errors[] = $origName . ': unsupported file type.';
                continue;
            }

            $storedName = 'task_' . intval($taskId) . '_' . uniqid('', true) . '.' . $ext;
            $destAbs = $uploadAbsDir . DIRECTORY_SEPARATOR . $storedName;
            $tmpPath = $tmpNames[$idx] ?? '';

            if (!is_uploaded_file($tmpPath) || !move_uploaded_file($tmpPath, $destAbs)) {
                $errors[] = $origName . ': failed to save file.';
                continue;
            }

            $attachment = new self($taskId);
            $attachment->setTaskId($taskId);
            $attachment->setFileName($baseName);
            $attachment->setFilePath($uploadRelDir . '/' . $storedName);
            $attachment->setFileSize($size);
            $attachment->setUploadedBy($uploadedBy);

            if ($attachment->add()) {
                $saved++;
            } else {
                @unlink($destAbs);
                $errors[] = $origName . ': database save failed.';
            }
        }

        return ['saved' => $saved, 'errors' => $errors];
    }
}
