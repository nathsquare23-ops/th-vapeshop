document.addEventListener("DOMContentLoaded", function () {
    const user = Store.currentUser();
    if (!user || String(user.role).toLowerCase() !== "admin") {
        window.location.replace("../pages/dashboard.html");
        return;
    }

    const lastBackupDate = document.getElementById("lastBackupDate");
    const productCount = document.getElementById("productCount");
    const orderCount = document.getElementById("orderCount");
    const userCount = document.getElementById("userCount");
    const createBackupButton = document.getElementById("createBackupButton");
    const downloadBackupButton = document.getElementById("downloadBackupButton");
    const restoreBackupButton = document.getElementById("restoreBackupButton");
    const restoreFileInput = document.getElementById("restoreFileInput");
    const restoreModal = document.getElementById("restoreModal");
    const restoreError = document.getElementById("restoreError");
    const confirmRestore = document.getElementById("confirmRestore");
    const demoModal = document.getElementById("demoModal");
    const clearModal = document.getElementById("clearModal");
    const toast = document.getElementById("toast");
    const pageError = document.getElementById("dataManagementError");
    let selectedRestoreFile = null;

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add("show");
        window.setTimeout(function () {
            toast.classList.remove("show");
        }, 3000);
    }

    function showError(message) {
        pageError.textContent = message;
        pageError.hidden = false;
    }

    function clearError() {
        pageError.textContent = "";
        pageError.hidden = true;
    }

    function formatDate(value) {
        if (!value) return "Never";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "Never";
        return date.toLocaleString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function refreshSummary() {
        lastBackupDate.textContent = formatDate(Store.getLastBackupAt());
        productCount.textContent = Store.getProducts().length.toLocaleString("en-PH");
        orderCount.textContent = Store.getOrders().length.toLocaleString("en-PH");
        userCount.textContent = Store.getUsers().length.toLocaleString("en-PH");
    }

    function downloadBackup() {
        clearError();
        try {
            const json = Store.exportBackup();
            const now = new Date();
            const date = [
                now.getFullYear(),
                String(now.getMonth() + 1).padStart(2, "0"),
                String(now.getDate()).padStart(2, "0")
            ].join("-");
            const blob = new Blob([json], { type: "application/json" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "thvapeshop-backup-" + date + ".json";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(function () {
                URL.revokeObjectURL(url);
            }, 1000);
            refreshSummary();
            showToast("Backup downloaded successfully.");
        } catch (error) {
            showError("Could not create the backup: " + error.message);
        }
    }

    function closeRestoreModal() {
        restoreModal.classList.remove("show");
        restoreError.textContent = "";
        restoreError.hidden = true;
        selectedRestoreFile = null;
        restoreFileInput.value = "";
    }

    function openModal(modal) {
        modal.classList.add("show");
        const confirmButton = modal.querySelector(".confirm-button");
        if (confirmButton) confirmButton.focus();
    }

    function closeModal(modal) {
        modal.classList.remove("show");
    }

    createBackupButton.addEventListener("click", downloadBackup);
    downloadBackupButton.addEventListener("click", downloadBackup);

    restoreBackupButton.addEventListener("click", function () {
        clearError();
        restoreFileInput.click();
    });

    restoreFileInput.addEventListener("change", function () {
        const file = restoreFileInput.files && restoreFileInput.files[0];
        if (!file) return;
        if (!/\.json$/i.test(file.name)) {
            showError("Choose a .json backup file.");
            restoreFileInput.value = "";
            return;
        }
        selectedRestoreFile = file;
        restoreError.textContent = "";
        restoreError.hidden = true;
        openModal(restoreModal);
    });

    document.getElementById("cancelRestore").addEventListener("click", closeRestoreModal);
    confirmRestore.addEventListener("click", function () {
        if (!selectedRestoreFile) {
            restoreError.textContent = "Choose a backup file first.";
            restoreError.hidden = false;
            return;
        }

        confirmRestore.disabled = true;
        const reader = new FileReader();
        reader.onload = function () {
            const result = Store.importBackup(String(reader.result || ""));
            confirmRestore.disabled = false;
            if (!result.ok) {
                restoreError.textContent = result.error || "The backup file is invalid.";
                restoreError.hidden = false;
                return;
            }
            closeRestoreModal();
            refreshSummary();
            showToast("Backup restored successfully.");
        };
        reader.onerror = function () {
            confirmRestore.disabled = false;
            restoreError.textContent = "Could not read the selected backup file.";
            restoreError.hidden = false;
        };
        reader.readAsText(selectedRestoreFile);
    });

    restoreModal.addEventListener("click", function (event) {
        if (event.target === restoreModal) closeRestoreModal();
    });

    document.getElementById("loadDemoDataButton").addEventListener("click", function () {
        clearError();
        openModal(demoModal);
    });
    document.getElementById("cancelDemo").addEventListener("click", function () {
        closeModal(demoModal);
    });
    demoModal.addEventListener("click", function (event) {
        if (event.target === demoModal) closeModal(demoModal);
    });
    document.getElementById("confirmDemo").addEventListener("click", function () {
        try {
            Store.seedDemoData();
            closeModal(demoModal);
            refreshSummary();
            showToast("Demo data loaded.");
        } catch (error) {
            showError("Could not load demo data: " + error.message);
        }
    });

    document.getElementById("clearAllDataButton").addEventListener("click", function () {
        clearError();
        openModal(clearModal);
    });
    document.getElementById("cancelClear").addEventListener("click", function () {
        closeModal(clearModal);
    });
    clearModal.addEventListener("click", function (event) {
        if (event.target === clearModal) closeModal(clearModal);
    });
    document.getElementById("confirmClear").addEventListener("click", function () {
        try {
            Store.clearAllData();
            window.location.replace("../index.html");
        } catch (error) {
            closeModal(clearModal);
            showError("Could not clear data: " + error.message);
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key !== "Escape") return;
        if (restoreModal.classList.contains("show")) closeRestoreModal();
        if (demoModal.classList.contains("show")) closeModal(demoModal);
        if (clearModal.classList.contains("show")) closeModal(clearModal);
    });

    refreshSummary();
});
