const project = {
    modalId: "#project-modal",
    modalEditId: "#project-edit-modal",
    formId: "#project-form",
    formEditId: "#project-edit-form",
    tableId: "#project-table",
    utilityUrl: "utilities/project/",
}

function getStatusBadge(phaseId) {
    const statusMap = {
        // 1. Planning: A crisp, deep slate/blue instead of dark gray
        1: { 
            label: 'Planning', 
            icon: 'fa-clipboard',
            style: 'background-color: #e0f2fe; color: #0369a1; border-color: #bae6fd;' 
        },
        // 2. Design: High-contrast electric cyan
        2: { 
            label: 'Design', 
            icon: 'fa-pen-ruler',
            style: 'background-color: #ecfeff; color: #0891b2; border-color: #cffafe;' 
        },
        // 3. Development: Royal vibrant blue
        3: { 
            label: 'Development', 
            icon: 'fa-code',
            style: 'background-color: #eff6ff; color: #1d4ed8; border-color: #dbeafe;' 
        },
        // 4. Testing: High-visibility sunset orange/amber
        4: { 
            label: 'Testing', 
            icon: 'fa-bug',
            style: 'background-color: #fff7ed; color: #ea580c; border-color: #ffedd5;' 
        },
        // 5. Deployment: Electric neon purple
        5: { 
            label: 'Deployment', 
            icon: 'fa-rocket',
            style: 'background-color: #faf5ff; color: #9333ea; border-color: #f3e8ff;' 
        },
        // 6. Maintenance: Sharp dark indigo steel
        6: { 
            label: 'Maintenance', 
            icon: 'fa-screwdriver-wrench',
            style: 'background-color: #e0e7ff; color: #4338ca; border-color: #c7d2fe;' 
        },
        // 7. Closed: Emerald green pulse
        7: { 
            label: 'Closed', 
            icon: 'fa-check-circle',
            style: 'background-color: #f0fdf4; color: #15803d; border-color: #dcfce7;' 
        }
    };

    // Dynamic, vibrant fallback for safety
    const status = statusMap[phaseId] || { 
        label: 'Unknown', 
        icon: 'fa-question-circle',
        style: 'background-color: #f8fafc; color: #64748b; border-color: #e2e8f0;'
    };

    return `
        <span class="badge border rounded-pill d-inline-flex align-items-center fw-bold px-2.5 py-1" 
              style="font-size: 0.75rem; letter-spacing: 0.5px; text-transform: uppercase; ${status.style}">
            <i class="fas ${status.icon} me-2" style="font-size: 0.72rem; width: 12px; text-align: center; opacity: 0.9;"></i> 
            ${status.label}
        </span>`;
}

function getProjectTypePill(projectType) {
    const isFreelance = String(projectType || "").toLowerCase() === "freelance";
    return isFreelance
        ? `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle ms-2" style="font-size: 0.65rem !important; padding: 0.2em 0.55em !important; text-transform: uppercase;"><i class="fas fa-briefcase me-1"></i>Freelance</span>`
        : `<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle ms-2" style="font-size: 0.65rem !important; padding: 0.2em 0.55em !important; text-transform: uppercase;"><i class="fas fa-user me-1"></i>Personal</span>`;
}

let projectTable = initDataTable({
    tableId: project.tableId,
    ajaxUrl: project.utilityUrl + "get-all.php",
    order: [],
    createdRow: function(row, data) {
        $(row)
            .attr("data-project-id", data.id)
            .attr("data-is-pinned", data.is_pinned == 1 ? "1" : "0")
            .attr("draggable", "true");
        if (data.is_pinned == 1) {
            $(row).addClass("project-row-pinned");
        }
    },
    columns: [
        { data: "id", visible: false },
        {
            data: null,
            orderable: false,
            className: "text-center no-wrap-column",
            render: function(data, type, row) {
                return `
                    <div class="d-inline-flex align-items-center gap-1">
                        <span class="project-drag-handle px-1" title="Drag to reorder">
                            <i class="fas fa-grip-vertical"></i>
                        </span>
                        <div class="btn-group-vertical btn-group-sm" role="group" aria-label="Reorder">
                            <button type="button" class="btn btn-link text-secondary p-0 lh-1 btn-move-project" data-id="${row.id}" data-dir="up" title="Move up" style="font-size: 0.7rem;">
                                <i class="fas fa-chevron-up"></i>
                            </button>
                            <button type="button" class="btn btn-link text-secondary p-0 lh-1 btn-move-project" data-id="${row.id}" data-dir="down" title="Move down" style="font-size: 0.7rem;">
                                <i class="fas fa-chevron-down"></i>
                            </button>
                        </div>
                    </div>
                `;
            }
        },
        {
            data: function(data) {
                let description = data.description ? data.description : "No description provided.";
                if (description.length > 90) {
                    description = description.substring(0, 90) + "...";
                }

                let project_name = data.project_name ? data.project_name : "Project";
                let initials = project_name
                    .split(' ')
                    .filter(Boolean)
                    .map(word => word.charAt(0))
                    .join('')
                    .toUpperCase()
                    .substring(0, 2) || "PR";

                const colors = ['primary', 'indigo', 'purple', 'success', 'info', 'dark'];
                const colorClass = colors[project_name.length % colors.length];
                const isPinned = Number(data.is_pinned) === 1;
                const pinIcon = isPinned
                    ? `<i class="fas fa-thumbtack text-warning me-1" title="Pinned project" style="font-size: 0.8rem;"></i>`
                    : "";
                const safeName = $("<div>").text(project_name).html();
                const safeDesc = $("<div>").text(description).html();

                return `
                    <div class="d-flex align-items-center py-1">
                        <a href="view-project.php?id=${data.id}" class="rounded-3 bg-${colorClass}-subtle text-${colorClass} d-flex align-items-center justify-content-center fw-bold me-3 shadow-sm border border-${colorClass}-subtle text-decoration-none"
                            style="width: 40px; height: 40px; min-width: 40px; font-size: 0.9rem; letter-spacing: 0.5px;">
                            ${initials}
                        </a>

                        <div>
                            <div class="d-flex flex-wrap align-items-center">
                                ${pinIcon}
                                <h6 class="fw-bold mb-0" style="font-size: 0.95rem; line-height: 1.2;">
                                    <a href="view-project.php?id=${data.id}" class="project-title-link text-dark text-decoration-none">
                                        ${safeName}
                                    </a>
                                </h6>
                                ${getProjectTypePill(data.project_type)}
                            </div>
                            <span class="text-muted d-block mt-1" style="font-size: 0.82rem; line-height: 1.3; font-weight: 400;">
                                ${safeDesc}
                            </span>
                        </div>
                    </div>
                `;
            }
        },
        {
            data: "phase_id",
            render: (data, type, row) => getStatusBadge(row.phase_id)
        },
        {
            data: "date_created",
            className: "text-center no-wrap-column text-muted small",
            render: function(data, type) {
                if (type === "sort" || type === "type") return data || "";
                return formatReadableDate(data);
            }
        },
        {
            data: function(data) {
                return getAvatar(data.created_by_name);
            }
        },
        {
            data: null,
            className: "text-center no-wrap-column",
            orderable: false,
            render: (data, type, row) => {
                const isPinned = Number(row.is_pinned) === 1;
                const pinBtn = `<button type="button" class="btn btn-sm btn-action-card rounded-3 d-inline-flex align-items-center justify-content-center transition-all btn-pin-project ${isPinned ? "is-pinned" : "hover-warning"}" row-id="${row.id}" title="${isPinned ? "Unpin project" : "Pin project to top"}"><i class="fas fa-thumbtack"></i></button>`;
                const standardBtns = createDataTableBtns({
                    edit: true,
                    delete: true,
                    view: false,
                    data: `${row.id}`,
                    name: "project",
                    custom: [
                        {
                            anchor: true,
                            href: "project-document.php?id=" + row.id,
                            icon: "fa-regular fa-file-lines",
                            id: "doc-project",
                            title: "Project Document / PDF"
                        }
                    ]
                });
                return `<div class="d-inline-flex align-items-center gap-1">${pinBtn}${standardBtns}</div>`;
            }
        }
    ]
});

// Filter by Personal / Freelance project type
$.fn.dataTable.ext.search.push(function(settings, data, dataIndex) {
    if (!settings.nTable || settings.nTable.id !== "project-table") {
        return true;
    }
    const selectedType = $("#project-type-filter").val();
    if (!selectedType) {
        return true;
    }
    const rowData = settings.aoData[dataIndex] ? settings.aoData[dataIndex]._aData : null;
    if (!rowData) {
        return true;
    }
    return String(rowData.project_type || "Personal").toLowerCase() === selectedType.toLowerCase();
});

$("#project-type-filter").on("change", function() {
    projectTable.draw();
});

// Pin / Unpin project
$(document).on("click", ".btn-pin-project", function() {
    const id = $(this).attr("row-id");
    if (!id) return;

    $.ajax({
        url: project.utilityUrl + "toggle-pin.php",
        type: "POST",
        data: { id: id },
        dataType: "json"
    }).done(function(response) {
        if (response.success) {
            reloadDataTable(projectTable);
            showToast({
                type: "success",
                title: response.is_pinned === 1 ? "Pinned" : "Unpinned",
                message: response.message
            });
        } else {
            showToast({
                type: "error",
                title: "Update Failed",
                message: response.message || "Unable to update pin state."
            });
        }
    });
});

// Move project up / down
$(document).on("click", ".btn-move-project", function() {
    const id = $(this).data("id");
    const direction = $(this).data("dir");
    if (!id || !direction) return;

    $.ajax({
        url: project.utilityUrl + "reorder.php",
        type: "POST",
        data: { id: id, direction: direction },
        dataType: "json"
    }).done(function(response) {
        if (response.success) {
            reloadDataTable(projectTable);
        }
    });
});

// Drag-and-drop row reordering
let draggedProjectRow = null;

$(document).on("dragstart", "#project-table tbody tr", function(e) {
    draggedProjectRow = this;
    $(this).addClass("project-row-dragging");
    if (e.originalEvent && e.originalEvent.dataTransfer) {
        e.originalEvent.dataTransfer.effectAllowed = "move";
        e.originalEvent.dataTransfer.setData("text/plain", $(this).attr("data-project-id") || "");
    }
});

$(document).on("dragover", "#project-table tbody tr", function(e) {
    if (!draggedProjectRow || draggedProjectRow === this) return;
    // Keep pinned projects in the pinned section and unpinned in unpinned section
    if ($(draggedProjectRow).attr("data-is-pinned") !== $(this).attr("data-is-pinned")) {
        return;
    }
    e.preventDefault();
    $("#project-table tbody tr").removeClass("project-row-drag-over");
    $(this).addClass("project-row-drag-over");
});

$(document).on("dragleave", "#project-table tbody tr", function() {
    $(this).removeClass("project-row-drag-over");
});

$(document).on("drop", "#project-table tbody tr", function(e) {
    e.preventDefault();
    $("#project-table tbody tr").removeClass("project-row-drag-over");
    if (!draggedProjectRow || draggedProjectRow === this) return;
    if ($(draggedProjectRow).attr("data-is-pinned") !== $(this).attr("data-is-pinned")) {
        return;
    }

    const $target = $(this);
    const $dragged = $(draggedProjectRow);
    if ($dragged.index() < $target.index()) {
        $target.after($dragged);
    } else {
        $target.before($dragged);
    }

    const orderedIds = [];
    $("#project-table tbody tr").each(function() {
        const pid = $(this).attr("data-project-id");
        if (pid) orderedIds.push(pid);
    });

    $.ajax({
        url: project.utilityUrl + "reorder.php",
        type: "POST",
        data: { order: orderedIds },
        dataType: "json"
    }).done(function(response) {
        if (response.success) {
            reloadDataTable(projectTable);
        }
    });
});

$(document).on("dragend", "#project-table tbody tr", function() {
    $(this).removeClass("project-row-dragging");
    $("#project-table tbody tr").removeClass("project-row-drag-over");
    draggedProjectRow = null;
});

createFrmSubmitHandler([
    {
        formId: project.formId,
        utilityURL: project.utilityUrl + "add.php",
        dataTable: projectTable,
        modalId: project.modalId
    },
    {
        formId: project.formEditId,
        utilityURL: project.utilityUrl + "update.php",
        dataTable: projectTable,
        modalId: project.modalEditId
    }
]);

createEdtRecordHandler({
    btnClass: ".btn-edit-project",
    utilityURL: project.utilityUrl + "get.php",
    callback: function(data) {
        $("#project-id").val(data.id);
        $("#project-name").val(data.project_name);
        $("#edit-project-type-select").val(data.project_type || "Personal");
        $("#description").val(data.description);
        $("#phase").val(data.phase_id);
        $("#edit-start-date").val(data.start_date || "");
        $(project.modalEditId).modal("toggle");
    }
});

createDltRecordHandler({
    btnClass: ".btn-delete-project",
    utilityURL: project.utilityUrl + "delete.php",
    dataTable: projectTable,
});

// Sync phase dropdown with dynamic statuses and "Already Finished" switch
$(function() {
    const CLOSED_PHASE_ID = "7";
    let previousPhase = "1";

    $.ajax({
        url: "utilities/project-status/get-all.php",
        type: "GET",
        dataType: "json"
    }).done(function(response) {
        if (!response || !Array.isArray(response.data) || response.data.length === 0) return;

        const $addPhase = $("#add-phase");
        const $editPhase = $("#phase");
        const selectedAdd = $addPhase.val() || "1";
        const selectedEdit = $editPhase.val();

        $addPhase.empty();
        $editPhase.empty().append('<option value="" disabled>-- Choose Phase</option>');

        response.data.forEach(function(item) {
            const opt = $("<option>").val(String(item.id)).text(item.phase);
            $addPhase.append(opt.clone());
            $editPhase.append(opt);
        });

        $addPhase.val(selectedAdd);
        if (selectedEdit) $editPhase.val(selectedEdit);
    });

    $("#add-is-finished").on("change", function() {
        const $addPhase = $("#add-phase");
        if (this.checked) {
            if ($addPhase.val() !== CLOSED_PHASE_ID) {
                previousPhase = $addPhase.val() || "1";
            }
            $addPhase.val(CLOSED_PHASE_ID);
        } else if ($addPhase.val() === CLOSED_PHASE_ID) {
            $addPhase.val(previousPhase !== CLOSED_PHASE_ID ? previousPhase : "1");
        }
    });

    $("#add-phase").on("change", function() {
        const val = $(this).val();
        const isClosed = val === CLOSED_PHASE_ID;
        $("#add-is-finished").prop("checked", isClosed);
        if (!isClosed && val) {
            previousPhase = val;
        }
    });

    $(project.modalId).on("hidden.bs.modal", function() {
        previousPhase = "1";
        $("#project-form")[0].reset();
        $("#add-project-type").val("Personal");
        $("#add-phase").val("1");
        $("#add-is-finished").prop("checked", false);
        $("#add-is-pinned").prop("checked", false);
    });
});