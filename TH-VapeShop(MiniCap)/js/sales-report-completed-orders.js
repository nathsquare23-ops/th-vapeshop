document.addEventListener("DOMContentLoaded", function () {
    const tableBody = document.getElementById("ordersTableBody");
    const emptyMessage = document.getElementById("emptyMessage");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");
    const currentPageLabel = document.getElementById("currentPage");
    const totalPagesLabel = document.getElementById("totalPages");
    const sortButton = document.getElementById("sortButton");
    const dateButton = document.getElementById("dateRangeButton");
    const dateLabel = document.getElementById("dateRangeLabel");
    const completedOrdersCount = document.getElementById("completedOrdersCount");
    const completedItemsSold = document.getElementById("completedItemsSold");
    const completedSalesTotal = document.getElementById("completedSalesTotal");
    const pageSize = 10;
    let currentPage = 1;
    let sortMode = "newest";
    let dateFrom = "";
    let dateTo = "";

    function currency(value) {
        return "₱" + (Number(value) || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }
    function quantity(order) {
        return (Array.isArray(order.items) ? order.items : []).reduce(function (sum, item) {
            return sum + (Number(item && item.quantity) || 0);
        }, 0);
    }
    function orderTotal(order) {
        if (Number.isFinite(Number(order.total))) return Number(order.total);
        return (Array.isArray(order.items) ? order.items : []).reduce(function (sum, item) {
            return sum + (Number(item && item.quantity) || 0) * (Number(item && item.unitPrice) || 0);
        }, 0);
    }
    function dateTime(value) {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return "—";
        const orderDate = date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
        const orderTime = date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });
        return orderDate + " · " + orderTime;
    }
    function completionDate(order) {
        return new Date(order.completedAt || order.updatedAt || order.createdAt);
    }
    function displayDateRange() {
        if (!dateFrom && !dateTo) {
            dateLabel.textContent = "Date Range";
            return;
        }
        function label(value) {
            const date = new Date(value + "T00:00:00");
            return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
        }
        dateLabel.textContent = (dateFrom ? label(dateFrom) : "Any date") + " – " + (dateTo ? label(dateTo) : "Any date");
    }
    function matchingOrders() {
        return Store.getOrders().filter(function (order) {
            if (String(order.status).toLowerCase() !== "completed") return false;
            if (!dateFrom && !dateTo) return true;
            const date = completionDate(order).getTime();
            if (dateFrom) {
                const start = new Date(dateFrom + "T00:00:00").getTime();
                if (date < start) return false;
            }
            if (dateTo) {
                const end = new Date(dateTo + "T23:59:59.999").getTime();
                if (date > end) return false;
            }
            return true;
        }).sort(function (left, right) {
            if (sortMode === "price") {
                const difference = orderTotal(right) - orderTotal(left);
                if (difference !== 0) return difference;
            }
            return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
        });
    }
    function openDetails(orderId) {
        window.location.href = "../pages/sales-report-completed-orders-view-order.html?id=" +
            encodeURIComponent(orderId);
    }
    function render() {
        const orders = matchingOrders();
        const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));
        currentPage = Math.min(currentPage, totalPages);
        const pageOrders = orders.slice((currentPage - 1) * pageSize, currentPage * pageSize);
        const totalItemsSold = orders.reduce(function (sum, order) {
            return sum + quantity(order);
        }, 0);
        const totalSales = orders.reduce(function (sum, order) {
            return sum + orderTotal(order);
        }, 0);
        completedOrdersCount.textContent = orders.length.toLocaleString("en-PH");
        completedItemsSold.textContent = totalItemsSold.toLocaleString("en-PH");
        completedSalesTotal.textContent = currency(totalSales);
        const hasDateFilter = Boolean(dateFrom || dateTo);
        dateButton.classList.toggle("is-active", hasDateFilter);
        dateButton.setAttribute("aria-pressed", String(hasDateFilter));
        const hasSort = sortMode !== "newest";
        sortButton.classList.toggle("is-active", hasSort);
        sortButton.setAttribute("aria-pressed", String(hasSort));
        tableBody.replaceChildren();
        tableBody.closest("table").classList.toggle("is-empty", orders.length === 0);
        emptyMessage.hidden = orders.length > 0;
        emptyMessage.textContent = (dateFrom || dateTo)
            ? "No completed orders in this date range."
            : "No completed orders yet.";
        pageOrders.forEach(function (order) {
            const row = document.createElement("tr");
            row.tabIndex = 0;
            row.setAttribute("role", "link");
            row.setAttribute("aria-label", "View order " + Store.formatOrderId(order.id));
            row.style.cursor = "pointer";
            const customer = document.createElement("td");
            const amount = document.createElement("td");
            const qty = document.createElement("td");
            const payment = document.createElement("td");
            const date = document.createElement("td");
            const action = document.createElement("td");
            const viewLink = document.createElement("a");
            amount.className = "amount-cell";
            qty.className = "quantity-cell";
            payment.className = "payment-cell";
            date.className = "date-cell";
            action.className = "action-cell";
            customer.textContent = order.customer || "—";
            amount.textContent = currency(orderTotal(order));
            qty.textContent = quantity(order).toLocaleString("en-PH");
            const paymentBadge = document.createElement("span");
            paymentBadge.className = "payment-badge";
            paymentBadge.textContent = order.payment || "—";
            payment.appendChild(paymentBadge);
            date.textContent = dateTime(order.createdAt);
            viewLink.className = "view-order-button";
            viewLink.href = "../pages/sales-report-completed-orders-view-order.html?id=" + encodeURIComponent(order.id);
            viewLink.textContent = "View Order";
            action.appendChild(viewLink);
            row.append(customer, amount, qty, payment, date, action);
            row.addEventListener("click", function (event) {
                if (event.target.closest("a")) return;
                openDetails(order.id);
            });
            row.addEventListener("keydown", function (event) {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openDetails(order.id);
                }
            });
            tableBody.appendChild(row);
        });
        currentPageLabel.textContent = String(currentPage);
        totalPagesLabel.textContent = String(totalPages);
        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
        displayDateRange();
    }

    sortButton.addEventListener("click", function () {
        window.THUI.sortMenu(sortButton, [
            { value: "newest", label: "Newest to Oldest" },
            { value: "price", label: "Price: Highest to Lowest" }
        ], sortMode, function (value) {
            sortMode = value;
            currentPage = 1;
            render();
        });
    });

    dateButton.addEventListener("click", function () {
        document.querySelectorAll(".date-range-panel").forEach(function (panel) { panel.remove(); });
        const wrapper = dateButton.parentElement;
        if (window.getComputedStyle(wrapper).position === "static") wrapper.style.position = "relative";
        const panel = document.createElement("div");
        panel.className = "date-range-panel";
        panel.innerHTML =
            '<div class="date-range-field"><label for="dateFrom">From</label><input id="dateFrom" type="date"></div>' +
            '<div class="date-range-field"><label for="dateTo">To</label><input id="dateTo" type="date"></div>' +
            '<p class="date-range-error"></p>' +
            '<div class="date-range-actions"><button type="button" class="date-clear">Clear</button>' +
            '<button type="button" class="date-apply">Apply</button></div>';
        panel.querySelector("#dateFrom").value = dateFrom;
        panel.querySelector("#dateTo").value = dateTo;
        wrapper.appendChild(panel);
        function close() {
            panel.remove();
            document.removeEventListener("click", outside);
            document.removeEventListener("keydown", keydown);
        }
        function outside(event) {
            if (!panel.contains(event.target) && !dateButton.contains(event.target)) close();
        }
        function keydown(event) {
            if (event.key === "Escape") close();
        }
        document.addEventListener("click", outside);
        document.addEventListener("keydown", keydown);
        panel.querySelector(".date-apply").addEventListener("click", function () {
            const from = panel.querySelector("#dateFrom").value;
            const to = panel.querySelector("#dateTo").value;
            if (from && to && from > to) {
                panel.querySelector(".date-range-error").textContent = "From date can't be after the To date.";
                return;
            }
            dateFrom = from;
            dateTo = to;
            currentPage = 1;
            render();
            close();
        });
        panel.querySelector(".date-clear").addEventListener("click", function () {
            dateFrom = "";
            dateTo = "";
            currentPage = 1;
            render();
            close();
        });
    });
    previousButton.addEventListener("click", function () {
        if (currentPage > 1) {
            currentPage--;
            render();
        }
    });
    nextButton.addEventListener("click", function () {
        if (currentPage < Math.ceil(matchingOrders().length / pageSize)) {
            currentPage++;
            render();
        }
    });
    render();
});
