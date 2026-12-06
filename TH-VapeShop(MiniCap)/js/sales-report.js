document.addEventListener("DOMContentLoaded", function () {
    const MAX_PREVIEW_ORDERS = 5;
    const periodButtons = Array.from(document.querySelectorAll(".period-filter button"));
    const chartYAxis = document.getElementById("chartYAxis");
    const chartXAxis = document.getElementById("chartXAxis");
    const ordersList = document.getElementById("orders-list");
    const bestSellersList = document.getElementById("bestSellersList");
    const emptyState = document.getElementById("salesEmptyState");
    const completedOrdersEmpty = document.getElementById("completedOrdersEmpty");
    const bestSellersEmpty = document.getElementById("bestSellersEmpty");
    const periodLabels = {
        today: "Today",
        week: "Weekly",
        month: "Monthly",
        year: "Yearly"
    };
    let selectedPeriod = "today";
    let shownCompletedOrders = [];

    function currency(value) {
        return "₱" + (Number(value) || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function orderDate(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-PH", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function orderDateDisplay(value) {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        }) + " · " + date.toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit"
        });
    }

    function orderQuantity(order) {
        return (Array.isArray(order.items) ? order.items : []).reduce(function (sum, item) {
            return sum + (Number(item && item.quantity) || 0);
        }, 0);
    }

    function chartGroups(period, orders) {
        const now = new Date();
        let groups = [];
        if (period === "today") {
            groups = Array.from({ length: 24 }, function (_, hour) {
                return { key: String(hour), label: hour + ":00", value: 0 };
            });
            orders.forEach(function (order) {
                const hour = new Date(order.createdAt).getHours();
                if (groups[hour]) groups[hour].value += Number(order.total) || 0;
            });
            return groups;
        }

        if (period === "week" || period === "month") {
            const start = new Date(now);
            if (period === "week") start.setDate(start.getDate() - 6);
            else start.setMonth(start.getMonth() - 1);
            start.setHours(0, 0, 0, 0);
            const dates = [];
            for (let cursor = new Date(start); cursor <= now; cursor.setDate(cursor.getDate() + 1)) {
                dates.push(new Date(cursor));
            }
            groups = dates.map(function (date) {
                return {
                    key: date.getFullYear() + "-" + date.getMonth() + "-" + date.getDate(),
                    label: date.toLocaleDateString("en-PH", { month: "short", day: "numeric" }),
                    value: 0
                };
            });
            orders.forEach(function (order) {
                const date = new Date(order.createdAt);
                const key = date.getFullYear() + "-" + date.getMonth() + "-" + date.getDate();
                const group = groups.find(function (item) { return item.key === key; });
                if (group) group.value += Number(order.total) || 0;
            });
            return groups;
        }

        const startMonth = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        groups = Array.from({ length: 12 }, function (_, index) {
            const date = new Date(startMonth.getFullYear(), startMonth.getMonth() + index, 1);
            return {
                key: date.getFullYear() + "-" + date.getMonth(),
                label: date.toLocaleDateString("en-PH", { month: "short" }),
                value: 0
            };
        });
        orders.forEach(function (order) {
            const date = new Date(order.createdAt);
            const key = date.getFullYear() + "-" + date.getMonth();
            const group = groups.find(function (item) { return item.key === key; });
            if (group) group.value += Number(order.total) || 0;
        });
        return groups;
    }

    function drawChart(period, orders) {
        const groups = chartGroups(period, orders);
        const maxValue = Math.max.apply(null, groups.map(function (group) { return group.value; }));
        const chartMax = maxValue > 0 ? maxValue : 0;
        const chartScale = maxValue > 0 ? maxValue : 1;
        const chartSvg = document.querySelector(".sales-chart");
        Array.from(chartSvg.querySelectorAll("rect")).forEach(function (rect) {
            rect.remove();
        });
        const slot = 700 / groups.length;
        const barWidth = slot * 0.6;
        groups.forEach(function (group, index) {
            const height = (group.value / chartScale) * 250;
            const x = slot * index + (slot - barWidth) / 2;
            const y = 300 - height;
            const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            rect.setAttribute("x", x);
            rect.setAttribute("y", y);
            rect.setAttribute("width", barWidth);
            rect.setAttribute("height", height);
            rect.setAttribute("fill", "#05004e");
            const title = document.createElementNS("http://www.w3.org/2000/svg", "title");
            title.textContent = group.label + ": " + currency(group.value);
            rect.appendChild(title);
            chartSvg.appendChild(rect);
        });
        const miniChart = document.querySelector(".sales-mini-chart");
        if (miniChart) {
            miniChart.replaceChildren.apply(miniChart, Array.from(chartSvg.querySelectorAll("rect")).map(function (rect) {
                return rect.cloneNode(true);
            }));
        }

        chartYAxis.replaceChildren();
        for (let tick = 4; tick >= 0; tick--) {
            const label = document.createElement("span");
            label.textContent = currency(chartMax * tick / 4);
            chartYAxis.appendChild(label);
        }

        chartXAxis.replaceChildren();
        const labelStep = groups.length <= 12 ? 1 : Math.ceil(groups.length / 12);
        groups.forEach(function (group, index) {
            if (index % labelStep !== 0) return;
            const label = document.createElement("span");
            label.textContent = group.label;
            label.style.position = "absolute";
            label.style.left = ((index + 0.5) / groups.length * 100) + "%";
            label.style.transform = "translateX(-50%)";
            chartXAxis.appendChild(label);
        });
    }

    function renderSummary() {
        const totals = Store.getSalesTotals(selectedPeriod);
        const periodOrders = Array.isArray(totals.orders) ? totals.orders : [];
        document.getElementById("totalSalesAmount").textContent = currency(totals.totalSales);
        document.getElementById("salesPeriodLabel").textContent = periodLabels[selectedPeriod];
        document.getElementById("totalTransactions").textContent = totals.orderCount.toLocaleString("en-PH");
        document.getElementById("itemsSold").textContent = totals.productSold.toLocaleString("en-PH");
        document.getElementById("completedTransactions").textContent = periodOrders.filter(function (order) {
            return String(order.status).toLowerCase() === "completed";
        }).length.toLocaleString("en-PH");
        emptyState.hidden = Store.getOrders().length > 0;
        drawChart(selectedPeriod, periodOrders);
    }

    function renderCompletedOrders() {
        shownCompletedOrders = Store.getOrders().filter(function (order) {
            return String(order.status).toLowerCase() === "completed";
        }).sort(function (left, right) {
            return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime();
        });

        ordersList.replaceChildren();
        completedOrdersEmpty.hidden = shownCompletedOrders.length > 0;
        shownCompletedOrders.slice(0, MAX_PREVIEW_ORDERS).forEach(function (order) {
            const row = document.createElement("tr");
            const customer = document.createElement("td");
            const amount = document.createElement("td");
            const quantity = document.createElement("td");
            const date = document.createElement("td");
            customer.textContent = order.customer || "—";
            amount.textContent = currency(order.total);
            quantity.textContent = orderQuantity(order).toLocaleString("en-PH");
            date.textContent = orderDateDisplay(order.createdAt);
            row.append(customer, amount, quantity, date);
            ordersList.appendChild(row);
        });
    }

    function renderBestSellers() {
        const sellers = Store.getBestSellers(3);
        bestSellersList.replaceChildren();
        bestSellersEmpty.hidden = sellers.length > 0;
        sellers.forEach(function (seller, index) {
            const row = document.createElement("tr");
            const imageCell = document.createElement("td");
            imageCell.className = "product-rank-cell";
            const product = Store.getProduct(seller.productId);
            const image = product && typeof product.image === "string" ? product.image.trim() : "";
            if (image) {
                const thumbnail = document.createElement("img");
                thumbnail.className = "product-image";
                thumbnail.src = image;
                thumbnail.alt = "";
                imageCell.appendChild(thumbnail);
            } else {
                const placeholder = document.createElement("div");
                placeholder.className = "product-image";
                placeholder.textContent = String(seller.name || "—").slice(0, 2).toUpperCase();
                imageCell.appendChild(placeholder);
            }
            const rank = document.createElement("span");
            rank.className = "rank-badge rank-" + (index + 1);
            rank.textContent = "#" + (index + 1);
            imageCell.appendChild(rank);

            const name = document.createElement("td");
            const units = document.createElement("td");
            const revenue = document.createElement("td");
            name.textContent = seller.name || "—";
            units.textContent = (Number(seller.quantity) || 0).toLocaleString("en-PH");
            revenue.textContent = currency(seller.sales);
            row.append(imageCell, name, units, revenue);
            bestSellersList.appendChild(row);
        });
    }

    function csvCell(value) {
        return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
    }

    function exportCompletedOrders() {
        const rows = [
            ["order id", "date", "customer", "payment", "items", "total"].map(csvCell).join(",")
        ];
        shownCompletedOrders.forEach(function (order) {
            const items = (Array.isArray(order.items) ? order.items : []).map(function (item) {
                const product = Store.getProduct(item && item.productId);
                const name = item && item.name ? item.name : (product && product.name) || "Product";
                return name + " x " + (Number(item && item.quantity) || 0);
            }).join("; ");
            rows.push([
                Store.formatOrderId(order.id),
                orderDate(order.createdAt),
                order.customer || "—",
                order.payment || "—",
                items,
                currency(order.total)
            ].map(csvCell).join(","));
        });
        const blob = new Blob([rows.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const now = new Date();
        const date = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
        link.href = url;
        link.download = "thvapeshop-sales-report-" + date + ".csv";
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }

    periodButtons.forEach(function (button) {
        button.addEventListener("click", function () {
            selectedPeriod = button.dataset.period;
            periodButtons.forEach(function (item) {
                item.classList.toggle("selected", item === button);
            });
            renderSummary();
        });
    });

    document.getElementById("sort-orders").addEventListener("click", function () {
        renderCompletedOrders();
    });
    const exportButton = document.getElementById("export-orders");
    const exportMenuWrap = document.querySelector(".export-menu-wrap");
    const exportMenu = document.getElementById("export-menu");
    const downloadCsvButton = document.getElementById("download-csv");
    let csvConfirmationOpen = false;

    function closeExportMenu() {
        exportMenu.hidden = true;
        exportButton.setAttribute("aria-expanded", "false");
    }

    exportButton.addEventListener("click", function () {
        const isOpen = exportButton.getAttribute("aria-expanded") !== "true";
        exportMenu.hidden = !isOpen;
        exportButton.setAttribute("aria-expanded", String(isOpen));
    });
    document.addEventListener("click", function (event) {
        if (!csvConfirmationOpen && !exportMenuWrap.contains(event.target)) {
            closeExportMenu();
        }
    });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !exportMenu.hidden && !csvConfirmationOpen) {
            closeExportMenu();
            exportButton.focus();
        }
    });
    document.getElementById("print-orders").addEventListener("click", function () {
        closeExportMenu();
        window.print();
    });
    downloadCsvButton.addEventListener("click", function () {
        if (csvConfirmationOpen) return;
        csvConfirmationOpen = true;
        let exportStarted = false;
        window.THUI.confirm({
            message: "Confirm export?",
            tone: "blue",
            focusConfirm: true,
            returnFocus: downloadCsvButton,
            onClose: function () {
                window.setTimeout(function () {
                    csvConfirmationOpen = false;
                }, 0);
            },
            onConfirm: function () {
                if (exportStarted) return;
                exportStarted = true;
                exportCompletedOrders();
            }
        });
    });
    document.getElementById("view-all-orders").addEventListener("click", function () {
        window.location.href = "../pages/sales-report-completed-orders.html";
    });
    document.getElementById("view-all-products").addEventListener("click", function () {
        window.location.href = "../pages/sales-report-best-selling-products.html";
    });

    renderSummary();
    renderCompletedOrders();
    renderBestSellers();
});
