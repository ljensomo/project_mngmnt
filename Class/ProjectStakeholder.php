<?php

class ProjectStakeholder extends Database {

    const TABLE_NAME = 'project_stakeholders';
    const COLUMNS = [
        'id',
        'project_id',
        'name',
        'role',
        'email',
        'date_created'
    ];

    private $id;
    private $project_id;
    private $name;
    private $role;
    private $email;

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

    public function add() {
        return $this->sqlInsert([
            'project_id' => $this->project_id,
            'name' => $this->name,
            'role' => $this->role,
            'email' => $this->email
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
}
