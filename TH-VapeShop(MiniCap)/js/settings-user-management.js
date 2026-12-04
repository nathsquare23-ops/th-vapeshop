document.addEventListener("DOMContentLoaded", function () {
    const tableBody = document.getElementById("userTableBody");
    const searchInput = document.getElementById("searchInput");
    const selectAll = document.getElementById("selectAll");
    const countLabel = document.getElementById("usersCount");
    const emptyMessage = document.getElementById("usersEmpty");
    const message = document.getElementById("usersMessage");
    const previousButton = document.getElementById("previousPage");
    const nextButton = document.getElementById("nextPage");
    const currentPageLabel = document.getElementById("currentPage");
    const addStaffButton = document.getElementById("addStaffButton");
    const pageSize = 10;
    let currentPage = 1;

    function showMessage(text) {
        message.textContent = text;
        message.hidden = !text;
    }

    function getStaffUsers() {
        return Store.getUsers().filter(function (user) {
            return String(user.role || "").toLowerCase() === "staff";
        });
    }

    function formatDate(value) {
        if (!value) return "—";
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "—";
        return date.toLocaleDateString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    function addCell(row, value, className) {
        const cell = document.createElement("td");
        if (className) cell.className = className;
        cell.textContent = value || "—";
        row.appendChild(cell);
        return cell;
    }

    function render() {
        const query = searchInput.value.trim().toLowerCase();
        const users = getStaffUsers();
        const filteredUsers = users.filter(function (user) {
            return [user.fullName, user.email, user.username]
                .some(function (value) {
                    return String(value || "").toLowerCase().includes(query);
                });
        });
        const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        const start = (currentPage - 1) * pageSize;
        const pageUsers = filteredUsers.slice(start, start + pageSize);

        tableBody.replaceChildren();
        pageUsers.forEach(function (user) {
            const row = document.createElement("tr");
            row.dataset.userId = user.id;

            const checkboxCell = document.createElement("td");
            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.className = "row-checkbox";
            checkbox.setAttribute("aria-label", "Select " + (user.fullName || "staff account"));
            checkboxCell.appendChild(checkbox);
            row.appendChild(checkboxCell);

            addCell(row, user.fullName, "name-cell");
            addCell(row, user.email);
            addCell(row, user.username);
            addCell(row, formatDate(user.createdAt));

            const actionsCell = document.createElement("td");
            actionsCell.className = "actions-cell";
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-button";
            editButton.title = "Edit";
            editButton.setAttribute("aria-label", "Edit " + (user.fullName || "staff account"));
            editButton.dataset.action = "edit";
            editButton.textContent = "✎";
            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-button";
            deleteButton.title = "Remove";
            deleteButton.setAttribute("aria-label", "Remove " + (user.fullName || "staff account"));
            deleteButton.dataset.action = "delete";
            deleteButton.textContent = "×";
            actionsCell.append(editButton, deleteButton);
            row.appendChild(actionsCell);
            tableBody.appendChild(row);
        });

        const noStaff = users.length === 0;
        emptyMessage.hidden = filteredUsers.length !== 0;
        emptyMessage.textContent = noStaff
            ? "No staff accounts yet. Click Add Staff to create one."
            : "No matching staff accounts.";
        countLabel.textContent = "Showing " + pageUsers.length + " of " + filteredUsers.length +
            " staff accounts" + (query ? " (total: " + users.length + ")" : "");
        currentPageLabel.textContent = String(currentPage);
        previousButton.disabled = currentPage <= 1;
        nextButton.disabled = currentPage >= pageCount;
        selectAll.checked = false;
        selectAll.disabled = pageUsers.length === 0;
    }

    tableBody.addEventListener("click", function (event) {
        const button = event.target.closest("button[data-action]");
        if (!button) return;
        const row = button.closest("tr");
        const user = getStaffUsers().find(function (entry) {
            return String(entry.id) === String(row.dataset.userId);
        });
        if (!user) {
            showMessage("This staff account could not be found. Refresh the page and try again.");
            return;
        }

        if (button.dataset.action === "edit") {
            window.location.href = "settings-edit-staff.html?id=" + encodeURIComponent(user.id);
            return;
        }

        if (!window.confirm("Remove " + (user.fullName || user.username) + "? This cannot be undone.")) {
            return;
        }
        const result = Store.deleteUser(user.id);
        if (!result || !result.ok) {
            showMessage(result && result.error ? result.error : "Unable to remove this staff account.");
            return;
        }
        showMessage("");
        render();
    });

    tableBody.addEventListener("change", function (event) {
        if (event.target.matches(".row-checkbox")) {
            const checkboxes = tableBody.querySelectorAll(".row-checkbox");
            selectAll.checked = checkboxes.length > 0 &&
                Array.from(checkboxes).every(function (checkbox) { return checkbox.checked; });
        }
    });

    selectAll.addEventListener("change", function () {
        tableBody.querySelectorAll(".row-checkbox").forEach(function (checkbox) {
            checkbox.checked = selectAll.checked;
        });
    });

    searchInput.addEventListener("input", function () {
        currentPage = 1;
        render();
    });
    previousButton.addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage -= 1;
            render();
        }
    });
    nextButton.addEventListener("click", function () {
        currentPage += 1;
        render();
    });
    addStaffButton.addEventListener("click", function () {
        window.location.href = "settings-user-manager-add-user.html";
    });
    render();
});
