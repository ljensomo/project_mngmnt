$("#login-form").on("submit", function(event) {
    event.preventDefault(); // Prevent default form submission

    $.ajax({
        url: "utilities/login.php",
        type: "POST",
        data: new FormData(this),
        contentType: false,
        processData: false,
        dataType: "json",
    }).done(function(response) {
        if (response.success) {
            window.location.href = "dashboard.php";
        } else {
            Swal.fire({
                toast: true,
                position: "top-end",
                icon: "error",
                title: "Sign In Failed",
                text: response.message || "Invalid username or password.",
                showConfirmButton: false,
                showCloseButton: true,
                timer: 4000,
                timerProgressBar: true,
                customClass: { popup: "pms-toast-popup" }
            });
        }
    }).fail(function() {
        Swal.fire({
            toast: true,
            position: "top-end",
            icon: "error",
            title: "Connection Error",
            text: "Unable to sign in right now. Please try again.",
            showConfirmButton: false,
            showCloseButton: true,
            timer: 4000,
            timerProgressBar: true,
            customClass: { popup: "pms-toast-popup" }
        });
    });
});
