<?php

class Dashboard {

    private $conn;

    public function __construct($conn) {
        $this->conn = $conn;
    }

    public function getSummary($activityFilter = 'all', $limit = 30) {
        return [
            'kpis' => $this->getKpis(),
            'phase_breakdown' => $this->getPhaseBreakdown(),
            'spotlight_projects' => $this->getSpotlightProjects(5),
            'attention_tasks' => $this->getRecentOpenTasks(6),
            'recent_activities' => $this->getRecentActivities($activityFilter, $limit),
        ];
    }

    private function getKpis() {
        $projRow = $this->conn->query("
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN phase_id != 7 THEN 1 ELSE 0 END) AS active,
                SUM(CASE WHEN phase_id = 7 THEN 1 ELSE 0 END) AS completed,
                SUM(CASE WHEN is_pinned = 1 THEN 1 ELSE 0 END) AS pinned,
                SUM(CASE WHEN repo_path IS NOT NULL AND TRIM(repo_path) != '' THEN 1 ELSE 0 END) AS with_git
            FROM projects
        ")->fetch(\PDO::FETCH_ASSOC) ?: [];

        $taskRow = $this->conn->query("
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN COALESCE(ts.status_group_id, 1) IN (1, 2) THEN 1 ELSE 0 END) AS open_count,
                SUM(CASE WHEN pt.status = 3 THEN 1 ELSE 0 END) AS in_progress,
                SUM(CASE WHEN COALESCE(ts.status_group_id, 1) = 3 THEN 1 ELSE 0 END) AS closed_count
            FROM project_tasks pt
            LEFT JOIN task_statuses ts ON pt.status = ts.id
        ")->fetch(\PDO::FETCH_ASSOC) ?: [];

        $modulesCount = (int) $this->conn->query("SELECT COUNT(*) FROM project_modules")->fetchColumn();
        $featuresCount = (int) $this->conn->query("SELECT COUNT(*) FROM project_features")->fetchColumn();
        $versionsCount = (int) $this->conn->query("SELECT COUNT(*) FROM project_versions")->fetchColumn();
        $usersActiveCount = (int) $this->conn->query("SELECT COUNT(*) FROM users WHERE is_active = 1")->fetchColumn();

        return [
            'projects' => [
                'total' => (int) ($projRow['total'] ?? 0),
                'active' => (int) ($projRow['active'] ?? 0),
                'completed' => (int) ($projRow['completed'] ?? 0),
                'pinned' => (int) ($projRow['pinned'] ?? 0),
                'with_git' => (int) ($projRow['with_git'] ?? 0),
            ],
            'tasks' => [
                'total' => (int) ($taskRow['total'] ?? 0),
                'open' => (int) ($taskRow['open_count'] ?? 0),
                'in_progress' => (int) ($taskRow['in_progress'] ?? 0),
                'closed' => (int) ($taskRow['closed_count'] ?? 0),
            ],
            'modules' => $modulesCount,
            'features' => $featuresCount,
            'versions' => $versionsCount,
            'users_active' => $usersActiveCount,
        ];
    }

    private function getPhaseBreakdown() {
        $stmt = $this->conn->query("
            SELECT sp.id, sp.phase, COUNT(p.id) AS project_count
            FROM sdlc_phases sp
            LEFT JOIN projects p ON p.phase_id = sp.id
            GROUP BY sp.id, sp.phase
            ORDER BY sp.id ASC
        ");
        return $stmt ? $stmt->fetchAll(\PDO::FETCH_ASSOC) : [];
    }

    private function getSpotlightProjects($limit = 5) {
        $limit = max(1, min(12, intval($limit)));
        $stmt = $this->conn->prepare("
            SELECT
                p.id,
                p.project_name,
                p.project_type,
                p.phase_id,
                p.is_pinned,
                p.repo_path,
                p.project_icon,
                sp.phase,
                (
                    SELECT COUNT(*)
                    FROM project_tasks pt
                    LEFT JOIN task_statuses ts ON pt.status = ts.id
                    WHERE pt.project_id = p.id AND COALESCE(ts.status_group_id, 1) IN (1, 2)
                ) AS open_tasks
            FROM projects p
            LEFT JOIN sdlc_phases sp ON p.phase_id = sp.id
            ORDER BY p.is_pinned DESC, p.sort_order ASC, p.id DESC
            LIMIT ?
        ");
        $stmt->bindValue(1, $limit, \PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    private function getRecentOpenTasks($limit = 6) {
        $limit = max(1, min(12, intval($limit)));
        $stmt = $this->conn->prepare("
            SELECT
                pt.id,
                pt.project_id,
                pt.task,
                pt.date_created,
                p.project_name,
                tt.task_type AS type_name,
                ts.status AS status_name,
                CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) AS assignee_name
            FROM project_tasks pt
            LEFT JOIN projects p ON pt.project_id = p.id
            LEFT JOIN task_types tt ON pt.task_type = tt.id
            LEFT JOIN task_statuses ts ON pt.status = ts.id
            LEFT JOIN users u ON pt.assigned_to = u.id
            WHERE COALESCE(ts.status_group_id, 1) IN (1, 2)
            ORDER BY pt.date_created DESC, pt.id DESC
            LIMIT ?
        ");
        $stmt->bindValue(1, $limit, \PDO::PARAM_INT);
        $stmt->execute();
        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }

    public function getRecentActivities($filter = 'all', $limit = 30) {
        $allowedFilters = ['all', 'tasks', 'projects', 'modules', 'versions', 'notes', 'backups'];
        $filter = in_array($filter, $allowedFilters, true) ? $filter : 'all';
        $limit = max(5, min(60, intval($limit)));

        $sources = [
            'tasks_history' => "
                SELECT
                    'tasks' AS category,
                    'task_history' AS activity_type,
                    th.id AS ref_id,
                    pt.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
                    CONCAT('Task \"', pt.task, '\" ', th.title) AS summary,
                    COALESCE(th.description, '') AS detail,
                    th.date_created AS activity_date
                FROM task_histories th
                INNER JOIN project_tasks pt ON th.task_id = pt.id
                LEFT JOIN projects p ON pt.project_id = p.id
                LEFT JOIN users u ON th.created_by = u.id
            ",
            'tasks_created' => "
                SELECT
                    'tasks' AS category,
                    'task_created' AS activity_type,
                    pt.id AS ref_id,
                    pt.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    COALESCE(
                        NULLIF(TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))), ''),
                        NULLIF(TRIM(COALESCE(pt.reported_by, '')), '')
                    ) AS actor_name,
                    CONCAT('Added task \"', pt.task, '\"') AS summary,
                    COALESCE(tt.task_type, 'Task') AS detail,
                    pt.date_created AS activity_date
                FROM project_tasks pt
                LEFT JOIN projects p ON pt.project_id = p.id
                LEFT JOIN users u ON pt.created_by = u.id
                LEFT JOIN task_types tt ON pt.task_type = tt.id
            ",
            'projects' => "
                SELECT
                    'projects' AS category,
                    'project_created' AS activity_type,
                    p.id AS ref_id,
                    p.id AS project_id,
                    p.project_name AS project_name,
                    TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
                    CONCAT('Created project \"', p.project_name, '\"') AS summary,
                    COALESCE(sp.phase, 'Planning') AS detail,
                    p.date_created AS activity_date
                FROM projects p
                LEFT JOIN users u ON p.created_by = u.id
                LEFT JOIN sdlc_phases sp ON p.phase_id = sp.id
            ",
            'stakeholders' => "
                SELECT
                    'projects' AS category,
                    'stakeholder_added' AS activity_type,
                    ps.id AS ref_id,
                    ps.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    '' AS actor_name,
                    CONCAT('Added stakeholder \"', ps.name, '\"') AS summary,
                    COALESCE(NULLIF(TRIM(ps.role), ''), 'Stakeholder') AS detail,
                    ps.date_created AS activity_date
                FROM project_stakeholders ps
                LEFT JOIN projects p ON ps.project_id = p.id
            ",
            'modules' => "
                SELECT
                    'modules' AS category,
                    'module_added' AS activity_type,
                    pm.id AS ref_id,
                    pm.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
                    CONCAT('Added module \"', pm.module, '\"') AS summary,
                    'Module' AS detail,
                    pm.date_created AS activity_date
                FROM project_modules pm
                LEFT JOIN projects p ON pm.project_id = p.id
                LEFT JOIN users u ON pm.created_by = u.id
            ",
            'features' => "
                SELECT
                    'modules' AS category,
                    'feature_added' AS activity_type,
                    pf.id AS ref_id,
                    pf.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
                    CONCAT('Added feature \"', pf.feature, '\"') AS summary,
                    'Feature' AS detail,
                    pf.date_created AS activity_date
                FROM project_features pf
                LEFT JOIN projects p ON pf.project_id = p.id
                LEFT JOIN users u ON pf.created_by = u.id
            ",
            'versions' => "
                SELECT
                    'versions' AS category,
                    'version_created' AS activity_type,
                    pv.id AS ref_id,
                    pv.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    '' AS actor_name,
                    CONCAT('Created version v', pv.version_number) AS summary,
                    COALESCE(NULLIF(TRIM(pv.remarks), ''), COALESCE(vs.status, 'Version')) AS detail,
                    pv.date_created AS activity_date
                FROM project_versions pv
                LEFT JOIN projects p ON pv.project_id = p.id
                LEFT JOIN version_statuses vs ON pv.status = vs.id
            ",
            'notes' => "
                SELECT
                    'notes' AS category,
                    'project_note' AS activity_type,
                    pn.id AS ref_id,
                    pn.project_id AS project_id,
                    COALESCE(p.project_name, 'Project') AS project_name,
                    TRIM(CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, ''))) AS actor_name,
                    'Posted a project note' AS summary,
                    LEFT(pn.notes, 110) AS detail,
                    pn.date_created AS activity_date
                FROM project_notes pn
                LEFT JOIN projects p ON pn.project_id = p.id
                LEFT JOIN users u ON pn.created_by = u.id
            ",
            'backups' => "
                SELECT
                    'backups' AS category,
                    'database_backup' AS activity_type,
                    db.id AS ref_id,
                    0 AS project_id,
                    'System' AS project_name,
                    '' AS actor_name,
                    CONCAT('Generated database backup \"', db.file_name, '\"') AS summary,
                    COALESCE(db.file_size, '') AS detail,
                    db.date_created AS activity_date
                FROM database_backups db
            ",
        ];

        $filterMap = [
            'all' => array_keys($sources),
            'tasks' => ['tasks_history', 'tasks_created'],
            'projects' => ['projects', 'stakeholders'],
            'modules' => ['modules', 'features'],
            'versions' => ['versions'],
            'notes' => ['notes'],
            'backups' => ['backups'],
        ];

        $parts = [];
        foreach ($filterMap[$filter] as $key) {
            $parts[] = '(' . $sources[$key] . ')';
        }

        $sql = "SELECT * FROM (" . implode(" UNION ALL ", $parts) . ") AS unified_activities
                WHERE activity_date IS NOT NULL
                ORDER BY activity_date DESC, ref_id DESC
                LIMIT ?";

        $stmt = $this->conn->prepare($sql);
        $stmt->bindValue(1, $limit, \PDO::PARAM_INT);
        $stmt->execute();

        return $stmt->fetchAll(\PDO::FETCH_ASSOC);
    }
}
