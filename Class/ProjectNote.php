<?php

class ProjectNote extends Database {

    const TABLE_NAME = 'project_notes';
    const COLUMNS = [
        'id',
        'project_id',
        'notes',
        'date_created',
        'created_by'
    ];

    private $id;
    private $project_id;
    private $notes;
    private $created_by;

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

    public function setNotes($notes) {
        $this->notes = $notes;
    }

    public function setCreatedBy($created_by) {
        $this->created_by = $created_by;
    }

    public function add() {
        return $this->sqlInsert([
            'project_id' => $this->project_id,
            'notes' => $this->notes,
            'created_by' => $this->created_by
        ]);
    }

    public function getByProjectId($project_id) {
        return $this->sqlSelect([
                'CONCAT(users.first_name, " ", users.last_name) AS author_name'
            ])
            ->join('users', 'users.id = project_notes.created_by', 'LEFT JOIN')
            ->where([
                'column_name' => 'project_notes.project_id',
                'operator' => '=',
                'value' => $project_id
            ])
            ->orderBy('project_notes.id', 'DESC')
            ->getAll();
    }

    public function getCountByProjectId($project_id) {
        $this->setQuery('SELECT COUNT(*) AS total FROM ' . self::TABLE_NAME . ' WHERE project_id = ?');
        $this->setParameters([$project_id]);
        $row = $this->fetch();
        return $row ? (int) $row['total'] : 0;
    }

    public function deleteById($id) {
        return $this->sqlDelete($id);
    }
}
