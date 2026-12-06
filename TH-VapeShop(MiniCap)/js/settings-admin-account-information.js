document.addEventListener("DOMContentLoaded", function () {
  const accountForm = document.getElementById("accountForm");
  const formMessage = document.getElementById("formMessage");
  const profileName = document.getElementById("profileName");
  const profileEmail = document.getElementById("profileEmail");
  const profileInitials = document.getElementById("profileInitials");

  function showMessage(message, isError) {
    formMessage.textContent = message;
    formMessage.classList.toggle("error", Boolean(isError));
  }

  function updateProfile(user) {
    const name = user.fullName || "—";
    profileName.textContent = name;
    profileEmail.textContent = user.email || "—";
    profileInitials.textContent = name.split(/\s+/).filter(Boolean).slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); }).join("");

    const topbarName = document.querySelector(".app-user-label strong");
    if (topbarName) topbarName.textContent = name;
  }

  let user = Store.currentUser();
  if (!user || String(user.role).toLowerCase() !== "admin") {
    window.location.replace("dashboard.html");
    return;
  }

  accountForm.elements.fullName.value = user.fullName || "";
  accountForm.elements.email.value = user.email || "";
  accountForm.elements.phone.value = String(user.phone || "").replace(/\D/g, "").slice(0, 11);
  accountForm.elements.address.value = user.address || "";
  updateProfile(user);

  const fullNameInput = accountForm.elements.fullName;
  const phoneInput = accountForm.elements.phone;
  const passwordInputs = [
    accountForm.elements.currentPassword,
    accountForm.elements.newPassword,
    accountForm.elements.confirmPassword
  ];

  fullNameInput.addEventListener("input", function () {
    fullNameInput.value = fullNameInput.value
      .replace(/[^\p{L} ]/gu, "")
      .replace(/ {2,}/g, " ");
  });

  phoneInput.addEventListener("input", function () {
    phoneInput.value = phoneInput.value.replace(/\D/g, "").slice(0, 11);
  });

  passwordInputs.forEach(function (input) {
    input.value = "";
    input.addEventListener("focus", function () {
      input.removeAttribute("readonly");
    }, { once: true });
  });

  function clearPasswordFields() {
    passwordInputs.forEach(function (input) {
      input.value = "";
    });
  }

  clearPasswordFields();
  window.addEventListener("pageshow", clearPasswordFields);
  window.setTimeout(clearPasswordFields, 300);

  accountForm.addEventListener("submit", function (event) {
    event.preventDefault();
    showMessage("", false);

    const fullName = accountForm.elements.fullName.value.trim();
    const email = accountForm.elements.email.value.trim();
    const currentPassword = accountForm.elements.currentPassword.value;
    const newPassword = accountForm.elements.newPassword.value;
    const confirmPassword = accountForm.elements.confirmPassword.value;
    const emailPattern = /^[A-Za-z0-9._%+-]+@gmail\.com$/i;
    const phone = accountForm.elements.phone.value.trim();

    if (!fullName) {
      showMessage("Full name is required.", true);
      accountForm.elements.fullName.focus();
      return;
    }
    if (!/^\p{L}+(?: \p{L}+)*$/u.test(fullName)) {
      showMessage("Full name can only contain letters.", true);
      accountForm.elements.fullName.focus();
      return;
    }
    if (!emailPattern.test(email)) {
      showMessage("Only Gmail addresses are allowed (example: name@gmail.com).", true);
      accountForm.elements.email.focus();
      return;
    }
    if (phone && !/^\d{11}$/.test(phone)) {
      showMessage("Phone number must be exactly 11 digits.", true);
      accountForm.elements.phone.focus();
      return;
    }
    if (currentPassword || newPassword || confirmPassword) {
      if (currentPassword !== user.password) {
        showMessage("The current password is incorrect.", true);
        accountForm.elements.currentPassword.focus();
        return;
      }
      if (newPassword.length < 8) {
        showMessage("New password must have at least 8 characters.", true);
        accountForm.elements.newPassword.focus();
        return;
      }
      if (newPassword !== confirmPassword) {
        showMessage("New password and confirmation do not match.", true);
        accountForm.elements.confirmPassword.focus();
        return;
      }
    }

    const changes = {
      fullName: fullName,
      email: email,
      phone: accountForm.elements.phone.value.trim(),
      address: accountForm.elements.address.value.trim()
    };
    if (newPassword) changes.password = newPassword;

    const result = Store.updateUser(user.id, changes);
    if (!result || !result.ok) {
      showMessage(result && result.error ? result.error : "Unable to save account changes.", true);
      return;
    }

    user = result.user;
    updateProfile(result.user);
    accountForm.elements.currentPassword.value = "";
    accountForm.elements.newPassword.value = "";
    accountForm.elements.confirmPassword.value = "";
    showMessage("Account information saved.", false);
  });
});
