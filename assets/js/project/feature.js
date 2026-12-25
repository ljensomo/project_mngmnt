const feature = {
    modalId: "#feature-modal",
    modalEditId: "#feature-edit-modal",
    formId: "#feature-form",
    formEditId: "#feature-edit-form",
    utilityUrl: "utilities/project-feature/",
};

populateSelect([
    {
        url: "utilities/feature-status/get-all.php",
        selectId: "#feature-status",
        text: "status",
        value: "id",
    },
]);

function onFeatureMutated() {
    if (typeof reloadModulesAndFeaturesWorkspace === "function") reloadModulesAndFeaturesWorkspace();
    if (typeof refreshTaskModuleAndFeatureOptions === "function") refreshTaskModuleAndFeatureOptions();
    if (typeof loadDashboardCounts === "function") loadDashboardCounts();
}

// Open Add Feature modal pre-selecting the clicked module and auto-expanding it afterward
$(document).on("click", ".btn-add-feature-for-module", function(e) {
    e.stopPropagation();
    const targetModuleId = String($(this).data("module-id") || "");
    if (targetModuleId) {
        if (typeof expandedModuleIds !== "undefined") {
            expandedModuleIds.add(targetModuleId);
        }
        $("#module-options").val(targetModuleId);
    }
    $(feature.modalId).modal("show");
});

createFrmSubmitHandler([
    {
        formId: feature.formId,
        utilityURL: feature.utilityUrl + "add.php",
        modalId: feature.modalId,
        callback: function() {
            const addedModuleId = String($("#module-options").val() || "");
            if (addedModuleId && typeof expandedModuleIds !== "undefined") {
                expandedModuleIds.add(addedModuleId);
            }
            onFeatureMutated();
        }
    },
    {
        formId: feature.formEditId,
        utilityURL: feature.utilityUrl + "update.php",
        modalId: feature.modalEditId,
        callback: onFeatureMutated
    }
]);

createDltRecordHandler({
    btnClass: ".btn-delete-feature",
    utilityURL: feature.utilityUrl + "delete.php",
    callback: onFeatureMutated
});

createEdtRecordHandler({
    btnClass: ".btn-edit-feature",
    utilityURL: feature.utilityUrl + "get.php",
    callback: function(data) {
        $("#feature-id").val(data.id);
        $("#feature").val(data.feature);
        $("#feature-description").val(data.description);
        $("#feature-status").val(data.status);
        $("#feature-edit-version").val(data.version_id);
        $(feature.modalEditId).modal("toggle");
    }
});
