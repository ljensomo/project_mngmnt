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

// Example data state fetched from your backend data-attributes or latest record row
const currentLatestVersion = "v0.0.0"; 

document.getElementById('version_bump_type').addEventListener('change', function() {
    const bumpType = this.value;
    const previewBadge = document.getElementById('version-preview');
    
    let parts = currentLatestVersion.replace('v', '').split('.').map(Number);
    if (parts.length !== 3) parts = [1, 0, 0];

    let major = parts[0];
    let minor = parts[1];
    let patch = parts[2];

    if (bumpType === 'major' || bumpType === '1') {
        major += 1;
        minor = 0;
        patch = 0;
    } else if (bumpType === 'minor' || bumpType === '2') {
        minor += 1;
        patch = 0;
    } else if (bumpType === 'patch' || bumpType === '3') {
        patch += 1;
    }

    previewBadge.textContent = `v${major}.${minor}.${patch}`;
});

function onVersionMutated() {
    if (typeof refreshProjectVersionsDropdown === "function") refreshProjectVersionsDropdown();
    if (typeof moduleTable !== "undefined") reloadDataTable(moduleTable);
    if (typeof featureTable !== "undefined") reloadDataTable(featureTable);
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