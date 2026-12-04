document.addEventListener("DOMContentLoaded", function () {
    const orderId = new URLSearchParams(window.location.search).get("id");
    const order = orderId ? Store.getOrder(orderId) : null;
    const details = document.getElementById("orderDetails");
    const notFound = document.getElementById("orderNotFound");

    document.getElementById("goBackButton").addEventListener("click", function () {
        window.location.href = "../pages/sales-report-completed-orders.html";
    });

    if (!order) {
        notFound.hidden = false;
        return;
    }

    details.hidden = false;
    document.getElementById("orderCustomer").textContent = order.customer || "—";
    document.getElementById("orderPayment").textContent = order.payment || "—";

    const createdAt = new Date(order.createdAt);
    document.getElementById("orderDate").textContent = Number.isNaN(createdAt.getTime())
        ? "—"
        : createdAt.toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });
    document.getElementById("orderTime").textContent = Number.isNaN(createdAt.getTime())
        ? "—"
        : createdAt.toLocaleTimeString("en-PH", { hour: "numeric", minute: "2-digit" });

    function currency(value) {
        return "₱" + (Number(value) || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    const items = Array.isArray(order.items) ? order.items : [];
    const itemsList = document.getElementById("orderItems");
    let calculatedTotal = 0;
    items.forEach(function (item) {
        const product = Store.getProduct(item && item.productId);
        const quantity = Number(item && item.quantity) || 0;
        const unitPrice = Number.isFinite(Number(item && item.unitPrice))
            ? Number(item.unitPrice)
            : Number(product && product.price) || 0;
        const itemName = item && item.name ? item.name : (product && product.name) || "Product";
        calculatedTotal += quantity * unitPrice;

        const row = document.createElement("div");
        row.className = "product-item";
        const image = document.createElement("div");
        image.className = "product-image-placeholder";
        image.setAttribute("aria-hidden", "true");
        image.textContent = "TH";

        const information = document.createElement("div");
        information.className = "product-information";
        const name = document.createElement("h3");
        name.textContent = itemName;
        const quantityText = document.createElement("p");
        quantityText.textContent = "Qty. " + quantity.toLocaleString("en-PH");
        information.append(name, quantityText);

        const price = document.createElement("div");
        price.className = "product-price";
        const subtotal = document.createElement("h3");
        subtotal.textContent = currency(quantity * unitPrice);
        const unitPriceText = document.createElement("p");
        unitPriceText.textContent = currency(unitPrice) + " each";
        price.append(subtotal, unitPriceText);
        row.append(image, information, price);
        itemsList.appendChild(row);
    });

    const total = Number.isFinite(Number(order.total)) ? Number(order.total) : calculatedTotal;
    document.getElementById("orderTotal").textContent = currency(total);
});
