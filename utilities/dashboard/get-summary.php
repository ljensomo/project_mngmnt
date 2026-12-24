<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Dashboard.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$filter = isset($_GET['filter']) ? trim((string) $_GET['filter']) : 'all';
$limit = isset($_GET['limit']) ? intval($_GET['limit']) : 30;

$db = new Database('projects');
if (!$db->conn) {
    exit(json_encode(['success' => false, 'message' => 'Database connection failed.']));
}

$dashboard = new Dashboard($db->conn);
$data = $dashboard->getSummary($filter, $limit);

echo json_encode([
    'success' => true,
    'data' => $data,
]);
