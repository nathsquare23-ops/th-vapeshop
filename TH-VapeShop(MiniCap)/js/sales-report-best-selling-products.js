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
    const productsById = new Map(Store.getProducts().map(function (product) {
        return [String(product.id), product];
    }));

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
        const maxUnitsSold = sorted.reduce(function (maximum, seller) {
            return Math.max(maximum, Math.max(Number(seller.quantity) || 0, 0));
        }, 0);
        tableBody.replaceChildren();
        emptyMessage.hidden = sellers.length > 0;

        pageSellers.forEach(function (seller, index) {
            const row = document.createElement("tr");
            const rank = document.createElement("td");
            const name = document.createElement("td");
            const salesBar = document.createElement("td");
            const units = document.createElement("td");
            const revenue = document.createElement("td");
            const rankNumber = (currentPage - 1) * pageSize + index + 1;
            const product = productsById.get(String(seller.productId));
            const productName = String(seller.name || "—");

            rank.className = "rank-cell";
            const rankBadge = document.createElement("span");
            const rankTone = rankNumber === 1 ? "gold" : rankNumber === 2 ? "silver" : rankNumber === 3 ? "bronze" : "neutral";
            rankBadge.className = "rank-badge rank-badge-" + rankTone;
            rankBadge.textContent = "#" + rankNumber;
            rank.appendChild(rankBadge);

            name.className = "product-name";
            const productInfo = document.createElement("div");
            productInfo.className = "product-info";
            const productImage = document.createElement("img");
            productImage.className = "product-thumbnail";
            productImage.alt = "";
            productImage.src =
                product && typeof product.image === "string" && product.image.trim()
                    ? product.image
                    : "../assets/logo-small.png";
            productImage.onerror = function () {
                productImage.onerror = null;
                productImage.src = "../assets/logo-small.png";
            };

            const productCopy = document.createElement("div");
            productCopy.className = "product-copy";
            const productNameText = document.createElement("span");
            productNameText.className = "product-name-text";
            productNameText.textContent = productName;
            productCopy.appendChild(productNameText);
            if (product && product.category) {
                const category = document.createElement("span");
                category.className = "product-category";
                category.textContent = product.category;
                productCopy.appendChild(category);
            }
            productInfo.append(productImage, productCopy);
            name.appendChild(productInfo);

            const unitsSold = Number(seller.quantity) || 0;
            const barUnitsSold = Math.max(unitsSold, 0);
            const salesBarTrack = document.createElement("div");
            salesBarTrack.className = "sales-bar-track";
            salesBarTrack.setAttribute("role", "img");
            salesBarTrack.setAttribute(
                "aria-label",
                unitsSold.toLocaleString("en-PH") + " units sold relative to the top-selling product"
            );
            const salesBarFill = document.createElement("span");
            salesBarFill.className = "sales-bar-fill";
            salesBarFill.style.width =
                (maxUnitsSold > 0 ? (barUnitsSold / maxUnitsSold) * 100 : 0) + "%";
            salesBarTrack.appendChild(salesBarFill);
            salesBar.className = "sales-bar-cell";
            salesBar.appendChild(salesBarTrack);

            units.className = "units-cell";
            units.textContent = unitsSold.toLocaleString("en-PH");
            revenue.className = "revenue-cell";
            revenue.textContent = currency(seller.sales);
            row.append(rank, name, salesBar, units, revenue);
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
