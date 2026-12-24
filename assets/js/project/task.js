const task = {
    modalId: "#task-modal",
    modalEditId: "#task-edit-modal",
    formId: "#task-form",
    formEditId: "#task-edit-form",
    tableId: "#task-table",
    utilityUrl: "utilities/project-task/",
}

function getTaskTypeBadge(taskType) {
    // Normalize the string just in case of spaces or casing issues
    const type = taskType ? taskType.trim() : "Feature";

    // Configuration map for icons and color themes
    const typeConfig = {
        "Feature":       { icon: "fa-rocket",        bg: "#e3f2fd", text: "#0d47a1", border: "#bbdefb" }, // Blue
        "Bug":           { icon: "fa-bug",           bg: "#ffebee", text: "#c62828", border: "#ffcdd2" }, // Red
        "Improvement":   { icon: "fa-chart-line",    bg: "#e8f5e9", text: "#2e7d32", border: "#c8e6c9" }, // Green
        "Research":      { icon: "fa-search",        bg: "#f3e5f5", text: "#6a1b9a", border: "#e1bee7" }, // Purple
        "Documentation": { icon: "fa-book",          bg: "#efebe9", text: "#4e342e", border: "#d7ccc8" }, // Brown
        "Designing":     { icon: "fa-palette",       bg: "#fce4ec", text: "#c2185b", border: "#f8bbd0" }, // Pink
        "Testing":       { icon: "fa-flask",         bg: "#e0f7fa", text: "#00838f", border: "#b2ebf2" }, // Cyan
        "Deployment":    { icon: "fa-cloud-upload-alt", bg: "#e8eaf6", text: "#283593", border: "#c5cae9" }, // Indigo
        "Meeting":       { icon: "fa-users",         bg: "#fff3e0", text: "#ef6c00", border: "#ffe0b2" }, // Orange
        "Review":        { icon: "fa-clipboard-check", bg: "#f1f8e9", text: "#558b2f", border: "#dcedc8" }, // Light Green
        "Training":      { icon: "fa-graduation-cap", bg: "#faf1e6", text: "#8d6e63", border: "#f5e6d3" }, // Sepia
        "Maintenance":   { icon: "fa-tools",         bg: "#eceff1", text: "#37474f", border: "#cfd8dc" }, // Blue Gray
        "Support":       { icon: "fa-headset",       bg: "#fffde7", text: "#f57f17", border: "#fff9c4" }, // Yellow
        "Approval":      { icon: "fa-check-circle",  bg: "#e0f2f1", text: "#00695c", border: "#b2dfdb" }  // Teal
    };

    // Fallback if the type doesn't match anything in your DB list
    const config = typeConfig[type] || { icon: "fa-tasks", bg: "#f8f9fa", text: "#212529", border: "#dee2e6" };

    return `
        <span class="badge d-inline-flex align-items-center px-2 py-1 fw-semibold rounded-pill" 
              style="background-color: ${config.bg}; color: ${config.text}; border: 1px solid ${config.border}; font-size: 0.78rem; letter-spacing: 0.3px;">
            <i class="fas ${config.icon} me-1" style="font-size: 0.85em; opacity: 0.85;"></i>
            ${type}
        </span>`;
}

populateSelect([
    {
        url: "utilities/task-type/get-all.php",
        selectId: ["#task-type-1", "#task-type-2", "#task-category-filter"],
        text: "task_type",
        value: "id",
    },
    {
        url: "utilities/task-status/get-all.php",
        selectId: ["#status", "#task-status-filter"],
        text: "status",
        value: "id",
    },
]);

let taskProjectFeatures = [];

function isCodeTaskType($select) {
    const val = String($select.val() || "");
    const label = $select.find("option:selected").text().trim().toLowerCase();
    return ["1", "2", "3"].includes(val) || ["feature", "bug", "improvement"].includes(label);
}

function renderFilteredTaskFeatures(moduleSel, featureSel, desiredFeatureVal) {
    const $feature = $(featureSel);
    const selectedModule = String($(moduleSel).val() || "");
    const prevVal = desiredFeatureVal !== undefined ? String(desiredFeatureVal || "") : String($feature.val() || "");

    $feature.find('option').filter(function() {
        return $(this).val() !== "";
    }).remove();

    const filtered = selectedModule
        ? taskProjectFeatures.filter(f => String(f.module_id) === selectedModule)
        : taskProjectFeatures;

    filtered.forEach(function(item) {
        const label = selectedModule ? item.feature : `${item.feature}${item.module_name ? " (" + item.module_name + ")" : ""}`;
        $feature.append($("<option>").val(String(item.id)).attr("data-module-id", item.module_id || "").text(label));
    });

    if (prevVal && $feature.find(`option[value="${prevVal}"]`).length > 0) {
        $feature.val(prevVal);
    }
}

function refreshTaskModuleAndFeatureOptions(desiredModuleId, desiredFeatureId) {
    const modReq = $.ajax({
        url: "utilities/project-module/get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    });
    const featReq = $.ajax({
        url: "utilities/project-feature/get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    });

    $.when(modReq, featReq).done(function(modRes, featRes) {
        const modules = modRes[0] && Array.isArray(modRes[0].data) ? modRes[0].data : [];
        taskProjectFeatures = featRes[0] && Array.isArray(featRes[0].data) ? featRes[0].data : [];

        ["#task-module-1", "#task-module-2"].forEach(function(sel) {
            const $mod = $(sel);
            const prev = (sel === "#task-module-2" && desiredModuleId !== undefined)
                ? String(desiredModuleId || "")
                : String($mod.val() || "");

            $mod.find('option').filter(function() {
                return $(this).val() !== "";
            }).remove();

            modules.forEach(function(m) {
                $mod.append($("<option>").val(String(m.id)).text(m.module));
            });

            if (prev && $mod.find(`option[value="${prev}"]`).length > 0) {
                $mod.val(prev);
            }
        });

        renderFilteredTaskFeatures("#task-module-1", "#task-feature-1");
        renderFilteredTaskFeatures("#task-module-2", "#task-feature-2", desiredFeatureId);
    });
}

function refreshReportedBySuggestions() {
    const usersReq = $.ajax({ url: "utilities/user/get-all.php", type: "GET", dataType: "json" });
    const stakeReq = $.ajax({ url: "utilities/project-stakeholder/get-all.php?pid=" + projectId, type: "GET", dataType: "json" });

    $.when(usersReq, stakeReq).done(function(uRes, sRes) {
        const $datalist = $("#task-reported-by-suggestions");
        if ($datalist.length === 0) return;

        const names = new Set();
        const users = uRes[0] && Array.isArray(uRes[0].data) ? uRes[0].data : [];
        const stakeholders = sRes[0] && Array.isArray(sRes[0].data) ? sRes[0].data : [];

        users.forEach(function(u) {
            const fullName = [u.first_name, u.last_name].filter(Boolean).join(" ").trim();
            if (fullName) names.add(fullName);
        });
        stakeholders.forEach(function(s) {
            const name = (s.name || "").trim();
            const isInactive = String(s.status || "Active").toLowerCase() === "inactive";
            if (name && !isInactive) names.add(name);
        });

        $datalist.empty();
        names.forEach(function(n) {
            $datalist.append($("<option>").attr("value", n));
        });
    });
}

refreshTaskModuleAndFeatureOptions();
refreshReportedBySuggestions();

let taskTable = initDataTable({
    tableId: task.tableId,
    ajaxUrl: task.utilityUrl + "get-open-tasks.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                return getTaskTypeBadge(data.task_type_name);
            },
            className: "no-wrap-column"
        },
        {
            data: function(data) {
                let description = data.description ? data.description : "No description provided.";
                if (description.length > 80) {
                    description = description.substring(0, 80) + "...";
                }
                const title = $("<div>").text(data.task || "").html();
                const desc = $("<div>").text(description).html();
                const modTag = data.module_name
                    ? `<span class="badge bg-light text-secondary border me-1" style="font-size: 0.68rem !important; padding: 0.2em 0.5em !important; text-transform: none !important;"><i class="fas fa-cubes me-1 text-primary"></i>${$("<div>").text(data.module_name).html()}</span>`
                    : "";
                const featTag = data.feature_name
                    ? `<span class="badge bg-light text-secondary border me-1" style="font-size: 0.68rem !important; padding: 0.2em 0.5em !important; text-transform: none !important;"><i class="fas fa-rocket me-1 text-primary"></i>${$("<div>").text(data.feature_name).html()}</span>`
                    : "";
                const repTag = data.reported_by
                    ? `<span class="badge bg-light text-secondary border me-1" style="font-size: 0.68rem !important; padding: 0.2em 0.5em !important; text-transform: none !important;"><i class="fas fa-user-pen me-1 text-primary"></i>Reported: ${$("<div>").text(data.reported_by).html()}</span>`
                    : "";
                const attCount = parseInt(data.attachment_count, 10) || 0;
                const attTag = attCount > 0
                    ? `<button type="button" class="badge bg-primary-subtle text-primary border border-primary-subtle btn-task-attachments" row-id="${data.id}" data-task-title="${title}" style="font-size: 0.68rem !important; padding: 0.2em 0.5em !important; text-transform: none !important; cursor: pointer;"><i class="fas fa-paperclip me-1"></i>${attCount} file${attCount > 1 ? "s" : ""}</button>`
                    : "";
                const tagsRow = (modTag || featTag || repTag || attTag) ? `<div class="mt-1 d-flex flex-wrap align-items-center gap-1">${modTag}${featTag}${repTag}${attTag}</div>` : "";

                return `
                    <div>
                        <span class="fw-semibold text-dark d-block" style="font-size: 0.9rem; line-height: 1.3;">${title}</span>
                        <span class="text-muted d-block" style="font-size: 0.78rem; line-height: 1.35;">${desc}</span>
                        ${tagsRow}
                    </div>
                `;
            }
        },
        {
            data: function(data) {
                return data.assigned_to ? getAvatar(data.first_name + " " + data.last_name, 28) : getAvatar("Unassigned", 28);
            },
            className: "no-wrap-column"
        },
        {
            data: function(data) {
                const statusStyles = {
                    1: "bg-secondary-subtle text-secondary border-secondary-subtle",
                    2: "bg-primary-subtle text-primary border-primary-subtle",
                    3: "bg-warning-subtle text-warning-emphasis border-warning-subtle",
                    4: "bg-info-subtle text-info-emphasis border-info-subtle",
                    5: "bg-danger-subtle text-danger border-danger-subtle",
                    6: "bg-secondary-subtle text-secondary border-secondary-subtle",
                    7: "bg-success-subtle text-success border-success-subtle",
                    8: "bg-danger-subtle text-danger border-danger-subtle"
                };
                const cls = statusStyles[data.status] || "bg-light text-secondary border-light-subtle";
                const label = $("<div>").text(data.status_name || "Open").html();
                return `<span class="badge border ${cls}">${label}</span>`;
            },
            className: "no-wrap-column"
        },
        {
            data: "date_created",
            className: "text-muted small no-wrap-column",
            render: function(data, type) {
                if (type === "sort" || type === "type") {
                    return data || "";
                }
                return formatReadableDate(data);
            }
        },
        {
            data: function(data) {
                const attCount = parseInt(data.attachment_count, 10) || 0;
                const attTitle = attCount > 0 ? `View Attachments (${attCount})` : "View / Add Attachments";
                return createDataTableBtns({
                    edit: true,
                    delete: true,
                    data: data.id,
                    name: "task",
                    custom: [
                        {
                            icon: "fa-regular fa-comment-dots",
                            id: "view-task",
                            title: "Notes & Activity"
                        },
                        {
                            icon: "fa-solid fa-paperclip",
                            id: "task-attachments",
                            title: attTitle
                        }
                    ]
                });
            },
            className: "text-end no-wrap-column",
            orderable: false
        }
    ],
});

$.fn.dataTable.ext.search.push(function(settings, data, dataIndex) {
    if (!settings.nTable || settings.nTable.id !== "task-table") {
        return true;
    }
    const selectedCategory = $("#task-category-filter").val();
    const selectedStatus = $("#task-status-filter").val();
    if (!selectedCategory && !selectedStatus) {
        return true;
    }
    const rowData = settings.aoData[dataIndex] ? settings.aoData[dataIndex]._aData : null;
    if (!rowData) {
        return true;
    }
    if (selectedCategory && String(rowData.task_type) !== String(selectedCategory)) {
        return false;
    }
    if (selectedStatus && String(rowData.status) !== String(selectedStatus)) {
        return false;
    }
    return true;
});

$("#task-category-filter, #task-status-filter").on("change", function() {
    taskTable.draw();
});

function onTaskMutated() {
    if (typeof loadDashboardCounts === "function") loadDashboardCounts();
}

function loadTaskModalHistory(taskId) {
    const $timeline = $("#task-modal-timeline");
    $timeline.html('<div class="text-muted small text-center py-4">Loading notes...</div>');

    $.ajax({
        url: "utilities/task-history/get-all.php",
        method: "GET",
        data: { tid: taskId, last_id: 0 },
        dataType: "json"
    }).done(function(response) {
        const entries = response && Array.isArray(response.data) ? response.data : [];
        $("#task-modal-notes-count").text(entries.length);
        $timeline.empty();

        if (entries.length === 0) {
            $timeline.html(`
                <div class="text-center text-muted py-4 small">
                    <i class="far fa-comments d-block fa-lg mb-2 opacity-50"></i>
                    No notes or activity yet. Add a note below.
                </div>
            `);
            return;
        }

        entries.slice().reverse().forEach(function(entry) {
            const titleLower = (entry.title || "").toLowerCase();
            const isNote = titleLower.includes("note") || titleLower.includes("comment") || Number(entry.history_type) === 1;
            const iconClass = isNote ? "fa-comment-alt" : "fa-pen";
            const badgeStyle = isNote
                ? "bg-success-subtle text-success border-success-subtle"
                : "bg-primary-subtle text-primary border-primary-subtle";

            const userSafe = $("<div>").text(entry.user || "System User").html();
            const titleSafe = $("<div>").text(entry.title || "").html();
            const descSafe = $("<div>").text(entry.description || "").html();
            const dateSafe = $("<div>").text(entry.date_created || "").html();

            $timeline.append(`
                <div class="bg-white border rounded-3 p-2.5 px-3 py-2">
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-1">
                        <div class="d-flex align-items-center gap-2 small">
                            <span class="rounded-circle border d-inline-flex align-items-center justify-content-center ${badgeStyle}"
                                  style="width: 22px; height: 22px; font-size: 0.65rem;">
                                <i class="fas ${iconClass}"></i>
                            </span>
                            <span>
                                <strong class="text-dark">${userSafe}</strong>
                                <span class="text-secondary ms-1">${titleSafe}</span>
                            </span>
                        </div>
                        <small class="text-muted text-nowrap" style="font-size: 0.72rem;">${dateSafe}</small>
                    </div>
                    <div class="small ${isNote ? 'text-dark' : 'text-muted'}" style="white-space: pre-wrap; padding-left: 30px;">${descSafe}</div>
                </div>
            `);
        });
    }).fail(function() {
        $timeline.html('<div class="text-danger small text-center py-3">Failed to load task activity.</div>');
    });
}

createFrmSubmitHandler([
    {
        formId: task.formId,
        utilityURL: task.utilityUrl + "add.php",
        dataTable: taskTable,
        modalId: task.modalId,
        callback: onTaskMutated
    },
    {
        formId: task.formEditId,
        utilityURL: task.utilityUrl + "update.php",
        dataTable: taskTable,
        modalId: task.modalEditId,
        noReset: true,
        callback: function() {
            onTaskMutated();
        }
    },
    {
        formId: "#task-modal-note-form",
        utilityURL: "utilities/task-note/add.php",
        callback: function() {
            const currentTaskId = $("#task-id").val();
            if (currentTaskId) {
                loadTaskModalHistory(currentTaskId);
            }
        }
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-task",
    utilityURL: task.utilityUrl + "delete.php",
    dataTable: taskTable,
    callback: onTaskMutated
});

let focusTaskNoteOnShow = false;

$(document).on("click", ".btn-view-task", function() {
    focusTaskNoteOnShow = true;
});

$(document).on("click", ".btn-edit-task", function() {
    focusTaskNoteOnShow = false;
});

$(task.modalEditId).on("shown.bs.modal", function() {
    if (focusTaskNoteOnShow) {
        $("#task-modal-note-input").trigger("focus");
    }
});

function loadTaskAttachments(taskId, targetSelector = "#task-edit-attachments-list", detailed = false) {
    const $list = $(targetSelector);
    $list.html('<span class="text-muted small">Loading attachments...</span>');

    $.ajax({
        url: "utilities/task-attachment/get-all.php",
        method: "GET",
        data: { tid: taskId },
        dataType: "json"
    }).done(function(response) {
        const files = response && Array.isArray(response.data) ? response.data : [];
        $list.empty();

        if (files.length === 0) {
            $list.html(
                detailed
                    ? '<div class="text-center text-muted py-4 bg-light rounded-3 small fst-italic">No attachments for this task yet. Drop files above to attach.</div>'
                    : '<span class="text-muted small fst-italic">No attachments yet.</span>'
            );
            return;
        }

        files.forEach(function(file) {
            const icon = file.is_image ? "fa-regular fa-image text-primary" : "fa-regular fa-file-lines text-secondary";
            const fileName = $("<div>").text(file.file_name || "Attachment").html();
            const fileSize = $("<div>").text(file.formatted_size || "").html();
            const uploader = $("<div>").text(file.uploaded_by_name || "System User").html();
            const created = $("<div>").text(file.date_created || "").html();
            const fileUrl = encodeURI(file.file_path || "#");

            if (detailed) {
                const thumbHtml = file.is_image
                    ? `<a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="flex-shrink-0"><img src="${fileUrl}" alt="${fileName}" class="rounded-3 border object-fit-cover" style="width: 56px; height: 56px;"></a>`
                    : `<div class="rounded-3 bg-white border d-flex align-items-center justify-content-center flex-shrink-0" style="width: 56px; height: 56px;"><i class="${icon} fs-4"></i></div>`;

                $list.append(`
                    <div class="d-flex align-items-center justify-content-between bg-light border rounded-3 p-2 gap-3">
                        <div class="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
                            ${thumbHtml}
                            <div class="min-w-0">
                                <a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="fw-semibold text-dark text-decoration-none d-block text-truncate small">${fileName}</a>
                                <div class="text-muted" style="font-size: 0.74rem;">
                                    ${fileSize} &middot; Uploaded by ${uploader} &middot; ${created}
                                </div>
                            </div>
                        </div>
                        <div class="d-flex align-items-center gap-1 flex-shrink-0">
                            <a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-light border rounded-3" title="Open file">
                                <i class="fas fa-arrow-up-right-from-square"></i>
                            </a>
                            <a href="${fileUrl}" download="${fileName}" class="btn btn-sm btn-light border rounded-3" title="Download">
                                <i class="fas fa-download"></i>
                            </a>
                            <button type="button" class="btn btn-sm btn-light border text-danger rounded-3 btn-delete-task-attachment" data-id="${file.id}" data-task-id="${taskId}" title="Remove attachment">
                                <i class="fas fa-trash-can"></i>
                            </button>
                        </div>
                    </div>
                `);
            } else {
                $list.append(`
                    <div class="d-flex align-items-center justify-content-between bg-light border rounded-3 px-2 py-1">
                        <a href="${fileUrl}" target="_blank" rel="noopener noreferrer" class="text-decoration-none text-dark small text-truncate me-2" title="${fileName}">
                            <i class="${icon} me-2"></i><span class="fw-medium">${fileName}</span>
                            <span class="text-muted ms-1" style="font-size: 0.72rem;">(${fileSize})</span>
                        </a>
                        <button type="button"
                                class="btn btn-sm btn-link text-danger p-0 px-1 btn-delete-task-attachment"
                                data-id="${file.id}"
                                data-task-id="${taskId}"
                                title="Remove attachment">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `);
            }
        });
    }).fail(function() {
        $list.html('<span class="text-danger small">Failed to load attachments.</span>');
    });
}

function formatLocalFileSize(bytes) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return (bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + " " + units[i];
}

// Queued files for Create Task dropzone
let addTaskFilesTransfer = new DataTransfer();

function syncAddTaskAttachmentInput() {
    const inputEl = document.getElementById("task-add-attachments");
    if (inputEl) {
        inputEl.files = addTaskFilesTransfer.files;
    }
    const $preview = $("#task-add-attachments-preview");
    $preview.empty();

    Array.from(addTaskFilesTransfer.files).forEach(function(file, idx) {
        const nameSafe = $("<div>").text(file.name).html();
        $preview.append(`
            <div class="d-flex align-items-center justify-content-between bg-light border rounded-3 px-2 py-1">
                <span class="small text-dark text-truncate me-2">
                    <i class="fa-regular fa-file me-2 text-primary"></i>${nameSafe}
                    <span class="text-muted ms-1" style="font-size: 0.72rem;">(${formatLocalFileSize(file.size)})</span>
                </span>
                <button type="button" class="btn btn-sm btn-link text-danger p-0 px-1 btn-remove-queued-task-file" data-index="${idx}" title="Remove file">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `);
    });
}

function queueAddTaskFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach(function(file) {
        addTaskFilesTransfer.items.add(file);
    });
    syncAddTaskAttachmentInput();
}

function uploadTaskFiles(taskId, fileList, onSuccess) {
    if (!fileList || fileList.length === 0 || !taskId) return;

    const formData = new FormData();
    formData.append("task_id", taskId);
    for (let i = 0; i < fileList.length; i++) {
        formData.append("attachments[]", fileList[i]);
    }

    $.ajax({
        url: "utilities/task-attachment/add.php",
        type: "POST",
        data: formData,
        contentType: false,
        processData: false,
        dataType: "json"
    }).done(function(response) {
        if (response.success) {
            reloadDataTable(taskTable);
            if (typeof onSuccess === "function") onSuccess();
            showToast({
                type: "success",
                title: "Uploaded",
                message: response.message || "Attachment added."
            });
        } else {
            showToast({
                type: "warning",
                title: "Upload Failed",
                message: response.message || "Unable to upload file."
            });
        }
    }).fail(function() {
        showToast({
            type: "error",
            title: "Upload Error",
            message: "Failed to upload attachment."
        });
    });
}

function bindTaskDropzone(dropzoneSelector, onFilesDropped) {
    const $dz = $(dropzoneSelector);
    $dz.on("click", function() {
        const inputSel = $(this).data("input");
        if (inputSel && $(inputSel).length) {
            $(inputSel)[0].click();
        }
    });
    $dz.on("dragenter dragover", function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).addClass("is-dragover");
    });
    $dz.on("dragleave dragend", function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass("is-dragover");
    });
    $dz.on("drop", function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass("is-dragover");
        const dt = e.originalEvent && e.originalEvent.dataTransfer;
        if (dt && dt.files && dt.files.length > 0) {
            onFilesDropped(dt.files);
        }
    });
}

bindTaskDropzone("#task-add-dropzone", function(files) {
    queueAddTaskFiles(files);
});

bindTaskDropzone("#task-edit-dropzone", function(files) {
    const currentTaskId = $("#task-id").val();
    uploadTaskFiles(currentTaskId, files, function() {
        loadTaskAttachments(currentTaskId, "#task-edit-attachments-list", false);
    });
});

bindTaskDropzone("#task-viewer-dropzone", function(files) {
    const currentTaskId = $("#task-viewer-task-id").val();
    uploadTaskFiles(currentTaskId, files, function() {
        loadTaskAttachments(currentTaskId, "#task-viewer-attachments-list", true);
    });
});

$("#task-add-attachments").on("change", function() {
    queueAddTaskFiles(this.files);
});

$(document).on("click", ".btn-remove-queued-task-file", function() {
    const removeIdx = parseInt($(this).data("index"), 10);
    const nextTransfer = new DataTransfer();
    Array.from(addTaskFilesTransfer.files).forEach(function(file, idx) {
        if (idx !== removeIdx) nextTransfer.items.add(file);
    });
    addTaskFilesTransfer = nextTransfer;
    syncAddTaskAttachmentInput();
});

// Conditional Module & Feature visibility for Bug, Improvement, or Feature task types
$("#task-type-1").on("change", function() {
    if (isCodeTaskType($(this))) {
        $("#task-add-module-feature-row").slideDown(120);
    } else {
        $("#task-add-module-feature-row").hide();
        $("#task-module-1").val("");
        renderFilteredTaskFeatures("#task-module-1", "#task-feature-1", "");
    }
});

$("#task-type-2").on("change", function() {
    if (isCodeTaskType($(this))) {
        $("#task-edit-module-feature-row").slideDown(120);
    } else {
        $("#task-edit-module-feature-row").hide();
        $("#task-module-2").val("");
        renderFilteredTaskFeatures("#task-module-2", "#task-feature-2", "");
    }
});

$("#task-module-1").on("change", function() {
    renderFilteredTaskFeatures("#task-module-1", "#task-feature-1", "");
});

$("#task-module-2").on("change", function() {
    renderFilteredTaskFeatures("#task-module-2", "#task-feature-2", "");
});

$("#task-feature-1").on("change", function() {
    const modId = $(this).find("option:selected").attr("data-module-id");
    if (modId && !$("#task-module-1").val()) {
        $("#task-module-1").val(modId);
        renderFilteredTaskFeatures("#task-module-1", "#task-feature-1", $(this).val());
    }
});

$("#task-feature-2").on("change", function() {
    const modId = $(this).find("option:selected").attr("data-module-id");
    if (modId && !$("#task-module-2").val()) {
        $("#task-module-2").val(modId);
        renderFilteredTaskFeatures("#task-module-2", "#task-feature-2", $(this).val());
    }
});

$(task.modalId).on("show.bs.modal", function() {
    refreshTaskModuleAndFeatureOptions();
    refreshReportedBySuggestions();
});

$(task.modalId).on("hidden.bs.modal", function() {
    $("#task-add-module-feature-row").hide();
    $("#task-module-1").val("");
    $("#task-feature-1").val("");
    addTaskFilesTransfer = new DataTransfer();
    syncAddTaskAttachmentInput();
});

$("#task-edit-attachment-input").on("change", function() {
    const currentTaskId = $("#task-id").val();
    const files = this.files;
    $(this).val("");
    uploadTaskFiles(currentTaskId, files, function() {
        loadTaskAttachments(currentTaskId, "#task-edit-attachments-list", false);
    });
});

$("#task-viewer-attachment-input").on("change", function() {
    const currentTaskId = $("#task-viewer-task-id").val();
    const files = this.files;
    $(this).val("");
    uploadTaskFiles(currentTaskId, files, function() {
        loadTaskAttachments(currentTaskId, "#task-viewer-attachments-list", true);
    });
});

$(document).on("click", ".btn-task-attachments", function() {
    const taskId = $(this).attr("row-id");
    if (!taskId) return;

    $("#task-viewer-task-id").val(taskId);
    const titleFromBadge = $(this).data("task-title");
    $("#task-attachments-modal-subtitle").text(titleFromBadge ? titleFromBadge : "Task #" + taskId);

    if (!titleFromBadge) {
        $.ajax({
            url: task.utilityUrl + "get.php",
            type: "GET",
            data: { id: taskId },
            dataType: "json"
        }).done(function(res) {
            if (res && res.data && res.data.task) {
                $("#task-attachments-modal-subtitle").text(res.data.task);
            }
        });
    }

    loadTaskAttachments(taskId, "#task-viewer-attachments-list", true);
    $("#task-attachments-modal").modal("show");
});

$(document).on("click", ".btn-delete-task-attachment", function() {
    const attId = $(this).data("id");
    const currentTaskId = $(this).data("task-id") || $("#task-id").val() || $("#task-viewer-task-id").val();

    showConfirmDialog({
        title: "Remove Attachment?",
        text: "This file will be permanently removed from the task.",
        confirmText: "Yes, remove",
        variant: "danger",
        preConfirm: function() {
            return $.ajax({
                url: "utilities/task-attachment/delete.php",
                type: "POST",
                data: { id: attId },
                dataType: "json"
            }).catch(function(error) {
                Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
            });
        }
    }).then(function(result) {
        if (!result.isConfirmed) return;
        const response = result.value;
        if (response && response.success) {
            reloadDataTable(taskTable);
            if ($("#task-edit-modal").hasClass("show")) {
                loadTaskAttachments(currentTaskId, "#task-edit-attachments-list", false);
            }
            if ($("#task-attachments-modal").hasClass("show")) {
                loadTaskAttachments(currentTaskId, "#task-viewer-attachments-list", true);
            }
            showToast({
                type: "success",
                title: "Removed",
                message: response.message || "Attachment removed."
            });
        } else {
            showToast({
                type: "error",
                title: "Remove Failed",
                message: (response && response.message) || "Unable to remove attachment."
            });
        }
    });
});

createEdtRecordHandler({
    btnClass: ".btn-edit-task, .btn-view-task",
    utilityURL: task.utilityUrl + "get.php",
    callback: function(data) {
        $("#task-id").val(data.id).attr("value", data.id);
        $("#task-modal-note-task-id").val(data.id).attr("value", data.id);
        $("#task-type-2").val(data.task_type ? data.task_type : "");
        $("#task").val(data.task);
        $("#description").val(data.description);
        $("#e-task-assign-to").val(data.assigned_to ? data.assigned_to : "");
        $("#e-task-reported-by").val(data.reported_by ? data.reported_by : "");
        $("#status").val(data.status);
        $("#task-modal-note-input").val("");
        $("#task-edit-attachment-input").val("");

        if (isCodeTaskType($("#task-type-2"))) {
            $("#task-edit-module-feature-row").show();
        } else {
            $("#task-edit-module-feature-row").hide();
        }

        refreshReportedBySuggestions();
        refreshTaskModuleAndFeatureOptions(data.module_id || "", data.feature_id || "");
        loadTaskAttachments(data.id, "#task-edit-attachments-list", false);
        loadTaskModalHistory(data.id);
        $(task.modalEditId).modal("show");
    }
});

function getIcon(taskType) {
    switch (taskType) {
        case 'Bug':
            return 'fa-bug';
        case 'Feature':
            return 'fa-star';
        case 'Improvement':
            return 'fa-layer-group';
        case 'Research':
            return 'fa-magnifying-glass';
        case 'Documentation':
            return 'fa-file-lines';
        case 'Designing':
            return 'fa-pencil-ruler';
        case 'Testing':
            return 'fa-vial';
        case 'Deployment':
            return 'fa-rocket';
        case 'Meeting':
            return 'fa-handshake';
        case 'Review':
            return 'fa-check-double';
        case 'Training':
            return 'fa-graduation-cap';
        case 'Maintenance':
            return 'fa-tools';
        case 'Support':
            return 'fa-headset';
        case 'Approval':
            return 'fa-thumbs-up';
    }
}