<?php

class ProjectGit {

    /**
     * Inspects a local directory path to verify existence and Git repository status.
     */
    public static function inspectPath($path) {
        $trimmed = trim((string) ($path ?? ''));
        if ($trimmed === '') {
            return [
                'configured' => false,
                'exists' => false,
                'is_git' => false,
                'resolved_path' => '',
                'message' => 'No local repository path configured.'
            ];
        }

        if (!is_dir($trimmed)) {
            return [
                'configured' => true,
                'exists' => false,
                'is_git' => false,
                'resolved_path' => $trimmed,
                'message' => 'Local directory does not exist.'
            ];
        }

        $realPath = realpath($trimmed) ?: $trimmed;
        $hasDotGit = is_dir($realPath . DIRECTORY_SEPARATOR . '.git') || is_file($realPath . DIRECTORY_SEPARATOR . '.git');
        $isGit = false;

        if ($hasDotGit) {
            $check = self::execGit($realPath, ['rev-parse', '--is-inside-work-tree']);
            $isGit = ($check['code'] === 0 && trim($check['stdout']) === 'true');
        }

        return [
            'configured' => true,
            'exists' => true,
            'is_git' => $isGit,
            'resolved_path' => $realPath,
            'message' => $isGit
                ? 'Valid Git repository.'
                : 'Directory exists, but is not a Git repository (.git not found).'
        ];
    }

    /**
     * Resolves the Git executable path, checking standard Windows locations if needed.
     */
    private static function resolveGitBinary() {
        static $resolved = null;
        if ($resolved !== null) {
            return $resolved;
        }

        if (PHP_OS_FAMILY === 'Windows') {
            $candidates = [
                'C:\\Program Files\\Git\\cmd\\git.exe',
                'C:\\Program Files\\Git\\bin\\git.exe',
                'C:\\Program Files (x86)\\Git\\cmd\\git.exe',
            ];
            foreach ($candidates as $exe) {
                if (is_file($exe)) {
                    $resolved = $exe;
                    return $resolved;
                }
            }
        }

        $resolved = 'git';
        return $resolved;
    }

    /**
     * Runs a Git CLI command safely without shell interpolation.
     */
    public static function execGit($repoPath, array $args) {
        $cmd = array_merge([self::resolveGitBinary(), '-c', 'safe.directory=*', '-C', $repoPath], $args);
        $descriptors = [
            0 => ['pipe', 'r'],
            1 => ['pipe', 'w'],
            2 => ['pipe', 'w'],
        ];

        $proc = @proc_open($cmd, $descriptors, $pipes, $repoPath);
        if (!is_resource($proc)) {
            return [
                'code' => 1,
                'stdout' => '',
                'stderr' => 'Unable to start Git process. Ensure Git is installed and accessible in PATH.',
                'output' => 'Unable to start Git process.'
            ];
        }

        fclose($pipes[0]);
        $stdout = stream_get_contents($pipes[1]);
        $stderr = stream_get_contents($pipes[2]);
        fclose($pipes[1]);
        fclose($pipes[2]);
        $code = proc_close($proc);

        $combined = trim($stdout . ($stdout !== '' && $stderr !== '' ? "\n" : '') . $stderr);

        return [
            'code' => $code,
            'stdout' => $stdout,
            'stderr' => $stderr,
            'output' => $combined
        ];
    }

    /**
     * Collects branch, remote, status, branches, and recent commits for a repo.
     */
    public static function getStatus($repoPath) {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'ready' => false,
                'repo' => $info
            ];
        }

        $path = $info['resolved_path'];

        // Branch
        $branchRes = self::execGit($path, ['rev-parse', '--abbrev-ref', 'HEAD']);
        $branch = trim($branchRes['stdout']);
        if ($branch === '' || $branch === 'HEAD') {
            $sym = self::execGit($path, ['symbolic-ref', '--short', 'HEAD']);
            if ($sym['code'] === 0 && trim($sym['stdout']) !== '') {
                $branch = trim($sym['stdout']);
            } elseif ($branch === '') {
                $branch = 'HEAD';
            }
        }

        // Remote URL
        $remoteRes = self::execGit($path, ['remote', 'get-url', 'origin']);
        $remoteUrl = ($remoteRes['code'] === 0) ? trim($remoteRes['stdout']) : '';
        if ($remoteUrl === '') {
            $remotesList = self::execGit($path, ['remote']);
            $firstRemote = trim(strtok($remotesList['stdout'], "\r\n"));
            if ($firstRemote !== '') {
                $r2 = self::execGit($path, ['remote', 'get-url', $firstRemote]);
                if ($r2['code'] === 0) {
                    $remoteUrl = trim($r2['stdout']);
                }
            }
        }

        // Ahead / Behind
        $ahead = 0;
        $behind = 0;
        $hasUpstream = false;
        $abRes = self::execGit($path, ['rev-list', '--left-right', '--count', '@{u}...HEAD']);
        if ($abRes['code'] === 0) {
            $parts = preg_split('/\s+/', trim($abRes['stdout']));
            if (count($parts) === 2) {
                $hasUpstream = true;
                $behind = (int) $parts[0];
                $ahead = (int) $parts[1];
            }
        }

        // Working tree changes
        $statusRes = self::execGit($path, ['status', '--porcelain=v1', '-uall']);
        $changes = [];
        $rawStatus = rtrim($statusRes['stdout'], "\r\n");
        if ($rawStatus !== '') {
            $lines = preg_split('/\r\n|\n|\r/', $rawStatus);
            foreach ($lines as $line) {
                if (strlen($line) < 4) continue;
                $x = $line[0];
                $y = $line[1];
                $filePath = substr($line, 3);
                if (strpos($filePath, ' -> ') !== false) {
                    $renameParts = explode(' -> ', $filePath);
                    $filePath = end($renameParts);
                }
                $filePath = trim($filePath, "\"");

                $isUntracked = ($x === '?' && $y === '?');
                $isStaged = ($x !== ' ' && $x !== '?');
                $isUnstaged = ($y !== ' ' && $y !== '?');

                $changes[] = [
                    'path' => $filePath,
                    'index_status' => $x,
                    'worktree_status' => $y,
                    'staged' => $isStaged,
                    'unstaged' => $isUnstaged,
                    'untracked' => $isUntracked,
                    'status_label' => self::mapStatusLabel($x, $y)
                ];
            }
        }

        // Local branches
        $branchListRes = self::execGit($path, ['branch', '--format=%(refname:short)|%(HEAD)']);
        $branches = [];
        if ($branchListRes['code'] === 0 && trim($branchListRes['stdout']) !== '') {
            foreach (preg_split('/\r\n|\n|\r/', trim($branchListRes['stdout'])) as $bLine) {
                if ($bLine === '') continue;
                $parts = explode('|', $bLine, 2);
                $branches[] = [
                    'name' => $parts[0],
                    'current' => (($parts[1] ?? '') === '*')
                ];
            }
        }

        // Recent commits
        $logRes = self::execGit($path, [
            'log', '-n', '15',
            '--date=format:%Y-%m-%d %H:%M',
            '--pretty=format:%h%x1f%H%x1f%an%x1f%ad%x1f%s'
        ]);
        $commits = [];
        if ($logRes['code'] === 0 && trim($logRes['stdout']) !== '') {
            foreach (preg_split('/\r\n|\n|\r/', trim($logRes['stdout'])) as $cLine) {
                if ($cLine === '') continue;
                $cols = explode("\x1f", $cLine);
                if (count($cols) >= 5) {
                    $commits[] = [
                        'short_hash' => $cols[0],
                        'hash' => $cols[1],
                        'author' => $cols[2],
                        'date' => $cols[3],
                        'subject' => $cols[4]
                    ];
                }
            }
        }

        return [
            'ready' => true,
            'repo' => $info,
            'branch' => $branch,
            'remote_url' => $remoteUrl,
            'has_upstream' => $hasUpstream,
            'ahead' => $ahead,
            'behind' => $behind,
            'changes' => $changes,
            'branches' => $branches,
            'commits' => $commits
        ];
    }

    private static function mapStatusLabel($x, $y) {
        if ($x === '?' && $y === '?') return 'Untracked';
        $code = ($x !== ' ') ? $x : $y;
        $map = [
            'M' => 'Modified',
            'A' => 'Added',
            'D' => 'Deleted',
            'R' => 'Renamed',
            'C' => 'Copied',
            'U' => 'Unmerged'
        ];
        return $map[$code] ?? 'Changed';
    }

    public static function sanitizeFiles(array $files) {
        $clean = [];
        foreach ($files as $f) {
            $f = trim((string) $f);
            if ($f === '' || strpos($f, '..') !== false || strpos($f, '-') === 0) {
                continue;
            }
            $clean[] = $f;
        }
        return array_values(array_unique($clean));
    }

    public static function normalizeIgnorePattern($pattern) {
        $pattern = str_replace('\\', '/', (string) $pattern);
        if (strpos($pattern, "\n") !== false || strpos($pattern, "\r") !== false || strpos($pattern, "\0") !== false) {
            return '';
        }
        $pattern = trim($pattern);
        if ($pattern === '' || strpos($pattern, '#') === 0) {
            return '';
        }
        if (strpos($pattern, './') === 0) {
            $pattern = substr($pattern, 2);
        }
        return $pattern;
    }

    public static function getGitIgnore($repoPath) {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'message' => $info['message'],
                'exists' => false,
                'rules' => [],
                'raw' => ''
            ];
        }

        $file = $info['resolved_path'] . DIRECTORY_SEPARATOR . '.gitignore';
        if (!is_file($file)) {
            return [
                'success' => true,
                'exists' => false,
                'rules' => [],
                'raw' => ''
            ];
        }

        $raw = (string) @file_get_contents($file);
        $lines = preg_split('/\r\n|\r|\n/', $raw) ?: [];
        $rules = [];
        foreach ($lines as $idx => $line) {
            $trimmed = trim($line);
            if ($trimmed === '' || strpos($trimmed, '#') === 0) {
                continue;
            }
            $rules[] = [
                'pattern' => $trimmed,
                'line' => $idx + 1,
                'is_dir' => substr($trimmed, -1) === '/'
            ];
        }

        return [
            'success' => true,
            'exists' => true,
            'rules' => $rules,
            'raw' => $raw
        ];
    }

    public static function isPathTracked($repoPath, $relPath) {
        $info = self::inspectPath($repoPath);
        $clean = str_replace('\\', '/', trim((string) $relPath));
        $clean = ltrim(rtrim($clean, '/'), '/');
        if (!$info['is_git'] || $clean === '' || strpos($clean, '..') !== false || strpos($clean, '-') === 0) {
            return false;
        }
        $res = self::execGit($info['resolved_path'], ['ls-files', '--error-unmatch', '--', $clean]);
        return ($res['code'] === 0);
    }

    public static function addIgnoreRule($repoPath, $pattern, $untrack = false, $untrackTarget = '') {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'message' => $info['message'],
                'rules' => [],
                'output' => ''
            ];
        }

        $cleanPattern = self::normalizeIgnorePattern($pattern);
        if ($cleanPattern === '') {
            return [
                'success' => false,
                'message' => 'Please enter a valid file, folder, or pattern to ignore.',
                'rules' => self::getGitIgnore($info['resolved_path'])['rules'] ?? [],
                'output' => ''
            ];
        }

        $path = $info['resolved_path'];
        $ignoreFile = $path . DIRECTORY_SEPARATOR . '.gitignore';
        $raw = is_file($ignoreFile) ? (string) @file_get_contents($ignoreFile) : '';
        $lines = $raw !== '' ? (preg_split('/\r\n|\r|\n/', $raw) ?: []) : [];

        $alreadyPresent = false;
        foreach ($lines as $line) {
            if (trim($line) === $cleanPattern) {
                $alreadyPresent = true;
                break;
            }
        }

        $addedToFile = false;
        if (!$alreadyPresent) {
            $newRaw = $raw;
            if ($newRaw !== '' && !preg_match('/(\r\n|\r|\n)$/', $newRaw)) {
                $newRaw .= PHP_EOL;
            }
            $newRaw .= $cleanPattern . PHP_EOL;

            if (@file_put_contents($ignoreFile, $newRaw) === false) {
                return [
                    'success' => false,
                    'message' => 'Unable to write .gitignore file.',
                    'rules' => self::getGitIgnore($path)['rules'] ?? [],
                    'output' => ''
                ];
            }
            $addedToFile = true;
        }

        $outputLines = [];
        if ($addedToFile) {
            $outputLines[] = "Added \"{$cleanPattern}\" to .gitignore.";
        } else {
            $outputLines[] = "\"{$cleanPattern}\" is already present in .gitignore.";
        }

        $untrackedDone = false;
        if ($untrack) {
            $target = trim((string) ($untrackTarget !== '' ? $untrackTarget : $cleanPattern));
            $target = str_replace('\\', '/', $target);
            $target = trim($target, '/');
            if ($target !== '' && strpos($target, '..') === false && strpos($target, '-') !== 0) {
                $rmRes = self::execGit($path, ['rm', '-r', '--cached', '--ignore-unmatch', '--', $target]);
                if ($rmRes['code'] !== 0) {
                    $latest = self::getGitIgnore($path);
                    return [
                        'success' => false,
                        'message' => "Added to .gitignore, but failed to untrack \"{$target}\".",
                        'output' => trim(implode("\n", $outputLines) . "\n" . $rmRes['output']),
                        'rules' => $latest['rules'] ?? []
                    ];
                }
                if (trim($rmRes['output']) !== '') {
                    $outputLines[] = trim($rmRes['output']);
                }
                $untrackedDone = true;
            }
        }

        $latest = self::getGitIgnore($path);
        $msg = $untrackedDone
            ? "Ignored and untracked \"{$cleanPattern}\" (kept on disk)."
            : ($addedToFile ? "Added \"{$cleanPattern}\" to .gitignore." : "\"{$cleanPattern}\" is already in .gitignore.");

        return [
            'success' => true,
            'message' => $msg,
            'already_ignored' => $alreadyPresent,
            'untracked' => $untrackedDone,
            'output' => implode("\n", $outputLines),
            'rules' => $latest['rules'] ?? []
        ];
    }

    public static function removeIgnoreRule($repoPath, $pattern) {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'message' => $info['message'],
                'rules' => [],
                'output' => ''
            ];
        }

        $cleanPattern = self::normalizeIgnorePattern($pattern);
        if ($cleanPattern === '') {
            return [
                'success' => false,
                'message' => 'Invalid ignore rule.',
                'rules' => self::getGitIgnore($info['resolved_path'])['rules'] ?? [],
                'output' => ''
            ];
        }

        $path = $info['resolved_path'];
        $ignoreFile = $path . DIRECTORY_SEPARATOR . '.gitignore';
        if (!is_file($ignoreFile)) {
            return [
                'success' => true,
                'message' => 'No .gitignore file exists.',
                'rules' => [],
                'output' => ''
            ];
        }

        $raw = (string) @file_get_contents($ignoreFile);
        $lines = preg_split('/\r\n|\r|\n/', $raw) ?: [];
        $kept = [];
        $removed = false;

        foreach ($lines as $line) {
            if (trim($line) === $cleanPattern) {
                $removed = true;
                continue;
            }
            $kept[] = $line;
        }

        // Trim trailing extra blank lines while keeping a single newline if non-empty
        while (!empty($kept) && trim((string) end($kept)) === '') {
            array_pop($kept);
        }

        $newRaw = !empty($kept) ? (implode(PHP_EOL, $kept) . PHP_EOL) : '';
        if (@file_put_contents($ignoreFile, $newRaw) === false) {
            return [
                'success' => false,
                'message' => 'Unable to update .gitignore file.',
                'rules' => self::getGitIgnore($path)['rules'] ?? [],
                'output' => ''
            ];
        }

        $latest = self::getGitIgnore($path);
        return [
            'success' => true,
            'message' => $removed ? "Removed \"{$cleanPattern}\" from .gitignore." : "Rule not found in .gitignore.",
            'output' => $removed ? "Removed \"{$cleanPattern}\" from .gitignore." : '',
            'rules' => $latest['rules'] ?? []
        ];
    }

    public static function isValidBranchName($branch) {
        $branch = trim((string) $branch);
        if ($branch === '' || strpos($branch, '-') === 0 || strpos($branch, '..') !== false) {
            return false;
        }
        return (bool) preg_match('/^[A-Za-z0-9._\/-]+$/', $branch);
    }

    public static function branchExists($repoPath, $branch) {
        $info = self::inspectPath($repoPath);
        $branch = trim((string) $branch);
        if (!$info['is_git'] || !self::isValidBranchName($branch)) {
            return false;
        }
        $res = self::execGit($info['resolved_path'], ['show-ref', '--verify', '--quiet', 'refs/heads/' . $branch]);
        return ($res['code'] === 0);
    }

    /**
     * Merges a source branch into the configured target/main branch cleanly.
     */
    public static function mergeBranch($repoPath, $sourceBranch, $targetBranch, $commitMessage = '') {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'message' => $info['message'],
                'output' => ''
            ];
        }

        $path = $info['resolved_path'];
        $sourceBranch = trim((string) $sourceBranch);
        $targetBranch = trim((string) $targetBranch);

        if (!self::isValidBranchName($sourceBranch) || !self::isValidBranchName($targetBranch)) {
            return [
                'success' => false,
                'message' => 'Invalid source or main branch name.',
                'output' => ''
            ];
        }

        if ($sourceBranch === $targetBranch) {
            return [
                'success' => true,
                'already_on_target' => true,
                'message' => "Source branch is already \"{$targetBranch}\".",
                'output' => ''
            ];
        }

        if (!self::branchExists($path, $sourceBranch)) {
            return [
                'success' => false,
                'message' => "Source branch \"{$sourceBranch}\" does not exist locally.",
                'output' => ''
            ];
        }

        if (!self::branchExists($path, $targetBranch)) {
            return [
                'success' => false,
                'message' => "Main branch \"{$targetBranch}\" does not exist locally.",
                'output' => ''
            ];
        }

        $dirtyCheck = self::execGit($path, ['status', '--porcelain']);
        if (trim($dirtyCheck['stdout']) !== '') {
            return [
                'success' => false,
                'message' => "Working tree has uncommitted changes. Commit or stash changes before merging into \"{$targetBranch}\".",
                'output' => $dirtyCheck['stdout']
            ];
        }

        $checkoutRes = self::execGit($path, ['checkout', $targetBranch]);
        if ($checkoutRes['code'] !== 0) {
            return [
                'success' => false,
                'message' => "Failed to switch to main branch \"{$targetBranch}\".",
                'output' => $checkoutRes['output']
            ];
        }

        $msg = trim((string) $commitMessage) !== ''
            ? trim((string) $commitMessage)
            : "Merge branch '{$sourceBranch}' into {$targetBranch}";

        $mergeRes = self::execGit($path, ['merge', '--no-ff', $sourceBranch, '-m', $msg]);
        if ($mergeRes['code'] !== 0) {
            self::execGit($path, ['merge', '--abort']);
            return [
                'success' => false,
                'message' => "Merge conflict or error merging \"{$sourceBranch}\" into \"{$targetBranch}\" (merge aborted).",
                'output' => $mergeRes['output']
            ];
        }

        return [
            'success' => true,
            'already_on_target' => false,
            'message' => "Merged \"{$sourceBranch}\" into \"{$targetBranch}\".",
            'output' => trim($checkoutRes['output'] . "\n" . $mergeRes['output'])
        ];
    }

    /**
     * Pushes a local branch to remote (setting upstream with -u if not yet tracked).
     */
    public static function pushBranch($repoPath, $branch = '') {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'pushed' => false,
                'no_remote' => false,
                'message' => $info['message'],
                'output' => ''
            ];
        }

        $path = $info['resolved_path'];
        $branch = trim((string) $branch);
        if ($branch === '') {
            $headRes = self::execGit($path, ['rev-parse', '--abbrev-ref', 'HEAD']);
            $branch = trim((string) ($headRes['stdout'] ?? ''));
        }

        if (!self::isValidBranchName($branch) || $branch === 'HEAD') {
            return [
                'success' => false,
                'pushed' => false,
                'no_remote' => false,
                'message' => 'Invalid branch name for push.',
                'output' => ''
            ];
        }

        $remoteRes = self::execGit($path, ['remote']);
        $remotes = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', (string) $remoteRes['stdout']) ?: [])));
        if (empty($remotes)) {
            return [
                'success' => true,
                'pushed' => false,
                'no_remote' => true,
                'message' => 'No remote repository configured; skipped push.',
                'output' => ''
            ];
        }

        $remoteName = in_array('origin', $remotes, true) ? 'origin' : $remotes[0];
        $upRes = self::execGit($path, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', $branch . '@{u}']);
        $hasUpstream = ($upRes['code'] === 0 && trim((string) $upRes['stdout']) !== '');

        $cmd = $hasUpstream
            ? ['push', $remoteName, $branch]
            : ['push', '-u', $remoteName, $branch];

        $pushRes = self::execGit($path, $cmd);
        $out = trim((string) $pushRes['output']);

        return [
            'success' => ($pushRes['code'] === 0),
            'pushed' => ($pushRes['code'] === 0),
            'no_remote' => false,
            'remote' => $remoteName,
            'branch' => $branch,
            'message' => ($pushRes['code'] === 0)
                ? "Pushed \"{$branch}\" to {$remoteName}."
                : "Failed to push \"{$branch}\" to {$remoteName}.",
            'output' => $out !== '' ? $out : (($pushRes['code'] === 0) ? "Pushed {$branch} to {$remoteName}." : 'Git push failed.')
        ];
    }

    /**
     * Executes a whitelisted Git action against a validated project repository.
     */
    public static function runAction($repoPath, $action, array $params = []) {
        $info = self::inspectPath($repoPath);
        if (!$info['is_git']) {
            return [
                'success' => false,
                'message' => $info['message'],
                'output' => ''
            ];
        }

        $path = $info['resolved_path'];

        switch ($action) {
            case 'fetch':
                $res = self::execGit($path, ['fetch', '--all', '--prune']);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Fetched latest remote updates.' : 'Git fetch failed.',
                    'output' => $res['output'] ?: 'Fetch completed (up to date).'
                ];

            case 'pull':
                $res = self::execGit($path, ['pull']);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Pulled latest changes.' : 'Git pull failed.',
                    'output' => $res['output']
                ];

            case 'push':
                $res = self::execGit($path, ['push']);
                if ($res['code'] !== 0 && stripos($res['stderr'], 'no upstream branch') !== false) {
                    $bRes = self::execGit($path, ['rev-parse', '--abbrev-ref', 'HEAD']);
                    $curBranch = trim($bRes['stdout']);
                    if (self::isValidBranchName($curBranch) && $curBranch !== 'HEAD') {
                        $res = self::execGit($path, ['push', '-u', 'origin', $curBranch]);
                    }
                }
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Pushed commits to remote.' : 'Git push failed.',
                    'output' => $res['output'] ?: 'Push completed.'
                ];

            case 'stage_all':
                $res = self::execGit($path, ['add', '-A']);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'All changes staged.' : 'Failed to stage changes.',
                    'output' => $res['output'] ?: 'Staged all changes.'
                ];

            case 'stage_files':
                $files = self::sanitizeFiles($params['files'] ?? []);
                if (empty($files)) {
                    return ['success' => false, 'message' => 'Select at least one file to stage.', 'output' => ''];
                }
                $res = self::execGit($path, array_merge(['add', '--'], $files));
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Selected files staged.' : 'Failed to stage files.',
                    'output' => $res['output'] ?: ('Staged ' . count($files) . ' file(s).')
                ];

            case 'unstage_all':
                $res = self::execGit($path, ['restore', '--staged', '.']);
                if ($res['code'] !== 0) {
                    $res = self::execGit($path, ['reset']);
                }
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'All changes unstaged.' : 'Failed to unstage changes.',
                    'output' => $res['output'] ?: 'Unstaged all changes.'
                ];

            case 'unstage_files':
                $files = self::sanitizeFiles($params['files'] ?? []);
                if (empty($files)) {
                    return ['success' => false, 'message' => 'Select at least one file to unstage.', 'output' => ''];
                }
                $res = self::execGit($path, array_merge(['restore', '--staged', '--'], $files));
                if ($res['code'] !== 0) {
                    $res = self::execGit($path, array_merge(['reset', 'HEAD', '--'], $files));
                }
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Selected files unstaged.' : 'Failed to unstage files.',
                    'output' => $res['output'] ?: ('Unstaged ' . count($files) . ' file(s).')
                ];

            case 'commit':
                $commitMsg = trim((string) ($params['message'] ?? ''));
                if ($commitMsg === '') {
                    return ['success' => false, 'message' => 'Commit message is required.', 'output' => ''];
                }
                $stageOutput = '';
                if (!empty($params['stage_all'])) {
                    $stageRes = self::execGit($path, ['add', '-A']);
                    if ($stageRes['code'] !== 0) {
                        return [
                            'success' => false,
                            'message' => 'Failed to stage files before commit.',
                            'output' => $stageRes['output']
                        ];
                    }
                    $stageOutput = $stageRes['output'];
                }
                $res = self::execGit($path, ['commit', '-m', $commitMsg]);
                $combinedOut = trim($stageOutput . ($stageOutput !== '' ? "\n" : '') . $res['output']);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? 'Changes committed successfully.' : 'Git commit failed.',
                    'output' => $combinedOut
                ];

            case 'switch_branch':
                $branch = trim((string) ($params['branch'] ?? ''));
                if (!self::isValidBranchName($branch)) {
                    return ['success' => false, 'message' => 'Invalid branch name.', 'output' => ''];
                }
                $res = self::execGit($path, ['checkout', $branch]);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? "Switched to branch \"$branch\"." : 'Failed to switch branch.',
                    'output' => $res['output']
                ];

            case 'create_branch':
                $branch = trim((string) ($params['branch'] ?? ''));
                if (!self::isValidBranchName($branch)) {
                    return ['success' => false, 'message' => 'Invalid branch name. Use letters, numbers, ., _, /, or -.', 'output' => ''];
                }
                $res = self::execGit($path, ['checkout', '-b', $branch]);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? "Created and switched to branch \"$branch\"." : 'Failed to create branch.',
                    'output' => $res['output']
                ];

            case 'discard_file':
                $files = self::sanitizeFiles([$params['file'] ?? '']);
                if (empty($files)) {
                    return ['success' => false, 'message' => 'Invalid file path.', 'output' => ''];
                }
                $file = $files[0];
                $isUntracked = !empty($params['untracked']);
                $res = $isUntracked
                    ? self::execGit($path, ['clean', '-f', '--', $file])
                    : self::execGit($path, ['checkout', '--', $file]);
                return [
                    'success' => ($res['code'] === 0),
                    'message' => ($res['code'] === 0) ? "Discarded changes in \"$file\"." : 'Failed to discard changes.',
                    'output' => $res['output'] ?: "Reverted $file"
                ];

            default:
                return ['success' => false, 'message' => 'Unsupported Git action.', 'output' => ''];
        }
    }
}
