document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("staffEditForm");
    const message = document.getElementById("formMessage");
    const nameHeading = document.getElementById("accountDisplayName");
    const emailHeading = document.getElementById("accountDisplayEmail");
    const initials = document.getElementById("staffInitials");
    const fields = {
        fullName: document.getElementById("fullName"),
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

    function setProfile(user) {
        const name = user.fullName || "—";
        nameHeading.textContent = name;
        emailHeading.textContent = user.email || "—";
        initials.textContent = name.split(/\s+/).filter(Boolean).slice(0, 2)
            .map(function (part) { return part.charAt(0).toUpperCase(); }).join("");
    }

    const currentUser = Store.currentUser();
    if (!currentUser || String(currentUser.role).toLowerCase() !== "admin") {
        window.location.replace("dashboard.html");
        return;
    }

    const staffId = new URLSearchParams(window.location.search).get("id");
    const staff = Store.getUsers().find(function (user) {
        return String(user.id) === String(staffId) &&
            String(user.role || "").toLowerCase() === "staff";
    });

    if (!staff) {
        nameHeading.textContent = "Staff member not found";
        emailHeading.textContent = "";
        form.hidden = true;
        showMessage("This staff account could not be found. Return to User Management.", false);
        return;
    }

    setProfile(staff);
    fields.fullName.value = staff.fullName || "";
    fields.email.value = staff.email || "";
    fields.phone.value = staff.phone || "";
    fields.address.value = staff.address || "";

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        showMessage("");

        const fullName = fields.fullName.value.trim();
        const email = fields.email.value.trim();
        const password = fields.password.value;
        const confirmPassword = fields.confirmPassword.value;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!fullName) {
            showMessage("Full name is required.");
            fields.fullName.focus();
            return;
        }
        if (!emailPattern.test(email)) {
            showMessage("Enter a valid email address.");
            fields.email.focus();
            return;
        }
        if (password || confirmPassword) {
            if (password.length < 8) {
                showMessage("A new password must have at least 8 characters.");
                fields.password.focus();
                return;
            }
            if (password !== confirmPassword) {
                showMessage("Passwords do not match.");
                fields.confirmPassword.focus();
                return;
            }
        }

        const changes = {
            fullName: fullName,
            email: email,
            phone: fields.phone.value.trim(),
            address: fields.address.value.trim()
        };
        if (password) changes.password = password;

        const result = Store.updateUser(staff.id, changes);
        if (!result || !result.ok) {
            showMessage(result && result.error ? result.error : "Unable to update this staff account.");
            return;
        }

        setProfile(result.user);
        showMessage("Staff account updated successfully.", true);
        window.setTimeout(function () {
            window.location.href = "settings-user-management.html";
        }, 900);
    });

    document.getElementById("goBackButton").addEventListener("click", function () {
        window.location.href = "settings-user-management.html";
    });
});
