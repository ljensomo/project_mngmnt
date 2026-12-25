<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/Database.php';
require_once '../../Class/Project.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

$projectId = isset($_REQUEST['project_id']) ? intval($_REQUEST['project_id']) : (isset($_REQUEST['pid']) ? intval($_REQUEST['pid']) : 0);
$action = isset($_REQUEST['action']) ? trim((string) $_REQUEST['action']) : 'list';

if ($projectId <= 0) {
    exit(json_encode(['success' => false, 'message' => 'Invalid project ID.']));
}

$project = new Project();
$projectData = $project->getById($projectId);
if (!$projectData) {
    exit(json_encode(['success' => false, 'message' => 'Project not found.']));
}

$repoPath = $projectData['repo_path'] ?? '';

switch ($action) {
    case 'list':
        echo json_encode(ProjectGit::getGitIgnore($repoPath));
        break;

    case 'check_tracked':
        $target = $_GET['path'] ?? ($_POST['path'] ?? '');
        echo json_encode([
            'success' => true,
            'tracked' => ProjectGit::isPathTracked($repoPath, $target),
        ]);
        break;

    case 'add':
        $pattern = $_POST['pattern'] ?? '';
        $untrack = !empty($_POST['untrack']);
        $untrackTarget = $_POST['untrack_target'] ?? '';
        echo json_encode(ProjectGit::addIgnoreRule($repoPath, $pattern, $untrack, $untrackTarget));
        break;

    case 'remove':
        $pattern = $_POST['pattern'] ?? '';
        echo json_encode(ProjectGit::removeIgnoreRule($repoPath, $pattern));
        break;

    default:
        echo json_encode(['success' => false, 'message' => 'Unsupported .gitignore action.']);
        break;
}
