const tech = {
    modalId: "#tech-modal",
    modalEditId: "#tech-edit-modal",
    formId: "#tech-form",
    formEditId: "#tech-edit-form",
    tableId: "#tech-table",
    utilityUrl: "utilities/project-tech/",
}

$("#a-tech-project-id, #e-tech-project-id").val(projectId).attr("value", projectId);

let techTable = initDataTable({
    tableId: tech.tableId,
    ajaxUrl: tech.utilityUrl + "get-all.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                const name = $("<div>").text(data.technology || "").html();
                const desc = data.description ? $("<div>").text(data.description).html() : "";
                return `
                    <div>
                        <span class="fw-semibold text-dark d-block" style="font-size: 0.9rem; line-height: 1.3;">${name}</span>
                        ${desc ? `<span class="text-muted d-block" style="font-size: 0.78rem; line-height: 1.35;">${desc}</span>` : ""}
                    </div>
                `;
            }
        },
        {
            data: "type",
            className: "no-wrap-column",
            render: function(data) {
                const typeStyles = {
                    Frontend: "bg-primary-subtle text-primary border-primary-subtle",
                    Backend: "bg-success-subtle text-success border-success-subtle",
                    Database: "bg-info-subtle text-info-emphasis border-info-subtle",
                    DevOps: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
                    Other: "bg-secondary-subtle text-secondary border-secondary-subtle"
                };
                const cls = typeStyles[data] || typeStyles.Other;
                const label = $("<div>").text(data || "Other").html();
                return `<span class="badge border ${cls}">${label}</span>`;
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
                    name: "tech"
                });
            },
            className: "text-end no-wrap-column",
            orderable: false
        }
    ],
});

function onTechMutated() {
    if (typeof refreshProjectTechDatalist === "function") refreshProjectTechDatalist();
}

createFrmSubmitHandler([
    {
        formId: tech.formId,
        utilityURL: tech.utilityUrl + "add.php",
        dataTable: techTable,
        modalId: tech.modalId,
        callback: onTechMutated
    },
    {
        formId: tech.formEditId,
        utilityURL: tech.utilityUrl + "update.php",
        dataTable: techTable,
        modalId: tech.modalEditId,
        callback: onTechMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-tech",
    utilityURL: tech.utilityUrl + "delete.php",
    dataTable: techTable,
    callback: onTechMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-tech",
    utilityURL: tech.utilityUrl + "get.php",
    callback: function(data){
        $("#tech-id").val(data.id);
        $("#tech-name").val(data.technology);
        $("#tech-description").val(data.description);
        $("#tech-type").val(data.type);
        $(tech.modalEditId).modal("toggle");
    }
});