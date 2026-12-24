// Function to create a button with specified parameters
function createButton(parameter){
    let button = "";

    if(parameter.anchor){
        button = $("<a>");
        button.attr("href", parameter.href ? parameter.href : "#");
        button.attr("role", "button");
    }else{
        button = $("<button>");
    }

    let type = parameter && parameter.type ? parameter.type : "primary";
    button.addClass("btn btn-sm btn-"+type);
    button.addClass("btn-"+parameter.id);

    if(parameter.text) {
        button.text(parameter.text);
    }

    if(parameter.icon) {
        let icon = $("<i>");
        icon.addClass("fas "+parameter.icon);
        button.html(icon);
    }

    if(parameter.data) {
        button.attr("row-id", parameter.data);
    }

    if(parameter.title) {
        button.attr("title", parameter.title);
    }

    return button[0].outerHTML;
}

// Function to initialize DataTable
// Parameters should include tableId, ajaxUrl, and columns
/**
 * Initializes a DataTables instance with standard configurations.
 * @param {Object} p - Configuration object
 */
function initDataTable(p) {
    // 1. Destroy existing instance to prevent "Cannot reinitialise" errors
    if ($.fn.DataTable.isDataTable(p.tableId)) {
        $(p.tableId).DataTable().destroy();
    }

    return new DataTable(p.tableId, {
        ajax: {
            url: p.ajaxUrl,
            dataSrc: p.dataSrc || "data", // Default to "data" if not provided
            error: function(xhr, error, thrown) {
                console.error("DataTables Error: ", error);
                // Optional: Trigger a toast notification or alert here
            }
        },
        processing: true,
        serverSide: p.serverSide || false, // Toggle server-side processing
        responsive: true,                 // Highly recommended for your card UI
        columns: p.columns,
        columnDefs: p.columnDefs || [],     // Allow custom column definitions
        createdRow: p.createdRow,
        order: p.order || [[0, "desc"]],
        // 2. Add language support/defaults
        language: {
            search: "_INPUT_",
            searchPlaceholder: "Search records...",
            emptyTable: "No records found yet.",
            zeroRecords: "No matching records found for your search or filter."
        },
        // 3. Performance & UI adjustments
        drawCallback: function(settings) {
            // 1. Destroy any existing tooltips to prevent memory leaks/doubling
            const oldTooltips = document.querySelectorAll('.tooltip');
            oldTooltips.forEach(t => t.remove());

            // 2. Re-initialize all tooltips in the table
            const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
            tooltipTriggerList.map(function (tooltipTriggerEl) {
                return new bootstrap.Tooltip(tooltipTriggerEl, {
                    trigger: 'hover',
                    container: 'body'
                });
            });
        }
    });
}

function reloadDataTable(table){
    table.ajax.reload(null, false); // Reload the DataTable without resetting pagination
}

// Function to create a form submission handler
function createDataTableBtns(buttonConfig) {
    const buttons = [];

    // Unified layout styling: Sleek, borderless light-gray buttons by default
    // They shift to their targeted brand color instantly on hover
    const standardButtons = {
        view: { 
            hoverClass: "hover-primary", 
            icon: "fa-regular fa-eye", // Swapped to modern regular/line style
            id: "view-",
            title: "View Details"
        },
        edit: { 
            hoverClass: "hover-warning", 
            icon: "fa-regular fa-pen-to-square", 
            id: "edit-",
            title: "Edit Record"
        },
        delete: { 
            hoverClass: "hover-danger", 
            icon: "fa-regular fa-trash-can", 
            id: "delete-",
            title: "Delete Record"
        }
    };

    ['view', 'edit', 'delete'].forEach(action => {
        if (buttonConfig[action]) {
            buttons.push(createButton({
                anchor: action === 'view' ? true : false,
                href: buttonConfig.href || "#",
                
                // Purely utility-driven classes
                type: `btn btn-action-card rounded-3 d-inline-flex align-items-center justify-content-center transition-all ${standardButtons[action].hoverClass}`,
                icon: standardButtons[action].icon,
                id: standardButtons[action].id + buttonConfig.name,
                data: buttonConfig.data,
                
                // 32px forms an elegant modern micro-square
                style: "width: 32px; height: 32px; font-size: 0.85rem;",
                title: standardButtons[action].title
            }));
        }
    });

    if (buttonConfig.custom && Array.isArray(buttonConfig.custom)) {
        buttonConfig.custom.forEach(cBtn => {
            buttons.push(createButton({
                anchor: cBtn.anchor ?? false,
                href: cBtn.href ?? "#",
                type: `btn btn-action-card rounded-3 d-inline-flex align-items-center justify-content-center transition-all hover-secondary`,
                icon: cBtn.icon ?? "fa-regular fa-gear",
                id: cBtn.id ?? "custom-" + buttonConfig.name,
                data: buttonConfig.data,
                style: "width: 32px; height: 32px; font-size: 0.85rem;",
                title: cBtn.title ?? "Action"
            }));
        });
    }

    return `<div class="d-inline-flex align-items-center gap-1">${buttons.join('')}</div>`;
}

// Parameters should include formId, utilityURL, dataTable, and modalId
function createFrmSubmitHandler(parameter){

    if(Array.isArray(parameter)){
        parameter.forEach(function(param, index) {
            frmSubmitHandler(param);
        });
    }else{
        frmSubmitHandler(parameter);
    }
}

function formatAlertMessage(message, fallback) {
    const raw = (message && String(message).trim() !== "") ? String(message).trim() : fallback;
    // Clean legacy "Entity (Name) has been ..." phrasing into cleaner quoted form
    return raw
        .replace(/^([A-Za-z ]+)\(([^)]+)\)\s+has been\s+/i, '$1 "$2" has been ')
        .replace(/\s+has been\s+(created|updated|deleted|added|registered|generated)\s+successfully\.?$/i, ' $1 successfully.');
}

function deriveAlertTitle(type, message, customTitle) {
    if (customTitle) return customTitle;
    const lower = String(message || "").toLowerCase();
    if (type === "success") {
        if (lower.includes("deleted") || lower.includes("removed")) return "Deleted";
        if (lower.includes("updated") || lower.includes("saved")) return "Changes Saved";
        if (lower.includes("created") || lower.includes("added") || lower.includes("registered") || lower.includes("posted") || lower.includes("attached") || lower.includes("generated")) {
            return "Saved Successfully";
        }
        if (lower.includes("pinned")) return "Pinned";
        if (lower.includes("unpinned")) return "Unpinned";
        return "Done";
    }
    if (type === "warning") return "Notice";
    if (type === "error") return "Something Went Wrong";
    return "Notification";
}

function showToast(options) {
    const type = options.type || "success";
    const cleanText = formatAlertMessage(options.message, "");
    const title = deriveAlertTitle(type, cleanText, options.title);

    return Swal.fire({
        toast: true,
        position: "top-end",
        icon: type,
        title: title,
        text: cleanText,
        showConfirmButton: false,
        showCloseButton: true,
        timer: options.timer || (type === "success" ? 3000 : 4200),
        timerProgressBar: true,
        customClass: {
            popup: "pms-toast-popup"
        },
        didOpen: function(toast) {
            toast.onmouseenter = Swal.stopTimer;
            toast.onmouseleave = Swal.resumeTimer;
        }
    });
}

function showConfirmDialog(options) {
    const confirmVariant = options.variant === "primary" ? "btn-primary" : "btn-danger";
    return Swal.fire({
        title: options.title || "Are you sure?",
        text: options.text || "Please confirm this action.",
        icon: options.icon || "warning",
        showCancelButton: true,
        reverseButtons: true,
        buttonsStyling: false,
        confirmButtonText: options.confirmText || "Confirm",
        cancelButtonText: options.cancelText || "Cancel",
        showLoaderOnConfirm: Boolean(options.preConfirm),
        preConfirm: options.preConfirm,
        allowOutsideClick: () => !Swal.isLoading(),
        customClass: {
            popup: "pms-modal-popup",
            confirmButton: `btn btn-sm ${confirmVariant} rounded-pill px-4 fw-semibold shadow-sm`,
            cancelButton: "btn btn-sm btn-light border rounded-pill px-4"
        }
    });
}

function frmSubmitHandler(parameter){
    $(document).on("submit", parameter.formId, function(event) {
        event.preventDefault(); // Prevent the default form submission

        $.ajax({
            url: parameter.utilityURL,
            type: "POST",
            data: new FormData(this),
            contentType: false,
            processData: false,
            dataType: "json"
        }).done(function(response) {
            if (response.success) {
                if (parameter.dataTable) reloadDataTable(parameter.dataTable);
                if (parameter.modalId) $(parameter.modalId).modal("hide");
                if (parameter.noReset !== true && $(parameter.formId).length) $(parameter.formId)[0].reset();
                if (parameter.callback) parameter.callback(response);

                showToast({
                    type: response.toastType || "success",
                    title: response.title,
                    message: response.message || "Your changes have been saved."
                });
            } else {
                showToast({
                    type: "warning",
                    title: response.title || "Unable to Save",
                    message: response.message || "Please check your inputs and try again."
                });
            }
        }).fail(function(jqXHR) {
            let errorMessage = "An unexpected error occurred. Please try again.";
            if (jqXHR.status === 422) {
                errorMessage = "Validation failed. Please review your inputs.";
            } else if (jqXHR.status === 500) {
                errorMessage = "Server error. Please try again later.";
            }

            showToast({
                type: "error",
                title: "Request Failed",
                message: errorMessage
            });
        });
    });
}

// Function to create a delete record handler
function createDltRecordHandler(parameter) {
    // Use 'off' then 'on' to prevent multiple event bindings if this function is called repeatedly
    $(document).off("click", parameter.btnClass).on("click", parameter.btnClass, function() {
        const recordId = $(this).attr("row-id");

        showConfirmDialog({
            title: parameter.title || "Delete this item?",
            text: parameter.text || "This item will be permanently removed and cannot be recovered.",
            confirmText: parameter.confirmText || "Yes, delete",
            variant: "danger",
            preConfirm: () => {
                return $.ajax({
                    url: parameter.utilityURL,
                    method: "POST",
                    data: { id: recordId },
                    dataType: "json"
                }).catch(error => {
                    Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
                });
            }
        }).then((result) => {
            if (result.isConfirmed) {
                const response = result.value;
                if (response && response.success) {
                    if (parameter.dataTable) reloadDataTable(parameter.dataTable);
                    if (parameter.callback) parameter.callback(response);
                    showToast({
                        type: "success",
                        title: "Deleted",
                        message: response.message || "Item removed successfully."
                    });
                } else {
                    showToast({
                        type: "error",
                        title: "Delete Failed",
                        message: (response && response.message) || "Unable to delete this item."
                    });
                }
            }
        });
    });
}

function createEdtRecordHandler(parameter){
    $(document).on("click", parameter.btnClass, function() {
        let userId = $(this).attr("row-id");
        $.ajax({
            url: parameter.utilityURL,
            type: "GET",
            data: {id: userId},
            dataType: "json"
        }).done(function(response) {
            if (response.success) {
                let user = response.data;
                parameter.callback(user);
            } else {
                showToast({
                    type: "error",
                    title: "Load Failed",
                    message: response.message || "Unable to load record details."
                });
            }
        }).fail(function(jqXHR, textStatus, errorThrown) {
            console.error("Error fetching selected record:", textStatus, errorThrown);
            showToast({
                type: "error",
                title: "Load Failed",
                message: "Failed to fetch selected record."
            });
        });
    });
}

function populateSelect(options){
    const optionList = Array.isArray(options) ? options : [options];

    optionList.forEach(function(option){
        $.ajax({
            url: option.url,
            type: "GET",
            dataType: "json"
        }).done(function(response){
            const targets = Array.isArray(option.selectId) ? option.selectId : [option.selectId];
            const rows = response && Array.isArray(response.data) ? response.data : [];

            targets.forEach(function(selectId) {
                const $select = $(selectId);
                if ($select.length === 0) return;

                const previousVal = $select.val();
                $select.find('option').filter(function() {
                    return $(this).val() !== "";
                }).remove();

                $.each(rows, function(index, data) {
                    let opt = $("<option>");
                    opt.val(data[option.value]);
                    let text = "";

                    if(Array.isArray(option.text)){
                        for(let column of option.text){
                            text += data[column]+" ";
                        }
                        text = text.trim();
                    }else{
                        text = data[option.text];
                    }

                    opt.text(text);
                    $select.append(opt);
                });

                if (previousVal !== null && previousVal !== "" && $select.find(`option[value="${previousVal}"]`).length > 0) {
                    $select.val(previousVal);
                }
            });
        }).fail(function(jqXHR, textStatus, errorThrown) {
            console.error("Error populating select:", textStatus, errorThrown);
            showToast({
                type: "error",
                title: "Load Failed",
                message: "Failed to load dropdown options."
            });
        });
    });
}

function validateRepoPathStatus(pathValue, statusSelector) {
    const $status = $(statusSelector);
    if ($status.length === 0) return;

    const trimmed = String(pathValue || "").trim();
    if (!trimmed) {
        $status.html('<span class="text-muted">Optional: point to a local folder (e.g. C:\\xampp\\htdocs\\my_app).</span>');
        return;
    }

    $status.html('<span class="text-muted"><i class="fas fa-spinner fa-spin me-1"></i>Checking path...</span>');
    $.ajax({
        url: "utilities/project-git/validate-path.php",
        type: "GET",
        data: { path: trimmed },
        dataType: "json"
    }).done(function(res) {
        const info = res && res.data ? res.data : null;
        if (!info) {
            $status.html('<span class="text-danger">Unable to validate path.</span>');
            return;
        }
        if (info.is_git) {
            $status.html('<span class="text-success fw-medium"><i class="fas fa-check-circle me-1"></i>Valid Git repository (.git found).</span>');
        } else if (info.exists) {
            $status.html('<span class="text-warning-emphasis fw-medium"><i class="fas fa-exclamation-triangle me-1"></i>Folder exists, but is not a Git repository.</span>');
        } else {
            $status.html('<span class="text-danger fw-medium"><i class="fas fa-times-circle me-1"></i>Directory does not exist on this machine.</span>');
        }
    }).fail(function() {
        $status.html('<span class="text-danger">Path validation failed.</span>');
    });
}

// Local Folder Picker Modal Controller
(function() {
    let folderPickerMode = "input"; // "input" or "configure"
    let folderPickerTargetInput = null;
    let folderPickerTargetStatus = null;
    let folderPickerConfigureOptions = null;
    let folderPickerBusy = false;
    let folderPickerModalShowing = false;
    let folderPickerHidePending = false;
    let folderPickerState = {
        mode: "directory",
        currentPath: "",
        parentPath: null,
        folders: []
    };

    const DEFAULT_CONFIRM_HTML = '<i class="fas fa-check me-1"></i>Use This Folder';

    function escapePickerHtml(str) {
        return $("<div>").text(str == null ? "" : String(str)).html();
    }

    function setFolderPickerSaving(isSaving, label) {
        folderPickerBusy = isSaving;
        const $confirm = $("#btn-confirm-folder-picker");
        const $clear = $("#btn-clear-folder-picker");
        const $cancel = $("#btn-cancel-folder-picker");
        const $close = $("#folder-picker-modal .btn-close");

        $("#folder-picker-up, #folder-picker-filter, .btn-picker-nav, .btn-pick-direct-folder")
            .prop("disabled", isSaving);
        $cancel.prop("disabled", isSaving);
        $close.prop("disabled", isSaving);
        $clear.prop("disabled", isSaving);

        if (isSaving) {
            $confirm.prop("disabled", true).html(`<i class="fas fa-spinner fa-spin me-1"></i>${escapePickerHtml(label || "Saving...")}`);
        } else {
            const canSelectCurrent = folderPickerState.mode === "directory" && folderPickerState.currentPath !== "";
            $confirm.prop("disabled", !canSelectCurrent).html(DEFAULT_CONFIRM_HTML);
        }
    }

    function hideFolderPickerModalCleanly() {
        const modalEl = document.getElementById("folder-picker-modal");
        if (!modalEl) return;

        if (folderPickerModalShowing) {
            folderPickerHidePending = true;
            return;
        }
        bootstrap.Modal.getOrCreateInstance(modalEl).hide();
    }

    function showFolderPickerModal(initialPath) {
        const modalEl = document.getElementById("folder-picker-modal");
        if (!modalEl) return;

        const hasParentModalOpen = $(".modal.show").not(modalEl).length > 0;
        const existing = bootstrap.Modal.getInstance(modalEl);
        if (existing) {
            existing.dispose();
        }
        const instance = new bootstrap.Modal(modalEl, {
            backdrop: hasParentModalOpen ? false : "static",
            keyboard: !hasParentModalOpen
        });

        folderPickerHidePending = false;
        folderPickerModalShowing = true;
        instance.show();
        loadFolderPickerPath(initialPath || "");
    }

    function renderFolderPickerList() {
        const $list = $("#folder-picker-list");
        const query = ($("#folder-picker-filter").val() || "").trim().toLowerCase();
        const folders = Array.isArray(folderPickerState.folders) ? folderPickerState.folders : [];
        const filtered = query
            ? folders.filter(f => String(f.name || "").toLowerCase().includes(query))
            : folders;

        $list.empty();

        if (filtered.length === 0) {
            $list.html(`
                <div class="text-center text-muted py-5 small">
                    <i class="far fa-folder-open fa-lg mb-2 d-block opacity-50"></i>
                    ${query ? "No matching subfolders found." : "No subfolders inside this directory."}
                </div>
            `);
            return;
        }

        filtered.forEach(function(item) {
            const isDrive = folderPickerState.mode === "drives";
            const iconClass = isDrive ? "fa-hard-drive text-secondary" : (item.is_git ? "fa-folder text-success" : "fa-folder text-warning");
            const gitBadge = item.is_git
                ? '<span class="badge bg-success-subtle text-success border border-success-subtle ms-2" style="font-size: 0.68rem;"><i class="fab fa-git-alt me-1"></i>Git Repo</span>'
                : "";
            const selectBtnHtml = !isDrive
                ? `<button type="button" class="btn btn-sm btn-outline-primary rounded-pill px-2 py-0 btn-pick-direct-folder" data-path="${escapePickerHtml(item.path)}" title="Use this folder" style="font-size: 0.72rem;"><i class="fas fa-check me-1"></i>Select</button>`
                : "";

            $list.append(`
                <div class="list-group-item list-group-item-action d-flex align-items-center justify-content-between py-2 px-3 folder-picker-row" data-path="${escapePickerHtml(item.path)}" style="cursor: pointer;">
                    <div class="d-flex align-items-center text-truncate me-2">
                        <i class="fas ${iconClass} me-2"></i>
                        <span class="fw-medium text-dark text-truncate">${escapePickerHtml(item.name)}</span>
                        ${gitBadge}
                    </div>
                    <div class="d-flex align-items-center gap-2 flex-shrink-0">
                        ${selectBtnHtml}
                        <i class="fas fa-chevron-right text-muted small opacity-50"></i>
                    </div>
                </div>
            `);
        });
    }

    function loadFolderPickerPath(targetPath) {
        if (folderPickerBusy) return;
        folderPickerBusy = true;

        $("#folder-picker-warning").hide().text("");
        $("#folder-picker-up, #btn-confirm-folder-picker, #btn-clear-folder-picker, #folder-picker-filter").prop("disabled", true);
        $("#folder-picker-shortcuts .btn-picker-nav").prop("disabled", true);
        $("#folder-picker-current-badge").html('<span class="badge bg-light text-secondary border"><i class="fas fa-spinner fa-spin me-1"></i>Loading...</span>');
        $("#folder-picker-list").html(`
            <div class="text-center text-muted py-5 small">
                <i class="fas fa-spinner fa-spin fa-lg mb-2 d-block text-primary"></i>
                Loading folders...
            </div>
        `);

        $.ajax({
            url: "utilities/project-git/browse-folders.php",
            type: "GET",
            data: { path: targetPath || "" },
            dataType: "json"
        }).done(function(res) {
            if (!res || !res.success || !res.data) {
                $("#folder-picker-warning").text((res && res.message) || "Unable to list folders.").show();
                $("#folder-picker-list").html('<div class="text-center text-danger py-5 small">Unable to load directories.</div>');
                return;
            }

            const data = res.data;
            folderPickerState.mode = data.mode || "directory";
            folderPickerState.currentPath = data.current_path || "";
            folderPickerState.parentPath = data.parent_path || null;
            folderPickerState.folders = data.folders || [];

            if (data.warning) {
                $("#folder-picker-warning").text(data.warning).show();
            }

            const $shortcuts = $("#folder-picker-shortcuts").empty();
            (data.shortcuts || []).forEach(function(sc) {
                const isActive = folderPickerState.currentPath && sc.path && folderPickerState.currentPath.toLowerCase() === sc.path.toLowerCase();
                $shortcuts.append(`
                    <button type="button" class="btn btn-sm ${isActive ? "btn-primary" : "btn-light border"} rounded-pill px-2 py-1 btn-picker-nav" data-path="${escapePickerHtml(sc.path)}" style="font-size: 0.74rem;">
                        <i class="fas ${escapePickerHtml(sc.icon || "fa-folder")} me-1"></i>${escapePickerHtml(sc.label)}
                    </button>
                `);
            });
            (data.drives || []).forEach(function(dr) {
                const isActive = folderPickerState.currentPath && dr.path && folderPickerState.currentPath.toLowerCase().startsWith(dr.path.toLowerCase());
                $shortcuts.append(`
                    <button type="button" class="btn btn-sm ${isActive ? "btn-secondary" : "btn-outline-secondary"} rounded-pill px-2 py-1 btn-picker-nav" data-path="${escapePickerHtml(dr.path)}" style="font-size: 0.74rem;">
                        <i class="fas fa-hard-drive me-1"></i>${escapePickerHtml(dr.name)}
                    </button>
                `);
            });

            const $crumbs = $("#folder-picker-breadcrumbs").empty();
            const crumbs = data.breadcrumbs || [];
            crumbs.forEach(function(c, idx) {
                const isLast = idx === crumbs.length - 1;
                if (isLast) {
                    $crumbs.append(`<li class="breadcrumb-item active fw-semibold text-dark">${escapePickerHtml(c.label)}</li>`);
                } else {
                    $crumbs.append(`<li class="breadcrumb-item"><a href="#" class="text-decoration-none btn-picker-nav" data-path="${escapePickerHtml(c.path)}">${escapePickerHtml(c.label)}</a></li>`);
                }
            });

            const canGoUp = folderPickerState.parentPath !== null && folderPickerState.parentPath !== undefined && folderPickerState.parentPath !== "";
            $("#folder-picker-up").prop("disabled", !canGoUp);

            const canSelectCurrent = folderPickerState.mode === "directory" && folderPickerState.currentPath !== "";
            $("#btn-confirm-folder-picker").prop("disabled", !canSelectCurrent);

            if (folderPickerState.mode === "drives") {
                $("#folder-picker-current-path").text("Select a drive");
                $("#folder-picker-current-badge").empty();
            } else {
                $("#folder-picker-current-path").text(folderPickerState.currentPath || "");
                const info = data.current_info || {};
                if (info.is_git) {
                    $("#folder-picker-current-badge").html('<span class="badge bg-success-subtle text-success border border-success-subtle"><i class="fab fa-git-alt me-1"></i>Git Repository</span>');
                } else {
                    $("#folder-picker-current-badge").html('<span class="badge bg-light text-secondary border">Standard Folder</span>');
                }
            }

            $("#folder-picker-filter").val("");
            renderFolderPickerList();
        }).fail(function() {
            $("#folder-picker-warning").text("Failed to browse directories on the server.").show();
            $("#folder-picker-list").html('<div class="text-center text-danger py-5 small">Failed to reach folder browser service.</div>');
        }).always(function() {
            folderPickerBusy = false;
            $("#folder-picker-filter, #btn-clear-folder-picker, #folder-picker-shortcuts .btn-picker-nav").prop("disabled", false);
        });
    }

    function applySelectedFolder(selectedPath) {
        if (folderPickerBusy) return;

        if (folderPickerMode === "configure" && folderPickerConfigureOptions) {
            const opts = folderPickerConfigureOptions;
            const pathToSave = selectedPath === null ? "" : String(selectedPath || "").trim();
            setFolderPickerSaving(true, selectedPath === null ? (opts.clearingLabel || "Clearing...") : (opts.savingLabel || "Saving Path..."));

            const payload = typeof opts.buildPayload === "function"
                ? opts.buildPayload(pathToSave)
                : { id: opts.projectId, repo_path: pathToSave };

            $.ajax({
                url: opts.saveUrl || "utilities/project/update-repo-path.php",
                type: "POST",
                data: payload,
                dataType: "json"
            }).done(function(response) {
                if (response && response.success) {
                    hideFolderPickerModalCleanly();
                    if (typeof opts.onSaved === "function") {
                        opts.onSaved(response);
                    }
                    showToast({
                        type: "success",
                        title: pathToSave ? (opts.savedTitle || "Folder Configured") : (opts.clearedTitle || "Path Cleared"),
                        message: response.message || "Folder path updated."
                    });
                } else {
                    showToast({
                        type: "error",
                        title: "Update Failed",
                        message: (response && response.message) || "Failed to save folder path."
                    });
                }
            }).fail(function() {
                showToast({
                    type: "error",
                    title: "Request Failed",
                    message: "Unable to save folder path."
                });
            }).always(function() {
                setFolderPickerSaving(false);
            });
            return;
        }

        if (!selectedPath || !folderPickerTargetInput) return;
        $(folderPickerTargetInput).val(selectedPath).trigger("change");
        if (folderPickerTargetStatus) {
            validateRepoPathStatus(selectedPath, folderPickerTargetStatus);
        }
        hideFolderPickerModalCleanly();
    }

    window.openFolderConfigurator = function(options) {
        const opts = options || {};
        folderPickerMode = "configure";
        folderPickerTargetInput = null;
        folderPickerTargetStatus = null;
        folderPickerConfigureOptions = opts;

        $("#folderPickerModalLabel").text(opts.title || "Select Local Folder");
        const $clearBtn = $("#btn-clear-folder-picker");
        $clearBtn.html(`<i class="fas fa-times me-1"></i>${escapePickerHtml(opts.clearLabel || "Clear Path")}`);

        const showClear = opts.showClear !== undefined
            ? Boolean(opts.showClear)
            : Boolean(opts.currentPath && String(opts.currentPath).trim() !== "");
        $clearBtn.toggle(showClear);

        showFolderPickerModal(opts.currentPath ? opts.currentPath : "");
    };

    window.openProjectRepoConfigurator = function(options) {
        const opts = options || {};
        window.openFolderConfigurator({
            title: "Configure Local Repository Folder",
            currentPath: opts.currentPath || "",
            projectId: opts.projectId,
            saveUrl: "utilities/project/update-repo-path.php",
            savedTitle: "Repository Configured",
            clearedTitle: "Path Cleared",
            onSaved: opts.onSaved
        });
    };

    $(document).on("click", ".btn-browse-repo-path", function() {
        folderPickerMode = "input";
        folderPickerConfigureOptions = null;
        folderPickerTargetInput = $(this).data("input");
        folderPickerTargetStatus = $(this).data("status");

        $("#folderPickerModalLabel").text("Select Local Project Folder");
        $("#btn-clear-folder-picker").hide();

        const initialPath = folderPickerTargetInput ? ($(folderPickerTargetInput).val() || "").trim() : "";
        showFolderPickerModal(initialPath);
    });

    // Stack #folder-picker-modal cleanly above any already-open modal without shifting its backdrop
    $(document).on("show.bs.modal", "#folder-picker-modal", function() {
        const openModals = $(".modal.show").not(this).length;
        const zIndex = 1055 + (openModals * 25);
        $(this).css("z-index", zIndex);
        if (openModals > 0) {
            $(this).css("background-color", "rgba(15, 23, 42, 0.35)");
        } else {
            $(this).css("background-color", "");
        }
    });

    $(document).on("shown.bs.modal", "#folder-picker-modal", function() {
        folderPickerModalShowing = false;
        if (folderPickerHidePending) {
            folderPickerHidePending = false;
            bootstrap.Modal.getOrCreateInstance(this).hide();
        }
    });

    $(document).on("hidden.bs.modal", "#folder-picker-modal", function() {
        folderPickerModalShowing = false;
        folderPickerHidePending = false;
        $(this).css({ "z-index": "", "background-color": "" });
        if ($(".modal.show").length > 0) {
            $("body").addClass("modal-open");
        }
    });

    $(document).on("click", ".folder-picker-row", function(e) {
        if (folderPickerBusy || $(e.target).closest(".btn-pick-direct-folder").length) return;
        const nextPath = $(this).data("path");
        if (nextPath) loadFolderPickerPath(nextPath);
    });

    $(document).on("click", ".btn-pick-direct-folder", function(e) {
        e.stopPropagation();
        if (folderPickerBusy) return;
        applySelectedFolder($(this).data("path"));
    });

    $(document).on("click", ".btn-picker-nav", function(e) {
        e.preventDefault();
        if (folderPickerBusy) return;
        const nextPath = $(this).data("path");
        if (nextPath) loadFolderPickerPath(nextPath);
    });

    $(document).on("click", "#folder-picker-up", function() {
        if (!folderPickerBusy && folderPickerState.parentPath) {
            loadFolderPickerPath(folderPickerState.parentPath);
        }
    });

    $(document).on("input", "#folder-picker-filter", function() {
        renderFolderPickerList();
    });

    $(document).on("click", "#btn-confirm-folder-picker", function() {
        applySelectedFolder(folderPickerState.currentPath);
    });

    $(document).on("click", "#btn-clear-folder-picker", function() {
        applySelectedFolder(null);
    });

    // Keep manual typing/pasting validated automatically on change/blur
    $(document).on("change", ".repo-path-input", function() {
        const statusSel = $(this).data("status");
        if (statusSel) {
            validateRepoPathStatus($(this).val(), statusSel);
        }
    });
})();

function formatReadableDate(dateStr) {
    if (!dateStr) return "&mdash;";
    const normalized = String(dateStr).trim().replace(" ", "T");
    const parsed = new Date(normalized);
    if (isNaN(parsed.getTime())) {
        return $("<div>").text(dateStr).html();
    }

    const datePart = parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
    const hasTime = String(dateStr).includes(":");
    if (!hasTime) {
        return `<span title="${$("<div>").text(dateStr).html()}">${datePart}</span>`;
    }
    const timePart = parsed.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
    return `<span title="${$("<div>").text(dateStr).html()}">${datePart} <span class="text-muted opacity-75">&middot; ${timePart}</span></span>`;
}

function getAvatar(name, size = 35) {
    const displayName = name && name.trim() !== "" ? name : "Unassigned";
    
    // 1. Extract Initials
    const initials = displayName
        .split(' ')
        .filter(part => part.length > 0)
        .map(part => part[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);

    // 2. Generate a Pastel Color based on the name string
    let hash = 0;
    for (let i = 0; i < displayName.length; i++) {
        hash = displayName.charCodeAt(i) + ((hash << 5) - hash);
    }

    // HSL: Hue (0-360), Saturation (low for pastel: 40-50%), Lightness (high for pastel: 85-90%)
    const hue = Math.abs(hash) % 360;
    const bgPastel = `hsl(${hue}, 45%, 88%)`;
    const textDark = `hsl(${hue}, 60%, 30%)`; // Darker version of the same hue for contrast

    // Handle "Unassigned" specifically for a neutral look
    const finalBg = displayName === "Unassigned" ? "#f1f3f5" : bgPastel;
    const finalText = displayName === "Unassigned" ? "#6c757d" : textDark;

    return `
        <div class="d-inline-flex align-items-center text-nowrap">
            <div class="rounded-circle d-flex align-items-center justify-content-center fw-bold shadow-sm" 
                 style="width: ${size}px; height: ${size}px; min-width: ${size}px; 
                        background-color: ${finalBg}; color: ${finalText}; 
                        font-size: ${size * 0.4}px; border: 1px solid rgba(0,0,0,0.05);"
                 title="${displayName}">
                ${initials}
            </div>
            <span class="ms-2 fw-semibold text-dark" style="font-size: 0.9rem;">${displayName}</span>
        </div>`;
}

// Sidebar layout & responsive drawer controller
$(function() {
    const STORAGE_KEY = "pms_sidebar_collapsed";
    const DESKTOP_BREAKPOINT = 992;
    const $body = $("body");

    if (window.innerWidth >= DESKTOP_BREAKPOINT && localStorage.getItem(STORAGE_KEY) === "true") {
        $body.addClass("sidebar-collapsed");
    }

    $("#sidebar-toggle-btn").on("click", function() {
        if (window.innerWidth < DESKTOP_BREAKPOINT) {
            $body.toggleClass("sidebar-mobile-open");
        } else {
            const isCollapsed = $body.toggleClass("sidebar-collapsed").hasClass("sidebar-collapsed");
            localStorage.setItem(STORAGE_KEY, isCollapsed ? "true" : "false");
        }
    });

    $("#sidebar-close-btn, #sidebar-backdrop").on("click", function() {
        $body.removeClass("sidebar-mobile-open");
    });

    // Expand collapsed rail automatically when clicking a submenu parent
    $(document).on("click", ".sidebar-collapse-toggle", function() {
        if (window.innerWidth >= DESKTOP_BREAKPOINT && $body.hasClass("sidebar-collapsed")) {
            $body.removeClass("sidebar-collapsed");
            localStorage.setItem(STORAGE_KEY, "false");
            const targetSelector = $(this).attr("href");
            if (targetSelector) {
                const collapseEl = document.querySelector(targetSelector);
                if (collapseEl) {
                    bootstrap.Collapse.getOrCreateInstance(collapseEl).show();
                }
            }
        }
    });

    $(window).on("resize", function() {
        if (window.innerWidth >= DESKTOP_BREAKPOINT) {
            $body.removeClass("sidebar-mobile-open");
        }
    });
});

// Shared Project Icon / Image Helpers
const PROJECT_ICON_PRESETS = [
    { value: "icon:fa-folder", label: "Folder" },
    { value: "icon:fa-rocket", label: "Launch" },
    { value: "icon:fa-code", label: "Code" },
    { value: "icon:fa-cart-shopping", label: "Commerce" },
    { value: "icon:fa-utensils", label: "Food" },
    { value: "icon:fa-wallet", label: "Finance" },
    { value: "icon:fa-shield-halved", label: "Security" },
    { value: "icon:fa-mobile-screen", label: "Mobile" },
    { value: "icon:fa-globe", label: "Web" },
    { value: "icon:fa-chart-line", label: "Analytics" }
];

function getProjectInitialsText(name) {
    const clean = String(name || "Project").trim();
    return clean.split(/\s+/).filter(Boolean).map(w => w.charAt(0)).join("").toUpperCase().substring(0, 2) || "PR";
}

function getProjectAccentClass(name) {
    const colors = ["primary", "indigo", "purple", "success", "info", "dark"];
    const len = String(name || "Project").length;
    return colors[len % colors.length];
}

function buildProjectIconInnerHtml(projectName, projectIcon) {
    const iconVal = String(projectIcon || "").trim();
    const initials = $("<div>").text(getProjectInitialsText(projectName)).html();

    if (iconVal.startsWith("icon:fa-")) {
        const faClass = iconVal.slice(5).replace(/[^a-z0-9-]/gi, "");
        return `<i class="fas ${faClass}"></i>`;
    }
    if (iconVal !== "") {
        const safeSrc = $("<div>").text(iconVal).html();
        return `<img src="${safeSrc}" alt="${initials}" class="pms-project-avatar-img">`;
    }
    return initials;
}

function renderProjectAvatarHtml(project, size = 40, href = null) {
    const name = (project && (project.project_name || project.name)) || "Project";
    const iconVal = (project && project.project_icon) || "";
    const colorClass = getProjectAccentClass(name);
    const hasImage = iconVal && !iconVal.startsWith("icon:fa-");
    const fontSize = Math.round(size * 0.42);
    const radiusClass = size >= 44 ? "rounded-3" : "rounded-3";
    const bgClasses = hasImage
        ? "bg-white border"
        : `bg-${colorClass}-subtle text-${colorClass} border border-${colorClass}-subtle`;
    const inner = buildProjectIconInnerHtml(name, iconVal);
    const style = `width: ${size}px; height: ${size}px; min-width: ${size}px; font-size: ${fontSize}px; overflow: hidden;`;

    if (href) {
        return `<a href="${href}" class="${radiusClass} ${bgClasses} d-inline-flex align-items-center justify-content-center fw-bold shadow-sm text-decoration-none flex-shrink-0" style="${style}">${inner}</a>`;
    }
    return `<div class="${radiusClass} ${bgClasses} d-inline-flex align-items-center justify-content-center fw-bold shadow-sm flex-shrink-0" style="${style}">${inner}</div>`;
}

function updateIconPickerPreview($picker, projectName, previewValue) {
    const $preview = $picker.find(".pms-icon-preview");
    const val = String(previewValue || "").trim();
    $preview.html(buildProjectIconInnerHtml(projectName || "Project", val));
    $picker.find(".pms-icon-preset-btn").each(function() {
        $(this).toggleClass("is-selected", $(this).data("icon") === val);
    });
}

function setProjectIconPickerValue($container, projectName, projectIcon) {
    const $picker = $container.find(".pms-project-icon-picker");
    if ($picker.length === 0) return;

    const iconVal = String(projectIcon || "").trim();
    $picker.data("project-name", projectName || "Project");
    $picker.find('input[name="project_icon"]').val(iconVal);
    $picker.find('input[name="clear_project_icon"]').val("0");
    $picker.find('input[name="project_icon_file"]').val("");
    updateIconPickerPreview($picker, projectName, iconVal);
}

function initProjectIconPickers() {
    $(".pms-project-icon-picker").each(function() {
        const $wrap = $(this);
        if ($wrap.data("initialized")) return;
        $wrap.data("initialized", true);

        const presetsHtml = PROJECT_ICON_PRESETS.map(function(p) {
            const cls = p.value.slice(5);
            return `<button type="button" class="pms-icon-preset-btn" data-icon="${p.value}" title="${p.label}" aria-label="${p.label} icon"><i class="fas ${cls}"></i></button>`;
        }).join("");

        $wrap.html(`
            <label class="form-label small fw-bold text-muted text-uppercase mb-1">
                Project Icon / Image <span class="text-lowercase fw-normal">(optional)</span>
            </label>
            <div class="pms-icon-picker-box d-flex flex-wrap align-items-center gap-3">
                <div class="pms-icon-preview">PR</div>
                <div class="flex-grow-1 min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-1 mb-2">
                        ${presetsHtml}
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 btn-upload-project-icon" style="font-size: 0.75rem;">
                            <i class="fas fa-image me-1 text-primary"></i>Upload Image
                        </button>
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 btn-reset-project-icon" style="font-size: 0.75rem;">
                            Use Initials
                        </button>
                        <input type="file" name="project_icon_file" class="d-none project-icon-file-input" accept=".png,.jpg,.jpeg,.gif,.webp,.svg,image/*">
                        <input type="hidden" name="project_icon" value="">
                        <input type="hidden" name="clear_project_icon" value="0">
                    </div>
                </div>
            </div>
        `);

        updateIconPickerPreview($wrap, "Project", "");
    });
}

$(function() {
    initProjectIconPickers();
});

$(document).on("click", ".pms-icon-preset-btn", function() {
    const $picker = $(this).closest(".pms-project-icon-picker");
    const iconVal = $(this).data("icon");
    $picker.find('input[name="project_icon"]').val(iconVal);
    $picker.find('input[name="clear_project_icon"]').val("0");
    $picker.find('input[name="project_icon_file"]').val("");
    updateIconPickerPreview($picker, $picker.data("project-name") || "Project", iconVal);
});

$(document).on("click", ".btn-upload-project-icon", function() {
    $(this).closest(".pms-project-icon-picker").find(".project-icon-file-input").trigger("click");
});

$(document).on("change", ".project-icon-file-input", function() {
    const file = this.files && this.files[0];
    if (!file) return;
    const $picker = $(this).closest(".pms-project-icon-picker");
    $picker.find('input[name="project_icon"]').val("");
    $picker.find('input[name="clear_project_icon"]').val("0");

    const reader = new FileReader();
    reader.onload = function(evt) {
        updateIconPickerPreview($picker, $picker.data("project-name") || "Project", evt.target.result);
    };
    reader.readAsDataURL(file);
});

$(document).on("click", ".btn-reset-project-icon", function() {
    const $picker = $(this).closest(".pms-project-icon-picker");
    $picker.find('input[name="project_icon"]').val("");
    $picker.find('input[name="clear_project_icon"]').val("1");
    $picker.find('input[name="project_icon_file"]').val("");
    updateIconPickerPreview($picker, $picker.data("project-name") || "Project", "");
});

$(document).on("input", '#project-form input[name="name"], #project-edit-form input[name="name"], #edit-project-form input[name="name"]', function() {
    const $picker = $(this).closest("form").find(".pms-project-icon-picker");
    const name = $(this).val() || "Project";
    $picker.data("project-name", name);
    const hasFile = $picker.find(".project-icon-file-input")[0] && $picker.find(".project-icon-file-input")[0].files.length > 0;
    const presetOrExisting = $picker.find('input[name="project_icon"]').val();
    if (!hasFile && !presetOrExisting) {
        updateIconPickerPreview($picker, name, "");
    }
});