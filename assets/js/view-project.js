const projectId = $("#project-id").val();
let currentProjectData = null;
let currentPhaseId = 1;
let projectStakeholdersMap = {};
let stakeholderSuggestionsList = [];
let stakeholderActiveIndex = -1;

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
        const iconVal = String(data.project_icon || "").trim();
        const isImg = iconVal !== "" && !iconVal.startsWith("icon:fa-");

        $("#project-initials")
            .toggleClass("bg-white border", isImg)
            .toggleClass("bg-primary-subtle text-primary border-primary-subtle", !isImg)
            .html(buildProjectIconInnerHtml(name, iconVal));
        $("#project-name").text(name);
        $("#breadcrumb-project-name").text(name);

        const $desc = $("#project-description");
        $desc.removeClass("is-expanded").text(data.description || "No description provided.");
        const isOverflowing = $desc[0] && ($desc[0].scrollHeight > $desc[0].clientHeight + 2);
        $("#btn-toggle-description").text("Read more").toggle(Boolean(isOverflowing));

        $("#project-status").html(getPhaseBadgeHtml(currentPhaseId, data.phase));
        $("#project-type-badge").html(getProjectTypeBadgeHtml(data.project_type));
        $("#project-start-date").html(
            data.start_date
                ? `<span class="text-dark">${formatReadableDate(data.start_date)}</span>`
                : `<span class="text-muted fw-normal">Not set</span>`
        );
        $("#project-date-created").html(data.date_created ? formatReadableDate(data.date_created) : "&mdash;");
        $("#project-created-by").html(getAvatar(data.created_by_name, 26));

        const phasePct = Math.min(100, Math.max(14, Math.round((currentPhaseId / 7) * 100)));
        $("#header-phase-text").text(`Phase ${Math.min(7, currentPhaseId)}/7 · ${data.phase || "Planning"}`);
        $("#header-phase-bar").css("width", `${phasePct}%`);

        renderRepoPathOverview(data.repo_path, data.repo_status);
        const mainBranch = (data.main_branch && String(data.main_branch).trim()) ? String(data.main_branch).trim() : "main";
        $("#version-main-branch-label, #project-main-branch-display").text(mainBranch);
        generateMilestoneStepper();
        if (typeof loadProjectGitStatus === "function") loadProjectGitStatus();
        const activeTabHref = $("#projectTabs .project-nav-link.active").attr("href") || "#tasks";
        syncHeaderQuickChips(activeTabHref, activeHeaderJumpEl);
    });
}

function renderRepoPathOverview(repoPath, repoStatus) {
    const $display = $("#project-repo-path-display");
    const $badge = $("#project-repo-badge");
    const $headerPill = $("#header-repo-pill");
    const $headerText = $("#header-repo-text");
    const $headerIcon = $headerPill.find("i");
    const trimmed = String(repoPath || "").trim();

    if (!trimmed) {
        $display.html('<span class="text-muted fst-italic">Not configured</span>');
        $badge.html('<span class="badge bg-light text-secondary border">No Path</span>');
        $headerPill.attr("data-jump-tab", "#overview");
        $headerIcon.attr("class", "fas fa-folder-tree text-muted");
        $headerText.text("No codebase linked");
        return;
    }

    $display.html(`<code class="bg-light border rounded-2 px-2 py-1 text-dark" style="font-size: 0.78rem;">${escapeHtml(trimmed)}</code>`);
    if (repoStatus && repoStatus.is_git) {
        $badge.html('<span class="badge bg-success-subtle text-success border border-success-subtle"><i class="fas fa-check-circle me-1"></i>Git Repository</span>');
        $headerPill.attr("data-jump-tab", "#git");
        $headerIcon.attr("class", "fab fa-git-alt text-success");
        $headerText.text("Git ready");
    } else if (repoStatus && repoStatus.exists) {
        $badge.html('<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle"><i class="fas fa-exclamation-triangle me-1"></i>Not a Git Repo</span>');
        $headerPill.attr("data-jump-tab", "#overview");
        $headerIcon.attr("class", "fas fa-folder text-warning");
        $headerText.text("Folder (no .git)");
    } else {
        $badge.html('<span class="badge bg-danger-subtle text-danger border border-danger-subtle"><i class="fas fa-times-circle me-1"></i>Folder Not Found</span>');
        $headerPill.attr("data-jump-tab", "#overview");
        $headerIcon.attr("class", "fas fa-triangle-exclamation text-danger");
        $headerText.text("Missing folder");
    }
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
        projectStakeholdersMap = {};
        $("#header-stakeholders-count").text(rows.length);

        if (rows.length === 0) {
            $list.html('<span class="text-muted small fst-italic">No stakeholders added yet.</span>');
            if (typeof refreshReportedBySuggestions === "function") refreshReportedBySuggestions();
            return;
        }

        rows.forEach(function(item) {
            projectStakeholdersMap[String(item.id)] = item;
            const name = item.name || "Stakeholder";
            const initials = name.split(" ").filter(Boolean).map(w => w[0]).join("").toUpperCase().substring(0, 2) || "ST";
            const status = String(item.status || "Active").toLowerCase() === "inactive" ? "Inactive" : "Active";
            const isInactive = status === "Inactive";
            const roleHtml = item.role ? `<span class="text-muted" style="font-size: 0.76rem;">&middot; ${escapeHtml(item.role)}</span>` : "";
            const statusIndicator = isInactive
                ? '<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle rounded-pill" style="font-size: 0.65rem;">Inactive</span>'
                : '<span class="stakeholder-status-dot bg-success" title="Active"></span>';
            const titleText = [item.email || "", "Click to view or update"].filter(Boolean).join(" — ");

            $list.append(`
                <div class="stakeholder-chip ${isInactive ? "is-inactive" : ""}" data-id="${item.id}" role="button" tabindex="0" title="${escapeHtml(titleText)}">
                    <span class="stakeholder-avatar">${escapeHtml(initials)}</span>
                    ${statusIndicator}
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
            $("#tasks-count, #tab-tasks-count, .js-overview-tasks").text(data.tasks ?? 0);
            $("#modules-count, #tab-modules-count, #mf-header-modules-count, .js-overview-modules").text(data.modules ?? 0);
            $("#features-count, #tab-features-count, .js-overview-features").text(data.features ?? 0);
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
loadStakeholderSuggestions();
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

let activeHeaderJumpEl = null;

function syncHeaderQuickChips(tabHref, clickedEl) {
    $(".pms-quick-chip, .pms-chip-sublink, .pms-overview-jump-btn")
        .removeClass("is-active")
        .attr("aria-pressed", "false");

    const $subMatches = $(`.pms-chip-sublink[data-jump-tab="${tabHref}"]`);
    if ($subMatches.length > 0) {
        if (clickedEl && $(clickedEl).hasClass("pms-chip-sublink")) {
            $(clickedEl).addClass("is-active").attr("aria-pressed", "true");
        } else {
            $subMatches.addClass("is-active").attr("aria-pressed", "true");
        }
        $("#header-work-pill").addClass("is-active");
        return;
    }

    if (clickedEl && $(clickedEl).attr("data-jump-tab") === tabHref) {
        $(clickedEl).addClass("is-active").attr("aria-pressed", "true");
        return;
    }

    if (tabHref === "#git" && $("#header-repo-pill").attr("data-jump-tab") === "#git") {
        $("#header-repo-pill").addClass("is-active").attr("aria-pressed", "true");
        return;
    }

    if (tabHref === "#overview") {
        $("#btn-header-overview").addClass("is-active").attr("aria-pressed", "true");
    }
}

function switchProjectWorkspaceTab(tabHref, options = {}) {
    const $link = $(`#projectTabs .project-nav-link[href="${tabHref}"]`);
    if ($link.length === 0) return;

    activeHeaderJumpEl = options.sourceEl || null;
    if (typeof bootstrap !== "undefined" && bootstrap.Tab) {
        bootstrap.Tab.getOrCreateInstance($link[0]).show();
    }
    $link.trigger("click");

    const scrollSelector = options.scrollTarget;
    setTimeout(function() {
        const scrollEl = (scrollSelector && document.querySelector(scrollSelector))
            || document.getElementById("projectTabs");
        if (scrollEl) {
            scrollEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    }, 60);
}

$(document).on("click", "#btn-toggle-description", function() {
    const $desc = $("#project-description");
    const expanded = $desc.toggleClass("is-expanded").hasClass("is-expanded");
    $(this).text(expanded ? "Show less" : "Read more");
});

$(document).on("click", "[data-jump-tab]", function() {
    const target = $(this).attr("data-jump-tab");
    const scrollTarget = $(this).attr("data-scroll-target") || "";
    if (target) {
        switchProjectWorkspaceTab(target, { sourceEl: this, scrollTarget: scrollTarget });
    }
});

// Navigation tabs handler
$(document).on("click", ".project-nav-link", function(e) {
    e.preventDefault();

    const paneSelector = $(this).attr("href") || "#tasks";
    const isProgrammaticFromHeader = Boolean(activeHeaderJumpEl && $(activeHeaderJumpEl).attr("data-jump-tab") === paneSelector);

    if (typeof bootstrap !== "undefined" && bootstrap.Tab) {
        bootstrap.Tab.getOrCreateInstance(this).show();
    } else if (paneSelector.startsWith("#")) {
        $(".tab-content > .tab-pane").removeClass("active show");
        $(paneSelector).addClass("active show");
    }

    $(".project-nav-link").each(function() {
        $(this).removeClass("active").removeAttr("aria-current");
        const targetId = $(this).data("tab-target");
        if (targetId) $("#" + targetId).hide();
    });

    $(this).addClass("active").attr("aria-current", "page");
    const activeTargetId = $(this).data("tab-target");
    if (activeTargetId) $("#" + activeTargetId).show();

    syncHeaderQuickChips(paneSelector, isProgrammaticFromHeader ? activeHeaderJumpEl : null);
    activeHeaderJumpEl = null;

    if ($.fn.dataTable) {
        const visibleTables = $.fn.dataTable.tables({ visible: true, api: true });
        if (visibleTables && visibleTables.length) {
            visibleTables.columns.adjust();
            if (visibleTables.responsive && typeof visibleTables.responsive.recalc === "function") {
                visibleTables.responsive.recalc();
            }
        }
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
    $("#edit-project-repo-path").val(currentProjectData.repo_path || "");
    $("#edit-project-main-branch").val(currentProjectData.main_branch || "main");
    setProjectIconPickerValue($("#edit-project-modal"), currentProjectData.project_name, currentProjectData.project_icon);
    validateRepoPathStatus(currentProjectData.repo_path || "", "#edit-project-repo-path-status");

    $("#edit-project-modal").modal("show");
});

// Configure Main Branch handler (used from Versions tab and Overview tab)
$(document).on("click", ".btn-configure-main-branch", function() {
    if (!currentProjectData) return;

    const currentMain = (currentProjectData.main_branch && String(currentProjectData.main_branch).trim()) || "main";
    const branches = (typeof currentGitState !== "undefined" && currentGitState && Array.isArray(currentGitState.branches))
        ? currentGitState.branches
        : [];

    const optionsHtml = branches.map(function(b) {
        const safeName = escapeHtml(b.name);
        return `<option value="${safeName}">${safeName}${b.current ? " (current)" : ""}</option>`;
    }).join("");

    const quickSelectHtml = branches.length > 0
        ? `
            <div class="mb-2 text-start">
                <label class="form-label small fw-bold text-muted text-uppercase">Pick From Repository Branches</label>
                <select id="swal-main-branch-select" class="form-select form-select-sm font-monospace">
                    <option value="">-- Choose detected branch --</option>
                    ${optionsHtml}
                </select>
            </div>
        `
        : "";

    Swal.fire({
        title: "Configure Main Branch",
        html: `
            <p class="text-muted small mb-3">
                Versions released with Git merge enabled will merge into this branch.
            </p>
            ${quickSelectHtml}
            <div class="text-start">
                <label for="swal-main-branch-input" class="form-label small fw-bold text-muted text-uppercase">Main Branch Name</label>
                <input type="text" id="swal-main-branch-input" class="form-control form-control-sm font-monospace" value="${escapeHtml(currentMain)}" placeholder="e.g. main, master, production">
            </div>
        `,
        showCancelButton: true,
        reverseButtons: true,
        buttonsStyling: false,
        confirmButtonText: "Save Branch",
        cancelButtonText: "Cancel",
        showLoaderOnConfirm: true,
        customClass: {
            popup: "pms-modal-popup",
            confirmButton: "btn btn-sm btn-primary rounded-pill px-4 fw-semibold shadow-sm",
            cancelButton: "btn btn-sm btn-light border rounded-pill px-4"
        },
        didOpen: function() {
            const $sel = $("#swal-main-branch-select");
            const $inp = $("#swal-main-branch-input");
            if ($sel.length) {
                if ($sel.find(`option[value="${currentMain}"]`).length > 0) {
                    $sel.val(currentMain);
                }
                $sel.on("change", function() {
                    if ($(this).val()) {
                        $inp.val($(this).val());
                    }
                });
            }
            $inp.trigger("focus");
        },
        preConfirm: function() {
            const val = ($("#swal-main-branch-input").val() || "").trim();
            if (!val) {
                Swal.showValidationMessage("Please enter a main branch name.");
                return false;
            }
            if (!/^[A-Za-z0-9._\/-]+$/.test(val) || val.startsWith("-") || val.includes("..")) {
                Swal.showValidationMessage("Invalid branch name. Use letters, numbers, ., _, /, or -.");
                return false;
            }
            return $.ajax({
                url: "utilities/project/update-main-branch.php",
                type: "POST",
                data: { id: projectId, main_branch: val },
                dataType: "json"
            }).catch(function(err) {
                Swal.showValidationMessage(`Request failed: ${err.statusText || "Network error"}`);
            });
        }
    }).then(function(result) {
        if (!result.isConfirmed) return;
        const res = result.value;
        if (res && res.success) {
            loadProjectDetails();
            showToast({
                type: "success",
                title: "Main Branch Saved",
                message: res.message || "Main branch updated."
            });
        } else {
            showToast({
                type: "error",
                title: "Update Failed",
                message: (res && res.message) || "Unable to update main branch."
            });
        }
    });
});

// Dedicated Configure Local Path button handler (folder selection only)
$(document).on("click", "#btn-configure-repo", function() {
    if (!currentProjectData || typeof openProjectRepoConfigurator !== "function") return;

    openProjectRepoConfigurator({
        projectId: currentProjectData.id,
        currentPath: currentProjectData.repo_path || "",
        onSaved: function() {
            loadProjectDetails();
        }
    });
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

// Load searchable stakeholder & user suggestions
function loadStakeholderSuggestions() {
    $.ajax({
        url: "utilities/project-stakeholder/get-suggestions.php",
        type: "GET",
        data: { pid: projectId },
        dataType: "json"
    }).done(function(res) {
        stakeholderSuggestionsList = res && Array.isArray(res.data) ? res.data : [];
    });
}

function hideStakeholderSuggestions() {
    $("#stakeholder-suggestions-menu").removeClass("show").empty();
    stakeholderActiveIndex = -1;
}

function renderStakeholderSuggestions(query) {
    const $menu = $("#stakeholder-suggestions-menu");
    const term = String(query || "").trim().toLowerCase();

    const matches = stakeholderSuggestionsList.filter(function(item) {
        if (!term) return true;
        return [item.name, item.role, item.email, item.username, item.source]
            .some(v => String(v || "").toLowerCase().includes(term));
    }).slice(0, 12);

    $menu.empty();
    stakeholderActiveIndex = -1;

    if (matches.length === 0) {
        if (term !== "") {
            $menu.html(`
                <div class="px-3 py-2 text-muted small">
                    <i class="fas fa-plus-circle text-primary me-1"></i>
                    Create new stakeholder: <strong class="text-dark">${escapeHtml(query.trim())}</strong>
                </div>
            `).addClass("show");
        } else {
            $menu.removeClass("show");
        }
        return;
    }

    matches.forEach(function(item, idx) {
        const isUser = item.source === "User";
        const badgeClass = isUser
            ? "bg-info-subtle text-info-emphasis border-info-subtle"
            : "bg-primary-subtle text-primary border-primary-subtle";
        const subParts = [];
        if (item.role) subParts.push(escapeHtml(item.role));
        if (item.email) subParts.push(escapeHtml(item.email));
        if (!item.role && !item.email && item.username) subParts.push("@" + escapeHtml(item.username));
        const subHtml = subParts.length > 0
            ? `<div class="text-muted text-truncate" style="font-size: 0.73rem;">${subParts.join(" &middot; ")}</div>`
            : "";

        const addedBadge = item.in_project
            ? `<span class="badge bg-light text-secondary border ms-1" style="font-size: 0.62rem !important; padding: 0.2em 0.45em !important;">In Project</span>`
            : "";

        const $row = $(`
            <button type="button" class="dropdown-item pms-autocomplete-item text-start" role="option" data-idx="${idx}">
                <div class="min-w-0 flex-grow-1">
                    <div class="fw-semibold text-dark small text-truncate">${escapeHtml(item.name)}${addedBadge}</div>
                    ${subHtml}
                </div>
                <span class="badge border ${badgeClass} flex-shrink-0" style="font-size: 0.64rem !important; padding: 0.22em 0.55em !important;">
                    ${escapeHtml(item.source)}
                </span>
            </button>
        `);
        $row.data("suggestion", item);
        $menu.append($row);
    });

    $menu.addClass("show");
}

function selectStakeholderSuggestion(item) {
    if (!item) return;
    $("#stakeholder-name").val(item.name || "");
    const isAddMode = ($("#stakeholder-id").val() || "").trim() === "";
    if (item.role && (isAddMode || $("#stakeholder-role").val().trim() === "")) {
        $("#stakeholder-role").val(item.role);
    }
    if (item.email && (isAddMode || $("#stakeholder-email").val().trim() === "")) {
        $("#stakeholder-email").val(item.email);
    }
    hideStakeholderSuggestions();
}

// Open stakeholder modal (Add mode)
$(document).on("click", "#btn-add-stakeholder", function() {
    $("#stakeholder-form")[0].reset();
    $("#stakeholder-id").val("");
    $("#stakeholder-project-id").val(projectId);
    $("#stakeholder-status").val("Active");
    $("#stakeholderModalLabel").html('<i class="fas fa-user-plus me-2 text-primary"></i>Add Stakeholder');
    $("#stakeholder-submit-btn").text("Add Stakeholder");
    hideStakeholderSuggestions();
    loadStakeholderSuggestions();
    $("#stakeholder-modal").modal("show");
});

// Searchable stakeholder name input interactions
$(document).on("focus input", "#stakeholder-name", function() {
    renderStakeholderSuggestions($(this).val());
});

$(document).on("keydown", "#stakeholder-name", function(e) {
    const $menu = $("#stakeholder-suggestions-menu");
    if (!$menu.hasClass("show")) return;

    const $items = $menu.find(".pms-autocomplete-item");
    if ($items.length === 0) return;

    if (e.key === "ArrowDown") {
        e.preventDefault();
        stakeholderActiveIndex = (stakeholderActiveIndex + 1) % $items.length;
        $items.removeClass("is-highlighted").eq(stakeholderActiveIndex).addClass("is-highlighted")[0].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
        e.preventDefault();
        stakeholderActiveIndex = (stakeholderActiveIndex - 1 + $items.length) % $items.length;
        $items.removeClass("is-highlighted").eq(stakeholderActiveIndex).addClass("is-highlighted")[0].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && stakeholderActiveIndex >= 0) {
        e.preventDefault();
        selectStakeholderSuggestion($items.eq(stakeholderActiveIndex).data("suggestion"));
    } else if (e.key === "Escape") {
        hideStakeholderSuggestions();
    }
});

$(document).on("mousedown", ".pms-autocomplete-item", function(e) {
    e.preventDefault();
    selectStakeholderSuggestion($(this).data("suggestion"));
});

$(document).on("blur", "#stakeholder-name", function() {
    setTimeout(hideStakeholderSuggestions, 150);
});

$(document).on("hidden.bs.modal", "#stakeholder-modal", function() {
    hideStakeholderSuggestions();
});

// Clickable stakeholder chip -> open Edit Stakeholder modal
$(document).on("click", ".stakeholder-chip", function(e) {
    if ($(e.target).closest(".btn-remove-stakeholder").length) return;
    const id = String($(this).data("id") || "");
    const item = projectStakeholdersMap[id];
    if (!item) return;

    $("#stakeholder-id").val(item.id);
    $("#stakeholder-project-id").val(projectId);
    $("#stakeholder-name").val(item.name || "");
    $("#stakeholder-role").val(item.role || "");
    $("#stakeholder-email").val(item.email || "");
    $("#stakeholder-status").val(String(item.status || "Active").toLowerCase() === "inactive" ? "Inactive" : "Active");
    $("#stakeholderModalLabel").html('<i class="fas fa-user-pen me-2 text-primary"></i>Edit Stakeholder');
    $("#stakeholder-submit-btn").text("Save Changes");
    hideStakeholderSuggestions();
    loadStakeholderSuggestions();
    $("#stakeholder-modal").modal("show");
});

$(document).on("keydown", ".stakeholder-chip", function(e) {
    if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        $(this).trigger("click");
    }
});

// Remove stakeholder handler
$(document).on("click", ".btn-remove-stakeholder", function(e) {
    e.stopPropagation();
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

// Add / Edit Stakeholder submit handler
$(document).on("submit", "#stakeholder-form", function(e) {
    e.preventDefault();
    const id = ($("#stakeholder-id").val() || "").trim();
    const isEdit = id !== "";

    $.ajax({
        url: isEdit ? "utilities/project-stakeholder/update.php" : "utilities/project-stakeholder/add.php",
        type: "POST",
        data: new FormData(this),
        contentType: false,
        processData: false,
        dataType: "json"
    }).done(function(response) {
        if (response && response.success) {
            $("#stakeholder-modal").modal("hide");
            $("#stakeholder-form")[0].reset();
            $("#stakeholder-id").val("");
            $("#stakeholder-project-id").val(projectId);
            loadStakeholders();
            showToast({
                type: "success",
                title: isEdit ? "Changes Saved" : "Saved Successfully",
                message: response.message || (isEdit ? "Stakeholder updated." : "Stakeholder added.")
            });
        } else {
            showToast({
                type: "error",
                title: "Save Failed",
                message: (response && response.message) || "Unable to save stakeholder."
            });
        }
    }).fail(function() {
        showToast({
            type: "error",
            title: "Request Failed",
            message: "Unable to save stakeholder."
        });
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
        formId: "#project-note-form",
        utilityURL: "utilities/project-note/add.php",
        callback: function() {
            $("#note-project-id").val(projectId);
            loadProjectNotes();
            loadDashboardCounts();
        }
    }
]);
