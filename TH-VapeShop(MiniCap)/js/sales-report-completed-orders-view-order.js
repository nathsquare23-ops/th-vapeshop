document.addEventListener("DOMContentLoaded", function () {
    const orderId = new URLSearchParams(window.location.search).get("id");
    const order = orderId ? Store.getOrder(orderId) : null;
    const details = document.getElementById("orderDetails");
    const notFound = document.getElementById("orderNotFound");

    document.getElementById("goBackButton").addEventListener("click", function () {
        window.location.href = "../pages/sales-report-completed-orders.html";
    });
    document.getElementById("printReceiptButton").addEventListener("click", function () {
        window.print();
    });

    if (!order) {
        notFound.hidden = false;
        return;
    }

    details.hidden = false;
    document.getElementById("orderHeadingMeta").hidden = false;
    document.getElementById("orderSummaryTiles").hidden = false;
    document.getElementById("orderId").textContent = Store.formatOrderId(order.id);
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
    document.getElementById("itemsCount").textContent =
        items.length.toLocaleString("en-PH") + (items.length === 1 ? " item" : " items");
    let calculatedTotal = 0;
    let totalQuantity = 0;
    items.forEach(function (item) {
        const product = Store.getProduct(item && item.productId);
        const quantity = Number(item && item.quantity) || 0;
        const unitPrice = Number.isFinite(Number(item && item.unitPrice))
            ? Number(item.unitPrice)
            : Number(product && product.price) || 0;
        const itemName = item && item.name ? item.name : (product && product.name) || "Product";
        calculatedTotal += quantity * unitPrice;
        totalQuantity += quantity;

        const row = document.createElement("div");
        row.className = "product-item";
        let image;
        if (product && typeof product.image === "string" && product.image.trim()) {
            image = document.createElement("img");
            image.className = "product-image";
            image.src = product.image;
            image.alt = itemName;
            image.addEventListener("error", function () {
                const placeholder = document.createElement("div");
                placeholder.className = "product-image-placeholder";
                placeholder.setAttribute("aria-hidden", "true");
                placeholder.textContent = "TH";
                if (image.parentNode) image.parentNode.replaceChild(placeholder, image);
            }, { once: true });
        } else {
            image = document.createElement("div");
            image.className = "product-image-placeholder";
            image.setAttribute("aria-hidden", "true");
            image.textContent = "TH";
        }

        const information = document.createElement("div");
        information.className = "product-information";
        const name = document.createElement("h3");
        name.textContent = itemName;
        const quantityText = document.createElement("p");
        quantityText.textContent = "Qty: " + quantity.toLocaleString("en-PH") + " × " + currency(unitPrice);
        information.append(name, quantityText);

        const price = document.createElement("div");
        price.className = "product-price";
        const subtotal = document.createElement("h3");
        subtotal.textContent = currency(quantity * unitPrice);
        price.append(subtotal);
        row.append(image, information, price);
        itemsList.appendChild(row);
    });

    const total = Number.isFinite(Number(order.total)) ? Number(order.total) : calculatedTotal;
    document.getElementById("summaryItemCount").textContent = items.length.toLocaleString("en-PH");
    document.getElementById("summaryQuantity").textContent = totalQuantity.toLocaleString("en-PH");
    document.getElementById("summaryPayment").textContent = order.payment || "—";
    document.getElementById("summaryAmount").textContent = currency(total);
    document.getElementById("itemsTotalCount").textContent = items.length.toLocaleString("en-PH");
    document.getElementById("itemsTotalQuantity").textContent = totalQuantity.toLocaleString("en-PH");
    document.getElementById("itemsTotalAmount").textContent = currency(total);
    document.getElementById("orderSubtotal").textContent = currency(calculatedTotal);
    document.getElementById("orderTotal").textContent = currency(total);

    function parseTimestamp(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? null : date;
    }

    function formatTimestamp(date) {
        return date.toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric"
        }) + " · " + date.toLocaleTimeString("en-PH", {
            hour: "numeric",
            minute: "2-digit"
        });
    }

    const placedAt = parseTimestamp(order.createdAt);
    const completedAt = parseTimestamp(order.completedAt) || parseTimestamp(order.updatedAt);
    let timelineEntries = [];
    if (placedAt && completedAt && placedAt.getTime() !== completedAt.getTime()) {
        timelineEntries = [
            { label: "Order placed", date: placedAt },
            { label: "Order completed", date: completedAt }
        ];
    } else if (completedAt || placedAt) {
        timelineEntries = [{ label: "Completed", date: completedAt || placedAt }];
    }

    const timeline = document.getElementById("orderTimeline");
    timelineEntries.forEach(function (entry) {
        const step = document.createElement("div");
        step.className = "timeline-step";
        step.setAttribute("role", "listitem");
        const marker = document.createElement("span");
        marker.className = "timeline-marker";
        marker.setAttribute("aria-hidden", "true");
        const information = document.createElement("div");
        information.className = "timeline-information";
        const label = document.createElement("strong");
        label.textContent = entry.label;
        const dateTime = document.createElement("span");
        dateTime.textContent = formatTimestamp(entry.date);
        information.append(label, dateTime);
        step.append(marker, information);
        timeline.appendChild(step);
    });
});
