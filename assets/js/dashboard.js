let dashboardFilter = "all";
let dashboardLoading = false;

function dashEscape(str) {
    return $("<div>").text(str == null ? "" : String(str)).html();
}

function formatRelativeTime(dateStr) {
    if (!dateStr) return "";
    const parsed = new Date(String(dateStr).trim().replace(" ", "T"));
    if (isNaN(parsed.getTime())) return "";

    const diffSec = Math.floor((Date.now() - parsed.getTime()) / 1000);
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return "";
}

function getActivityMeta(activityType) {
    const map = {
        task_history:      { icon: "fa-clock-rotate-left", bg: "bg-primary-subtle", text: "text-primary", border: "border-primary-subtle" },
        task_created:      { icon: "fa-plus-circle",       bg: "bg-info-subtle",    text: "text-info",    border: "border-info-subtle" },
        project_created:   { icon: "fa-folder-plus",       bg: "bg-primary-subtle", text: "text-primary", border: "border-primary-subtle" },
        stakeholder_added: { icon: "fa-user-plus",         bg: "bg-success-subtle", text: "text-success", border: "border-success-subtle" },
        module_added:      { icon: "fa-cubes",             bg: "bg-indigo-subtle",  text: "text-primary", border: "border-primary-subtle" },
        feature_added:     { icon: "fa-rocket",            bg: "bg-info-subtle",    text: "text-info",    border: "border-info-subtle" },
        version_created:   { icon: "fa-code-branch",       bg: "bg-warning-subtle", text: "text-warning-emphasis", border: "border-warning-subtle" },
        project_note:      { icon: "fa-comment-dots",      bg: "bg-secondary-subtle", text: "text-secondary", border: "border-secondary-subtle" },
        database_backup:   { icon: "fa-database",          bg: "bg-success-subtle", text: "text-success", border: "border-success-subtle" }
    };
    return map[activityType] || { icon: "fa-bolt", bg: "bg-light", text: "text-secondary", border: "border-light-subtle" };
}

function renderDashboardKpis(kpis) {
    const p = kpis.projects || {};
    const t = kpis.tasks || {};
    const modules = Number(kpis.modules || 0);
    const features = Number(kpis.features || 0);

    $("#dash-projects-total").text(p.total || 0);
    $("#dash-projects-sub").text(`${p.active || 0} active · ${p.completed || 0} completed · ${p.pinned || 0} pinned`);

    $("#dash-tasks-open").text(t.open || 0);
    $("#dash-tasks-sub").text(`${t.in_progress || 0} in progress · ${t.closed || 0} closed`);

    $("#dash-mf-total").text(modules + features);
    $("#dash-mf-sub").text(`${modules} modules · ${features} features`);

    $("#dash-versions-total").text(kpis.versions || 0);
    $("#dash-team-sub").text(`Versions · ${kpis.users_active || 0} active users`);
}

function renderRecentActivities(activities) {
    const $list = $("#dash-activity-list");
    const rows = Array.isArray(activities) ? activities : [];
    $("#dash-activity-count").text(rows.length);
    $list.empty();

    if (rows.length === 0) {
        $list.html(`
            <div class="text-center text-muted py-5 small">
                <i class="far fa-clock fa-lg mb-2 d-block opacity-50"></i>
                No recent activities recorded for this filter.
            </div>
        `);
        return;
    }

    rows.forEach(function(item) {
        const meta = getActivityMeta(item.activity_type);
        const actor = item.actor_name && item.actor_name.trim() ? item.actor_name.trim() : "System";
        const rel = formatRelativeTime(item.activity_date);
        const timeText = rel ? `${rel} · ${formatReadableDate(item.activity_date)}` : formatReadableDate(item.activity_date);
        const projectLink = Number(item.project_id) > 0
            ? `<a href="view-project.php?id=${Number(item.project_id)}" class="badge bg-light text-primary border text-decoration-none" style="text-transform: none !important; font-size: 0.7rem !important;"><i class="fas fa-folder me-1"></i>${dashEscape(item.project_name)}</a>`
            : `<a href="database-backups.php" class="badge bg-light text-secondary border text-decoration-none" style="text-transform: none !important; font-size: 0.7rem !important;"><i class="fas fa-database me-1"></i>${dashEscape(item.project_name || "System")}</a>`;
        const detailHtml = item.detail && item.detail.trim() !== ""
            ? `<div class="text-muted text-truncate mt-1" style="font-size: 0.78rem;">${dashEscape(item.detail)}</div>`
            : "";

        $list.append(`
            <div class="pms-activity-item">
                <span class="pms-activity-icon ${meta.bg} ${meta.text} border ${meta.border}">
                    <i class="fas ${meta.icon}"></i>
                </span>
                <div class="min-w-0 flex-grow-1">
                    <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
                        <div class="small text-dark" style="line-height: 1.4;">
                            <span class="fw-semibold">${dashEscape(actor)}</span>
                            <span class="text-secondary"> &mdash; ${dashEscape(item.summary)}</span>
                        </div>
                        <span class="text-muted flex-shrink-0" style="font-size: 0.73rem;">${timeText}</span>
                    </div>
                    ${detailHtml}
                    <div class="mt-1 d-flex align-items-center gap-2">
                        ${projectLink}
                    </div>
                </div>
            </div>
        `);
    });
}

function renderSpotlightProjects(projects) {
    const $wrap = $("#dash-spotlight-projects");
    const rows = Array.isArray(projects) ? projects : [];
    $wrap.empty();

    if (rows.length === 0) {
        $wrap.html('<div class="text-muted small text-center py-3">No projects yet.</div>');
        return;
    }

    rows.forEach(function(p) {
        const isPinned = Number(p.is_pinned) === 1;
        const pinHtml = isPinned ? '<i class="fas fa-thumbtack text-warning me-1" title="Pinned"></i>' : "";
        const gitHtml = p.repo_path && p.repo_path.trim() !== ""
            ? '<span class="badge bg-success-subtle text-success border border-success-subtle" style="font-size: 0.65rem !important;">Git</span>'
            : "";

        $wrap.append(`
            <a href="view-project.php?id=${Number(p.id)}" class="pms-dash-row text-decoration-none">
                <div class="d-flex align-items-center gap-2 min-w-0">
                    ${renderProjectAvatarHtml(p, 32)}
                    <div class="min-w-0">
                        <div class="fw-semibold text-dark small text-truncate">${pinHtml}${dashEscape(p.project_name)}</div>
                        <div class="text-muted" style="font-size: 0.74rem;">
                            ${dashEscape(p.phase || "Planning")} &middot; ${dashEscape(p.project_type || "Personal")}
                        </div>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-1 flex-shrink-0">
                    ${gitHtml}
                    <span class="badge bg-primary-subtle text-primary border border-primary-subtle" style="font-size: 0.68rem !important;">
                        ${Number(p.open_tasks || 0)} open
                    </span>
                </div>
            </a>
        `);
    });
}

function renderPhaseBreakdown(phases, totalProjects) {
    const $wrap = $("#dash-phase-breakdown");
    const rows = Array.isArray(phases) ? phases : [];
    $wrap.empty();

    const total = Math.max(1, Number(totalProjects || 0));
    if (rows.length === 0) {
        $wrap.html('<div class="text-muted small text-center py-3">No phases configured.</div>');
        return;
    }

    rows.forEach(function(ph) {
        const cnt = Number(ph.project_count || 0);
        const pct = Math.round((cnt / total) * 100);
        $wrap.append(`
            <div>
                <div class="d-flex justify-content-between align-items-center mb-1" style="font-size: 0.78rem;">
                    <span class="fw-medium text-dark">${dashEscape(ph.phase)}</span>
                    <span class="text-muted">${cnt}</span>
                </div>
                <div class="progress" style="height: 6px; background-color: #e2e8f0;">
                    <div class="progress-bar bg-primary rounded-pill" role="progressbar" style="width: ${pct}%;" aria-valuenow="${cnt}" aria-valuemin="0" aria-valuemax="${total}"></div>
                </div>
            </div>
        `);
    });
}

function renderOpenTasksSnapshot(tasks) {
    const $wrap = $("#dash-open-tasks-list");
    const rows = Array.isArray(tasks) ? tasks : [];
    $wrap.empty();

    if (rows.length === 0) {
        $wrap.html('<div class="text-muted small text-center py-3">All tasks are caught up.</div>');
        return;
    }

    rows.forEach(function(t) {
        const assignee = t.assignee_name && t.assignee_name.trim() ? t.assignee_name.trim() : "Unassigned";
        $wrap.append(`
            <a href="view-project.php?id=${Number(t.project_id)}" class="pms-dash-row text-decoration-none">
                <div class="min-w-0">
                    <div class="fw-semibold text-dark small text-truncate">${dashEscape(t.task)}</div>
                    <div class="text-muted text-truncate" style="font-size: 0.73rem;">
                        ${dashEscape(t.project_name || "Project")} &middot; ${dashEscape(assignee)}
                    </div>
                </div>
                <span class="badge bg-light text-secondary border flex-shrink-0" style="font-size: 0.66rem !important;">
                    ${dashEscape(t.status_name || "Open")}
                </span>
            </a>
        `);
    });
}

function loadDashboardSummary() {
    if (dashboardLoading) return;
    dashboardLoading = true;
    $("#btn-refresh-dashboard i").addClass("fa-spin");

    $.ajax({
        url: "utilities/dashboard/get-summary.php",
        type: "GET",
        data: { filter: dashboardFilter, limit: 30 },
        dataType: "json"
    }).done(function(response) {
        if (!response || !response.success || !response.data) {
            showToast({
                type: "error",
                title: "Load Failed",
                message: (response && response.message) || "Unable to load dashboard data."
            });
            return;
        }
        const d = response.data;
        renderDashboardKpis(d.kpis || {});
        renderRecentActivities(d.recent_activities || []);
        renderSpotlightProjects(d.spotlight_projects || []);
        renderPhaseBreakdown(d.phase_breakdown || [], d.kpis && d.kpis.projects ? d.kpis.projects.total : 0);
        renderOpenTasksSnapshot(d.attention_tasks || []);
    }).fail(function() {
        $("#dash-activity-list").html('<div class="text-center text-danger py-5 small">Failed to load recent activities.</div>');
    }).always(function() {
        dashboardLoading = false;
        $("#btn-refresh-dashboard i").removeClass("fa-spin");
    });
}

$(document).on("click", ".dash-filter-btn", function() {
    const nextFilter = String($(this).data("filter") || "all");
    if (nextFilter === dashboardFilter) return;
    dashboardFilter = nextFilter;

    $(".dash-filter-btn")
        .removeClass("btn-primary active")
        .addClass("btn-light border");
    $(this)
        .removeClass("btn-light border")
        .addClass("btn-primary active");

    loadDashboardSummary();
});

$(document).on("click", "#btn-refresh-dashboard", function() {
    loadDashboardSummary();
});

loadDashboardSummary();
