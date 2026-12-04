document.addEventListener("DOMContentLoaded", function () {
  "use strict";

  const productGrid = document.getElementById("productGrid");
  const categoriesElement = document.getElementById("categories");
  const orderItems = document.getElementById("orderItems");
  const emptyOrder = document.getElementById("emptyOrder");
  const customerModal = document.getElementById("customerModal");
  const customerSelect = document.getElementById("customerSelect");
  const searchInput = document.getElementById("productSearch");
  const discountInput = document.getElementById("discountInput");
  const toast = document.getElementById("toast");
  const productsPerPage = 12;

  let cart = [];
  let selectedCategory = "All Categories";
  let selectedPayment = "Cash";
  let currentPage = 1;
  let sortAscending = null;
  const customers = ["Walk In Customer"];

  function getProducts() {
    return Store.getProducts().filter(function (product) {
      return product && typeof product === "object";
    });
  }

  function getProduct(id) {
    return getProducts().find(function (product) {
      return String(product.id) === String(id);
    }) || null;
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
      }[character];
    });
  }

  function formatCurrency(amount) {
    return "₱" + (Number(amount) || 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(showToast.timeout);
    showToast.timeout = window.setTimeout(function () {
      toast.classList.remove("show");
    }, 2500);
  }

  function availableStock(product) {
    const stock = Math.max(0, Number(product.stock) || 0);
    const cartItem = cart.find(function (item) {
      return String(item.productId) === String(product.id);
    });
    return Math.max(0, stock - (cartItem ? cartItem.quantity : 0));
  }

  function renderCategories(products) {
    const categoryNames = Array.from(new Set(products.map(function (product) {
      return String(product.category || "").trim();
    }).filter(Boolean))).sort(function (left, right) {
      return left.localeCompare(right);
    });

    if (selectedCategory !== "All Categories" && categoryNames.indexOf(selectedCategory) === -1) {
      selectedCategory = "All Categories";
    }

    categoriesElement.replaceChildren();
    ["All Categories"].concat(categoryNames).forEach(function (categoryName) {
      const button = document.createElement("button");
      button.className = "category";
      button.type = "button";
      button.dataset.category = categoryName;
      button.textContent = categoryName;
      if (categoryName === selectedCategory) button.classList.add("active");
      categoriesElement.appendChild(button);
    });
  }

  function getFilteredProducts(products) {
    const searchTerm = searchInput.value.trim().toLowerCase();
    const filtered = products.filter(function (product) {
      const category = String(product.category || "");
      const matchesCategory = selectedCategory === "All Categories" || category === selectedCategory;
      const searchable = [
        product.name,
        product.category,
        product.brand,
        product.variation
      ].join(" ").toLowerCase();
      return matchesCategory && searchable.includes(searchTerm);
    });

    if (sortAscending !== null) {
      filtered.sort(function (left, right) {
        const comparison = String(left.name || "").localeCompare(String(right.name || ""));
        return sortAscending ? comparison : -comparison;
      });
    }
    return filtered;
  }

  function createPlaceholder() {
    const placeholder = document.createElement("span");
    placeholder.className = "product-placeholder";
    placeholder.textContent = "No image";
    return placeholder;
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const imageContainer = document.createElement("div");
    imageContainer.className = "product-image";
    if (typeof product.image === "string" && product.image.trim()) {
      const image = document.createElement("img");
      image.src = product.image;
      image.alt = "";
      image.onerror = function () {
        image.replaceWith(createPlaceholder());
      };
      imageContainer.appendChild(image);
    } else {
      imageContainer.appendChild(createPlaceholder());
    }

    const category = document.createElement("span");
    category.className = "product-category";
    category.textContent = product.category || "Uncategorized";

    const name = document.createElement("h3");
    name.className = "product-name";
    name.textContent = product.name || "Unnamed product";

    const stock = Math.max(0, Number(product.stock) || 0);
    const available = availableStock(product);
    const stockLabel = document.createElement("span");
    stockLabel.className = "product-stock";
    if (stock === 0) {
      stockLabel.classList.add("out-of-stock");
      stockLabel.textContent = "Out of stock";
    } else {
      stockLabel.textContent = "In Stock: " + available;
    }

    const bottom = document.createElement("div");
    bottom.className = "product-card-bottom";
    const price = document.createElement("span");
    price.className = "product-price";
    price.textContent = formatCurrency(product.price);

    const addButton = document.createElement("button");
    addButton.className = "add-product-button";
    addButton.type = "button";
    addButton.dataset.id = String(product.id);
    addButton.title = stock === 0 ? "Out of stock" : "Add product";
    addButton.setAttribute("aria-label", "Add " + (product.name || "product") + " to order");
    addButton.textContent = "+";
    addButton.disabled = stock === 0 || available === 0;
    bottom.append(price, addButton);
    card.append(imageContainer, category, name, stockLabel, bottom);
    return card;
  }

  function renderProducts() {
    const products = getProducts();
    renderCategories(products);
    const filteredProducts = getFilteredProducts(products);
    const totalPages = Math.max(1, Math.ceil(filteredProducts.length / productsPerPage));
    currentPage = Math.min(currentPage, totalPages);

    document.getElementById("productCount").textContent = filteredProducts.length + " Products";
    document.getElementById("pageIndicator").textContent = currentPage + " of " + totalPages;
    document.getElementById("previousPageButton").disabled = currentPage <= 1;
    document.getElementById("nextPageButton").disabled = currentPage >= totalPages;
    productGrid.replaceChildren();

    if (products.length === 0) {
      const emptyState = document.createElement("div");
      emptyState.className = "no-products";
      emptyState.append("No products yet. Add products in the Inventory Hub first. ");
      const inventoryLink = document.createElement("a");
      inventoryLink.href = "../pages/inventory.html";
      inventoryLink.textContent = "Go to Inventory Hub";
      emptyState.appendChild(inventoryLink);
      productGrid.appendChild(emptyState);
      return;
    }

    const visibleProducts = filteredProducts.slice(
      (currentPage - 1) * productsPerPage,
      currentPage * productsPerPage
    );
    if (visibleProducts.length === 0) {
      const emptyState = document.createElement("div");
      emptyState.className = "no-products";
      emptyState.textContent = "No products found.";
      productGrid.appendChild(emptyState);
      return;
    }
    visibleProducts.forEach(function (product) {
      productGrid.appendChild(createProductCard(product));
    });
  }

  function getSubtotal() {
    return cart.reduce(function (total, item) {
      return total + item.price * item.quantity;
    }, 0);
  }

  function getTotalQuantity() {
    return cart.reduce(function (total, item) {
      return total + item.quantity;
    }, 0);
  }

  function updateTotals() {
    const subtotal = getSubtotal();
    document.getElementById("subtotalAmount").textContent = formatCurrency(subtotal);
    document.getElementById("discountAmount").textContent = formatCurrency(0);
    document.getElementById("totalAmount").textContent = formatCurrency(subtotal);
  }

  function renderCart() {
    orderItems.replaceChildren();
    emptyOrder.style.display = cart.length === 0 ? "flex" : "none";

    cart.forEach(function (item) {
      const product = getProduct(item.productId);
      if (product) {
        item.name = product.name;
        item.price = Number(product.price) || 0;
      }
      const stock = product ? Math.max(0, Number(product.stock) || 0) : 0;
      const available = Math.max(0, stock - item.quantity);
      const row = document.createElement("tr");
      row.innerHTML =
        '<td><div class="cart-product-details"><span>' + escapeHTML(item.name) +
        '</span><small>In Stock: ' + available + '</small></div></td>' +
        '<td>' + formatCurrency(item.price) + '</td>' +
        '<td><div class="quantity-control">' +
        '<button type="button" data-action="increase" data-id="' + escapeHTML(item.productId) + '"' +
        (product && item.quantity < stock ? "" : " disabled") + '>+</button>' +
        '<span>' + item.quantity + '</span>' +
        '<button type="button" data-action="decrease" data-id="' + escapeHTML(item.productId) + '">−</button>' +
        '</div></td><td>' + formatCurrency(item.price * item.quantity) + '</td>' +
        '<td><button class="remove-item-button" type="button" data-action="remove" data-id="' +
        escapeHTML(item.productId) + '" title="Remove product">×</button></td>';
      orderItems.appendChild(row);
    });

    document.getElementById("itemCount").textContent = getTotalQuantity();
    updateTotals();
  }

  function renderCustomers() {
    customerSelect.replaceChildren();
    customers.forEach(function (customer) {
      const option = document.createElement("option");
      option.value = customer;
      option.textContent = customer;
      customerSelect.appendChild(option);
    });
  }

  function localDateValue() {
    const date = new Date();
    return date.getFullYear() + "-" +
      String(date.getMonth() + 1).padStart(2, "0") + "-" +
      String(date.getDate()).padStart(2, "0");
  }

  function closeCustomerModal() {
    customerModal.classList.remove("show");
    document.getElementById("customerForm").reset();
  }

  function saveOrder() {
    if (cart.length === 0) {
      showToast("Please add at least one product.");
      return;
    }

    const result = Store.createOrder({
      customer: customerSelect.value || "Walk In Customer",
      payment: selectedPayment,
      items: cart.map(function (item) {
        return { productId: item.productId, quantity: item.quantity };
      })
    });

    if (!result || !result.ok) {
      showToast(result && result.error ? result.error : "The order could not be saved.");
      return;
    }

    document.getElementById("transactionId").textContent = "#" + result.order.id;
    cart = [];
    renderCart();
    renderProducts();
    showToast("Order saved successfully.");
    window.setTimeout(function () {
      window.location.href = "../pages/sales-management.html";
    }, 900);
  }

  categoriesElement.addEventListener("click", function (event) {
    const button = event.target.closest(".category");
    if (!button) return;
    selectedCategory = button.dataset.category || "All Categories";
    currentPage = 1;
    renderProducts();
  });

  searchInput.addEventListener("input", function () {
    currentPage = 1;
    renderProducts();
  });
  document.getElementById("clearSearch").addEventListener("click", function () {
    searchInput.value = "";
    currentPage = 1;
    renderProducts();
    searchInput.focus();
  });
  document.getElementById("sortProductsButton").addEventListener("click", function () {
    sortAscending = sortAscending === null ? true : !sortAscending;
    currentPage = 1;
    renderProducts();
    showToast(sortAscending ? "Products sorted A to Z." : "Products sorted Z to A.");
  });
  document.getElementById("previousPageButton").addEventListener("click", function () {
    if (currentPage > 1) {
      currentPage -= 1;
      renderProducts();
    }
  });
  document.getElementById("nextPageButton").addEventListener("click", function () {
    const totalPages = Math.ceil(getFilteredProducts(getProducts()).length / productsPerPage);
    if (currentPage < totalPages) {
      currentPage += 1;
      renderProducts();
    }
  });

  productGrid.addEventListener("click", function (event) {
    const button = event.target.closest(".add-product-button");
    if (!button || button.disabled) return;
    const product = getProduct(button.dataset.id);
    if (!product) {
      showToast("This product is no longer available.");
      renderProducts();
      return;
    }
    const stock = Math.max(0, Number(product.stock) || 0);
    const cartItem = cart.find(function (item) {
      return String(item.productId) === String(product.id);
    });
    if (stock === 0 || (cartItem && cartItem.quantity >= stock)) {
      showToast(stock === 0 ? "This product is out of stock." : "Not enough stock available.");
      renderProducts();
      return;
    }
    if (cartItem) {
      cartItem.quantity += 1;
    } else {
      cart.push({
        productId: String(product.id),
        name: product.name,
        price: Number(product.price) || 0,
        quantity: 1
      });
    }
    renderCart();
    renderProducts();
    showToast("Product added to order.");
  });

  orderItems.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const productId = button.dataset.id;
    const action = button.dataset.action;
    const cartItem = cart.find(function (item) {
      return String(item.productId) === String(productId);
    });
    if (!cartItem) return;

    if (action === "increase") {
      const product = getProduct(productId);
      const stock = product ? Math.max(0, Number(product.stock) || 0) : 0;
      if (!product || cartItem.quantity >= stock) {
        showToast("Not enough stock available.");
        renderCart();
        return;
      }
      cartItem.quantity += 1;
    } else if (action === "decrease") {
      cartItem.quantity -= 1;
      if (cartItem.quantity <= 0) {
        cart = cart.filter(function (item) { return String(item.productId) !== String(productId); });
      }
    } else if (action === "remove") {
      cart = cart.filter(function (item) { return String(item.productId) !== String(productId); });
    }
    renderCart();
    renderProducts();
  });

  document.getElementById("editDiscountButton").disabled = true;
  discountInput.disabled = true;
  discountInput.hidden = true;

  document.querySelector(".payment-options").addEventListener("click", function (event) {
    const button = event.target.closest(".payment-option");
    if (!button) return;
    document.querySelectorAll(".payment-option").forEach(function (option) {
      option.classList.toggle("selected", option === button);
    });
    selectedPayment = button.dataset.payment || "Cash";
  });

  document.getElementById("addCustomerButton").addEventListener("click", function () {
    customerModal.classList.add("show");
    document.getElementById("newCustomerName").focus();
  });
  document.getElementById("closeCustomerModal").addEventListener("click", closeCustomerModal);
  document.getElementById("cancelCustomerModal").addEventListener("click", closeCustomerModal);
  document.getElementById("customerForm").addEventListener("submit", function (event) {
    event.preventDefault();
    const customerName = document.getElementById("newCustomerName").value.trim();
    if (!customerName) return;
    if (customers.some(function (customer) {
      return customer.toLowerCase() === customerName.toLowerCase();
    })) {
      showToast("Customer already exists.");
      return;
    }
    customers.push(customerName);
    renderCustomers();
    customerSelect.value = customerName;
    closeCustomerModal();
    showToast("Customer added successfully.");
  });
  customerModal.addEventListener("click", function (event) {
    if (event.target === customerModal) closeCustomerModal();
  });

  document.getElementById("saveOrderButton").addEventListener("click", saveOrder);
  document.getElementById("holdOrderButton").addEventListener("click", saveOrder);
  document.getElementById("paymentActionButton").addEventListener("click", function () {
    document.querySelector(".payment-methods").scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
  document.getElementById("resetOrderButton").addEventListener("click", function () {
    cart = [];
    selectedPayment = "Cash";
    document.getElementById("transactionId").textContent = "Pending";
    document.querySelectorAll(".payment-option").forEach(function (option) {
      option.classList.toggle("selected", option.dataset.payment === selectedPayment);
    });
    renderCart();
    renderProducts();
    showToast("Order reset.");
  });
  document.getElementById("cancelOrderButton").addEventListener("click", function () {
    if (cart.length > 0 && !window.confirm("Are you sure you want to cancel this order?")) return;
    window.location.href = "../pages/sales-management.html";
  });

  renderCustomers();
  document.getElementById("orderDate").value = localDateValue();
  renderCart();
  renderProducts();
});
