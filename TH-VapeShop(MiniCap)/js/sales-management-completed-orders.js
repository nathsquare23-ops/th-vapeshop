const searchInput = document.getElementById("searchInput");
const orderRows = Array.from(document.querySelectorAll("#ordersTableBody tr"));

orderRows.forEach(function (row) {
    const viewOrderButton = row.querySelector(".view-order-button");

    viewOrderButton.addEventListener("click", function () {
        const orderId = encodeURIComponent(row.dataset.orderId);
        window.location.href = "sales-management-order-details.html?id=" + orderId;
    });
});

searchInput.addEventListener("input", function () {
    const searchValue = this.value.trim().toLowerCase();

    orderRows.forEach(function (row) {
        const customerName = row.cells[0].textContent.trim().toLowerCase();
        row.hidden = !customerName.includes(searchValue);
    });
});

document.getElementById("goBackButton").addEventListener("click", function () {
    window.history.back();
});
