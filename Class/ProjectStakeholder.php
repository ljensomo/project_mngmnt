<?php

class ProjectStakeholder extends Database {

    const TABLE_NAME = 'project_stakeholders';
    const COLUMNS = [
        'id',
        'project_id',
        'name',
        'role',
        'email',
        'status',
        'date_created'
    ];

    private $id;
    private $project_id;
    private $name;
    private $role;
    private $email;
    private $status = 'Active';

    public function __construct($project_id = null) {
        $this->project_id = $project_id;
        parent::__construct(self::TABLE_NAME, self::COLUMNS);
    }

    public function setId($id) {
        $this->id = $id;
    }

    public function setProjectId($project_id) {
        $this->project_id = $project_id;
    }

    public function setName($name) {
        $this->name = $name;
    }

    public function setRole($role) {
        $this->role = $role;
    }

    public function setEmail($email) {
        $this->email = $email;
    }

    public function setStatus($status) {
        $clean = ucfirst(strtolower(trim((string) $status)));
        $this->status = in_array($clean, ['Active', 'Inactive'], true) ? $clean : 'Active';
    }

    public function add() {
        return $this->sqlInsert([
            'project_id' => $this->project_id,
            'name' => $this->name,
            'role' => $this->role,
            'email' => $this->email,
            'status' => $this->status
        ]);
    }

    public function update() {
        return $this->sqlUpdate([
            'name' => $this->name,
            'role' => $this->role,
            'email' => $this->email,
            'status' => $this->status,
            'id' => $this->id
        ]);
    }

    public function getByProjectId($project_id) {
        return $this->sqlSelect()
            ->where([
                'column_name' => 'project_id',
                'operator' => '=',
                'value' => $project_id
            ])
            ->orderBy('id', 'ASC')
            ->getAll();
    }

    public function deleteById($id) {
        return $this->sqlDelete($id);
    }

    public function getSuggestions($currentProjectId = 0) {
        if (!$this->conn) $this->connect();

        $byName = [];

        // 1. Existing stakeholders across projects (latest records first)
        $stmt = $this->conn->query(
            'SELECT project_id, name, role, email FROM ' . self::TABLE_NAME . ' ORDER BY id DESC'
        );
        $stakeRows = $stmt ? $stmt->fetchAll(\PDO::FETCH_ASSOC) : [];

        foreach ($stakeRows as $row) {
            $name = trim((string) ($row['name'] ?? ''));
            if ($name === '') continue;

            $key = strtolower($name);
            $role = trim((string) ($row['role'] ?? ''));
            $email = trim((string) ($row['email'] ?? ''));
            $inProject = ((int) ($row['project_id'] ?? 0) === (int) $currentProjectId);

            if (!isset($byName[$key])) {
                $byName[$key] = [
                    'name' => $name,
                    'role' => $role,
                    'email' => $email,
                    'username' => '',
                    'source' => 'Stakeholder',
                    'in_project' => $inProject
                ];
            } else {
                if ($byName[$key]['role'] === '' && $role !== '') {
                    $byName[$key]['role'] = $role;
                }
                if ($byName[$key]['email'] === '' && $email !== '') {
                    $byName[$key]['email'] = $email;
                }
                if ($inProject) {
                    $byName[$key]['in_project'] = true;
                }
            }
        }

        // 2. Registered users
        $uStmt = $this->conn->query(
            'SELECT first_name, last_name, username FROM users ORDER BY first_name ASC, last_name ASC'
        );
        $userRows = $uStmt ? $uStmt->fetchAll(\PDO::FETCH_ASSOC) : [];

        foreach ($userRows as $u) {
            $fullName = trim(trim((string) ($u['first_name'] ?? '')) . ' ' . trim((string) ($u['last_name'] ?? '')));
            if ($fullName === '') continue;

            $key = strtolower($fullName);
            $username = trim((string) ($u['username'] ?? ''));

            if (!isset($byName[$key])) {
                $byName[$key] = [
                    'name' => $fullName,
                    'role' => '',
                    'email' => '',
                    'username' => $username,
                    'source' => 'User',
                    'in_project' => false
                ];
            } else {
                if ($byName[$key]['username'] === '' && $username !== '') {
                    $byName[$key]['username'] = $username;
                }
                if ($byName[$key]['source'] === 'Stakeholder') {
                    $byName[$key]['source'] = 'Stakeholder & User';
                }
            }
        }

        $suggestions = array_values($byName);
        usort($suggestions, function ($a, $b) {
            return strnatcasecmp($a['name'], $b['name']);
        });

        return $suggestions;
    }
}
