const module = {
    modalId: "#module-modal",
    modalEditId: "#module-edit-modal",
    formId: "#module-form",
    formEditId: "#module-edit-form",
    tableId: "#module-table",
    utilityUrl: "utilities/project-module/",
}

populateSelect([
    {
        url: "utilities/module-status/get-all.php",
        selectId: "#module-status",
        text: "status",
        value: "id",
    },
]);

let moduleTable = initDataTable({
    tableId: module.tableId,
    ajaxUrl: module.utilityUrl + "get-all.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                let desc = data.description ? data.description : "No description provided.";
                if (desc.length > 90) {
                    desc = desc.substring(0, 90) + "...";
                }
                const title = $("<div>").text(data.module || "").html();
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
            data: function(data) {
                const statusStyles = {
                    1: { icon: "fa-clock", classes: "bg-secondary-subtle text-secondary border-secondary-subtle" },
                    2: { icon: "fa-gears", classes: "bg-primary-subtle text-primary border-primary-subtle" },
                    3: { icon: "fa-circle-check", classes: "bg-success-subtle text-success border-success-subtle" },
                    4: { icon: "fa-ban", classes: "bg-danger-subtle text-danger border-danger-subtle" }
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
                    name: "module"
                });
            },
            className: "text-end no-wrap-column",
            orderable: false
        }
    ],
});

function onModuleMutated() {
    if (typeof refreshProjectModulesDropdown === "function") refreshProjectModulesDropdown();
    if (typeof refreshTaskModuleAndFeatureOptions === "function") refreshTaskModuleAndFeatureOptions();
    if (typeof loadDashboardCounts === "function") loadDashboardCounts();
    if (typeof featureTable !== "undefined") reloadDataTable(featureTable);
}

// Dynamic feature rows inside Add New Module modal
let moduleFeatureRowIdx = 0;

function updateModuleFeaturesEmptyState() {
    const hasRows = $("#module-features-container .module-feature-row").length > 0;
    $("#module-features-empty").toggle(!hasRows);
}

function resetModuleFeatureRows() {
    moduleFeatureRowIdx = 0;
    $("#module-features-container").empty();
    updateModuleFeaturesEmptyState();
}

$("#btn-add-module-feature-row").on("click", function() {
    const idx = moduleFeatureRowIdx++;
    const $row = $(`
        <div class="module-feature-row bg-light border border-light-subtle rounded-3 p-2">
            <div class="row g-2 align-items-start">
                <div class="col-md-5">
                    <input type="text"
                           name="features[${idx}][feature]"
                           class="form-control form-control-sm bg-white border rounded-3 shadow-none module-feature-title"
                           placeholder="Feature title (e.g. Login Page)"
                           required>
                </div>
                <div class="col-md-6">
                    <input type="text"
                           name="features[${idx}][description]"
                           class="form-control form-control-sm bg-white border rounded-3 shadow-none"
                           placeholder="Short description (optional)">
                </div>
                <div class="col-md-1 text-end">
                    <button type="button"
                            class="btn btn-sm btn-link text-danger p-1 btn-remove-module-feature-row"
                            title="Remove feature">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        </div>
    `);

    $("#module-features-container").append($row);
    updateModuleFeaturesEmptyState();
    $row.find(".module-feature-title").trigger("focus");
});

$(document).on("click", ".btn-remove-module-feature-row", function() {
    $(this).closest(".module-feature-row").remove();
    updateModuleFeaturesEmptyState();
});

$(module.modalId).on("hidden.bs.modal", function() {
    resetModuleFeatureRows();
});

createFrmSubmitHandler([
    {
        formId: module.formId,
        utilityURL: module.utilityUrl + "add.php",
        dataTable: moduleTable,
        modalId: module.modalId,
        callback: function() {
            resetModuleFeatureRows();
            onModuleMutated();
        }
    },
    {
        formId: module.formEditId,
        utilityURL: module.utilityUrl + "update.php",
        dataTable: moduleTable,
        modalId: module.modalEditId,
        callback: onModuleMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-module",
    utilityURL: module.utilityUrl + "delete.php",
    dataTable: moduleTable,
    callback: onModuleMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-module",
    utilityURL: module.utilityUrl + "get.php",
    callback: function(data){
        $("#module-id").val(data.id);
        $("#module").val(data.module);
        $("#module-description").val(data.description);
        $("#module-status").val(data.status);
        $("#module-edit-version").val(data.version_id);
        $(module.modalEditId).modal("toggle");
    }
});