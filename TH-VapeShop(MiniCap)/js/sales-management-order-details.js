(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("id");
  const order = orderId ? Store.getOrders().find(function (entry) {
    return entry && String(entry.id) === String(orderId);
  }) || null : null;
  const details = document.getElementById("orderDetailsContent");
  const notFound = document.getElementById("orderNotFound");
  const formatMoney = function (value) {
    return "₱" + Number(value || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  const formatDate = function (value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
  };
  const formatTime = function (value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });
  };

  document.getElementById("goBackButton").addEventListener("click", function () {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "sales-management-completed-orders.html";
  });

  if (!order) {
    details.hidden = true;
    notFound.hidden = false;
    return;
  }

  document.getElementById("customerName").textContent = order.customer || "—";
  document.getElementById("orderDetailsHeading").textContent = "Order Details · " + order.id;
  document.getElementById("transactionDate").textContent = formatDate(order.createdAt);
  document.getElementById("transactionTime").textContent = formatTime(order.createdAt);
  document.getElementById("processedBy").textContent = order.processedBy || "—";
  document.getElementById("paymentMethod").textContent = order.payment || "—";

  const itemsContainer = document.getElementById("purchasedItems");
  let total = 0;
  (Array.isArray(order.items) ? order.items : []).forEach(function (item) {
    if (!item || typeof item !== "object") return;
    const quantity = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    total += quantity * unitPrice;
    const product = Store.getProduct(item.productId);

    const itemElement = document.createElement("article");
    itemElement.className = "product-item";
    const image = document.createElement("img");
    image.className = "product-image";
    image.src = product && product.image ? product.image : "../assets/logo-small.png";
    image.alt = "";
    image.addEventListener("error", function () {
      image.src = "../assets/logo-small.png";
    }, { once: true });

    const information = document.createElement("div");
    information.className = "product-information";
    const name = document.createElement("h2");
    name.textContent = item.name || (product && product.name) || "Product";
    const description = document.createElement("p");
    description.textContent = product ? (product.variation || product.category || product.description || "") : "";
    information.append(name, description);

    const price = document.createElement("div");
    price.className = "product-price";
    const amount = document.createElement("h2");
    amount.textContent = formatMoney(unitPrice);
    const quantityText = document.createElement("p");
    quantityText.textContent = "Qty. " + quantity;
    price.append(amount, quantityText);

    itemElement.append(image, information, price);
    itemsContainer.appendChild(itemElement);
  });
  document.getElementById("orderTotal").textContent = formatMoney(Number.isFinite(Number(order.total)) ? order.total : total);
}());
