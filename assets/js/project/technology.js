const tech = {
    modalId: "#tech-modal",
    modalEditId: "#tech-edit-modal",
    formId: "#tech-form",
    formEditId: "#tech-edit-form",
    tableId: "#tech-table",
    utilityUrl: "utilities/project-tech/",
};

const TECH_ICON_PRESETS = [
    { value: "fab fa-react", label: "React", keywords: ["react", "react native", "next"] },
    { value: "fab fa-vuejs", label: "Vue.js", keywords: ["vue", "nuxt"] },
    { value: "fab fa-angular", label: "Angular", keywords: ["angular"] },
    { value: "fab fa-js", label: "JavaScript / TS", keywords: ["javascript", "typescript", "js", "ts", "jquery"] },
    { value: "fab fa-html5", label: "HTML5", keywords: ["html"] },
    { value: "fab fa-css3-alt", label: "CSS3 / Tailwind", keywords: ["css", "tailwind"] },
    { value: "fab fa-bootstrap", label: "Bootstrap", keywords: ["bootstrap"] },
    { value: "fab fa-sass", label: "Sass / SCSS", keywords: ["sass", "scss"] },
    { value: "fab fa-php", label: "PHP", keywords: ["php", "composer"] },
    { value: "fab fa-laravel", label: "Laravel", keywords: ["laravel"] },
    { value: "fab fa-node-js", label: "Node.js", keywords: ["node", "express", "nest"] },
    { value: "fab fa-python", label: "Python", keywords: ["python", "django", "flask", "fastapi"] },
    { value: "fab fa-java", label: "Java", keywords: ["java", "spring"] },
    { value: "fab fa-golang", label: "Go", keywords: ["golang", "go "] },
    { value: "fab fa-rust", label: "Rust", keywords: ["rust"] },
    { value: "fab fa-docker", label: "Docker", keywords: ["docker", "container"] },
    { value: "fab fa-aws", label: "AWS / Cloud", keywords: ["aws", "amazon"] },
    { value: "fab fa-git-alt", label: "Git", keywords: ["git"] },
    { value: "fab fa-github", label: "GitHub", keywords: ["github"] },
    { value: "fab fa-linux", label: "Linux", keywords: ["linux", "ubuntu", "debian"] },
    { value: "fab fa-npm", label: "NPM", keywords: ["npm", "yarn", "pnpm"] },
    { value: "fas fa-database", label: "Database / SQL", keywords: ["mysql", "mariadb", "postgres", "sqlite", "mongo", "redis", "sql", "database"] },
    { value: "fas fa-server", label: "Server / API", keywords: ["server", "apache", "nginx", "api", "rest", "graphql"] },
    { value: "fas fa-cloud", label: "Cloud Service", keywords: ["cloud", "firebase", "supabase", "vercel", "google api"] },
    { value: "fas fa-mobile-screen", label: "Mobile / Expo", keywords: ["expo", "android", "ios", "flutter", "mobile"] },
    { value: "fas fa-terminal", label: "CLI / Shell", keywords: ["cli", "bash", "powershell", "terminal"] },
    { value: "fas fa-cubes", label: "SDK / Package", keywords: ["sdk", "library", "package", "module"] },
    { value: "fas fa-code", label: "Code / Framework", keywords: [] }
];

const TECH_TYPE_ACCENTS = {
    Frontend: "bg-primary-subtle text-primary border border-primary-subtle",
    Backend: "bg-success-subtle text-success border border-success-subtle",
    Database: "bg-info-subtle text-info-emphasis border border-info-subtle",
    DevOps: "bg-warning-subtle text-warning-emphasis border border-warning-subtle",
    Other: "bg-secondary-subtle text-secondary border border-secondary-subtle"
};

function escTechHtml(str) {
    return $("<div>").text(str == null ? "" : String(str)).html();
}

function getDefaultTechIconByType(type) {
    const map = {
        Frontend: "fas fa-code",
        Backend: "fas fa-server",
        Database: "fas fa-database",
        DevOps: "fas fa-cubes",
        Other: "fas fa-microchip"
    };
    return map[type] || "fas fa-microchip";
}

function guessTechIconClass(name, type) {
    const lower = String(name || "").toLowerCase().trim();
    if (lower !== "") {
        for (let i = 0; i < TECH_ICON_PRESETS.length; i++) {
            const p = TECH_ICON_PRESETS[i];
            if (p.keywords && p.keywords.some(kw => lower.includes(kw))) {
                return p.value;
            }
        }
    }
    return getDefaultTechIconByType(type);
}

function isTechImageValue(val) {
    const clean = String(val || "").trim();
    return clean !== "" && (
        clean.startsWith("uploads/") ||
        clean.startsWith("data:image/") ||
        clean.startsWith("http://") ||
        clean.startsWith("https://")
    );
}

function renderTechIconBadgeHtml(techName, stackType, iconVal, extraClass = "") {
    const val = String(iconVal || "").trim();
    const alt = escTechHtml(techName || "Technology");
    const clsSuffix = extraClass ? ` ${extraClass}` : "";

    if (isTechImageValue(val)) {
        return `<div class="pms-tech-icon-badge bg-white border shadow-sm${clsSuffix}"><img src="${escTechHtml(val)}" alt="${alt}" class="pms-project-avatar-img"></div>`;
    }

    const faClass = val !== "" ? val : guessTechIconClass(techName, stackType);
    const safeFa = escTechHtml(faClass.replace(/[^a-z0-9\s-]/gi, ""));
    const accent = TECH_TYPE_ACCENTS[stackType] || TECH_TYPE_ACCENTS.Other;
    return `<div class="pms-tech-icon-badge ${accent}${clsSuffix}"><i class="${safeFa}"></i></div>`;
}

function updateTechIconPickerPreview($picker, previewValue, techName = "", stackType = "") {
    const $preview = $picker.find(".pms-icon-preview");
    const val = String(previewValue || "").trim();

    if (isTechImageValue(val)) {
        $preview.html(`<img src="${escTechHtml(val)}" alt="${escTechHtml(techName || "Icon")}">`);
    } else {
        const iconClass = val !== "" ? val : guessTechIconClass(techName, stackType);
        const safeFa = escTechHtml(iconClass.replace(/[^a-z0-9\s-]/gi, ""));
        $preview.html(`<i class="${safeFa}"></i>`);
    }

    $picker.find(".pms-icon-preset-btn").each(function() {
        $(this).toggleClass("is-selected", $(this).data("icon") === val);
    });
}

function setTechIconPickerValue($container, techName, stackType, iconVal) {
    const $picker = $container.find(".pms-tech-icon-picker");
    if ($picker.length === 0) return;

    const cleanIcon = String(iconVal || "").trim();
    $picker.data("tech-name", techName || "");
    $picker.data("tech-type", stackType || "");
    $picker.data("manual-icon", cleanIcon !== "");
    $picker.find('input[name="icon"]').val(cleanIcon);
    $picker.find('input[name="clear_tech_icon"]').val("0");
    $picker.find('input[name="tech_icon_file"]').val("");
    updateTechIconPickerPreview($picker, cleanIcon, techName, stackType);
}

function initTechIconPickers() {
    $(".pms-tech-icon-picker").each(function() {
        const $wrap = $(this);
        if ($wrap.data("initialized")) return;
        $wrap.data("initialized", true);

        const presetsHtml = TECH_ICON_PRESETS.map(function(p) {
            return `<button type="button" class="pms-icon-preset-btn" data-icon="${escTechHtml(p.value)}" title="${escTechHtml(p.label)}" aria-label="${escTechHtml(p.label)} icon"><i class="${escTechHtml(p.value)}"></i></button>`;
        }).join("");

        $wrap.html(`
            <label class="form-label small fw-bold text-muted text-uppercase mb-1">
                Technology Icon <span class="text-lowercase fw-normal">(optional)</span>
            </label>
            <div class="pms-icon-picker-box d-flex flex-wrap align-items-start gap-3">
                <div class="pms-icon-preview mt-1"><i class="fas fa-microchip"></i></div>
                <div class="flex-grow-1 min-w-0">
                    <div class="d-flex flex-wrap align-items-center gap-1 mb-2">
                        ${presetsHtml}
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 btn-upload-tech-icon" style="font-size: 0.75rem;">
                            <i class="fas fa-image me-1 text-primary"></i>Upload Icon
                        </button>
                        <button type="button" class="btn btn-sm btn-light border rounded-pill px-3 btn-reset-tech-icon" style="font-size: 0.75rem;">
                            Auto / Default
                        </button>
                        <input type="file" name="tech_icon_file" class="d-none tech-icon-file-input" accept=".png,.jpg,.jpeg,.gif,.webp,.svg,image/*">
                        <input type="hidden" name="icon" value="">
                        <input type="hidden" name="clear_tech_icon" value="0">
                    </div>
                </div>
            </div>
        `);

        updateTechIconPickerPreview($wrap, "", "", "");
    });
}

$(function() {
    initTechIconPickers();
});

$(document).on("click", ".pms-tech-icon-picker .pms-icon-preset-btn", function() {
    const $picker = $(this).closest(".pms-tech-icon-picker");
    const iconVal = $(this).data("icon");
    $picker.data("manual-icon", true);
    $picker.find('input[name="icon"]').val(iconVal);
    $picker.find('input[name="clear_tech_icon"]').val("0");
    $picker.find('input[name="tech_icon_file"]').val("");
    updateTechIconPickerPreview($picker, iconVal, $picker.data("tech-name"), $picker.data("tech-type"));
});

$(document).on("click", ".btn-upload-tech-icon", function() {
    $(this).closest(".pms-tech-icon-picker").find(".tech-icon-file-input").trigger("click");
});

$(document).on("change", ".tech-icon-file-input", function() {
    const file = this.files && this.files[0];
    if (!file) return;
    const $picker = $(this).closest(".pms-tech-icon-picker");
    $picker.data("manual-icon", true);
    $picker.find('input[name="icon"]').val("");
    $picker.find('input[name="clear_tech_icon"]').val("0");

    const reader = new FileReader();
    reader.onload = function(evt) {
        updateTechIconPickerPreview($picker, evt.target.result, $picker.data("tech-name"), $picker.data("tech-type"));
    };
    reader.readAsDataURL(file);
});

$(document).on("click", ".btn-reset-tech-icon", function() {
    const $picker = $(this).closest(".pms-tech-icon-picker");
    $picker.data("manual-icon", false);
    $picker.find('input[name="icon"]').val("");
    $picker.find('input[name="clear_tech_icon"]').val("1");
    $picker.find('input[name="tech_icon_file"]').val("");
    updateTechIconPickerPreview($picker, "", $picker.data("tech-name"), $picker.data("tech-type"));
});

// Auto-preview suggested icon while typing name or switching stack type if not manually overridden
$(document).on("input change", '#tech-form input[name="technology"], #tech-form select[name="type"], #tech-edit-form input[name="technology"], #tech-edit-form select[name="type"]', function() {
    const $form = $(this).closest("form");
    const $picker = $form.find(".pms-tech-icon-picker");
    const techName = $form.find('input[name="technology"]').val() || "";
    const stackType = $form.find('select[name="type"]').val() || "";
    $picker.data("tech-name", techName);
    $picker.data("tech-type", stackType);

    const hasFile = $picker.find(".tech-icon-file-input")[0] && $picker.find(".tech-icon-file-input")[0].files.length > 0;
    const manual = Boolean($picker.data("manual-icon"));
    if (!hasFile && !manual) {
        const suggested = techName.trim() !== "" ? guessTechIconClass(techName, stackType) : "";
        $picker.find('input[name="icon"]').val(suggested);
        $picker.find('input[name="clear_tech_icon"]').val("0");
        updateTechIconPickerPreview($picker, suggested, techName, stackType);
    }
});

$(tech.modalId).on("show.bs.modal", function() {
    setTechIconPickerValue($(this), "", "", "");
});

$("#a-tech-project-id, #e-tech-project-id").val(projectId).attr("value", projectId);

let techTable = initDataTable({
    tableId: tech.tableId,
    ajaxUrl: tech.utilityUrl + "get-all.php?pid=" + projectId,
    columns: [
        { data: "id", visible: false },
        {
            data: function(data) {
                const name = escTechHtml(data.technology || "");
                const desc = data.description ? escTechHtml(data.description) : "";
                const iconBadge = renderTechIconBadgeHtml(data.technology, data.type, data.icon);
                return `
                    <div class="d-flex align-items-center gap-3">
                        ${iconBadge}
                        <div class="min-w-0">
                            <span class="fw-semibold text-dark d-block" style="font-size: 0.9rem; line-height: 1.3;">${name}</span>
                            ${desc ? `<span class="text-muted d-block" style="font-size: 0.78rem; line-height: 1.35;">${desc}</span>` : ""}
                        </div>
                    </div>
                `;
            }
        },
        {
            data: "type",
            className: "no-wrap-column",
            render: function(data) {
                const cls = TECH_TYPE_ACCENTS[data] || TECH_TYPE_ACCENTS.Other;
                const label = escTechHtml(data || "Other");
                return `<span class="badge ${cls}">${label}</span>`;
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
        setTechIconPickerValue($(tech.modalEditId), data.technology, data.type, data.icon);
        $(tech.modalEditId).modal("toggle");
    }
});
