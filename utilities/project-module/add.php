<?php

session_start();

require_once '../../Class/Database.php';
require_once '../../Class/ProjectModule.php';
require_once '../../Class/ProjectFeature.php';
require_once '../../utilities/utilities.php';

isValidRequest([$_POST['project-id'], $_POST['module'], $_POST['description']]);

$projectId = intval($_POST['project-id']);
$userId = isset($_SESSION['user']['id']) ? intval($_SESSION['user']['id']) : 1;
$versionId = isset($_POST['version_id']) && trim($_POST['version_id']) !== '' ? intval($_POST['version_id']) : null;

$module = new ProjectModule($projectId);
$module->setModule(trim($_POST['module']));
$module->setDescription(trim($_POST['description']));
$module->setStatus(1);
$module->setCreatedBy($userId);
$module->setVersion($versionId);

if ($module->add()) {
    $moduleId = $module->getLastInsertedId();
    $addedFeatures = 0;

    if (isset($_POST['features']) && is_array($_POST['features'])) {
        foreach ($_POST['features'] as $item) {
            $featureName = isset($item['feature']) ? trim($item['feature']) : '';
            if ($featureName === '') {
                continue;
            }

            $featureDesc = isset($item['description']) ? trim($item['description']) : '';

            $feature = new ProjectFeature($projectId);
            $feature->setModuleId($moduleId);
            $feature->setFeature($featureName);
            $feature->setDescription($featureDesc);
            $feature->setStatus(1);
            $feature->setCreatedBy($userId);
            $feature->setVersion($versionId);

            if ($feature->add()) {
                $addedFeatures++;
            }
        }
    }

    $msg = 'Module (' . htmlspecialchars($_POST['module']) . ')';
    if ($addedFeatures > 0) {
        $msg .= ' and ' . $addedFeatures . ' feature' . ($addedFeatures > 1 ? 's' : '') . ' have been created successfully.';
    } else {
        $msg .= ' has been created successfully.';
    }

    echo json_encode(['success' => true, 'message' => $msg]);
} else {
    echo json_encode(['success' => false, 'message' => 'Failed to create module.']);
}
