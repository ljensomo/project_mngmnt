const module = {
    modalId: "#module-modal",
    modalEditId: "#module-edit-modal",
    formId: "#module-form",
    formEditId: "#module-edit-form",
    utilityUrl: "utilities/project-module/",
};

let allProjectModules = [];
let allProjectFeatures = [];
let expandedModuleIds = new Set();

populateSelect([
    {
        url: "utilities/module-status/get-all.php",
        selectId: "#module-status",
        text: "status",
        value: "id",
    },
]);

function mfEsc(str) {
    return $("<div>").text(str == null ? "" : String(str)).html();
}

function getModuleStatusBadgeHtml(statusId, statusName) {
    const statusStyles = {
        1: { icon: "fa-clock", classes: "bg-secondary-subtle text-secondary border-secondary-subtle" },
        2: { icon: "fa-gears", classes: "bg-primary-subtle text-primary border-primary-subtle" },
        3: { icon: "fa-circle-check", classes: "bg-success-subtle text-success border-success-subtle" },
        4: { icon: "fa-ban", classes: "bg-danger-subtle text-danger border-danger-subtle" }
    };
    const currentStatus = statusStyles[statusId] || {
        icon: "fa-circle-question",
        classes: "bg-light text-muted border-light-subtle"
    };
    const label = mfEsc(statusName || "Planned");
    return `
        <span class="badge border ${currentStatus.classes} d-inline-flex align-items-center">
            <i class="fa-solid ${currentStatus.icon} me-1"></i>${label}
        </span>`;
}

function getFeatureStatusBadgeHtml(statusId, statusName) {
    const statusStyles = {
        1: { icon: "fa-clock", classes: "bg-secondary-subtle text-secondary border-secondary-subtle" },
        2: { icon: "fa-gears", classes: "bg-primary-subtle text-primary border-primary-subtle" },
        3: { icon: "fa-flask", classes: "bg-warning-subtle text-warning-emphasis border-warning-subtle" },
        4: { icon: "fa-circle-check", classes: "bg-success-subtle text-success border-success-subtle" },
        5: { icon: "fa-ban", classes: "bg-danger-subtle text-danger border-danger-subtle" }
    };
    const currentStatus = statusStyles[statusId] || {
        icon: "fa-circle-question",
        classes: "bg-light text-muted border-light-subtle"
    };
    const label = mfEsc(statusName || "Planned");
    return `
        <span class="badge border ${currentStatus.classes} d-inline-flex align-items-center">
            <i class="fa-solid ${currentStatus.icon} me-1"></i>${label}
        </span>`;
}

function renderFeatureRowsHtml(features, moduleId, isOrphanGroup) {
    if (!features || features.length === 0) {
        return `
            <div class="text-center text-muted py-3 bg-light rounded-3 border border-light-subtle small">
                <i class="fas fa-rocket opacity-50 me-1"></i>
                No features added to this module yet.
                ${!isOrphanGroup ? `
                    <button type="button"
                            class="btn btn-link btn-sm p-0 ms-1 text-decoration-none fw-semibold btn-add-feature-for-module"
                            data-module-id="${moduleId}">
                        + Add first feature
                    </button>
                ` : ""}
            </div>
        `;
    }

    const rowsHtml = features.map(function(f) {
        const title = mfEsc(f.feature || "");
        const desc = mfEsc(f.description || "No description provided.");
        const verHtml = f.version_number
            ? `<span class="badge bg-light text-dark border font-monospace">v${mfEsc(f.version_number)}</span>`
            : `<span class="text-muted small">&mdash;</span>`;
        const btns = createDataTableBtns({
            edit: true,
            delete: true,
            data: f.id,
            name: "feature"
        });

        return `
            <tr>
                <td>
                    <div class="fw-semibold text-dark small" style="line-height: 1.3;">${title}</div>
                    <div class="text-muted" style="font-size: 0.76rem; line-height: 1.35;">${desc}</div>
                </td>
                <td class="no-wrap-column">${getFeatureStatusBadgeHtml(f.status, f.status_name)}</td>
                <td class="no-wrap-column">${verHtml}</td>
                <td class="text-muted small no-wrap-column">${formatReadableDate(f.date_created)}</td>
                <td class="text-end no-wrap-column">${btns}</td>
            </tr>
        `;
    }).join("");

    return `
        <div class="table-responsive">
            <table class="table table-hover align-middle mb-0 pms-feature-subtable">
                <thead>
                    <tr>
                        <th>Feature</th>
                        <th>Status</th>
                        <th>Version</th>
                        <th>Date Added</th>
                        <th class="text-end">Actions</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>
        </div>
    `;
}

function renderModulesAndFeaturesAccordion() {
    const $container = $("#modules-features-accordion");
    const query = ($("#mf-search-input").val() || "").trim().toLowerCase();
    const statusFilter = String($("#mf-status-filter").val() || "");

    const featuresByModule = {};
    const moduleIdsSet = new Set(allProjectModules.map(m => String(m.id)));
    const orphanFeatures = [];

    allProjectFeatures.forEach(function(f) {
        const mid = String(f.module_id || "");
        if (mid && moduleIdsSet.has(mid)) {
            if (!featuresByModule[mid]) featuresByModule[mid] = [];
            featuresByModule[mid].push(f);
        } else {
            orphanFeatures.push(f);
        }
    });

    const groups = allProjectModules.map(function(m) {
        return {
            isOrphan: false,
            module: m,
            features: featuresByModule[String(m.id)] || []
        };
    });

    if (orphanFeatures.length > 0 && !statusFilter) {
        groups.push({
            isOrphan: true,
            module: {
                id: "orphan",
                module: "Unassigned Features",
                description: "Features not linked to an active module.",
                status: 1,
                status_name: "Unlinked",
                version_number: "",
                date_created: ""
            },
            features: orphanFeatures
        });
    }

    const filteredGroups = [];
    groups.forEach(function(g) {
        const mod = g.module;
        if (!g.isOrphan && statusFilter && String(mod.status) !== statusFilter) {
            return;
        }

        const modText = `${mod.module || ""} ${mod.description || ""}`.toLowerCase();
        const modMatches = query === "" || modText.includes(query);
        const matchingFeatures = query === ""
            ? g.features
            : g.features.filter(f => `${f.feature || ""} ${f.description || ""}`.toLowerCase().includes(query));

        if (query !== "" && !modMatches && matchingFeatures.length === 0) {
            return;
        }

        filteredGroups.push({
            isOrphan: g.isOrphan,
            module: mod,
            allFeaturesCount: g.features.length,
            displayFeatures: (query !== "" && !modMatches) ? matchingFeatures : g.features,
            autoExpand: query !== "" && matchingFeatures.length > 0
        });
    });

    $container.empty();

    if (allProjectModules.length === 0 && orphanFeatures.length === 0) {
        $container.html(`
            <div class="text-center text-muted py-5 bg-light rounded-4 border border-light-subtle">
                <i class="fas fa-cubes fa-lg mb-2 d-block opacity-50"></i>
                <div class="small mb-2">No modules or features created for this project yet.</div>
                <button type="button" class="btn btn-sm btn-primary rounded-pill px-4" data-bs-toggle="modal" data-bs-target="#module-modal">
                    <i class="fas fa-plus me-1"></i> Create First Module
                </button>
            </div>
        `);
        return;
    }

    if (filteredGroups.length === 0) {
        $container.html(`
            <div class="text-center text-muted py-4 bg-light rounded-4 border border-light-subtle small">
                <i class="fas fa-search me-1 opacity-50"></i>
                No modules or features match your current search or filter.
            </div>
        `);
        return;
    }

    filteredGroups.forEach(function(item) {
        const m = item.module;
        const modKey = String(m.id);
        const isExpanded = item.autoExpand || expandedModuleIds.has(modKey);
        const featCnt = item.allFeaturesCount;
        const verHtml = m.version_number
            ? `<span class="badge bg-light text-dark border font-monospace">v${mfEsc(m.version_number)}</span>`
            : "";
        const statusHtml = item.isOrphan
            ? `<span class="badge bg-light text-secondary border">Unassigned</span>`
            : getModuleStatusBadgeHtml(m.status, m.status_name);
        const dateHtml = m.date_created
            ? `<span class="text-muted d-none d-md-inline" style="font-size: 0.74rem;">${formatReadableDate(m.date_created)}</span>`
            : "";

        const actionBtns = item.isOrphan
            ? ""
            : `
                <button type="button"
                        class="btn btn-sm btn-action-card rounded-3 hover-primary btn-add-feature-for-module"
                        data-module-id="${m.id}"
                        title="Add feature to this module">
                    <i class="fas fa-plus"></i>
                </button>
                ${createDataTableBtns({ edit: true, delete: true, data: m.id, name: "module" })}
            `;

        $container.append(`
            <div class="pms-module-card ${isExpanded ? "is-expanded" : ""}" data-module-key="${mfEsc(modKey)}">
                <div class="pms-module-header">
                    <button type="button"
                            class="pms-module-toggle"
                            data-module-key="${mfEsc(modKey)}"
                            aria-expanded="${isExpanded ? "true" : "false"}">
                        <span class="pms-module-chevron">
                            <i class="fas fa-chevron-right"></i>
                        </span>
                        <div class="min-w-0">
                            <div class="d-flex flex-wrap align-items-center gap-2">
                                <span class="fw-bold text-dark" style="font-size: 0.94rem;">${mfEsc(m.module)}</span>
                                ${statusHtml}
                                ${verHtml}
                                <span class="badge bg-primary-subtle text-primary border border-primary-subtle" style="font-size: 0.68rem !important;">
                                    ${featCnt} ${featCnt === 1 ? "feature" : "features"}
                                </span>
                            </div>
                            <div class="text-muted small mt-1" style="line-height: 1.35;">
                                ${mfEsc(m.description || "No description provided.")}
                            </div>
                        </div>
                    </button>

                    <div class="d-flex align-items-center gap-2 flex-shrink-0 ms-auto">
                        ${dateHtml}
                        <div class="d-inline-flex align-items-center gap-1">
                            ${actionBtns}
                        </div>
                    </div>
                </div>

                <div class="pms-module-body" style="${isExpanded ? "" : "display: none;"}">
                    ${renderFeatureRowsHtml(item.displayFeatures, m.id, item.isOrphan)}
                </div>
            </div>
        `);
    });
}

function reloadModulesAndFeaturesWorkspace() {
    if (!projectId) return;
    const modReq = $.ajax({
        url: module.utilityUrl + "get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    });
    const featReq = $.ajax({
        url: "utilities/project-feature/get-all.php?pid=" + projectId,
        type: "GET",
        dataType: "json"
    });

    $.when(modReq, featReq).done(function(modRes, featRes) {
        allProjectModules = modRes[0] && Array.isArray(modRes[0].data) ? modRes[0].data : [];
        allProjectFeatures = featRes[0] && Array.isArray(featRes[0].data) ? featRes[0].data : [];
        renderModulesAndFeaturesAccordion();
    }).fail(function() {
        $("#modules-features-accordion").html(
            '<div class="text-center text-danger py-4 small">Unable to load modules and features.</div>'
        );
    });
}

window.reloadModulesAndFeaturesWorkspace = reloadModulesAndFeaturesWorkspace;

// Expand / collapse handlers
$(document).on("click", ".pms-module-toggle", function() {
    const key = String($(this).attr("data-module-key") || "");
    const $card = $(this).closest(".pms-module-card");
    const $body = $card.children(".pms-module-body");
    const willExpand = !$card.hasClass("is-expanded");

    if (willExpand) {
        expandedModuleIds.add(key);
        $card.addClass("is-expanded");
        $(this).attr("aria-expanded", "true");
        $body.slideDown(150);
    } else {
        expandedModuleIds.delete(key);
        $card.removeClass("is-expanded");
        $(this).attr("aria-expanded", "false");
        $body.slideUp(150);
    }
});

$(document).on("click", "#btn-mf-expand-all", function() {
    allProjectModules.forEach(m => expandedModuleIds.add(String(m.id)));
    if ($('.pms-module-card[data-module-key="orphan"]').length > 0) {
        expandedModuleIds.add("orphan");
    }
    renderModulesAndFeaturesAccordion();
});

$(document).on("click", "#btn-mf-collapse-all", function() {
    expandedModuleIds.clear();
    renderModulesAndFeaturesAccordion();
});

$(document).on("input", "#mf-search-input", function() {
    renderModulesAndFeaturesAccordion();
});

$(document).on("change", "#mf-status-filter", function() {
    renderModulesAndFeaturesAccordion();
});

function onModuleMutated() {
    reloadModulesAndFeaturesWorkspace();
    if (typeof refreshProjectModulesDropdown === "function") refreshProjectModulesDropdown();
    if (typeof refreshTaskModuleAndFeatureOptions === "function") refreshTaskModuleAndFeatureOptions();
    if (typeof loadDashboardCounts === "function") loadDashboardCounts();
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
        modalId: module.modalId,
        callback: function() {
            resetModuleFeatureRows();
            onModuleMutated();
        }
    },
    {
        formId: module.formEditId,
        utilityURL: module.utilityUrl + "update.php",
        modalId: module.modalEditId,
        callback: onModuleMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-module",
    utilityURL: module.utilityUrl + "delete.php",
    callback: onModuleMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-module",
    utilityURL: module.utilityUrl + "get.php",
    callback: function(data) {
        $("#module-id").val(data.id);
        $("#module").val(data.module);
        $("#module-description").val(data.description);
        $("#module-status").val(data.status);
        $("#module-edit-version").val(data.version_id);
        $(module.modalEditId).modal("toggle");
    }
});

// Initial load
reloadModulesAndFeaturesWorkspace();
