document.addEventListener("DOMContentLoaded", () => {
  const previousPage = "../pages/inventory-hub-add-product.html";

  const goBackTop = document.getElementById("goBackTop");
  const previousButton = document.getElementById("previousButton");
  const addProductButton = document.getElementById("addProductButton");
  const saveMessage = document.getElementById("productSaveMessage");

  const numericFields = [
    {
      input: document.getElementById("productPrice"),
      error: document.getElementById("productPriceError"),
      kind: "price",
      required: true,
      requiredMessage: "Please enter the product price."
    },
    {
      input: document.getElementById("stockQuantity"),
      error: document.getElementById("stockQuantityError"),
      kind: "integer",
      required: true,
      requiredMessage: "Please enter the stock quantity."
    },
    {
      input: document.getElementById("lowStockThreshold"),
      error: document.getElementById("lowStockThresholdError"),
      kind: "integer",
      required: false
    }
  ];
  const invalidInputs = new Set();
  let confirmationOpen = false;
  let saveInProgress = false;

  function goToPreviousPage() {
    window.location.href = previousPage;
  }

  goBackTop.addEventListener("click", goToPreviousPage);
  previousButton.addEventListener("click", goToPreviousPage);

  function getValidationError(field) {
    const sharedError = window.NumericFieldValidation.validate(field.input.value, field.kind);
    if (field.input.validity.badInput || sharedError === "invalid") {
      return "Enter a valid number.";
    }
    if (sharedError === "negative") {
      return "Value cannot be negative.";
    }
    if (sharedError === "integer") {
      return "Enter a whole number.";
    }
    if (sharedError === "precision") {
      return "Use no more than 2 decimal places.";
    }

    return "";
  }

  function handleFieldEdit(field, eventType) {
    const validationError = getValidationError(field);
    if (validationError) {
      field.input.value = "0";
      field.error.textContent = validationError;
      invalidInputs.add(field.input);
      return;
    }

    if (eventType === "input") {
      invalidInputs.delete(field.input);
      field.error.textContent = "";
      return;
    }

    if (invalidInputs.has(field.input)) {
      return;
    }

    field.error.textContent =
      field.required && !field.input.value.trim() ? field.requiredMessage : "";
  }

  numericFields.forEach((field) => {
    field.input.addEventListener("keydown", (event) => {
      if (["-", "+", "e", "E"].includes(event.key)) {
        event.preventDefault();
      }
    });
    field.input.addEventListener("paste", (event) => {
      event.preventDefault();
      const pasted = event.clipboardData ? event.clipboardData.getData("text") : "";
      field.input.value = pasted;
      field.input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    field.input.addEventListener("input", () => {
      if (getValidationError(field)) {
        handleFieldEdit(field, "input");
        return;
      }
      if (!field.input.validity.badInput) {
        field.input.value = window.NumericFieldValidation.sanitize(field.input.value, field.kind);
      }
      handleFieldEdit(field, "input");
    });
    field.input.addEventListener("blur", () => handleFieldEdit(field, "blur"));
  });

  document.addEventListener("click", (event) => {
    const stepButton = event.target.closest(".step-button");
    if (!stepButton) {
      return;
    }

    const targetContainer = document.getElementById(stepButton.dataset.target);
    const input = targetContainer && targetContainer.querySelector("input");
    if (!input) {
      return;
    }

    const currentValue = Number(input.value);
    const baseValue = Number.isFinite(currentValue) && currentValue >= 0 ? currentValue : 0;
    const nextValue = Math.max(0, baseValue + Number(stepButton.dataset.step));
    input.value = input.classList.contains("price-input")
      ? nextValue.toFixed(2)
      : String(Math.round(nextValue));
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  function failSave(message) {
    saveMessage.textContent = message;
    saveInProgress = false;
    addProductButton.disabled = false;
  }

  function saveProduct() {
    const prices = Array.from(document.querySelectorAll(".price-input"));
    const stocks = Array.from(document.querySelectorAll(".stock-input"));
    const thresholdInput = document.getElementById("lowStockThreshold");
    const pricingInformation = prices.map((input) => Number(input.value));
    const stockInformation = stocks.map((input) => Number(input.value));
    const lowStockThreshold =
      thresholdInput.value.trim() === "" ? 10 : Number(thresholdInput.value);

    const productPricingData = {
      prices: pricingInformation,
      stocks: stockInformation,
      lowStockThreshold: lowStockThreshold
    };

    const draft = window.Store.getProductDraft();
    if (!draft) {
      failSave("Product details are missing. Please complete the first step.");
      return;
    }

    window.Store.clearProductDraft();
    const result = window.Store.addProduct({
      name: draft.name,
      brand: draft.brand,
      category: draft.category || "Other",
      variation: draft.variation || "No Variation",
      price: productPricingData.prices[0],
      cost: 0,
      stock: productPricingData.stocks.reduce((total, stock) => total + stock, 0),
      lowStockThreshold: productPricingData.lowStockThreshold,
      image: draft.image || "../assets/logo-small.png"
    });

    if (!result.ok) {
      failSave(result.error || "Could not save the product.");
      return;
    }

    window.Store.clearProductDraft();
    window.location.href = "../pages/inventory.html?productAdded=1";
  }

  addProductButton.addEventListener("click", () => {
    if (confirmationOpen || saveInProgress) {
      return;
    }

    saveMessage.textContent = "";

    let validationMessage = "";
    numericFields.forEach((field) => {
      const error = invalidInputs.has(field.input)
        ? field.error.textContent || "Enter a valid value."
        : getValidationError(field);

      if (error) {
        field.input.value = "0";
        field.error.textContent = error;
        invalidInputs.add(field.input);
        validationMessage = validationMessage || error;
        return;
      }

      if (field.required && !field.input.value.trim()) {
        field.error.textContent = field.requiredMessage;
        validationMessage = validationMessage || field.requiredMessage;
        return;
      }

      if (!invalidInputs.has(field.input)) {
        field.error.textContent = "";
      }
    });

    if (validationMessage) {
      saveMessage.textContent = validationMessage;
      return;
    }

    confirmationOpen = true;
    window.THUI.confirm({
      message: "Are you sure you want to add this product?",
      tone: "blue",
      focusConfirm: true,
      returnFocus: addProductButton,
      onClose: () => {
        confirmationOpen = false;
      },
      onConfirm: () => {
        if (saveInProgress) {
          return;
        }
        saveInProgress = true;
        addProductButton.disabled = true;
        saveProduct();
      }
    });
  });
});
