<?php

require_once '../../Class/Database.php';
require_once '../../Class/ProjectStakeholder.php';

$projectId = isset($_GET['pid']) ? intval($_GET['pid']) : 0;

$stakeholder = new ProjectStakeholder();
$data = $stakeholder->getByProjectId($projectId);

echo json_encode(['success' => true, 'data' => $data]);
