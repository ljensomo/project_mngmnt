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
            searchPlaceholder: "Search records..."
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
                    type: "success",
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