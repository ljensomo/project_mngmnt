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
                return createDataTableBtns({
                    edit: true,
                    delete: true,
                    data: data.id,
                    name: "version"
                });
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