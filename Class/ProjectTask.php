<?php

class ProjectTask extends Database {

    const TABLE_NAME = 'project_tasks';
    const COLUMNS = [
        'id',
        'project_id',
        'task_type',
        'module_id',
        'feature_id',
        'task',
        'description',
        'status',
        'assigned_to',
        'reported_by',
        'created_by',
        'date_created',
        'date_completed',
        'phase_id'
    ];

    private $id;
    private $project_id;
    private $type;
    private $module_id;
    private $feature_id;
    private $task_name;
    private $description;
    private $status;
    private $assigned_to;
    private $reported_by;
    private $phase_id;
    private $created_by;

    public function __construct($project_id = null) {
        parent::__construct(self::TABLE_NAME, self::COLUMNS);

        $this->setProjectId($project_id);
    }

    public function setId($id) {
        $this->id = $id;
    }

    public function setProjectId($project_id) {
        $this->project_id = $project_id;
    }

    public function setType($type) {
        $this->type = $type;
    }

    public function setModuleId($module_id) {
        $this->module_id = ($module_id === '' || $module_id === null || intval($module_id) <= 0) ? null : intval($module_id);
    }

    public function setFeatureId($feature_id) {
        $this->feature_id = ($feature_id === '' || $feature_id === null || intval($feature_id) <= 0) ? null : intval($feature_id);
    }

    public function setTaskName($task_name) {
        $this->task_name = $task_name;
    }

    public function setDescription($description) {
        $this->description = $description;
    }

    public function setStatus($status) {
        $this->status = $status;
    }

    public function setAssignedTo($assigned_to) {
        if($assigned_to == '' || $assigned_to == null || !isset($assigned_to)) {
            $this->assigned_to = null;
        } else {
            $this->assigned_to = $assigned_to;
        }
    }

    public function setReportedBy($reported_by) {
        $val = $reported_by !== null ? trim((string) $reported_by) : '';
        $this->reported_by = $val === '' ? null : $val;
    }

    public function setPhaseId($phase_id) {
        $this->phase_id = $phase_id;
    }

    public function setCreatedBy($created_by) {
        $this->created_by = $created_by;
    }

    public function add() {
        return $this->sqlInsert([
            'project_id' => $this->project_id,
            'phase_id' => $this->phase_id,
            'task_type' => $this->type,
            'module_id' => $this->module_id,
            'feature_id' => $this->feature_id,
            'task' => $this->task_name,
            'description' => $this->description,
            'status' => $this->status,
            'assigned_to' => $this->assigned_to,
            'reported_by' => $this->reported_by,
            'created_by' => $this->created_by ?? 1
        ]);
    }

    public function update() {
        return $this->sqlUpdate([
            'task_type' => $this->type,
            'module_id' => $this->module_id,
            'feature_id' => $this->feature_id,
            'task' => $this->task_name,
            'description' => $this->description,
            'status' => $this->status,
            'assigned_to' => $this->assigned_to,
            'reported_by' => $this->reported_by,
            'date_completed' => $this->status == 7 || $this->status == 8 ? date('Y-m-d H:i:s') : null,
            'id' => $this->id
        ]);
    }

    public function deleteById($id) {
        return $this->sqlDelete($id);
    }

    public function getProjectTasks(){
        return $this->sqlSelect([
                self::TABLE_NAME.'.id',
                self::TABLE_NAME.'.task_type',
                self::TABLE_NAME.'.module_id',
                self::TABLE_NAME.'.feature_id',
                self::TABLE_NAME.'.task',
                self::TABLE_NAME.'.description',
                self::TABLE_NAME.'.status',
                self::TABLE_NAME.'.assigned_to',
                self::TABLE_NAME.'.date_created',
                self::TABLE_NAME.'.date_completed',
                'users.first_name',
                'users.last_name',
                'task_types.task_type AS task_type_name',
                'task_statuses.status AS status_name',
                'project_modules.module AS module_name',
                'project_features.feature AS feature_name',
                '(SELECT COUNT(*) FROM task_attachments ta WHERE ta.task_id = project_tasks.id) AS attachment_count',
            ])->join('users', 'users.id = project_tasks.assigned_to', 'LEFT JOIN')
            ->join('task_types', 'task_types.id = project_tasks.task_type', 'LEFT JOIN')
            ->join('task_statuses', 'task_statuses.id = project_tasks.status', 'LEFT JOIN')
            ->join('project_modules', 'project_modules.id = project_tasks.module_id', 'LEFT JOIN')
            ->join('project_features', 'project_features.id = project_tasks.feature_id', 'LEFT JOIN')
            ->where([
                'column_name' => 'project_tasks.project_id',
                'operator' => '=',
                'value' => $this->project_id
            ])->getAll();
    }

    public function getOpenProjectTasks(){
        return $this->sqlSelect([
                self::TABLE_NAME.'.id',
                self::TABLE_NAME.'.task_type',
                self::TABLE_NAME.'.module_id',
                self::TABLE_NAME.'.feature_id',
                self::TABLE_NAME.'.task',
                self::TABLE_NAME.'.description',
                self::TABLE_NAME.'.status',
                self::TABLE_NAME.'.assigned_to',
                self::TABLE_NAME.'.date_created',
                self::TABLE_NAME.'.date_completed',
                'users.first_name',
                'users.last_name',
                'task_types.task_type AS task_type_name',
                'task_statuses.status AS status_name',
                'project_modules.module AS module_name',
                'project_features.feature AS feature_name',
                '(SELECT COUNT(*) FROM task_attachments ta WHERE ta.task_id = project_tasks.id) AS attachment_count',
            ])->join('users', 'users.id = project_tasks.assigned_to', 'LEFT JOIN')
            ->join('task_types', 'task_types.id = project_tasks.task_type', 'LEFT JOIN')
            ->join('task_statuses', 'task_statuses.id = project_tasks.status', 'LEFT JOIN')
            ->join('project_modules', 'project_modules.id = project_tasks.module_id', 'LEFT JOIN')
            ->join('project_features', 'project_features.id = project_tasks.feature_id', 'LEFT JOIN')
            ->where([
                'column_name' => 'project_tasks.status',
                'operator' => '!=', 
                'value' => 7
            ])->andWhere([
                'column_name' => 'project_tasks.status',
                'operator' => '!=', 
                'value' => 8
            ])->andWhere([
                'column_name' => 'project_tasks.status',
                'operator' => '!=', 
                'value' => 9
            ])->andWhere([
                'column_name' => 'project_tasks.project_id',
                'operator' => '=',
                'value' => $this->project_id
            ])->getAll();
    }

    public function getOpenProjectTasksCount(){
        return $this->sqlSelect([
            self::TABLE_NAME.'.id'
        ])
            ->where([
                'column_name' => 'status',
                'operator' => '!=', 
                'value' => 7
            ])->andWhere([
                'column_name' => 'status',
                'operator' => '!=', 
                'value' => 8
            ])->andWhere([
                'column_name' => 'project_id',
                'operator' => '=',
                'value' => $this->project_id
            ])->getRowCount();
    }

    public function getProjectTasksByStatus($status){
        return $this->sqlSelect()
            ->where([
                'column_name' => 'status',
                'value' => $status
            ])
            ->where([
                'column_name' => 'project_id',
                'value' => $this->project_id
            ])->getRowCount();
    }

    public function getById($id) {
        return $this->sqlFetchById($id);
    }
}
