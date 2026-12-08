<?php 

require_once '../../Class/Database.php';
require_once '../../Class/ProjectTask.php';
require_once '../../Class/ProjectModule.php';
require_once '../../Class/ProjectFeature.php';
require_once '../../Class/ProjectNote.php';

$project_id = isset($_GET['pid']) ? intval($_GET['pid']) : 0;

$task = new ProjectTask($project_id);
$module = new ProjectModule($project_id);
$feature = new ProjectFeature($project_id);
$note = new ProjectNote($project_id);

echo json_encode([
    'tasks' => $task->getOpenProjectTasksCount(),
    'modules' => $module->getPorjectModuleCount(),
    'features' => $feature->getProjectFeatureCount(),
    'notes' => $note->getCountByProjectId($project_id)
]);
