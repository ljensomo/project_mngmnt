const dbBackup = {
    tableId: "#db-backup-table",
    utilityUrl: "utilities/database-backup/",
};

let currentBackupConfig = null;

function escBackup(str) {
    return $("<div>").text(str == null ? "" : String(str)).html();
}

function loadBackupConfig() {
    $.ajax({
        url: dbBackup.utilityUrl + "get-config.php",
        type: "GET",
        dataType: "json"
    }).done(function(res) {
        const cfg = res && res.success && res.data ? res.data : null;
        if (!cfg) return;
        currentBackupConfig = cfg;

        $("#backup-dir-display").text(cfg.path || cfg.default_path || "");
        const $badge = $("#backup-dir-badge");
        if (!cfg.exists || !cfg.writable) {
            $badge.html(`<span class="badge bg-danger-subtle text-danger border border-danger-subtle"><i class="fas fa-triangle-exclamation me-1"></i>${escBackup(cfg.message)}</span>`);
        } else if (cfg.is_default) {
            $badge.html('<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle">Default Folder</span>');
        } else {
            $badge.html('<span class="badge bg-success-subtle text-success border border-success-subtle"><i class="fas fa-check-circle me-1"></i>Custom Folder</span>');
        }
    });
}

let dbBackupTable = initDataTable({
    tableId: dbBackup.tableId,
    ajaxUrl: dbBackup.utilityUrl + "get-all.php",
    order: [[0, "desc"]],
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                const name = escBackup(data.file_name);
                const dir = escBackup(data.storage_dir || "database_dumps");
                const missingTag = data.file_exists === false
                    ? '<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-2" style="font-size: 0.65rem !important;">Missing on disk</span>'
                    : "";
                return `
                    <div>
                        <div class="fw-semibold text-dark font-monospace small">${name}${missingTag}</div>
                        <div class="text-muted text-truncate" style="font-size: 0.72rem; max-width: 360px;" title="${dir}">
                            <i class="far fa-folder me-1"></i>${dir}
                        </div>
                    </div>
                `;
            }
        },
        { data: "file_size", className: "no-wrap-column small text-muted" },
        {
            data: "date_created",
            className: "text-center no-wrap-column small text-muted",
            render: function(data, type) {
                if (type === "sort" || type === "type") return data || "";
                return formatReadableDate(data);
            }
        },
        {
            data: function(data) {
                const customBtns = [];
                if (data.file_exists !== false) {
                    customBtns.push({
                        type: "primary",
                        icon: "fa-download",
                        id: "btn-download",
                        anchor: true,
                        href: data.download_url || data.file_path,
                        title: "Download SQL backup"
                    });
                }

                return createDataTableBtns({
                    custom: customBtns,
                    delete: true,
                    data: data.id,
                    name: "db-backup"
                });
            },
            className: "text-center no-wrap-column",
            orderable: false
        }
    ]
});

createDltRecordHandler({
    btnClass: ".btn-delete-db-backup",
    utilityURL: dbBackup.utilityUrl + "delete.php",
    dataTable: dbBackupTable,
    title: "Delete Database Backup?",
    text: "This will permanently delete the backup record and its SQL file from disk.",
    confirmText: "Yes, delete backup"
});

$(document).on("click", "#btn-configure-backup-dir", function() {
    if (typeof openFolderConfigurator !== "function") return;
    const cfg = currentBackupConfig || {};

    openFolderConfigurator({
        title: "Configure Backup Storage Folder",
        currentPath: cfg.path || cfg.default_path || "",
        showClear: Boolean(cfg && cfg.configured && !cfg.is_default),
        clearLabel: "Reset to Default",
        clearingLabel: "Resetting...",
        savingLabel: "Saving Folder...",
        savedTitle: "Backup Location Updated",
        clearedTitle: "Reset to Default",
        saveUrl: dbBackup.utilityUrl + "save-config.php",
        buildPayload: function(pathToSave) {
            return { backup_dir: pathToSave };
        },
        onSaved: function() {
            loadBackupConfig();
        }
    });
});

$("#btn-generate-backup").on("click", function() {
    const targetPath = currentBackupConfig && currentBackupConfig.path
        ? currentBackupConfig.path
        : "default backup folder";

    showConfirmDialog({
        title: "Generate Database Backup?",
        text: `A new SQL snapshot will be saved to: ${targetPath}`,
        icon: "question",
        confirmText: "Yes, generate backup",
        variant: "primary",
        preConfirm: function() {
            return $.ajax({
                url: dbBackup.utilityUrl + "generate.php",
                type: "GET",
                dataType: "json"
            }).catch(function(error) {
                Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
            });
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const response = result.value;
            if (response && response.success) {
                reloadDataTable(dbBackupTable);
                showToast({
                    type: "success",
                    title: "Backup Generated",
                    message: response.message || "Database backup created successfully."
                });
            } else {
                showToast({
                    type: "error",
                    title: "Backup Failed",
                    message: (response && response.message) || "Failed to generate backup."
                });
            }
        }
    });
});

loadBackupConfig();
