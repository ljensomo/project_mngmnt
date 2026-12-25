let currentGitState = null;
let gitBusy = false;

function setGitCommandOutput(text, isError = false) {
    const $out = $("#git-command-output");
    $out.toggleClass("text-danger-emphasis", isError);
    $out.toggleClass("text-light", !isError);
    $out.text(text && String(text).trim() !== "" ? text : "Done.");
}

function setGitLoadingState(isLoading) {
    gitBusy = isLoading;
    $("#btn-git-refresh, #btn-git-fetch, #btn-git-pull, #btn-git-push, #btn-git-commit, #btn-git-stage-all, #btn-git-unstage-all, #btn-git-stage-selected, #git-branch-select, #btn-git-new-branch")
        .prop("disabled", isLoading);
}

function loadGitReferenceOptions() {
    $.ajax({
        url: "utilities/project-task/get-open-tasks.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    }).done(function(res) {
        const $sel = $("#git-ref-task");
        $sel.find('option[value!=""]').remove();
        const rows = res && Array.isArray(res.data) ? res.data : [];
        rows.forEach(function(t) {
            const label = `#${t.id}: ${t.task}`;
            $sel.append($("<option>").val(`[Task #${t.id}]`).text(label.length > 42 ? label.substring(0, 42) + "..." : label));
        });
    });

    $.ajax({
        url: "utilities/project-version/get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    }).done(function(res) {
        const $sel = $("#git-ref-version");
        $sel.find('option[value!=""]').remove();
        const rows = res && Array.isArray(res.data) ? res.data : [];
        rows.forEach(function(v) {
            $sel.append($("<option>").val(`[v${v.version_number}]`).text(`v${v.version_number}`));
        });
    });
}

function showGitErrorState(message) {
    $("#git-loading-state").hide();
    $("#git-workspace").hide();
    $("#git-unconfigured-state").hide();
    $("#git-error-message").text(message || "Unable to load Git repository status.");
    $("#git-error-state").show();
    $("#tab-git-count").text("!").removeClass("bg-primary-subtle text-primary bg-secondary-subtle text-secondary").addClass("bg-danger-subtle text-danger");
}

function loadProjectGitStatus() {
    if (!projectId) {
        showGitErrorState("Missing project ID.");
        return;
    }

    if (!$("#git-workspace").is(":visible") && !$("#git-unconfigured-state").is(":visible")) {
        $("#git-error-state").hide();
        $("#git-loading-state").show();
    }

    $.ajax({
        url: "utilities/project-git/status.php",
        type: "GET",
        data: { pid: projectId },
        dataType: "json"
    }).done(function(response) {
        if (!response || !response.success || !response.data) {
            showGitErrorState((response && response.message) || "Invalid response from Git status endpoint.");
            return;
        }
        const data = response.data;
        currentGitState = data;

        if (!data.ready) {
            $("#git-loading-state").hide();
            $("#git-error-state").hide();
            $("#git-workspace").hide();
            $("#git-unconfigured-state").show();

            const repo = data.repo || {};
            if (!repo.configured) {
                $("#git-unconfigured-title").text("No Local Repository Configured");
                $("#git-unconfigured-desc").text("Set this project's local codebase folder path to check Git status, switch branches, commit, pull, and push.");
                $("#tab-git-count").text("Off").removeClass("bg-primary-subtle text-primary").addClass("bg-secondary-subtle text-secondary");
            } else if (!repo.exists) {
                $("#git-unconfigured-title").text("Local Directory Not Found");
                $("#git-unconfigured-desc").text(`Configured path "${repo.resolved_path}" does not exist on this machine.`);
                $("#tab-git-count").text("!").removeClass("bg-primary-subtle text-primary").addClass("bg-danger-subtle text-danger");
            } else {
                $("#git-unconfigured-title").text("Folder Is Not a Git Repository");
                $("#git-unconfigured-desc").text(`Directory "${repo.resolved_path}" exists, but no .git repository was found inside it.`);
                $("#tab-git-count").text("!").removeClass("bg-primary-subtle text-primary").addClass("bg-warning-subtle text-warning-emphasis");
            }
            return;
        }

        $("#git-loading-state").hide();
        $("#git-error-state").hide();
        $("#git-unconfigured-state").hide();
        $("#git-workspace").show();

        // Tab badge count = changed files
        const changes = Array.isArray(data.changes) ? data.changes : [];
        $("#tab-git-count")
            .text(changes.length)
            .removeClass("bg-secondary-subtle text-secondary bg-danger-subtle text-danger bg-warning-subtle text-warning-emphasis")
            .addClass("bg-primary-subtle text-primary");
        $("#git-changes-count").text(changes.length);

        // Branches
        const $branchSel = $("#git-branch-select");
        $branchSel.empty();
        const branches = Array.isArray(data.branches) ? data.branches : [];
        if (branches.length === 0 && data.branch) {
            $branchSel.append($("<option>").val(data.branch).text(data.branch).prop("selected", true));
        } else {
            branches.forEach(function(b) {
                $branchSel.append($("<option>").val(b.name).text(b.name).prop("selected", Boolean(b.current)));
            });
        }

        // Remote URL
        const $remote = $("#git-remote-url");
        if (data.remote_url) {
            $remote.html(`<i class="fas fa-link me-1 text-primary"></i>${escapeHtml(data.remote_url)}`).attr("title", data.remote_url);
        } else {
            $remote.html('<i class="fas fa-unlink me-1 text-muted"></i>No remote configured').attr("title", "");
        }

        // Ahead / Behind
        const $ab = $("#git-ahead-behind");
        $ab.empty();
        if (data.has_upstream) {
            if (data.ahead > 0) {
                $ab.append(`<span class="badge bg-primary-subtle text-primary border border-primary-subtle" title="Commits ahead of remote"><i class="fas fa-arrow-up me-1"></i>${data.ahead}</span>`);
            }
            if (data.behind > 0) {
                $ab.append(`<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle" title="Commits behind remote"><i class="fas fa-arrow-down me-1"></i>${data.behind}</span>`);
            }
            if (data.ahead === 0 && data.behind === 0) {
                $ab.append('<span class="badge bg-success-subtle text-success border border-success-subtle"><i class="fas fa-check me-1"></i>Synced</span>');
            }
        }

        renderGitChanges(changes);
        renderGitCommits(Array.isArray(data.commits) ? data.commits : []);
    }).fail(function(xhr) {
        const msg = xhr && xhr.responseText
            ? `Failed to load Git status (HTTP ${xhr.status || "error"}).`
            : "Unable to connect to Git status service.";
        showGitErrorState(msg);
    });
}

function renderGitChanges(changes) {
    const $list = $("#git-changes-list");
    $list.empty();

    if (changes.length === 0) {
        $list.html(`
            <div class="text-center text-muted py-4 small">
                <i class="fas fa-check-circle text-success d-block fa-lg mb-1"></i>
                Working tree clean — no pending changes.
            </div>
        `);
        return;
    }

    changes.forEach(function(item) {
        const safePath = escapeHtml(item.path);
        const statusStyles = {
            Modified: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
            Added: "bg-success-subtle text-success border-success-subtle",
            Deleted: "bg-danger-subtle text-danger border-danger-subtle",
            Untracked: "bg-info-subtle text-info-emphasis border-info-subtle",
            Renamed: "bg-primary-subtle text-primary border-primary-subtle"
        };
        const badgeCls = statusStyles[item.status_label] || "bg-secondary-subtle text-secondary border-secondary-subtle";
        const stagedBadge = item.staged
            ? '<span class="badge bg-success-subtle text-success border border-success-subtle" style="font-size: 0.65rem !important;">Staged</span>'
            : "";

        const actionBtn = item.staged && !item.unstaged
            ? `<button type="button" class="btn btn-sm btn-light border rounded-3 py-0 px-2 btn-git-unstage-file" data-file="${safePath}" title="Unstage file" style="font-size: 0.72rem;">Unstage</button>`
            : `<button type="button" class="btn btn-sm btn-light border rounded-3 py-0 px-2 btn-git-stage-file" data-file="${safePath}" title="Stage file" style="font-size: 0.72rem;">Stage</button>`;

        const ignoreBtn = `<button type="button" class="btn btn-sm btn-light border rounded-3 py-0 px-2 btn-git-ignore-file" data-file="${safePath}" data-untracked="${item.untracked ? "1" : "0"}" title="Ignore file or folder in .gitignore" style="font-size: 0.72rem;"><i class="fas fa-ban text-secondary"></i></button>`;
        const discardBtn = `<button type="button" class="btn btn-sm btn-light border text-danger rounded-3 py-0 px-2 btn-git-discard-file" data-file="${safePath}" data-untracked="${item.untracked ? "1" : "0"}" title="Discard changes" style="font-size: 0.72rem;"><i class="fas fa-undo"></i></button>`;

        $list.append(`
            <div class="d-flex align-items-center justify-content-between bg-light border rounded-3 px-2 py-1 gap-2">
                <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
                    <input type="checkbox" class="form-check-input mt-0 git-file-checkbox flex-shrink-0" value="${safePath}">
                    <span class="badge border ${badgeCls} flex-shrink-0" style="font-size: 0.65rem !important;">${escapeHtml(item.status_label)}</span>
                    ${stagedBadge}
                    <code class="text-dark small text-truncate" title="${safePath}">${safePath}</code>
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    ${actionBtn}
                    ${ignoreBtn}
                    ${discardBtn}
                </div>
            </div>
        `);
    });
}

function renderGitCommits(commits) {
    const $list = $("#git-commits-list");
    $list.empty();

    if (commits.length === 0) {
        $list.html('<div class="text-center text-muted py-4 small fst-italic">No commits found yet.</div>');
        return;
    }

    commits.forEach(function(c) {
        $list.append(`
            <div class="bg-light border rounded-3 px-3 py-2">
                <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                    <span class="fw-semibold text-dark small" style="line-height: 1.35;">${escapeHtml(c.subject)}</span>
                    <code class="badge bg-white text-primary border font-monospace flex-shrink-0" style="font-size: 0.7rem !important;">${escapeHtml(c.short_hash)}</code>
                </div>
                <div class="text-muted" style="font-size: 0.73rem;">
                    <i class="far fa-user me-1"></i>${escapeHtml(c.author)} &middot;
                    <i class="far fa-clock ms-1 me-1"></i>${formatReadableDate(c.date)}
                </div>
            </div>
        `);
    });
}

function runGitAction(action, payload = {}, onSuccess = null) {
    if (gitBusy) return;
    setGitLoadingState(true);

    $.ajax({
        url: "utilities/project-git/action.php",
        type: "POST",
        data: Object.assign({ project_id: projectId, action: action }, payload),
        dataType: "json"
    }).done(function(response) {
        setGitLoadingState(false);
        if (response.output !== undefined) {
            setGitCommandOutput(response.output, !response.success);
        }
        if (response.success) {
            showToast({
                type: "success",
                title: "Git Updated",
                message: response.message || "Git command completed."
            });
            loadProjectGitStatus();
            if (typeof onSuccess === "function") onSuccess(response);
        } else {
            showToast({
                type: "error",
                title: "Git Error",
                message: response.message || "Git command failed."
            });
            loadProjectGitStatus();
        }
    }).fail(function() {
        setGitLoadingState(false);
        showToast({
            type: "error",
            title: "Request Failed",
            message: "Unable to run Git command."
        });
    });
}

// Button bindings
$(document).on("click", "#btn-git-configure-path", function() {
    $("#btn-configure-repo").trigger("click");
});

$(document).on("click", "#btn-git-refresh", function() {
    loadProjectGitStatus();
    loadGitReferenceOptions();
});

$(document).on("click", "#btn-git-fetch", function() {
    runGitAction("fetch");
});

$(document).on("click", "#btn-git-pull", function() {
    runGitAction("pull");
});

$(document).on("click", "#btn-git-push", function() {
    runGitAction("push");
});

$(document).on("click", "#btn-git-stage-all", function() {
    runGitAction("stage_all");
});

$(document).on("click", "#btn-git-unstage-all", function() {
    runGitAction("unstage_all");
});

$(document).on("click", "#btn-git-stage-selected", function() {
    const files = [];
    $(".git-file-checkbox:checked").each(function() {
        files.push($(this).val());
    });
    if (files.length === 0) {
        showToast({ type: "warning", title: "No Files Selected", message: "Check at least one file to stage." });
        return;
    }
    runGitAction("stage_files", { files: files });
});

$(document).on("click", ".btn-git-stage-file", function() {
    runGitAction("stage_files", { files: [$(this).data("file")] });
});

$(document).on("click", ".btn-git-unstage-file", function() {
    runGitAction("unstage_files", { files: [$(this).data("file")] });
});

$(document).on("click", ".btn-git-discard-file", function() {
    const file = $(this).data("file");
    const isUntracked = $(this).data("untracked") == 1;

    showConfirmDialog({
        title: "Discard Changes?",
        text: isUntracked
            ? `Delete untracked file "${file}" permanently?`
            : `Revert all local changes to "${file}"?`,
        confirmText: "Yes, discard",
        variant: "danger"
    }).then(function(result) {
        if (result.isConfirmed) {
            runGitAction("discard_file", { file: file, untracked: isUntracked ? 1 : 0 });
        }
    });
});

// Branch switching
$(document).on("change", "#git-branch-select", function() {
    const targetBranch = $(this).val();
    const prevBranch = currentGitState ? currentGitState.branch : "";
    if (!targetBranch || targetBranch === prevBranch) return;

    const hasChanges = currentGitState && Array.isArray(currentGitState.changes) && currentGitState.changes.length > 0;
    if (hasChanges) {
        showConfirmDialog({
            title: `Switch to "${targetBranch}"?`,
            text: "You have uncommitted changes in your working tree. Switch branch anyway?",
            confirmText: "Switch Branch",
            variant: "primary"
        }).then(function(result) {
            if (result.isConfirmed) {
                runGitAction("switch_branch", { branch: targetBranch });
            } else {
                $("#git-branch-select").val(prevBranch);
            }
        });
    } else {
        runGitAction("switch_branch", { branch: targetBranch });
    }
});

// Create new branch
$(document).on("click", "#btn-git-new-branch", function() {
    Swal.fire({
        title: "Create New Branch",
        input: "text",
        inputLabel: "Branch name",
        inputPlaceholder: "e.g. feature/login-fix",
        showCancelButton: true,
        reverseButtons: true,
        buttonsStyling: false,
        confirmButtonText: "Create Branch",
        cancelButtonText: "Cancel",
        customClass: {
            popup: "pms-modal-popup",
            confirmButton: "btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm",
            cancelButton: "btn btn-sm btn-light border rounded-pill px-4"
        },
        inputValidator: function(value) {
            if (!value || !value.trim()) {
                return "Please enter a branch name.";
            }
            if (!/^[A-Za-z0-9._\/-]+$/.test(value.trim()) || value.trim().startsWith("-") || value.trim().includes("..")) {
                return "Invalid branch name.";
            }
        }
    }).then(function(result) {
        if (result.isConfirmed && result.value) {
            runGitAction("create_branch", { branch: result.value.trim() });
        }
    });
});

// Append task or version ref to commit message
$(document).on("change", "#git-ref-task, #git-ref-version", function() {
    const token = $(this).val();
    if (!token) return;

    const $msg = $("#git-commit-message");
    const current = $msg.val();
    if (!current.includes(token)) {
        $msg.val((current ? current.trimEnd() + " " : "") + token + " ");
    }
    $(this).val("");
    $msg.trigger("focus");
});

// Commit form
$(document).on("submit", "#git-commit-form", function(e) {
    e.preventDefault();
    const message = ($("#git-commit-message").val() || "").trim();
    const stageAll = $("#git-commit-stage-all").is(":checked");

    if (!message) {
        showToast({ type: "warning", title: "Missing Message", message: "Please enter a commit message." });
        return;
    }

    runGitAction("commit", { message: message, stage_all: stageAll ? 1 : 0 }, function() {
        $("#git-commit-message").val("");
    });
});

$(document).on("click", "#btn-git-clear-output", function() {
    $("#git-command-output").removeClass("text-danger-emphasis").addClass("text-light").text("Ready.");
});

// Initial reference options and Git status load
loadGitReferenceOptions();
loadProjectGitStatus();

$(document).on("click", "#btn-git-retry", function() {
    loadProjectGitStatus();
});

$(document).on("click", '.project-nav-link[href="#git"]', function() {
    if (!currentGitState) {
        loadProjectGitStatus();
    }
});

// .gitignore Management & Row Ignore Actions
let currentGitIgnoreRules = [];

function renderGitIgnoreRules(rules) {
    currentGitIgnoreRules = Array.isArray(rules) ? rules : [];
    const $list = $("#git-ignore-rules-list");
    $("#git-ignore-rules-count").text(currentGitIgnoreRules.length);
    $list.empty();

    const activeSet = new Set(currentGitIgnoreRules.map(r => r.pattern));
    $(".btn-git-ignore-preset").each(function() {
        const pat = $(this).data("pattern");
        const exists = activeSet.has(pat);
        $(this).prop("disabled", exists)
            .toggleClass("opacity-50", exists);
    });

    if (currentGitIgnoreRules.length === 0) {
        $list.html(`
            <div class="text-center text-muted py-4 small fst-italic">
                No active rules in .gitignore yet. Add a file, folder, or pattern above.
            </div>
        `);
        return;
    }

    currentGitIgnoreRules.forEach(function(rule) {
        const safePat = escapeHtml(rule.pattern);
        const typeLabel = rule.is_dir ? "Folder" : (String(rule.pattern).includes("*") ? "Pattern" : "File / Path");
        $list.append(`
            <div class="d-flex align-items-center justify-content-between bg-light border rounded-3 px-3 py-1 gap-2">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    <code class="text-dark small text-truncate">${safePat}</code>
                    <span class="badge bg-white text-secondary border" style="font-size: 0.64rem !important;">${typeLabel}</span>
                </div>
                <button type="button"
                        class="btn btn-sm btn-link text-danger p-0 px-1 btn-git-ignore-remove"
                        data-pattern="${safePat}"
                        title="Remove rule from .gitignore">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `);
    });
}

function loadGitIgnoreRules() {
    if (!projectId) return;
    $("#git-ignore-rules-list").html('<div class="text-center text-muted py-4 small"><i class="fas fa-spinner fa-spin me-1"></i> Loading .gitignore rules...</div>');

    $.ajax({
        url: "utilities/project-git/gitignore.php",
        type: "GET",
        data: { project_id: projectId, action: "list" },
        dataType: "json"
    }).done(function(res) {
        if (!res || !res.success) {
            $("#git-ignore-rules-list").html(`<div class="text-center text-danger py-4 small">${escapeHtml((res && res.message) || "Unable to read .gitignore.")}</div>`);
            return;
        }
        renderGitIgnoreRules(res.rules || []);
    }).fail(function() {
        $("#git-ignore-rules-list").html('<div class="text-center text-danger py-4 small">Failed to load .gitignore rules.</div>');
    });
}

function submitAddGitIgnoreRule(pattern, untrack, untrackTarget, onDone) {
    $.ajax({
        url: "utilities/project-git/gitignore.php",
        type: "POST",
        data: {
            project_id: projectId,
            action: "add",
            pattern: pattern,
            untrack: untrack ? 1 : 0,
            untrack_target: untrackTarget || ""
        },
        dataType: "json"
    }).done(function(res) {
        if (res && res.output) {
            setGitCommandOutput(res.output, !res.success);
        }
        if (res && res.success) {
            renderGitIgnoreRules(res.rules || []);
            loadProjectGitStatus();
            showToast({
                type: "success",
                title: ".gitignore Updated",
                message: res.message || `Added "${pattern}" to .gitignore.`
            });
            if (typeof onDone === "function") onDone(res);
        } else {
            showToast({
                type: "error",
                title: "Ignore Failed",
                message: (res && res.message) || "Unable to update .gitignore."
            });
        }
    }).fail(function() {
        showToast({
            type: "error",
            title: "Request Failed",
            message: "Unable to update .gitignore."
        });
    });
}

$(document).on("click", "#btn-git-manage-ignore", function() {
    $("#git-ignore-add-form")[0].reset();
    loadGitIgnoreRules();
    $("#git-ignore-modal").modal("show");
});

$(document).on("submit", "#git-ignore-add-form", function(e) {
    e.preventDefault();
    const pattern = ($("#git-ignore-pattern-input").val() || "").trim();
    const untrack = $("#git-ignore-untrack").is(":checked");
    if (!pattern) return;

    const proceed = function() {
        submitAddGitIgnoreRule(pattern, untrack, "", function() {
            $("#git-ignore-pattern-input").val("");
            $("#git-ignore-untrack").prop("checked", false);
        });
    };

    if (untrack) {
        showConfirmDialog({
            title: `Untrack "${pattern}"?`,
            text: "Git will stop tracking matching committed files (your local files stay on disk).",
            confirmText: "Yes, ignore & untrack",
            variant: "primary"
        }).then(function(r) {
            if (r.isConfirmed) proceed();
        });
    } else {
        proceed();
    }
});

$(document).on("click", ".btn-git-ignore-preset", function() {
    const pattern = String($(this).data("pattern") || "").trim();
    if (!pattern) return;
    submitAddGitIgnoreRule(pattern, $("#git-ignore-untrack").is(":checked"), "");
});

$(document).on("click", ".btn-git-ignore-remove", function() {
    const pattern = String($(this).data("pattern") || "").trim();
    if (!pattern) return;

    $.ajax({
        url: "utilities/project-git/gitignore.php",
        type: "POST",
        data: { project_id: projectId, action: "remove", pattern: pattern },
        dataType: "json"
    }).done(function(res) {
        if (res && res.output) {
            setGitCommandOutput(res.output, !res.success);
        }
        if (res && res.success) {
            renderGitIgnoreRules(res.rules || []);
            loadProjectGitStatus();
            showToast({
                type: "success",
                title: "Rule Removed",
                message: res.message || `Removed "${pattern}".`
            });
        } else {
            showToast({
                type: "error",
                title: "Remove Failed",
                message: (res && res.message) || "Unable to remove ignore rule."
            });
        }
    });
});

// Ignore file or parent folder directly from Working Tree Changes row
$(document).on("click", ".btn-git-ignore-file", function() {
    const rawFile = String($(this).data("file") || "").replace(/\\/g, "/").trim();
    const isUntracked = $(this).data("untracked") == 1;
    if (!rawFile) return;

    const slashIdx = rawFile.lastIndexOf("/");
    const parentFolder = slashIdx > 0 ? rawFile.substring(0, slashIdx + 1) : "";
    const esc = str => $("<div>").text(str == null ? "" : String(str)).html();

    const folderOptionHtml = parentFolder
        ? `
            <div class="form-check mb-1">
                <input class="form-check-input" type="radio" name="swal-ignore-choice" id="swal-ignore-folder" value="${esc(parentFolder)}">
                <label class="form-check-label small text-dark" for="swal-ignore-folder">
                    Ignore parent folder: <code class="text-primary">${esc(parentFolder)}</code>
                </label>
            </div>
        `
        : "";

    const trackedHtml = !isUntracked
        ? `
            <div class="alert alert-warning py-2 px-3 small text-start mt-2 mb-0">
                <div class="fw-semibold mb-1"><i class="fas fa-exclamation-triangle me-1"></i>Already tracked by Git</div>
                <div class="form-check m-0">
                    <input class="form-check-input" type="checkbox" id="swal-ignore-untrack-row" checked>
                    <label class="form-check-label text-dark" for="swal-ignore-untrack-row">
                        Untrack from Git index (<code>git rm --cached</code>) while keeping local file
                    </label>
                </div>
            </div>
        `
        : "";

    Swal.fire({
        title: "Ignore in .gitignore",
        html: `
            <div class="bg-light border rounded-3 p-3 text-start">
                <div class="form-check mb-1">
                    <input class="form-check-input" type="radio" name="swal-ignore-choice" id="swal-ignore-exact" value="${esc(rawFile)}" checked>
                    <label class="form-check-label small text-dark" for="swal-ignore-exact">
                        Ignore this file: <code class="text-primary">${esc(rawFile)}</code>
                    </label>
                </div>
                ${folderOptionHtml}
                <div class="mt-2 pt-2 border-top">
                    <label for="swal-ignore-custom" class="form-label small fw-bold text-muted text-uppercase mb-1">Pattern to Add</label>
                    <input type="text" id="swal-ignore-custom" class="form-control form-control-sm font-monospace" value="${esc(rawFile)}">
                </div>
            </div>
            ${trackedHtml}
        `,
        icon: "question",
        showCancelButton: true,
        reverseButtons: true,
        buttonsStyling: false,
        confirmButtonText: "Add to .gitignore",
        cancelButtonText: "Cancel",
        customClass: {
            popup: "pms-modal-popup",
            confirmButton: "btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm",
            cancelButton: "btn btn-sm btn-light border rounded-pill px-4"
        },
        didOpen: function() {
            $('input[name="swal-ignore-choice"]').on("change", function() {
                $("#swal-ignore-custom").val($(this).val());
            });
        },
        preConfirm: function() {
            const pat = ($("#swal-ignore-custom").val() || "").trim();
            if (!pat) {
                Swal.showValidationMessage("Please enter a path or pattern to ignore.");
                return false;
            }
            const shouldUntrack = !isUntracked && $("#swal-ignore-untrack-row").is(":checked");
            return { pattern: pat, untrack: shouldUntrack };
        }
    }).then(function(result) {
        if (!result.isConfirmed || !result.value) return;
        const { pattern, untrack } = result.value;
        submitAddGitIgnoreRule(pattern, untrack, pattern);
    });
});
