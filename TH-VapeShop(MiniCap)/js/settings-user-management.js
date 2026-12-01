const searchInput = document.getElementById("searchInput");
const userTableBody = document.getElementById("userTableBody");
const addStaffButton = document.getElementById("addStaffButton");
const selectAll = document.getElementById("selectAll");

const STAFF_PROFILES_KEY = "thVapeshopStaffProfiles";
const EDITING_STAFF_KEY = "thVapeshopEditingStaff";
const ADDED_STAFF_KEY = "thVapeshopStaff";

function readStaffProfiles() {
    const savedProfiles = localStorage.getItem(STAFF_PROFILES_KEY);

    if (!savedProfiles) {
        return {};
    }

    try {
        const profiles = JSON.parse(savedProfiles);
        if (profiles && typeof profiles === "object" && !Array.isArray(profiles)) {
            return profiles;
        }
        console.error("Saved staff profiles must be an object.");
    } catch (error) {
        console.error("Could not read saved staff profiles.", error);
    }

    return {};
}

function getNameText(row) {
    return Array.from(row.querySelector(".name-cell").childNodes)
        .filter(function (node) {
            return node.nodeType === Node.TEXT_NODE;
        })
        .map(function (node) {
            return node.textContent.trim();
        })
        .filter(Boolean)
        .join(" ");
}

function applySavedStaffProfiles() {
    const profiles = readStaffProfiles();

    userTableBody.querySelectorAll("tr").forEach(function (row) {
        const profile = profiles[row.dataset.staffId];
        if (!profile) {
            return;
        }

        const nameCell = row.querySelector(".name-cell");
        const nameText = Array.from(nameCell.childNodes).find(function (node) {
            return node.nodeType === Node.TEXT_NODE && node.textContent.trim();
        });

        if (profile.fullName && nameText) {
            nameText.textContent = profile.fullName;
        }
        if (profile.profilePhoto) {
            const photo = nameCell.querySelector("img");
            if (photo) {
                photo.src = profile.profilePhoto;
            }
        }
        row.children[2].textContent = profile.email || "";
        row.children[3].textContent = profile.username || "";
    });
}

function readAddedStaff() {
    const savedStaff = localStorage.getItem(ADDED_STAFF_KEY);

    if (!savedStaff) {
        return [];
    }

    try {
        const staff = JSON.parse(savedStaff);
        if (Array.isArray(staff)) {
            return staff;
        }
        console.error("Saved staff accounts must be an array.");
    } catch (error) {
        console.error("Could not read saved staff accounts.", error);
    }

    return [];
}

function renderAddedStaff() {
    userTableBody.querySelectorAll("tr[data-added-staff-row]").forEach(function (row) {
        row.remove();
    });

    readAddedStaff().forEach(function (staff) {
        if (!staff || staff.id === undefined || !staff.fullName || !staff.email || !staff.username) {
            console.error("A saved staff account is missing required list details.", staff);
            return;
        }

        const row = document.createElement("tr");
        row.dataset.staffId = "added-" + staff.id;
        row.dataset.addedStaffRow = "true";

        const checkboxCell = document.createElement("td");
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "row-checkbox";
        checkboxCell.appendChild(checkbox);

        const nameCell = document.createElement("td");
        nameCell.className = "name-cell";
        const photo = document.createElement("img");
        photo.src = staff.profilePhoto || "../assets/avatar.jpg";
        photo.alt = "";
        nameCell.append(photo, document.createTextNode(staff.fullName));

        const emailCell = document.createElement("td");
        emailCell.textContent = staff.email;
        const usernameCell = document.createElement("td");
        usernameCell.textContent = staff.username;
        const dateCell = document.createElement("td");
        dateCell.textContent = new Date(Number(staff.id)).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

        const actionsCell = document.createElement("td");
        actionsCell.className = "actions-cell";
        [["edit-button", "Edit", "✎"], ["delete-button", "Delete", "♜"]].forEach(function (action) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = action[0];
            button.title = action[1];
            button.textContent = action[2];
            actionsCell.appendChild(button);
        });

        row.append(checkboxCell, nameCell, emailCell, usernameCell, dateCell, actionsCell);
        userTableBody.appendChild(row);
    });

    document.getElementById("usersCount").textContent =
        "Showing " + userTableBody.querySelectorAll("tr").length + " users";
}

userTableBody.querySelectorAll("tr").forEach(function (row, index) {
    row.dataset.staffId = row.dataset.staffId || "staff-" + (index + 1);
});

renderAddedStaff();
applySavedStaffProfiles();
window.addEventListener("pageshow", function () {
    renderAddedStaff();
    applySavedStaffProfiles();
});

/* SEARCH USERS */

searchInput.addEventListener("input", function () {
    const searchValue = this.value.toLowerCase();
    const rows = userTableBody.querySelectorAll("tr");

    rows.forEach(function (row) {
        const rowText = row.textContent.toLowerCase();

        if (rowText.includes(searchValue)) {
            row.style.display = "";
        } else {
            row.style.display = "none";
        }
    });
});

/* OPEN ADD STAFF SCREEN */
addStaffButton.addEventListener("click", function () {
    window.location.href = "../pages/settings-user-manager-add-user.html";
});

/* EDIT AND DELETE STAFF */

userTableBody.addEventListener("click", function (event) {
    const clickedButton = event.target.closest("button");

    if (!clickedButton) {
        return;
    }

    const row = clickedButton.closest("tr");

    if (clickedButton.classList.contains("edit-button")) {
        const staffId = row.dataset.staffId;
        const savedProfile = readStaffProfiles()[staffId] || {};
        const photo = row.querySelector(".name-cell img");
        const staffMember = Object.assign({
            id: staffId,
            fullName: getNameText(row),
            email: row.children[2].textContent.trim(),
            username: row.children[3].textContent.trim(),
            phone: "",
            address: "",
            profilePhoto: photo ? photo.getAttribute("src") : "../assets/avatar.jpg"
        }, savedProfile);

        sessionStorage.setItem(EDITING_STAFF_KEY, JSON.stringify(staffMember));
        window.location.href = "../pages/settings-edit-staff.html?id=" + encodeURIComponent(staffId);
        return;
    }

    if (clickedButton.classList.contains("delete-button")) {
        const staffMember = row.children[1].textContent.trim();

        const confirmDelete = confirm(
            "Are you sure you want to delete " + staffMember + "?"
        );

        if (confirmDelete) {
            if (row.dataset.addedStaffRow === "true") {
                const staffId = row.dataset.staffId.slice("added-".length);
                const remainingStaff = readAddedStaff().filter(function (staff) {
                    return String(staff.id) !== staffId;
                });
                localStorage.setItem(ADDED_STAFF_KEY, JSON.stringify(remainingStaff));
            }
            row.remove();
            document.getElementById("usersCount").textContent =
                "Showing " + userTableBody.querySelectorAll("tr").length + " users";
        }
    }
});

/* SELECT ALL CHECKBOXES */

selectAll.addEventListener("change", function () {
    const checkboxes = userTableBody.querySelectorAll(".row-checkbox");

    checkboxes.forEach(function (checkbox) {
        checkbox.checked = selectAll.checked;
    });
});

/* UPDATE SELECT ALL CHECKBOX */

userTableBody.addEventListener("change", function (event) {
    if (!event.target.classList.contains("row-checkbox")) {
        return;
    }

    const checkboxes = userTableBody.querySelectorAll(".row-checkbox");
    const checkedBoxes = userTableBody.querySelectorAll(".row-checkbox:checked");

    selectAll.checked = checkboxes.length === checkedBoxes.length;
});
