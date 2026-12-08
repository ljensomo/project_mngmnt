const feature = {
    modalId: "#feature-modal",
    modalEditId: "#feature-edit-modal",
    formId: "#feature-form",
    formEditId: "#feature-edit-form",
    tableId: "#feature-table",
    utilityUrl: "utilities/project-feature/",
}

populateSelect([
    {
        url: "utilities/feature-status/get-all.php",
        selectId: "#feature-status",
        text: "status",
        value: "id",
    },
]);

let featureTable = initDataTable({
    tableId: feature.tableId,
    ajaxUrl: feature.utilityUrl + "get-all.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                let desc = data.description ? data.description : "No description provided.";
                if (desc.length > 90) {
                    desc = desc.substring(0, 90) + "...";
                }
                const title = $("<div>").text(data.feature || "").html();
                const descSafe = $("<div>").text(desc).html();

                return `
                    <div>
                        <span class="fw-semibold text-dark d-block" style="font-size: 0.9rem; line-height: 1.3;">${title}</span>
                        <span class="text-muted d-block" style="font-size: 0.78rem; line-height: 1.35;">${descSafe}</span>
                    </div>
                `;
            }
        },
        {
            data: "module_name",
            className: "no-wrap-column",
            render: function(data) {
                return data
                    ? `<span class="badge bg-light text-secondary border">${$("<div>").text(data).html()}</span>`
                    : `<span class="text-muted small">&mdash;</span>`;
            }
        },
        {
            data: function(data) {
                const statusStyles = {
                    1: { icon: "fa-clock", classes: "bg-secondary-subtle text-secondary border-secondary-subtle" },
                    2: { icon: "fa-gears", classes: "bg-primary-subtle text-primary border-primary-subtle" },
                    3: { icon: "fa-flask", classes: "bg-warning-subtle text-warning-emphasis border-warning-subtle" },
                    4: { icon: "fa-circle-check", classes: "bg-success-subtle text-success border-success-subtle" },
                    5: { icon: "fa-ban", classes: "bg-danger-subtle text-danger border-danger-subtle" }
                };
                const currentStatus = statusStyles[data.status] || {
                    icon: "fa-circle-question",
                    classes: "bg-light text-muted border-light-subtle"
                };
                const label = $("<div>").text(data.status_name || "Planned").html();

                return `
                    <span class="badge border ${currentStatus.classes} d-inline-flex align-items-center">
                        <i class="fa-solid ${currentStatus.icon} me-1"></i>${label}
                    </span>
                `;
            },
            className: "no-wrap-column"
        },
        {
            data: "version_number",
            className: "no-wrap-column",
            render: function(data) {
                return data
                    ? `<span class="badge bg-light text-dark border font-monospace">v${$("<div>").text(data).html()}</span>`
                    : `<span class="text-muted small">&mdash;</span>`;
            }
        },
        {
            data: "date_created",
            className: "text-muted small no-wrap-column",
            render: function(data, type) {
                if (type === "sort" || type === "type") return data || "";
                return formatReadableDate(data);
            }
        },
        {
            data: function(data) {
                return createDataTableBtns({
                    edit: true,
                    delete: true,
                    data: data.id,
                    name: "feature"
                });
            },
            className: "text-end no-wrap-column",
            orderable: false
        }
    ],
});

function onFeatureMutated() {
    if (typeof refreshTaskModuleAndFeatureOptions === "function") refreshTaskModuleAndFeatureOptions();
    if (typeof loadDashboardCounts === "function") loadDashboardCounts();
}

createFrmSubmitHandler([
    {
        formId: feature.formId,
        utilityURL: feature.utilityUrl + "add.php",
        dataTable: featureTable,
        modalId: feature.modalId,
        callback: onFeatureMutated
    },
    {
        formId: feature.formEditId,
        utilityURL: feature.utilityUrl + "update.php",
        dataTable: featureTable,
        modalId: feature.modalEditId,
        callback: onFeatureMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-feature",
    utilityURL: feature.utilityUrl + "delete.php",
    dataTable: featureTable,
    callback: onFeatureMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-feature",
    utilityURL: feature.utilityUrl + "get.php",
    callback: function(data){
        $("#feature-id").val(data.id);
        $("#feature").val(data.feature);
        $("#feature-description").val(data.description);
        $("#feature-status").val(data.status);
        $("#feature-edit-version").val(data.version_id);
        $(feature.modalEditId).modal("toggle");
    }
});