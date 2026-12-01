<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Users | PMS</title>

    <?php include 'includes/css-assets.html'; ?>
</head>
<body>

    <?php include 'includes/topbar.php'; ?>
    <div class="sidebar-wrapper">
        <?php include 'includes/sidebar.php'; ?>
    </div>

    <main class="main-content">
        <div class="container-fluid">
            <div class="card border-0 shadow-sm" style="border-radius: 16px;">
                <div class="card-header bg-white border-0 pt-4 pb-0">
                    <div class="d-flex justify-content-between align-items-center">
                        <h5 class="fw-bold mb-0 text-dark">
                            <i class="fas fa-users me-2 text-primary"></i>Users
                        </h5>
                        <button type="button" class="btn btn-primary shadow-sm px-3" data-bs-toggle="modal" data-bs-target="#user-modal" style="border-radius: 8px;">
                            <i class="fas fa-plus me-1"></i> Add User
                        </button>
                    </div>
                </div>
                <div class="card-body p-4">
                    <div class="table-responsive">
                        <table id="user-table" class="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Name</th>
                                    <th>Username</th>
                                    <th>Status</th>
                                    <th>Date Created</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    </main>

    <?php 
        include 'modals/user-modals.html';
        include 'includes/js-assets.html'; 
    ?>

    <!-- custom scripts -->
    <script src="assets/js/utilities.js?v=<?= filemtime('assets/js/utilities.js') ?>"></script>
    <script src="assets/js/user.js"></script>
</body>
</html>