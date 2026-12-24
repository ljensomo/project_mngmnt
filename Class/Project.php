<?php

class Project extends Database {

    const TABLE_NAME = 'projects';
    const COLUMNS = [
        'id',
        'project_name',
        'description',
        'project_type',
        'status',
        'phase_id',
        'is_pinned',
        'sort_order',
        'start_date',
        'repo_path',
        'main_branch',
        'project_icon',
        'created_by',
        'date_created',
        'date_completed'
    ];

    private $id;
    private $name;
    private $description;
    private $project_type = 'Personal';
    private $status;
    private $phase_id;
    private $is_pinned = 0;
    private $sort_order = 0;
    private $start_date;
    private $repo_path;
    private $main_branch = 'main';
    private $project_icon;
    private $created_by;
    private $date_completed;
    private $select_columns = array();

    public function __construct() {
        parent::__construct(self::TABLE_NAME, self::COLUMNS);
    }

    public function setId($id) {
        $this->id = $id;
    }

    public function setName($name) {
        $this->name = $name;
    }

    public function setDescription($description) {
        $this->description = $description;
    }

    public function setProjectType($project_type) {
        $normalized = ucfirst(strtolower(trim((string) $project_type)));
        $this->project_type = in_array($normalized, ['Personal', 'Freelance'], true) ? $normalized : 'Personal';
    }

    public function setStatus($status) {
        $this->status = $status;
    }

    public function setPhaseId($phase_id) {
        $this->phase_id = $phase_id;
    }

    public function setIsPinned($is_pinned) {
        $this->is_pinned = $is_pinned ? 1 : 0;
    }

    public function setSortOrder($sort_order) {
        $this->sort_order = intval($sort_order);
    }

    public function setStartDate($start_date) {
        $this->start_date = $start_date;
    }

    public function setRepoPath($repo_path) {
        $val = $repo_path !== null ? trim((string) $repo_path) : '';
        $this->repo_path = $val === '' ? null : $val;
    }

    public function setMainBranch($main_branch) {
        $val = $main_branch !== null ? trim((string) $main_branch) : '';
        $this->main_branch = $val !== '' ? $val : 'main';
    }

    public function setProjectIcon($project_icon) {
        $val = $project_icon !== null ? trim((string) $project_icon) : '';
        $this->project_icon = $val === '' ? null : $val;
    }

    public function setCreatedBy($created_by) {
        $this->created_by = $created_by;
    }

    public function setDateCompleted($date_completed) {
        $this->date_completed = $date_completed;
    }

    public function getNextTopSortOrder() {
        if (!$this->conn) $this->connect();
        $stmt = $this->conn->query('SELECT COALESCE(MIN(sort_order), 1) - 1 FROM ' . self::TABLE_NAME);
        return (int) $stmt->fetchColumn();
    }

    public function add() {
        return $this->sqlInsert([
            'project_name' => $this->name,
            'description' => $this->description,
            'project_type' => $this->project_type,
            'status' => $this->status,
            'created_by' => $this->created_by,
            'phase_id' => $this->phase_id,
            'is_pinned' => $this->is_pinned,
            'sort_order' => $this->sort_order,
            'start_date' => $this->start_date,
            'repo_path' => $this->repo_path,
            'main_branch' => $this->main_branch,
            'project_icon' => $this->project_icon,
            'date_completed' => $this->date_completed
        ]);
    }

    public function update() {
        $fields = [
            'project_name' => $this->name,
            'description' => $this->description,
            'project_type' => $this->project_type,
            'status' => $this->status,
            'phase_id' => $this->phase_id,
            'start_date' => $this->start_date,
            'repo_path' => $this->repo_path,
            'main_branch' => $this->main_branch,
            'project_icon' => $this->project_icon,
            'date_completed' => ($this->status == 3 || $this->phase_id == 7) ? date('Y-m-d H:i:s') : null,
            'id' => $this->id
        ];

        return $this->sqlUpdate($fields);
    }

    private static function deleteUploadedIconFile(?string $iconValue): void {
        $iconValue = trim((string) ($iconValue ?? ''));
        if ($iconValue === '' || strpos($iconValue, 'uploads/project_icons/') !== 0) {
            return;
        }
        $projectRoot = dirname(__DIR__);
        $fullPath = $projectRoot . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $iconValue);
        if (is_file($fullPath)) {
            @unlink($fullPath);
        }
    }

    public static function resolveIconSubmission(?array $file, ?string $presetValue, ?string $existingIcon = null, bool $clearRequested = false): array {
        // 1. New uploaded image takes priority
        if ($file && isset($file['error']) && $file['error'] !== UPLOAD_ERR_NO_FILE) {
            if ($file['error'] !== UPLOAD_ERR_OK) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Image upload failed (error code ' . (int) $file['error'] . ').'];
            }
            $maxBytes = 3 * 1024 * 1024;
            if ((int) ($file['size'] ?? 0) > $maxBytes) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Project image must be 3 MB or smaller.'];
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

            $targetDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'project_icons';
            if (!is_dir($targetDir) && !@mkdir($targetDir, 0775, true)) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Unable to create project_icons upload directory.'];
            }

            $filename = 'proj_' . date('Ymd_His') . '_' . bin2hex(random_bytes(4)) . '.' . $ext;
            $destPath = $targetDir . DIRECTORY_SEPARATOR . $filename;
            if (!@move_uploaded_file($file['tmp_name'], $destPath)) {
                return ['success' => false, 'value' => $existingIcon, 'message' => 'Failed to save uploaded project image.'];
            }

            self::deleteUploadedIconFile($existingIcon);
            return ['success' => true, 'value' => 'uploads/project_icons/' . $filename, 'message' => ''];
        }

        // 2. Explicit reset back to initials
        if ($clearRequested) {
            self::deleteUploadedIconFile($existingIcon);
            return ['success' => true, 'value' => null, 'message' => ''];
        }

        // 3. FontAwesome preset icon (e.g. icon:fa-rocket)
        $trimmed = trim((string) ($presetValue ?? ''));
        if ($trimmed !== '') {
            if (preg_match('/^icon:fa-[a-z0-9-]+$/', $trimmed)) {
                if ($existingIcon !== $trimmed) {
                    self::deleteUploadedIconFile($existingIcon);
                }
                return ['success' => true, 'value' => $trimmed, 'message' => ''];
            }
            if ($existingIcon !== null && $trimmed === $existingIcon) {
                return ['success' => true, 'value' => $existingIcon, 'message' => ''];
            }
        }

        return ['success' => true, 'value' => $existingIcon, 'message' => ''];
    }

    public function deleteById($id) {
        return $this->sqlDelete($id);
    }

    public function updateRepoPath($id, $repoPath) {
        if (!$this->conn) $this->connect();
        $cleanPath = ($repoPath !== null && trim((string) $repoPath) !== '') ? trim((string) $repoPath) : null;
        $stmt = $this->conn->prepare('UPDATE ' . self::TABLE_NAME . ' SET repo_path = ? WHERE id = ?');
        return $stmt->execute([$cleanPath, intval($id)]);
    }

    public function updateMainBranch($id, $mainBranch) {
        if (!$this->conn) $this->connect();
        $clean = ($mainBranch !== null && trim((string) $mainBranch) !== '') ? trim((string) $mainBranch) : 'main';
        $stmt = $this->conn->prepare('UPDATE ' . self::TABLE_NAME . ' SET main_branch = ? WHERE id = ?');
        return $stmt->execute([$clean, intval($id)]);
    }

    public function togglePin($id) {
        if (!$this->conn) $this->connect();
        $stmt = $this->conn->prepare('SELECT is_pinned FROM ' . self::TABLE_NAME . ' WHERE id = ?');
        $stmt->execute([intval($id)]);
        $current = $stmt->fetchColumn();
        if ($current === false) {
            return null;
        }
        $nextPin = ((int) $current === 1) ? 0 : 1;
        $upd = $this->conn->prepare('UPDATE ' . self::TABLE_NAME . ' SET is_pinned = ? WHERE id = ?');
        $upd->execute([$nextPin, intval($id)]);
        return $nextPin;
    }

    public function reorderProjects($orderedIds) {
        if (!is_array($orderedIds) || empty($orderedIds)) {
            return false;
        }
        if (!$this->conn) $this->connect();
        $this->conn->beginTransaction();
        try {
            $stmt = $this->conn->prepare('UPDATE ' . self::TABLE_NAME . ' SET sort_order = ? WHERE id = ?');
            foreach (array_values($orderedIds) as $idx => $id) {
                $stmt->execute([$idx + 1, intval($id)]);
            }
            $this->conn->commit();
            return true;
        } catch (Exception $e) {
            $this->conn->rollBack();
            return false;
        }
    }

    public function moveProjectOrder($projectId, $direction) {
        if (!$this->conn) $this->connect();
        $rows = $this->conn->query(
            'SELECT id, is_pinned FROM ' . self::TABLE_NAME . ' ORDER BY is_pinned DESC, sort_order ASC, id DESC'
        )->fetchAll(PDO::FETCH_ASSOC);

        $targetIdx = null;
        foreach ($rows as $idx => $row) {
            if ((int) $row['id'] === intval($projectId)) {
                $targetIdx = $idx;
                break;
            }
        }
        if ($targetIdx === null) {
            return false;
        }

        $swapIdx = ($direction === 'up') ? $targetIdx - 1 : $targetIdx + 1;
        if (!isset($rows[$swapIdx]) || (int) $rows[$swapIdx]['is_pinned'] !== (int) $rows[$targetIdx]['is_pinned']) {
            return true; // Already at boundary of its pinned/unpinned section
        }

        $tmp = $rows[$targetIdx];
        $rows[$targetIdx] = $rows[$swapIdx];
        $rows[$swapIdx] = $tmp;

        return $this->reorderProjects(array_column($rows, 'id'));
    }

    public function getProjects() {
        return $this->sqlSelect([
                'CONCAT(users.first_name, " ", users.last_name) AS created_by_name',
                'sdlc_phases.phase', 'sdlc_phases.id AS phase_id'
            ])->join('users', 'users.id = projects.created_by', 'INNER JOIN')
            ->join('sdlc_phases', 'sdlc_phases.id = projects.phase_id', 'INNER JOIN')
            ->orderBy('projects.is_pinned DESC, projects.sort_order ASC, projects.id', 'DESC')
            ->getAll();
    }

    public function getById($id) {
        return $this->sqlSelect([
                'CONCAT(users.first_name, " ", users.last_name) AS created_by_name',
                'sdlc_phases.phase'
            ])->join('users', 'users.id = projects.created_by', 'LEFT JOIN')
            ->join('sdlc_phases', 'sdlc_phases.id = projects.phase_id', 'LEFT JOIN')
            ->where([
                'column_name' => 'projects.id',
                'operator' => '=',
                'value' => $id
            ])->get();
    }

    public function getLastProjectId() {
        $this->setQuery('SELECT LAST_INSERT_ID() AS id');
        $result = $this->fetch();
        return $result ? $result['id'] : null;
    }
}
