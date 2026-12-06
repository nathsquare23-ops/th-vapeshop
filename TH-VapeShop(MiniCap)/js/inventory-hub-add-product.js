const goBackButton = document.getElementById("goBackButton");
const cancelButton = document.getElementById("cancelButton");
const nextButton = document.getElementById("nextButton");

const productForm = document.getElementById("productInformationForm");

const productImage = document.getElementById("productImage");
const browseButton = document.getElementById("browseButton");
const replaceImageButton = document.getElementById("replaceImageButton");
const dropZone = document.getElementById("dropZone");

const uploadContent = document.getElementById("uploadContent");
const imagePreview = document.getElementById("imagePreview");
const previewImage = document.getElementById("previewImage");
const fileName = document.getElementById("fileName");
const removeFileButton = document.getElementById("removeFileButton");
const uploadNote = document.getElementById("uploadNote");

let selectedFile = null;
let selectedImageDataUrl = "";

// GO BACK

function returnToInventoryHub() {
    window.Store.clearProductDraft();
    window.location.href = "../pages/inventory.html";
}

goBackButton.addEventListener("click", returnToInventoryHub);
cancelButton.addEventListener("click", returnToInventoryHub);


// OPEN FILE BROWSER

function openFileBrowser() {
    productImage.value = "";
    productImage.click();
}

browseButton.addEventListener("click", openFileBrowser);
replaceImageButton.addEventListener("click", openFileBrowser);


// HANDLE SELECTED FILE

productImage.addEventListener("change", (event) => {
    const file = event.target.files[0];

    if (file) {
        handleFile(file);
    }
    event.target.value = "";
});


// FILE VALIDATION AND PREVIEW

function handleFile(file) {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    const maximumSize = 2 * 1024 * 1024;

    if (!allowedTypes.includes(file.type)) {
        uploadNote.textContent = "Please choose a JPG, JPEG, PNG, WEBP, or GIF image.";
        uploadNote.style.color = "#c62828";
        return;
    }

    if (file.size > maximumSize) {
        uploadNote.textContent = "The selected image exceeds the 2MB limit.";
        uploadNote.style.color = "#c62828";
        return;
    }

    selectedFile = file;
    fileName.textContent = file.name;
    const reader = new FileReader();
    reader.onload = function () {
        selectedImageDataUrl = String(reader.result || "");
        previewImage.src = selectedImageDataUrl;
        previewImage.style.display = "block";
        uploadContent.style.display = "none";
        imagePreview.style.display = "flex";
        uploadNote.textContent = "File selected successfully.";
        uploadNote.style.color = "";
    };
    reader.onerror = function () {
        selectedFile = null;
        selectedImageDataUrl = "";
        uploadNote.textContent = "Could not read the selected image.";
        uploadNote.style.color = "#c62828";
    };
    reader.readAsDataURL(file);
}


// REMOVE SELECTED FILE

removeFileButton.addEventListener("click", () => {
    selectedFile = null;
    selectedImageDataUrl = "";
    productImage.value = "";
    previewImage.src = "../assets/logo-small.png";
    imagePreview.style.display = "none";
    uploadContent.style.display = "flex";
    uploadNote.textContent = "You can upload one product photo at a time.";
    uploadNote.style.color = "";
});


// DRAG AND DROP

dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
    dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropZone.classList.remove("drag-over");

    const file = event.dataTransfer.files[0];

    if (file) {
        handleFile(file);

        const transfer = new DataTransfer();
        transfer.items.add(file);
        productImage.files = transfer.files;
    }
});


// NEXT BUTTON

nextButton.addEventListener("click", () => {
    if (!productForm.reportValidity()) {
        return;
    }

    const draft = {
        name: document.getElementById("productName").value.trim(),
        variation: document.getElementById("productVariation").value || "No Variation",
        brand: document.getElementById("productBrand").value || "",
        category: document.getElementById("productCategory").value || "Other",
        imageName: selectedFile ? selectedFile.name : "",
        image: selectedImageDataUrl
    };

    const result = window.Store.saveProductDraft(draft);
    if (!result.ok) {
        window.alert(result.error);
        return;
    }
    window.location.href = "../pages/inventory-hub-add-product-pricing.html";
});

// Restore the first step if the user goes back from pricing.
const draft = window.Store.getProductDraft();
if (draft) {
    document.getElementById("productName").value = draft.name || "";
    document.getElementById("productVariation").value = draft.variation || "";
    document.getElementById("productBrand").value = draft.brand || "";
    document.getElementById("productCategory").value = draft.category || "";

    if (draft.image) {
        selectedImageDataUrl = draft.image;
        fileName.textContent = draft.imageName || "Selected product image";
        previewImage.src = draft.image;
        uploadContent.style.display = "none";
        imagePreview.style.display = "flex";
    }
}