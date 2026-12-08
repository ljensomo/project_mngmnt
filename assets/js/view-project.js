const projectId = $("#project-id").val();
let currentProjectData = null;
let currentPhaseId = 1;

$("#a-task-project-id, #e-task-project-id, #a-module-project-id, #e-module-project-id, #a-feature-project-id, #e-feature-project-id, #milestone-project-id, #stakeholder-project-id, #note-project-id")
    .val(projectId)
    .attr("value", projectId);

function escapeHtml(str) {
    return $("<div>").text(str ?? "").html();
}

function getPhaseBadgeHtml(phaseId, customLabel) {
    const phaseMap = {
        1: { label: "Planning", icon: "fa-clipboard", style: "background-color: #e0f2fe; color: #0369a1; border-color: #bae6fd;" },
        2: { label: "Design", icon: "fa-pen-ruler", style: "background-color: #ecfeff; color: #0891b2; border-color: #cffafe;" },
        3: { label: "Development", icon: "fa-code", style: "background-color: #eff6ff; color: #1d4ed8; border-color: #dbeafe;" },
        4: { label: "Testing", icon: "fa-bug", style: "background-color: #fff7ed; color: #ea580c; border-color: #ffedd5;" },
        5: { label: "Deployment", icon: "fa-rocket", style: "background-color: #faf5ff; color: #9333ea; border-color: #f3e8ff;" },
        6: { label: "Maintenance", icon: "fa-screwdriver-wrench", style: "background-color: #e0e7ff; color: #4338ca; border-color: #c7d2fe;" },
        7: { label: "Closed", icon: "fa-check-circle", style: "background-color: #f0fdf4; color: #15803d; border-color: #dcfce7;" }
    };

    const info = phaseMap[phaseId] || {
        label: customLabel || "Unknown",
        icon: "fa-circle-info",
        style: "background-color: #f8fafc; color: #64748b; border-color: #e2e8f0;"
    };

    return `
        <span class="badge border rounded-pill d-inline-flex align-items-center fw-bold"
              style="font-size: 0.72rem; letter-spacing: 0.04em; text-transform: uppercase; ${info.style}">
            <i class="fas ${info.icon} me-1" style="font-size: 0.7rem;"></i>
            ${escapeHtml(customLabel || info.label)}
        </span>`;
}

function getProjectTypeBadgeHtml(projectType) {
    const isFreelance = String(projectType || "").toLowerCase() === "freelance";
    return isFreelance
        ? `<span class="badge border rounded-pill d-inline-flex align-items-center fw-semibold bg-warning-subtle text-warning-emphasis border-warning-subtle" style="font-size: 0.72rem; letter-spacing: 0.04em; text-transform: uppercase;"><i class="fas fa-briefcase me-1" style="font-size: 0.68rem;"></i>Freelance</span>`
        : `<span class="badge border rounded-pill d-inline-flex align-items-center fw-semibold bg-secondary-subtle text-secondary border-secondary-subtle" style="font-size: 0.72rem; letter-spacing: 0.04em; text-transform: uppercase;"><i class="fas fa-user me-1" style="font-size: 0.68rem;"></i>Personal</span>`;
}

function loadProjectDetails() {
    $.ajax({
        url: "utilities/project/get.php",
        type: "GET",
        data: { id: projectId },
        dataType: "json"
    }).done(function(response) {
        const data = response.data;
        if (!data) {
            showToast({
                type: "error",
                title: "Load Failed",
                message: "Error fetching project details."
            });
            return;
        }

        currentProjectData = data;
        currentPhaseId = parseInt(data.phase_id, 10) || 1;

        const name = data.project_name || "Project";
        const initials = name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().substring(0, 2) || "PR";

        $("#project-initials").text(initials);
        $("#project-name").text(name);
        $("#breadcrumb-project-name").text(name);
        $("#project-description").text(data.description || "No description provided.");
        $("#project-status").html(getPhaseBadgeHtml(currentPhaseId, data.phase));
        $("#project-type-badge").html(getProjectTypeBadgeHtml(data.project_type));
        $("#project-start-date").html(
            data.start_date
                ? `<span class="text-dark">${formatReadableDate(data.start_date)}</span>`
                : `<span class="text-muted fw-normal">Not set</span>`
        );
        $("#project-date-created").html(data.date_created ? formatReadableDate(data.date_created) : "&mdash;");
        $("#project-created-by").html(getAvatar(data.created_by_name, 26));

        generateMilestoneStepper();
    });
}

function getMilestone(pid, callback) {
    $.ajax({
        url: "utilities/project-milestones/get-all.php",
        type: "GET",
        data: { pid: pid },
        dataType: "json"
    }).done(function(response) {
        if (typeof callback === "function") {
            callback(response.data || []);
        }
    });
}

function generateMilestoneStepper() {
    const $stepper = $("#project-milestones-stepper");

    getMilestone(projectId, function(milestones) {
        $stepper.empty();

        if (!milestones || milestones.length === 0) {
            $stepper.html('<div class="text-muted small">No phases configured for this project.</div>');
            return;
        }

        milestones.forEach(function(element, idx) {
            const phaseNum = parseInt(element.phase_id, 10) || (idx + 1);
            const isDone = element.is_completed == 1 || phaseNum < currentPhaseId || currentPhaseId === 7;
            const isCurrent = !isDone && phaseNum === currentPhaseId;

            const rawDate = element.due_date ? String(element.due_date).trim() : "";
            const hasDate = rawDate && rawDate !== "null" && rawDate !== "undefined" && !rawDate.startsWith("0000-00-00");

            const stepClass = isDone ? "is-done" : (isCurrent ? "is-current" : "");
            const statusIcon = isDone
                ? '<i class="fas fa-check-circle text-success"></i>'
                : (isCurrent
                    ? '<i class="fas fa-dot-circle text-primary"></i>'
                    : '<i class="far fa-circle text-muted opacity-50"></i>');
            const stateText = isDone
                ? (hasDate ? formatReadableDate(rawDate) : "Completed")
                : (hasDate ? formatReadableDate(rawDate) : (isCurrent ? "In Progress" : "Upcoming"));

            $stepper.append(`
                <div class="phase-step ${stepClass}">
                    <div class="d-flex align-items-center justify-content-between mb-1">
                        <span class="small fw-bold text-dark text-truncate">${escapeHtml(element.phase)}</span>
                        ${statusIcon}
                    </div>
                    <div class="small ${hasDate ? 'text-primary fw-medium' : 'text-muted'}" style="font-size: 0.74rem;">
                        ${stateText}
                    </div>
                </div>
            `);
        });
    });
}

function loadStakeholders() {
    $.ajax({
        url: "utilities/project-stakeholder/get-all.php",
        type: "GET",
        data: { pid: projectId },
        dataType: "json"
    }).done(function(response) {
        const $list = $("#project-stakeholders-list");
        const rows = response && Array.isArray(response.data) ? response.data : [];
        $list.empty();

        if (rows.length === 0) {
            $list.html('<span class="text-muted small fst-italic">No stakeholders added yet.</span>');
            if (typeof refreshReportedBySuggestions === "function") refreshReportedBySuggestions();
            return;
        }

        rows.forEach(function(item) {
            const name = item.name || "Stakeholder";
            const initials = name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().substring(0, 2) || "ST";
            const roleHtml = item.role ? `<span class="text-muted" style="font-size: 0.76rem;">&middot; ${escapeHtml(item.role)}</span>` : "";
            const emailAttr = item.email ? `title="${escapeHtml(item.email)}"` : "";

            $list.append(`
                <div class="stakeholder-chip" ${emailAttr}>
                    <span class="stakeholder-avatar">${escapeHtml(initials)}</span>
                    <span class="fw-semibold text-dark">${escapeHtml(name)}</span>
                    ${roleHtml}
                    <button type="button"
                            class="btn-remove-stakeholder"
                            data-id="${item.id}"
                            title="Remove stakeholder"
                            aria-label="Remove ${escapeHtml(name)}">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `);
        });

        if (typeof refreshReportedBySuggestions === "function") refreshReportedBySuggestions();
    });
}

function loadProjectNotes() {
    $.ajax({
        url: "utilities/project-note/get-all.php",
        type: "GET",
        data: { pid: projectId },
        dataType: "json"
    }).done(function(response) {
        const $list = $("#project-notes-list");
        const notes = response && Array.isArray(response.data) ? response.data : [];
        $list.empty();

        $("#tab-notes-count").text(notes.length);

        if (notes.length === 0) {
            $list.html(`
                <div class="text-center text-muted py-4 bg-light rounded-4 border border-light-subtle">
                    <i class="far fa-comments fa-lg mb-2 opacity-50 d-block"></i>
                    <span class="small">No notes or comments yet. Add the first update on the left.</span>
                </div>
            `);
            return;
        }

        notes.forEach(function(entry) {
            const author = entry.author_name && entry.author_name.trim() ? entry.author_name : "System User";
            $list.append(`
                <div class="note-card">
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                        <div>${getAvatar(author, 28)}</div>
                        <div class="d-flex align-items-center gap-2">
                            <small class="text-muted" style="font-size: 0.75rem;">
                                <i class="far fa-clock me-1"></i>${formatReadableDate(entry.date_created)}
                            </small>
                            <button type="button"
                                    class="btn btn-sm btn-link text-muted p-0 btn-delete-project-note"
                                    data-id="${entry.id}"
                                    title="Delete note">
                                <i class="far fa-trash-can"></i>
                            </button>
                        </div>
                    </div>
                    <div class="text-dark small" style="white-space: pre-wrap; line-height: 1.5;">${escapeHtml(entry.notes)}</div>
                </div>
            `);
        });
    });
}

function loadDashboardCounts() {
    $.ajax({
        url: "utilities/project/get-dashboard.php?pid=" + projectId,
        type: "GET",
        dataType: "json",
        success: function(data) {
            $("#tasks-count, #tab-tasks-count").text(data.tasks ?? 0);
            $("#modules-count, #tab-modules-count").text(data.modules ?? 0);
            $("#features-count, #tab-features-count").text(data.features ?? 0);
            $("#tab-notes-count").text(data.notes ?? 0);
        },
        error: function(xhr, status, error) {
            console.error("Error fetching dashboard data:", error);
        }
    });
}

function refreshProjectModulesDropdown() {
    populateSelect({
        url: "utilities/project-module/get-all.php?pid=" + projectId,
        selectId: ["#module-options", "#module-edit-options"],
        text: "module",
        value: "id"
    });
}

function refreshProjectVersionsDropdown() {
    populateSelect([
        {
            url: "utilities/project-version/get-dev-versions.php?pid=" + projectId,
            selectId: ["#module-version", "#feature-version"],
            text: "version_number",
            value: "id"
        },
        {
            url: "utilities/project-version/get-all.php?pid=" + projectId,
            selectId: ["#module-edit-version", "#feature-edit-version"],
            text: "version_number",
            value: "id"
        }
    ]);
}

function refreshProjectTechDatalist() {
    const $datalist = $("#existing-technologies");
    if ($datalist.length === 0) return;

    $.ajax({
        url: "utilities/project-tech/get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    }).done(function(response) {
        const rows = response && Array.isArray(response.data) ? response.data : [];
        const existingValues = new Set();
        $datalist.find("option").each(function() {
            existingValues.add(String($(this).val()).toLowerCase());
        });

        rows.forEach(function(item) {
            const name = item.technology ? String(item.technology).trim() : "";
            if (name && !existingValues.has(name.toLowerCase())) {
                existingValues.add(name.toLowerCase());
                $datalist.append($("<option>").attr("value", name));
            }
        });
    });
}

// Initial loads
loadProjectDetails();
loadStakeholders();
loadProjectNotes();
loadDashboardCounts();

// Populate shared dropdowns
populateSelect({
    url: "utilities/user/get-all.php",
    selectId: ["#a-task-assign-to", "#e-task-assign-to"],
    text: ["first_name", "last_name"],
    value: "id"
});
refreshProjectModulesDropdown();
refreshProjectVersionsDropdown();
refreshProjectTechDatalist();

// Refresh target dropdowns whenever a modal opens so options are always current
$("#module-modal, #module-edit-modal").on("show.bs.modal", function() {
    refreshProjectVersionsDropdown();
});

$("#feature-modal, #feature-edit-modal").on("show.bs.modal", function() {
    refreshProjectModulesDropdown();
    refreshProjectVersionsDropdown();
});

// Refresh Edit Project phases cleanly without duplicating fallback options
$.ajax({
    url: "utilities/project-status/get-all.php",
    type: "GET",
    dataType: "json"
}).done(function(response) {
    if (!response || !Array.isArray(response.data) || response.data.length === 0) return;

    const $editPhase = $("#edit-project-phase");
    const selected = $editPhase.val();
    $editPhase.empty();

    response.data.forEach(function(item) {
        $editPhase.append($("<option>").val(String(item.id)).text(item.phase));
    });

    if (selected) $editPhase.val(selected);
});

// Navigation tabs handler
$(document).on("click", ".project-nav-link", function(e) {
    e.preventDefault();

    $(".project-nav-link").each(function() {
        $(this).removeClass("active").removeAttr("aria-current");
        const targetId = $(this).data("tab-target");
        if (targetId) $("#" + targetId).hide();
    });

    $(this).addClass("active").attr("aria-current", "page");
    const activeTargetId = $(this).data("tab-target");
    if (activeTargetId) $("#" + activeTargetId).show();

    if ($.fn.dataTable) {
        $.fn.dataTable.tables({ visible: true, api: true }).columns.adjust().responsive.recalc();
    }
});

// Edit Project button handler
$(document).on("click", "#btn-edit-project", function() {
    if (!currentProjectData) return;

    $("#edit-project-id").val(currentProjectData.id);
    $("#edit-project-name").val(currentProjectData.project_name);
    $("#edit-project-type").val(currentProjectData.project_type || "Personal");
    $("#edit-project-description").val(currentProjectData.description);
    $("#edit-project-phase").val(String(currentProjectData.phase_id || "1"));
    $("#edit-project-start").val(currentProjectData.start_date || "");

    $("#edit-project-modal").modal("show");
});

// Update milestones button handler
$(document).on("click", "#btn-milestone-update", function(e) {
    e.preventDefault();

    getMilestone(projectId, function(milestones) {
        milestones.forEach(function(element) {
            $("#milestone" + element.phase_id).val(element.due_date || "");
        });

        $("#milestones-modal").modal("show");
    });
});

// Remove stakeholder handler
$(document).on("click", ".btn-remove-stakeholder", function() {
    const id = $(this).data("id");

    showConfirmDialog({
        title: "Remove Stakeholder?",
        text: "This stakeholder will be removed from the project.",
        confirmText: "Yes, remove",
        variant: "danger",
        preConfirm: function() {
            return $.ajax({
                url: "utilities/project-stakeholder/delete.php",
                type: "POST",
                data: { id: id },
                dataType: "json"
            }).catch(function(error) {
                Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
            });
        }
    }).then(function(result) {
        if (!result.isConfirmed) return;
        const response = result.value;
        if (response && response.success) {
            loadStakeholders();
            showToast({
                type: "success",
                title: "Removed",
                message: response.message || "Stakeholder removed."
            });
        } else {
            showToast({
                type: "error",
                title: "Remove Failed",
                message: (response && response.message) || "Unable to remove stakeholder."
            });
        }
    });
});

// Delete project note handler
$(document).on("click", ".btn-delete-project-note", function() {
    const id = $(this).data("id");

    showConfirmDialog({
        title: "Delete Note?",
        text: "This note will be permanently removed.",
        confirmText: "Yes, delete",
        variant: "danger",
        preConfirm: function() {
            return $.ajax({
                url: "utilities/project-note/delete.php",
                type: "POST",
                data: { id: id },
                dataType: "json"
            }).catch(function(error) {
                Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
            });
        }
    }).then(function(result) {
        if (!result.isConfirmed) return;
        const response = result.value;
        if (response && response.success) {
            loadProjectNotes();
            loadDashboardCounts();
            showToast({
                type: "success",
                title: "Deleted",
                message: response.message || "Note deleted."
            });
        } else {
            showToast({
                type: "error",
                title: "Delete Failed",
                message: (response && response.message) || "Unable to delete note."
            });
        }
    });
});

// Form handlers
createFrmSubmitHandler([
    {
        formId: "#form-update-milestones",
        utilityURL: "utilities/project-milestones/update.php",
        modalId: "#milestones-modal",
        noReset: true,
        callback: function() {
            generateMilestoneStepper();
        }
    },
    {
        formId: "#edit-project-form",
        utilityURL: "utilities/project/update.php",
        modalId: "#edit-project-modal",
        noReset: true,
        callback: function() {
            loadProjectDetails();
        }
    },
    {
        formId: "#stakeholder-form",
        utilityURL: "utilities/project-stakeholder/add.php",
        modalId: "#stakeholder-modal",
        callback: function() {
            $("#stakeholder-project-id").val(projectId);
            loadStakeholders();
        }
    },
    {
        formId: "#project-note-form",
        utilityURL: "utilities/project-note/add.php",
        callback: function() {
            $("#note-project-id").val(projectId);
            loadProjectNotes();
            loadDashboardCounts();
        }
    }
]);
