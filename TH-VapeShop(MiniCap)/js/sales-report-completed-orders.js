document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("searchInput");
    const tableBody = document.getElementById("ordersTableBody");
    const emptyMessage = document.getElementById("emptyMessage");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");
    const currentPageLabel = document.getElementById("currentPage");
    const totalPagesLabel = document.getElementById("totalPages");
    const pageSize = 10;
    let ascending = false;
    let currentPage = 1;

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
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function matchingOrders() {
        const query = searchInput.value.trim().toLowerCase();
        return Store.getOrders().filter(function (order) {
            return String(order.status).toLowerCase() === "completed";
        }).filter(function (order) {
            const itemNames = (Array.isArray(order.items) ? order.items : []).map(function (item) {
                return item && item.name ? item.name : "";
            }).join(" ");
            const text = [order.id, order.customer, order.payment, itemNames].join(" ").toLowerCase();
            return !query || text.indexOf(query) !== -1;
        }).sort(function (left, right) {
            const difference = new Date(left.createdAt) - new Date(right.createdAt);
            return ascending ? difference : -difference;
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
        tableBody.replaceChildren();
        emptyMessage.hidden = orders.length > 0;
        emptyMessage.textContent = searchInput.value.trim()
            ? "No matching completed orders."
            : "No completed orders yet.";

        pageOrders.forEach(function (order) {
            const row = document.createElement("tr");
            row.tabIndex = 0;
            row.setAttribute("role", "link");
            row.setAttribute("aria-label", "View order " + order.id);
            row.style.cursor = "pointer";

            const customer = document.createElement("td");
            const amount = document.createElement("td");
            const qty = document.createElement("td");
            const payment = document.createElement("td");
            const date = document.createElement("td");
            const action = document.createElement("td");
            const viewLink = document.createElement("a");

            customer.textContent = order.customer || "—";
            amount.textContent = currency(orderTotal(order));
            qty.textContent = quantity(order).toLocaleString("en-PH");
            payment.textContent = order.payment || "—";
            date.textContent = dateTime(order.createdAt);
            viewLink.className = "view-order-button";
            viewLink.href = "../pages/sales-report-completed-orders-view-order.html?id=" +
                encodeURIComponent(order.id);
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
    }

    searchInput.addEventListener("input", function () {
        currentPage = 1;
        render();
    });
    document.getElementById("sortButton").addEventListener("click", function () {
        ascending = !ascending;
        render();
    });
    document.getElementById("viewAllButton").addEventListener("click", function () {
        searchInput.value = "";
        currentPage = 1;
        render();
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
