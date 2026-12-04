document.addEventListener("DOMContentLoaded", function () {
    const tableBody = document.getElementById("productsTableBody");
    const sortSelect = document.getElementById("sortSelect");
    const emptyMessage = document.getElementById("emptyMessage");
    const previousButton = document.getElementById("previousButton");
    const nextButton = document.getElementById("nextButton");
    const currentPageLabel = document.getElementById("currentPage");
    const totalPagesLabel = document.getElementById("totalPages");
    const pageSize = 10;
    let currentPage = 1;
    let sellers = Store.getBestSellers();

    function currency(value) {
        return "₱" + (Number(value) || 0).toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function sortedSellers() {
        const sorted = sellers.slice();
        switch (sortSelect.value) {
            case "units-low":
                sorted.sort(function (a, b) { return a.quantity - b.quantity || a.sales - b.sales; });
                break;
            case "revenue-high":
                sorted.sort(function (a, b) { return b.sales - a.sales || b.quantity - a.quantity; });
                break;
            case "name":
                sorted.sort(function (a, b) {
                    return String(a.name || "").localeCompare(String(b.name || ""));
                });
                break;
            default:
                sorted.sort(function (a, b) { return b.quantity - a.quantity || b.sales - a.sales; });
        }
        return sorted;
    }

    function render() {
        const sorted = sortedSellers();
        const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
        currentPage = Math.min(currentPage, totalPages);
        const pageSellers = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);
        tableBody.replaceChildren();
        emptyMessage.hidden = sellers.length > 0;

        pageSellers.forEach(function (seller, index) {
            const row = document.createElement("tr");
            const rank = document.createElement("td");
            const name = document.createElement("td");
            const units = document.createElement("td");
            const revenue = document.createElement("td");
            const productName = String(seller.name || "—");

            rank.textContent = "#" + ((currentPage - 1) * pageSize + index + 1);
            name.className = "product-name";
            name.textContent = productName;
            units.textContent = (Number(seller.quantity) || 0).toLocaleString("en-PH");
            revenue.textContent = currency(seller.sales);
            row.append(rank, name, units, revenue);
            tableBody.appendChild(row);
        });

        currentPageLabel.textContent = String(currentPage);
        totalPagesLabel.textContent = String(totalPages);
        previousButton.disabled = currentPage === 1;
        nextButton.disabled = currentPage === totalPages;
    }

    sortSelect.addEventListener("change", function () {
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
        if (currentPage < Math.ceil(sellers.length / pageSize)) {
            currentPage++;
            render();
        }
    });

    render();
});
