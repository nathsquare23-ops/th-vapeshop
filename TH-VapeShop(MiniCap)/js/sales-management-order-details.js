(function () {
    "use strict";

    const orders = [
        {
            id: "1",
            customer: "Roroy Maur",
            date: "September 11, 2001",
            time: "3:38AM",
            processedBy: "Roroy the Staff",
            payment: "Cash",
            items: [
                {
                    name: "Vape name example v1",
                    specs: "0.6 ohms",
                    price: 1000,
                    quantity: 1,
                    image: "../assets/vape-pod-iv-max.png"
                }
            ]
        },
        {
            id: "2",
            customer: "Paul Malicdem",
            date: "September 11, 2001",
            time: "1:38PM",
            processedBy: "Roroy the Staff",
            payment: "Cash",
            items: [
                {
                    name: "Vape name example v2",
                    specs: "0.6 ohms",
                    price: 700,
                    quantity: 5,
                    image: "../assets/vape-pod-iv-max.png"
                }
            ]
        },
        {
            id: "3",
            customer: "Flux Hakaishin",
            date: "September 12, 2001",
            time: "4:38PM",
            processedBy: "Roroy the Staff",
            payment: "E-Payment",
            items: [
                {
                    name: "Vape name example v1",
                    specs: "0.6 ohms",
                    price: 1550,
                    quantity: 1,
                    image: "../assets/vape-pod-iv-max.png"
                },
                {
                    name: "Vape name example v3",
                    specs: "0.6 ohms",
                    price: 330,
                    quantity: 2,
                    image: "../assets/vape-pod-iv-max.png"
                }
            ]
        },
        {
            id: "4",
            customer: "Nathaniel Obis",
            date: "September 12, 2001",
            time: "7:10PM",
            processedBy: "Roroy the Staff",
            payment: "E-Payment",
            items: [
                {
                    name: "Vape name example v4",
                    specs: "0.6 ohms",
                    price: 550,
                    quantity: 1,
                    image: "../assets/vape-pod-iv-max.png"
                }
            ]
        },
        {
            id: "5",
            customer: "Roy Malicdem",
            date: "September 13, 2001",
            time: "9:38PM",
            processedBy: "Roroy the Staff",
            payment: "E-Payment",
            items: [
                {
                    name: "Vape name example v5",
                    specs: "0.6 ohms",
                    price: 440,
                    quantity: 2,
                    image: "../assets/vape-pod-iv-max.png"
                }
            ]
        }
    ];

    const goBackButton = document.getElementById("goBackButton");
    const orderId = new URLSearchParams(window.location.search).get("id");
    const order = orders.find(function (item) {
        return item.id === orderId;
    });

    goBackButton.addEventListener("click", function () {
        window.history.back();
    });

    if (!order) {
        document.getElementById("orderDetailsContent").hidden = true;
        document.getElementById("orderNotFound").hidden = false;
        return;
    }

    document.getElementById("customerName").textContent = order.customer;
    document.getElementById("transactionDate").textContent = order.date;
    document.getElementById("transactionTime").textContent = order.time;
    document.getElementById("processedBy").textContent = order.processedBy;
    document.getElementById("paymentMethod").textContent = order.payment;

    const currencyFormat = new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    const totalFormat = new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    });
    const itemsContainer = document.getElementById("purchasedItems");

    order.items.forEach(function (item) {
        const itemElement = document.createElement("article");
        itemElement.className = "product-item";

        const image = document.createElement("img");
        image.className = "product-image";
        image.src = item.image;
        image.alt = item.name;

        const information = document.createElement("div");
        information.className = "product-information";

        const name = document.createElement("h2");
        name.textContent = item.name;
        const specs = document.createElement("p");
        specs.textContent = item.specs;
        information.append(name, specs);

        const price = document.createElement("div");
        price.className = "product-price";

        const amount = document.createElement("h2");
        amount.textContent = currencyFormat.format(item.price);
        const quantity = document.createElement("p");
        quantity.textContent = "Qty. " + item.quantity;
        price.append(amount, quantity);

        itemElement.append(image, information, price);
        itemsContainer.appendChild(itemElement);
    });

    const total = order.items.reduce(function (sum, item) {
        return sum + item.price * item.quantity;
    }, 0);
    document.getElementById("orderTotal").textContent = totalFormat.format(total);
}());
