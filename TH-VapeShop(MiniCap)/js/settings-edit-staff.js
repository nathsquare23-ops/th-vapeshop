const STAFF_PROFILES_KEY = "thVapeshopStaffProfiles";
const EDITING_STAFF_KEY = "thVapeshopEditingStaff";

const staffEditForm = document.getElementById("staffEditForm");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const usernameInput = document.getElementById("username");
const phoneInput = document.getElementById("phone");
const addressInput = document.getElementById("address");
const oldPasswordInput = document.getElementById("oldPassword");
const newPasswordInput = document.getElementById("newPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");
const profileName = document.getElementById("accountDisplayName");
const profileEmail = document.getElementById("accountDisplayEmail");
const profilePhoto = document.getElementById("staffProfilePhoto");
const saveButton = document.getElementById("saveButton");
const toast = document.getElementById("toast");

const fieldById = {
    fullName: fullNameInput,
    email: emailInput,
    username: usernameInput,
    oldPassword: oldPasswordInput,
    newPassword: newPasswordInput,
    confirmPassword: confirmPasswordInput
};

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.setTimeout(function () {
        toast.classList.remove("show");
    }, 2500);
}

function setFieldError(fieldId, message) {
    document.getElementById(fieldId + "Error").textContent = message;
    fieldById[fieldId].setAttribute("aria-invalid", message ? "true" : "false");
}

function clearFieldError(fieldId) {
    setFieldError(fieldId, "");
}

Object.keys(fieldById).forEach(function (fieldId) {
    fieldById[fieldId].addEventListener("input", function () {
        clearFieldError(fieldId);
    });
});

const staffId = new URLSearchParams(window.location.search).get("id");
let staffMember = null;
const storedStaff = sessionStorage.getItem(EDITING_STAFF_KEY);

if (storedStaff) {
    try {
        staffMember = JSON.parse(storedStaff);
    } catch (error) {
        console.error("Could not read the selected staff member.", error);
    }
}

if (!staffId || !staffMember || staffMember.id !== staffId) {
    showToast("Staff member not found. Return to User Management and select a row.");
    saveButton.disabled = true;
} else {
    profileName.textContent = staffMember.fullName;
    profileEmail.textContent = staffMember.email;
    profilePhoto.src = staffMember.profilePhoto || "../assets/avatar.jpg";
    fullNameInput.value = staffMember.fullName || "";
    emailInput.value = staffMember.email || "";
    usernameInput.value = staffMember.username || "";
    phoneInput.value = staffMember.phone || "";
    addressInput.value = staffMember.address || "";
}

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

staffEditForm.addEventListener("submit", function (event) {
    event.preventDefault();

    Object.keys(fieldById).forEach(clearFieldError);

    const fullName = fullNameInput.value.trim();
    const email = emailInput.value.trim();
    const username = usernameInput.value.trim();
    const oldPassword = oldPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;
    let hasErrors = false;

    if (!fullName) {
        setFieldError("fullName", "Full Name is required.");
        hasErrors = true;
    }
    if (!email) {
        setFieldError("email", "Email is required.");
        hasErrors = true;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError("email", "Enter a valid email address.");
        hasErrors = true;
    }
    if (!username) {
        setFieldError("username", "Username is required.");
        hasErrors = true;
    }

    const changingPassword = Boolean(oldPassword || newPassword || confirmPassword);
    if (changingPassword) {
        if (!oldPassword.trim()) {
            setFieldError("oldPassword", "Enter the old password to request a change.");
            hasErrors = true;
        }
        if (!newPassword) {
            setFieldError("newPassword", "Enter a new password.");
            hasErrors = true;
        } else if (newPassword.length < 8) {
            setFieldError("newPassword", "Password must have at least 8 characters.");
            hasErrors = true;
        }
        if (!confirmPassword) {
            setFieldError("confirmPassword", "Confirm the new password.");
            hasErrors = true;
        } else if (newPassword && newPassword !== confirmPassword) {
            setFieldError("confirmPassword", "Passwords do not match.");
            hasErrors = true;
        }
    }

    if (hasErrors) {
        const firstInvalidField = staffEditForm.querySelector('[aria-invalid="true"]');
        if (firstInvalidField) {
            firstInvalidField.focus();
        }
        return;
    }

    const profiles = readStaffProfiles();
    profiles[staffId] = {
        id: staffId,
        fullName: fullName,
        email: email,
        username: username,
        phone: phoneInput.value.trim(),
        address: addressInput.value.trim(),
        profilePhoto: staffMember.profilePhoto || "../assets/avatar.jpg"
    };
    localStorage.setItem(STAFF_PROFILES_KEY, JSON.stringify(profiles));
    sessionStorage.removeItem(EDITING_STAFF_KEY);

    showToast(changingPassword
        ? "Staff details saved. Password changes require database verification."
        : "Staff details saved successfully.");

    window.setTimeout(function () {
        if (window.history.length > 1) {
            window.history.back();
        } else {
            window.location.href = "../pages/settings-user-management.html";
        }
    }, 1200);
});

document.getElementById("goBackButton").addEventListener("click", function () {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = "../pages/settings-user-management.html";
    }
});
