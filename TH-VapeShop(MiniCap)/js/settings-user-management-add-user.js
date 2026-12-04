document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("addUserForm");
    const message = document.getElementById("formMessage");
    const fields = {
        fullName: document.getElementById("fullName"),
        username: document.getElementById("username"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        address: document.getElementById("address"),
        password: document.getElementById("newPassword"),
        confirmPassword: document.getElementById("confirmPassword")
    };

    function showMessage(text, isSuccess) {
        message.textContent = text;
        message.classList.toggle("success", Boolean(isSuccess));
        message.hidden = !text;
    }

    const currentUser = Store.currentUser();
    if (!currentUser || String(currentUser.role).toLowerCase() !== "admin") {
        window.location.replace("dashboard.html");
        return;
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        showMessage("");

        const fullName = fields.fullName.value.trim();
        const username = fields.username.value.trim();
        const email = fields.email.value.trim();
        const password = fields.password.value;
        const confirmPassword = fields.confirmPassword.value;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!fullName || !username || !email || !password || !confirmPassword) {
            showMessage("Full name, username, email and password are required.");
            return;
        }
        if (!emailPattern.test(email)) {
            showMessage("Enter a valid email address.");
            fields.email.focus();
            return;
        }
        if (password.length < 8) {
            showMessage("Password must have at least 8 characters.");
            fields.password.focus();
            return;
        }
        if (password !== confirmPassword) {
            showMessage("Passwords do not match.");
            fields.confirmPassword.focus();
            return;
        }

        const result = Store.addUser({
            fullName: fullName,
            username: username,
            email: email,
            phone: fields.phone.value.trim(),
            address: fields.address.value.trim(),
            password: password,
            role: "Staff"
        });
        if (!result || !result.ok) {
            showMessage(result && result.error ? result.error : "Unable to add this staff account.");
            return;
        }

        form.reset();
        showMessage("Staff account added successfully.", true);
        window.setTimeout(function () {
            window.location.href = "settings-user-management.html";
        }, 700);
    });
});
