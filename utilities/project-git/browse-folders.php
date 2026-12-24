<?php

session_start();

require_once '../../utilities/utilities.php';
require_once '../../Class/ProjectGit.php';

if (!hasValidSession()) {
    exit(json_encode(['success' => false, 'message' => 'Unauthorized access.']));
}

/**
 * List available drive roots on Windows (C:\ through Z:\).
 *
 * @return array<int, array{name: string, path: string, is_git: bool}>
 */
function getWindowsDrives(): array
{
    $drives = [];
    foreach (range('C', 'Z') as $letter) {
        $root = $letter . ':\\';
        if (@is_dir($root)) {
            $drives[] = [
                'name' => $letter . ':',
                'path' => $root,
                'is_git' => false,
            ];
        }
    }
    return $drives;
}

/**
 * Build common local folder shortcuts that exist on this machine.
 *
 * @return array<int, array{label: string, path: string, icon: string}>
 */
function getFolderShortcuts(): array
{
    $candidates = [
        [
            'label' => 'htdocs',
            'path' => dirname(__DIR__, 3),
            'icon' => 'fa-server',
        ],
        [
            'label' => 'Workspace',
            'path' => dirname(__DIR__, 2),
            'icon' => 'fa-code',
        ],
    ];

    $userProfile = getenv('USERPROFILE') ?: getenv('HOME');
    if ($userProfile) {
        $candidates[] = ['label' => 'Home', 'path' => $userProfile, 'icon' => 'fa-house'];
        $candidates[] = ['label' => 'Desktop', 'path' => $userProfile . DIRECTORY_SEPARATOR . 'Desktop', 'icon' => 'fa-desktop'];
        $candidates[] = ['label' => 'Documents', 'path' => $userProfile . DIRECTORY_SEPARATOR . 'Documents', 'icon' => 'fa-file-lines'];
    }

    $shortcuts = [];
    $seen = [];
    foreach ($candidates as $item) {
        $real = @realpath($item['path']);
        if ($real && @is_dir($real) && !isset($seen[strtolower($real)])) {
            $seen[strtolower($real)] = true;
            $shortcuts[] = [
                'label' => $item['label'],
                'path' => $real,
                'icon' => $item['icon'],
            ];
        }
    }

    return $shortcuts;
}

/**
 * Build clickable breadcrumb segments from drive/filesystem root to $dirPath.
 *
 * @param string $dirPath
 * @return array<int, array{label: string, path: string}>
 */
function buildBreadcrumbs(string $dirPath): array
{
    $crumbs = [];
    $isWindows = PHP_OS_FAMILY === 'Windows';

    if ($isWindows) {
        $crumbs[] = ['label' => 'Drives', 'path' => '__DRIVES__'];
        if (preg_match('/^([A-Za-z]:)(?:\\\\(.*))?$/', $dirPath, $m)) {
            $driveRoot = strtoupper($m[1]) . '\\';
            $crumbs[] = ['label' => strtoupper($m[1]), 'path' => $driveRoot];
            $rest = trim((string)($m[2] ?? ''), '\\/');
            if ($rest !== '') {
                $accum = rtrim($driveRoot, '\\');
                foreach (explode('\\', $rest) as $part) {
                    if ($part === '') continue;
                    $accum .= '\\' . $part;
                    $crumbs[] = ['label' => $part, 'path' => $accum];
                }
            }
        }
        return $crumbs;
    }

    $crumbs[] = ['label' => '/', 'path' => '/'];
    $trimmed = trim($dirPath, '/');
    if ($trimmed !== '') {
        $accum = '';
        foreach (explode('/', $trimmed) as $part) {
            $accum .= '/' . $part;
            $crumbs[] = ['label' => $part, 'path' => $accum];
        }
    }
    return $crumbs;
}

$requested = trim((string)($_GET['path'] ?? ''));
$isWindows = PHP_OS_FAMILY === 'Windows';
$shortcuts = getFolderShortcuts();
$drives = $isWindows ? getWindowsDrives() : [];

if ($isWindows && $requested === '__DRIVES__') {
    echo json_encode([
        'success' => true,
        'data' => [
            'mode' => 'drives',
            'current_path' => '',
            'parent_path' => null,
            'breadcrumbs' => [['label' => 'Drives', 'path' => '__DRIVES__']],
            'shortcuts' => $shortcuts,
            'drives' => $drives,
            'folders' => $drives,
            'current_info' => ProjectGit::inspectPath(''),
            'warning' => '',
        ],
    ]);
    exit;
}

$warning = '';
if ($requested === '') {
    $target = dirname(__DIR__, 3);
    if (!@is_dir($target)) {
        $target = dirname(__DIR__, 2);
    }
} else {
    $target = $requested;
}

$resolved = @realpath($target);
if (!$resolved || !@is_dir($resolved)) {
    if ($requested !== '') {
        $warning = 'Requested folder could not be opened. Showing default workspace.';
    }
    $fallback = dirname(__DIR__, 3);
    $resolved = (@is_dir($fallback) ? @realpath($fallback) : null) ?: (@realpath(dirname(__DIR__, 2)) ?: ($drives[0]['path'] ?? '/'));
}

if ($isWindows && preg_match('/^[A-Za-z]:\\\\?$/', $resolved)) {
    $resolved = strtoupper($resolved[0]) . ':\\';
    $parentPath = '__DRIVES__';
} elseif (!$isWindows && $resolved === '/') {
    $parentPath = null;
} else {
    $parentPath = dirname($resolved);
}

$folders = [];
try {
    $iterator = new DirectoryIterator($resolved);
    foreach ($iterator as $entry) {
        if ($entry->isDot() || !$entry->isDir()) {
            continue;
        }
        $name = $entry->getFilename();
        // Skip hidden Windows system maintenance directories
        if ($isWindows && in_array(strtolower($name), ['$recycle.bin', 'system volume information'], true)) {
            continue;
        }
        $fullPath = $entry->getPathname();
        $folders[] = [
            'name' => $name,
            'path' => $fullPath,
            'is_git' => @is_dir($fullPath . DIRECTORY_SEPARATOR . '.git'),
        ];
    }
} catch (Throwable $e) {
    $warning = 'Permission denied while reading some subdirectories.';
}

usort($folders, function ($a, $b) {
    return strnatcasecmp($a['name'], $b['name']);
});

echo json_encode([
    'success' => true,
    'data' => [
        'mode' => 'directory',
        'current_path' => $resolved,
        'parent_path' => $parentPath,
        'breadcrumbs' => buildBreadcrumbs($resolved),
        'shortcuts' => $shortcuts,
        'drives' => $drives,
        'folders' => $folders,
        'current_info' => ProjectGit::inspectPath($resolved),
        'warning' => $warning,
    ],
]);
