const dbBackup = {
    tableId: "#db-backup-table",
    utilityUrl: "utilities/database-backup/",
}

let dbBackupTable = initDataTable({
    tableId: dbBackup.tableId,
    ajaxUrl: dbBackup.utilityUrl + "get-all.php",
    columns: [
        {data: "id", visible: false},
        {data: "file_name", className: "no-wrap-column"},
        {data: "file_size", className: "no-wrap-column"},
        {data: "date_created", className: "text-center no-wrap-column"},
        {data: function(data) {
            return createDataTableBtns({
                custom: [
                    {type: 'primary', icon: 'fa-download', id: 'btn-download', anchor: true, href: data.file_path}
                ],
                data: data.id, 
                name: "db-backup", 
            });
        }, className: "text-center no-wrap-column"}
    ],
});

$("#btn-generate-backup").on("click", function() {
    showConfirmDialog({
        title: "Generate Database Backup?",
        text: "A new SQL snapshot of the current database will be created.",
        icon: "question",
        confirmText: "Yes, generate backup",
        variant: "primary",
        preConfirm: function() {
            return $.ajax({
                url: "utilities/database-backup/generate.php",
                type: "GET",
                dataType: "json"
            }).catch(function(error) {
                Swal.showValidationMessage(`Request failed: ${error.statusText || "Network error"}`);
            });
        }
    }).then((result) => {
        if (result.isConfirmed) {
            const response = result.value;
            if (response && response.success) {
                reloadDataTable(dbBackupTable);
                showToast({
                    type: "success",
                    title: "Backup Generated",
                    message: response.message || "Database backup created successfully."
                });
            } else {
                showToast({
                    type: "error",
                    title: "Backup Failed",
                    message: (response && response.message) || "Failed to generate backup."
                });
            }
        }
    });
});