<?php

class ProjectTech extends Database {

    const TABLE_NAME = 'project_techs';
    const COLUMNS = [
        'id',
        'technology',
        'icon',
        'date_created'
    ];

    private static $iconColumnChecked = false;

    private $id;
    private $project_id;
    private $technology;
    private $description;
    private $type;
    private $icon;

    public function __construct($project_id = null) {
        parent::__construct(self::TABLE_NAME, self::COLUMNS);

        $this->ensureIconColumn();
        $this->setProjectId($project_id);
    }

    private function ensureIconColumn(): void {
        if (self::$iconColumnChecked) {
            return;
        }
        self::$iconColumnChecked = true;
        if (!$this->conn) {
            $this->connect();
        }
        if (!$this->conn) {
            return;
        }
        $stmt = $this->conn->query("SHOW COLUMNS FROM " . self::TABLE_NAME . " LIKE 'icon'");
        if ($stmt && $stmt->fetch(PDO::FETCH_ASSOC) === false) {
            $this->conn->exec("ALTER TABLE " . self::TABLE_NAME . " ADD COLUMN icon VARCHAR(255) NULL DEFAULT NULL AFTER type");
        }
    }

    public function setId($id) {
        $this->id = $id;
    }

    public function setProjectId($project_id) {
        $this->project_id = $project_id;
    }

    public function setTechnology($technology) {
        $this->technology = $technology;
    }

    public function setDescription($description) {
        $this->description = $description;
    }

    public function setType($type) {
        $this->type = $type;
    }

    public function setIcon($icon) {
        $val = $icon !== null ? trim((string) $icon) : '';
        $this->icon = $val === '' ? null : $val;
    }

    private static function deleteUploadedIconFile(?string $iconValue): void {
        $iconValue = trim((string) ($iconValue ?? ''));
        if ($iconValue === '' || strpos($iconValue, 'uploads/tech_icons/') !== 0) {
            return;
        }
        $fullPath = dirname(__DIR__) . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $iconValue);
        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
    }

    public static function isValidIconClass(string $value): bool {
        return (bool) preg_match('/^(fas|far|fab|fa-solid|fa-regular|fa-brands)\s+fa-[a-z0-9-]+$/', $value);
    }

    public static function resolveIconSubmission(?array $file, ?string $iconValue, ?string $existingIcon = null, bool $clearRequested = false): array {
        // 1. Uploaded custom image takes priority
        if ($file && isset($file['error']) && $file['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($file['error'] !== UPLOAD_ERR_OK) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Image upload failed (error code ' . (int) $file['error'] . ').'];
            }
            $maxBytes = 2 * 1024 * 1024;
            if ((int) ($file['size'] ?? 0) > $maxBytes) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Technology icon image must be 2 MB or smaller.'];
            }

            $ext = strtolower(pathinfo((string) ($file['name'] ?? ''), PATHINFO_EXTENSION));
            $allowedExt = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];
            if (!in_array($ext, $allowedExt, true)) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Unsupported image format. Use PNG, JPG, GIF, WebP, or SVG.'];
            }

            if (function_exists('finfo_open')) {
                $finfo = @finfo_open(FILEINFO_MIME_TYPE);
                $mime = $finfo ? @finfo_file($finfo, $file['tmp_name']) : null;
                if ($finfo) @finfo_close($finfo);
                $allowedMime = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml', 'text/plain', 'text/xml'];
                if ($mime && !in_array($mime, $allowedMime, true)) {
                    return ['success' => false, 'value' => $existingIcon, 'message' => 'Uploaded file is not a valid image.'];
                }
            }

            $targetDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'tech_icons';
            if (!is_dir($targetDir) && !@mkdir($targetDir, 0775, true)) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Unable to create tech_icons upload directory.'];
            }

            $filename = 'tech_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
            $destPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
            if (!@move_uploaded_file($file['tmp_name'], $destPath)) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Failed to save uploaded technology icon.'];
            }

            self::deleteUploadedIconFile($existingIcon);
            return ['success' => true, 'value' => 'uploads/tech_icons/' . $filename, 'message' => ''];
        }

        // 2. Explicit reset to default/auto icon
        if ($clearRequested) {
            self::deleteUploadedIconFile($existingIcon);
            return ['success' => true, 'value' => null, 'message' => ''];
        }

        // 3. FontAwesome icon class or preserved uploaded path
        $trimmed = trim(preg_replace('/\s+/', ' ', (string) ($iconValue ?? '')));
        if ($trimmed !== '') {
            if (self::isValidIconClass($trimmed)) {
                if ($existingIcon !== $trimmed) {
                    self::deleteUploadedIconFile($existingIcon);
                }
                return ['success' => true, 'value' => $trimmed, 'message' => ''];
            }
            if ($existingIcon !== null && $trimmed === $existingIcon) {
                return ['success' => true, 'value' => $existingIcon, 'message' => ''];
            }
            return ['success' => false, 'value' => $existingIcon, 'message' => 'Invalid icon class format.'];
        }

        return ['success' => true, 'value' => null, 'message' => ''];
    }

    public function add() {
        return $this->sqlInsert([
            'project_id' => $this->project_id,
            'technology' => $this->technology,
            'description' => $this->description,
            'type' => $this->type,
            'icon' => $this->icon
        ]);
    }

    public function update() {
        return $this->sqlUpdate([
            'technology' => $this->technology,
            'description' => $this->description,
            'type' => $this->type,
            'icon' => $this->icon,
            'id' => $this->id
        ]);
    }

    public function deleteById($id) {
        $existing = $this->getById($id);
        $deleted = $this->sqlDelete($id);
        if ($deleted && $existing && !empty($existing['icon'])) {
            self::deleteUploadedIconFile((string) $existing['icon']);
        }
        return $deleted;
    }

    public function getProjectTechs(){
        return $this->sqlSelect([
                'project_techs.id',
                'project_techs.technology',
                'project_techs.description',
                'project_techs.type',
                'project_techs.icon',
                'project_techs.date_created'
            ])->where([
                'column_name' => 'project_id',
                'operator' => '=',
                'value' => $this->project_id
            ])->getAll();
    }

    public function getById($id) {
        $this->setDefaultQuery();
        return $this->sqlFetchById($id);
    }
}
