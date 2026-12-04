document.addEventListener("DOMContentLoaded", function () {
    const currentUser = Store.currentUser();
    if (!currentUser || String(currentUser.role).toLowerCase() !== "admin") {
        window.location.replace("dashboard.html");
        return;
    }

    const staffId = new URLSearchParams(window.location.search).get("id");
    const destination = staffId
        ? "settings-edit-staff.html?id=" + encodeURIComponent(staffId)
        : "settings-user-management.html";
    window.location.replace(destination);
});
