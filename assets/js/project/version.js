const version = {
    modalId: "#version-modal",
    modalEditId: "#version-edit-modal",
    formId: "#version-form",
    formEditId: "#version-edit-form",
    tableId: "#version-table",
    utilityUrl: "utilities/project-version/",
}

$("#a-version-project-id, #e-version-project-id").val(projectId).attr("value", projectId);

let versionTable = initDataTable({
    tableId: version.tableId,
    ajaxUrl: version.utilityUrl + "get-all.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                const ver = $("<div>").text(data.version_number || "").html();
                const created = formatReadableDate(data.date_created);
                return `
                    <div>
                        <span class="fw-bold text-dark font-monospace d-block">v${ver}</span>
                        <span class="text-muted d-block" style="font-size: 0.72rem;">${created}</span>
                    </div>
                `;
            },
            className: "no-wrap-column"
        },
        {
            data: "remarks",
            render: function(data) {
                return data
                    ? `<span class="text-secondary small">${$("<div>").text(data).html()}</span>`
                    : `<span class="text-muted small">&mdash;</span>`;
            }
        },
        {
            data: "status",
            className: "no-wrap-column",
            render: function(data, type, row) {
                const statusConfig = {
                    1: { icon: "fa-code", classes: "bg-warning-subtle text-warning-emphasis border-warning-subtle" },
                    2: { icon: "fa-paper-plane", classes: "bg-info-subtle text-info-emphasis border-info-subtle" },
                    3: { icon: "fa-circle-check", classes: "bg-success-subtle text-success border-success-subtle" },
                    4: { icon: "fa-box-archive", classes: "bg-secondary-subtle text-secondary border-secondary-subtle" },
                    5: { icon: "fa-ban", classes: "bg-danger-subtle text-danger border-danger-subtle" }
                };
                const currentStatus = statusConfig[data] || {
                    icon: "fa-circle-question",
                    classes: "bg-light text-muted border-light-subtle"
                };
                const label = $("<div>").text(row.status_name || "").html();

                return `
                    <span class="badge border ${currentStatus.classes} d-inline-flex align-items-center">
                        <i class="fa-solid ${currentStatus.icon} me-1"></i>${label}
                    </span>
                `;
            }
        },
        {
            data: "target_date_release",
            className: "text-muted small no-wrap-column",
            render: function(data, type) {
                if (type === "sort" || type === "type") return data || "";
                return (data && data !== "0000-00-00") ? formatReadableDate(data) : `&mdash;`;
            }
        },
        {
            data: "date_released",
            className: "text-muted small no-wrap-column",
            render: function(data, type) {
                if (type === "sort" || type === "type") return data || "";
                return (data && data !== "0000-00-00")
                    ? formatReadableDate(data)
                    : `<span class="badge bg-light text-muted border">Pending</span>`;
            }
        },
        {
            data: function(data) {
                const isReleasedActive = Number(data.status) === 3;
                const verEsc = $("<div>").text(data.version_number || "").html();
                const releaseBtn = !isReleasedActive
                    ? `<button type="button" class="btn btn-sm btn-action-card rounded-3 d-inline-flex align-items-center justify-content-center transition-all hover-success btn-release-version" data-id="${data.id}" data-version="${verEsc}" title="Release &amp; merge to main branch"><i class="fas fa-rocket"></i></button>`
                    : "";
                const stdBtns = createDataTableBtns({
                    edit: true,
                    delete: true,
                    data: data.id,
                    name: "version"
                });
                return `<div class="d-inline-flex align-items-center gap-1">${releaseBtn}${stdBtns}</div>`;
            },
            className: "text-end no-wrap-column",
            orderable: false
        }
    ],
});

let versionBranchManuallyEdited = false;

function getNextVersionPreview(bumpType) {
    const rows = versionTable && typeof versionTable.rows === "function"
        ? versionTable.rows().data().toArray()
        : [];

    if (!rows || rows.length === 0) {
        return "v1.0.0";
    }

    let latest = "0.0.0";
    let maxId = -1;
    rows.forEach(function(r) {
        const rid = Number(r.id) || 0;
        if (rid >= maxId && r.version_number) {
            maxId = rid;
            latest = String(r.version_number).replace(/^v/i, "");
        }
    });

    const parts = latest.split(".").map(n => parseInt(n, 10) || 0);
    let major = parts[0] ?? 0;
    let minor = parts[1] ?? 0;
    let patch = parts[2] ?? 0;

    if (bumpType === "major" || bumpType === "1") {
        major += 1;
        minor = 0;
        patch = 0;
    } else if (bumpType === "minor" || bumpType === "2") {
        minor += 1;
        patch = 0;
    } else {
        patch += 1;
    }

    return `v${major}.${minor}.${patch}`;
}

function syncVersionBranchModalState() {
    const bumpType = $("#version_bump_type").val() || "3";
    const nextVersion = getNextVersionPreview(bumpType);
    $("#version-preview").text(nextVersion);

    if (!versionBranchManuallyEdited) {
        $("#version-git-branch").val(nextVersion);
    }

    const repoStatus = typeof currentProjectData !== "undefined" && currentProjectData
        ? currentProjectData.repo_status
        : null;
    const isGitRepo = Boolean(repoStatus && repoStatus.is_git);

    const $toggle = $("#version-create-git-branch");
    const $branchRow = $("#version-git-branch-row");
    const $hint = $("#version-git-repo-hint");

    if (isGitRepo) {
        $toggle.prop("disabled", false);
        $hint.removeClass("text-warning-emphasis").addClass("text-muted")
            .text("Creates and switches to this branch in the project's Git repository.");
        $branchRow.toggle($toggle.is(":checked"));
    } else {
        $toggle.prop("checked", false).prop("disabled", true);
        $branchRow.hide();
        $hint.removeClass("text-muted").addClass("text-warning-emphasis")
            .text("No valid Git repository configured. Version will still be saved in the database.");
    }
}

$("#version_bump_type").on("change", function() {
    const nextVersion = getNextVersionPreview(this.value);
    $("#version-preview").text(nextVersion);
    if (!versionBranchManuallyEdited) {
        $("#version-git-branch").val(nextVersion);
    }
});

$("#version-git-branch").on("input", function() {
    versionBranchManuallyEdited = $(this).val().trim() !== "";
});

$("#version-create-git-branch").on("change", function() {
    $("#version-git-branch-row").toggle(this.checked);
});

$(version.modalId).on("show.bs.modal", function() {
    versionBranchManuallyEdited = false;
    const isGitRepo = Boolean(
        typeof currentProjectData !== "undefined" &&
        currentProjectData &&
        currentProjectData.repo_status &&
        currentProjectData.repo_status.is_git
    );
    $("#version-create-git-branch").prop("checked", isGitRepo);
    syncVersionBranchModalState();
});

function onVersionMutated() {
    if (typeof refreshProjectVersionsDropdown === "function") refreshProjectVersionsDropdown();
    if (typeof moduleTable !== "undefined") reloadDataTable(moduleTable);
    if (typeof featureTable !== "undefined") reloadDataTable(featureTable);
    if (typeof loadProjectGitStatus === "function") loadProjectGitStatus();
    if (typeof loadGitReferenceOptions === "function") loadGitReferenceOptions();
}

createFrmSubmitHandler([
    {
        formId: version.formId,
        utilityURL: version.utilityUrl + "add.php",
        dataTable: versionTable,
        modalId: version.modalId,
        callback: onVersionMutated
    },
    {
        formId: version.formEditId,
        utilityURL: version.utilityUrl + "update.php",
        dataTable: versionTable,
        modalId: version.modalEditId,
        callback: onVersionMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-version",
    utilityURL: version.utilityUrl + "delete.php",
    dataTable: versionTable,
    callback: onVersionMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-version",
    utilityURL: version.utilityUrl + "get.php",
    callback: function(data){
        $("#version-id").val(data.id);
        $("#version-number").val(data.version_number);
        $("#version-remarks").val(data.remarks);
        $("#version-status").val(data.status);
        $("#version-target-date-release").val(data.target_date_release);
        $("#version-release-date").val(data.date_released);
        $(version.modalEditId).modal("toggle");
    }
});

// Release version & optionally merge branch into configured main branch
$(document).on("click", ".btn-release-version", function() {
    const versionId = $(this).data("id");
    const verNum = String($(this).data("version") || "").replace(/^v/i, "");
    const mainBranch = (typeof currentProjectData !== "undefined" && currentProjectData && currentProjectData.main_branch)
        ? String(currentProjectData.main_branch).trim() || "main"
        : "main";
    const isGitRepo = Boolean(
        typeof currentProjectData !== "undefined" &&
        currentProjectData &&
        currentProjectData.repo_status &&
        currentProjectData.repo_status.is_git
    );

    const branches = (typeof currentGitState !== "undefined" && currentGitState && Array.isArray(currentGitState.branches))
        ? currentGitState.branches
        : [];
    const currentHead = (typeof currentGitState !== "undefined" && currentGitState && currentGitState.branch)
        ? currentGitState.branch
        : "";
    const hasRemote = Boolean(typeof currentGitState !== "undefined" && currentGitState && currentGitState.remote_url);

    const candidates = [`v${verNum}`, verNum, `release/v${verNum}`];
    let defaultSource = currentHead;
    for (const c of candidates) {
        if (branches.some(b => b.name === c)) {
            defaultSource = c;
            break;
        }
    }

    const esc = str => $("<div>").text(str == null ? "" : String(str)).html();
    const branchOptions = branches.map(function(b) {
        const selected = b.name === defaultSource ? "selected" : "";
        return `<option value="${esc(b.name)}" ${selected}>${esc(b.name)}${b.current ? " (current)" : ""}</option>`;
    }).join("");

    const gitSectionHtml = isGitRepo
        ? `
            <div class="bg-light border rounded-3 p-3 text-start mt-2">
                <div class="form-check form-switch mb-2">
                    <input class="form-check-input" type="checkbox" role="switch" id="swal-release-merge" checked>
                    <label class="form-check-label fw-semibold small text-dark" for="swal-release-merge">
                        Merge into main branch (<code class="text-primary">${esc(mainBranch)}</code>)
                    </label>
                </div>
                <div id="swal-release-source-wrap">
                    <label for="swal-release-source" class="form-label small fw-bold text-muted text-uppercase mb-1">Source Branch</label>
                    ${branches.length > 0
                        ? `<select id="swal-release-source" class="form-select form-select-sm font-monospace">${branchOptions}</select>`
                        : `<input type="text" id="swal-release-source" class="form-control form-control-sm font-monospace" value="${esc(defaultSource || ("v" + verNum))}">`
                    }
                    <small class="text-muted d-block mt-1 mb-2" style="font-size: 0.72rem;">
                        Checks out <code>${esc(mainBranch)}</code> and merges the selected branch.
                    </small>
                    <div class="form-check form-switch pt-2 border-top">
                        <input class="form-check-input" type="checkbox" role="switch" id="swal-release-push" ${hasRemote ? "checked" : "disabled"}>
                        <label class="form-check-label fw-semibold small ${hasRemote ? "text-dark" : "text-muted"}" for="swal-release-push">
                            Push merged <code>${esc(mainBranch)}</code> to remote
                        </label>
                        ${!hasRemote ? '<div class="text-muted" style="font-size: 0.71rem;">No remote repository configured.</div>' : ""}
                    </div>
                </div>
            </div>
        `
        : `<p class="text-muted small mt-2 mb-0">No Git repository linked. This will mark <strong>v${esc(verNum)}</strong> as <strong>Active (Released)</strong> in the database.</p>`;

    const logOptionHtml = `
        <div class="form-check text-start mt-2 px-1">
            <input class="form-check-input" type="checkbox" id="swal-release-log-errors" checked>
            <label class="form-check-label small text-muted" for="swal-release-log-errors">
                Log error &amp; diagnostic details if release fails
            </label>
        </div>
        <div id="swal-release-error-box" class="alert alert-danger text-start small mt-2 mb-0" style="display: none;"></div>
    `;

    function renderReleaseFailure(errMsg, detailText, logPath) {
        const $box = $("#swal-release-error-box");
        const cleanDetail = String(detailText || "").trim();
        const logNote = logPath
            ? `<div class="mt-1 text-muted" style="font-size: 0.72rem;"><i class="fas fa-file-lines me-1"></i>Logged to <code>${esc(logPath)}</code></div>`
            : "";
        const preHtml = cleanDetail
            ? `<pre class="mt-2 mb-0 p-2 bg-dark text-light rounded font-monospace" style="max-height: 130px; overflow: auto; white-space: pre-wrap; font-size: 0.73rem;">${esc(cleanDetail)}</pre>`
            : "";

        $box.html(`
            <div class="fw-semibold"><i class="fas fa-triangle-exclamation me-1"></i>${esc(errMsg || "Release failed.")}</div>
            ${preHtml}
            ${logNote}
        `).show();

        if (typeof setGitCommandOutput === "function") {
            setGitCommandOutput(`${errMsg || "Release failed."}${cleanDetail ? "\n\n" + cleanDetail : ""}`, true);
        }
    }

    const initialConfirmText = isGitRepo
        ? (hasRemote ? "Release, Merge & Push" : "Release & Merge")
        : "Release Version";

    function updateReleaseConfirmLabel() {
        if (!isGitRepo) return;
        const doMerge = $("#swal-release-merge").is(":checked");
        const doPush = doMerge && hasRemote && $("#swal-release-push").is(":checked");
        const btnText = !doMerge ? "Release Version" : (doPush ? "Release, Merge & Push" : "Release & Merge");
        const confirmBtn = Swal.getConfirmButton();
        if (confirmBtn) confirmBtn.textContent = btnText;
    }

    Swal.fire({
        title: `Release v${esc(verNum)}?`,
        html: `
            <p class="text-muted small mb-1">
                Previous Active versions will be archived automatically.
            </p>
            ${gitSectionHtml}
            ${logOptionHtml}
        `,
        icon: "question",
        showCancelButton: true,
        reverseButtons: true,
        buttonsStyling: false,
        confirmButtonText: initialConfirmText,
        cancelButtonText: "Cancel",
        showLoaderOnConfirm: true,
        allowOutsideClick: () => !Swal.isLoading(),
        customClass: {
            popup: "pms-modal-popup",
            confirmButton: "btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm",
            cancelButton: "btn btn-sm btn-light border rounded-pill px-4"
        },
        didOpen: function() {
            $("#swal-release-merge").on("change", function() {
                $("#swal-release-source-wrap").toggle(this.checked);
                updateReleaseConfirmLabel();
            });
            $("#swal-release-push").on("change", updateReleaseConfirmLabel);
        },
        preConfirm: function() {
            $("#swal-release-error-box").hide().empty();
            const mergeToMain = isGitRepo && $("#swal-release-merge").is(":checked") ? 1 : 0;
            const pushToRemote = mergeToMain && $("#swal-release-push").is(":checked") ? 1 : 0;
            const sourceBranch = isGitRepo ? ($("#swal-release-source").val() || "").trim() : "";
            const logErrors = $("#swal-release-log-errors").is(":checked") ? 1 : 0;

            return $.ajax({
                url: version.utilityUrl + "release.php",
                type: "POST",
                data: {
                    project_id: projectId,
                    version_id: versionId,
                    merge_to_main: mergeToMain,
                    push_to_remote: pushToRemote,
                    source_branch: sourceBranch,
                    log_errors: logErrors
                },
                dataType: "json"
            }).then(function(response) {
                if (!response || !response.success) {
                    const msg = (response && response.message) || "Release failed.";
                    const detail = (response && (response.error_detail || response.git_output)) || "";
                    renderReleaseFailure(msg, detail, response ? response.log_path : null);
                    Swal.showValidationMessage("See error details above.");
                    return false;
                }
                return response;
            }).catch(function(err) {
                let msg = "Request failed";
                let detail = "";
                if (err && err.responseJSON) {
                    msg = err.responseJSON.message || msg;
                    detail = err.responseJSON.error_detail || err.responseJSON.git_output || "";
                } else if (err) {
                    msg = `Server error (HTTP ${err.status || "?"} ${err.statusText || ""})`.trim();
                    const raw = String(err.responseText || "").trim();
                    detail = raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().substring(0, 600);
                }
                renderReleaseFailure(msg, detail, null);
                Swal.showValidationMessage("Release failed. Check error details above.");
            });
        }
    }).then(function(result) {
        if (!result.isConfirmed || !result.value) return;
        const res = result.value;

        if (res.git_output && typeof setGitCommandOutput === "function") {
            setGitCommandOutput(res.git_output, false);
        }

        reloadDataTable(versionTable);
        onVersionMutated();
        if (typeof loadProjectDetails === "function") loadProjectDetails();

        showToast({
            type: "success",
            title: res.title || "Version Released",
            message: res.message || `Version v${verNum} released.`
        });
    });
});