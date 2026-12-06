// Temporary localStorage database for this demo; each Store function is a placeholder for a future backend API call.
(function () {
  "use strict";

  const DEFAULT_ADMIN = {
    fullName: "Admin",
    username: "admin",
    email: "admin@thvapeshop.com",
    password: "admin12345",
    role: "Admin"
  };

  const KEYS = {
    products: "thv_products",
    orders: "thv_orders",
    activity: "thv_activity",
    users: "thv_users",
    session: "thv_session",
    productDraft: "thv_product_draft",
    pageState: "thv_page_state"
  };

  function read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      if (value === null) return fallback;
      const parsed = JSON.parse(value);
      if (Array.isArray(fallback)) {
        if (!Array.isArray(parsed)) return fallback;
        return parsed.filter(function (item) {
          return item && typeof item === "object";
        });
      }
      if (fallback && typeof fallback === "object") {
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
      }
      return parsed;
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function formatOrderId(id) {
    const value = String(id == null ? "" : id);
    const suffix = value.slice(value.lastIndexOf("-") + 1);
    return value ? "#" + suffix.toUpperCase() : "";
  }

  function getProducts() {
    return read(KEYS.products, []);
  }

  function saveProducts(products) {
    return write(KEYS.products, products);
  }

  function getProduct(id) {
    return getProducts().find(function (product) { return String(product.id) === String(id); }) || null;
  }

  function availability(product) {
    product = product || {};
    const stock = Number(product.stock) || 0;
    const rawThreshold = product.lowStockThreshold;
    const parsedThreshold = Number(rawThreshold);
    const threshold = rawThreshold === null || rawThreshold === undefined ||
      String(rawThreshold).trim() === "" || !Number.isFinite(parsedThreshold)
      ? 10
      : parsedThreshold;
    if (stock <= 0) return "Out of stock";
    if (stock <= threshold) return "Low stock";
    return "In-stock";
  }

  function addProduct(data) {
    data = data || {};
    const now = new Date().toISOString();
    const product = {
      id: uid("product"),
      name: String(data.name || "").trim(),
      brand: String(data.brand || "").trim(),
      category: String(data.category || "").trim(),
      variation: String(data.variation || "").trim(),
      price: Number(data.price) || 0,
      cost: Number(data.cost) || 0,
      stock: Number(data.stock) || 0,
      lowStockThreshold: data.lowStockThreshold === undefined ? 10 : (Number(data.lowStockThreshold) || 0),
      image: typeof data.image === "string" && data.image.trim() ? data.image : "../assets/logo-small.png",
      createdAt: now,
      updatedAt: now
    };
    if (!product.name || !product.category) return { ok: false, error: "Product name and category are required." };
    const products = getProducts();
    products.push(product);
    if (!saveProducts(products)) return { ok: false, error: "Image storage is full. Please choose a smaller image." };
    addActivity({ type: "product", productId: product.id, productName: product.name, text: "Added product " + product.name });
    return { ok: true, product: clone(product) };
  }

  function updateProduct(id, changes) {
    changes = changes || {};
    const products = getProducts();
    const index = products.findIndex(function (product) { return String(product.id) === String(id); });
    if (index === -1) return { ok: false, error: "Product not found." };
    ["name", "brand", "category", "variation"].forEach(function (key) {
      if (changes[key] !== undefined) products[index][key] = String(changes[key]).trim();
    });
    ["price", "cost", "stock", "lowStockThreshold"].forEach(function (key) {
      if (changes[key] !== undefined) products[index][key] = Number(changes[key]) || 0;
    });
    if (changes.image !== undefined) {
      products[index].image = typeof changes.image === "string" && changes.image.trim()
        ? changes.image
        : "../assets/logo-small.png";
    }
    products[index].updatedAt = new Date().toISOString();
    if (!saveProducts(products)) return { ok: false, error: "Image storage is full. Please choose a smaller image." };
    addActivity({ type: "product", productId: products[index].id, productName: products[index].name, text: "Updated product " + products[index].name });
    return { ok: true, product: clone(products[index]) };
  }

  function deleteProduct(id) {
    const errorText = function (error) {
      return error && typeof error.message === "string" ? error.message : "Unknown storage error.";
    };
    try {
      const products = getProducts();
      const product = products.find(function (item) { return String(item.id) === String(id); });
      if (!product) return { ok: false, error: "Product not found." };
      saveProducts(products.filter(function (item) { return String(item.id) !== String(id); }));
      try {
        addActivity({
          type: "product",
          productId: product.id,
          productName: product.name,
          text: "removed the product " + product.name
        });
      } catch (activityError) {
        try {
          saveProducts(products);
        } catch (rollbackError) {
          return {
            ok: false,
            error: "Unable to log product removal: " + errorText(activityError) +
              ". Product rollback also failed: " + errorText(rollbackError)
          };
        }
        return { ok: false, error: "Unable to log product removal: " + errorText(activityError) };
      }
      return { ok: true, productName: product.name };
    } catch (error) {
      return { ok: false, error: "Unable to remove product: " + errorText(error) };
    }
  }

  function getOrders() {
    return read(KEYS.orders, []);
  }

  function saveOrders(orders) {
    write(KEYS.orders, orders);
  }

  function getOrder(id) {
    return getOrders().find(function (order) { return String(order.id) === String(id); }) || null;
  }

  function createOrder(data) {
    data = data || {};
    const products = getProducts();
    const items = Array.isArray(data.items) ? data.items : [];
    if (!items.length) return { ok: false, error: "Add at least one item to the order." };

    const normalizedItems = [];
    const requestedTotals = {};
    for (let index = 0; index < items.length; index++) {
      const requested = items[index];
      const quantity = Number(requested.quantity);
      const product = products.find(function (item) { return String(item.id) === String(requested.productId); });
      if (!product) return { ok: false, error: "One of the selected products no longer exists." };
      if (!Number.isInteger(quantity) || quantity < 1) return { ok: false, error: "Quantity must be a positive whole number." };
      requestedTotals[product.id] = (requestedTotals[product.id] || 0) + quantity;
    }
    const productIds = Object.keys(requestedTotals);
    for (let index = 0; index < productIds.length; index++) {
      const productId = productIds[index];
      const product = products.find(function (item) { return String(item.id) === String(productId); });
      const quantity = requestedTotals[productId];
      if (quantity > Number(product.stock)) return { ok: false, error: "Not enough stock for " + product.name + "." };
      normalizedItems.push({ productId: product.id, name: product.name, quantity: quantity, unitPrice: Number(product.price) || 0 });
    }

    normalizedItems.forEach(function (item) {
      const product = products.find(function (entry) { return String(entry.id) === String(item.productId); });
      product.stock = Number(product.stock) - item.quantity;
      product.updatedAt = new Date().toISOString();
    });
    saveProducts(products);

    const now = new Date().toISOString();
    const order = {
      id: uid("order"),
      customer: String(data.customer || "Walk-in Customer").trim() || "Walk-in Customer",
      payment: String(data.payment || "Cash").trim(),
      items: normalizedItems,
      status: "In-Process",
      createdAt: now,
      updatedAt: now
    };
    order.total = normalizedItems.reduce(function (sum, item) { return sum + item.quantity * item.unitPrice; }, 0);

    const orders = getOrders();
    orders.push(order);
    saveOrders(orders);
    addActivity({ type: "order", productName: order.customer, text: "Created order " + formatOrderId(order.id) });
    return { ok: true, order: clone(order) };
  }

  function updateOrderStatus(id, status) {
    const orders = getOrders();
    const index = orders.findIndex(function (order) { return String(order.id) === String(id); });
    if (index === -1) return { ok: false, error: "Order not found." };
    orders[index].status = String(status);
    orders[index].updatedAt = new Date().toISOString();
    if (String(status) === "Completed") {
      orders[index].completedAt = new Date().toISOString();
    } else {
      delete orders[index].completedAt;
    }
    saveOrders(orders);
    addActivity({ type: "order", productName: orders[index].customer, text: "Marked order " + formatOrderId(id) + " as " + status });
    return { ok: true, order: clone(orders[index]) };
  }

  function deleteOrder(id) {
    const orders = getOrders();
    const order = orders.find(function (item) { return String(item.id) === String(id); });
    if (!order) return { ok: false, error: "Order not found." };
    const products = getProducts();
    (Array.isArray(order.items) ? order.items : []).forEach(function (item) {
      if (!item) return;
      const product = products.find(function (entry) { return String(entry.id) === String(item.productId); });
      if (product) {
        product.stock = Number(product.stock) + Number(item.quantity);
        product.updatedAt = new Date().toISOString();
      }
    });
    saveProducts(products);
    saveOrders(orders.filter(function (item) { return String(item.id) !== String(id); }));
    addActivity({ type: "order", productName: order.customer, text: "Deleted order " + formatOrderId(id) });
    return { ok: true };
  }

  function addActivity(data) {
    data = data || {};
    const user = currentUser();
    const items = read(KEYS.activity, []);
    items.unshift({
      id: uid("activity"),
      type: String(data.type || "system"),
      userName: String(data.userName || (user && user.fullName) || "System"),
      productId: data.productId === undefined ? null : String(data.productId),
      productName: String(data.productName || ""),
      text: String(data.text || ""),
      shortText: String(data.shortText || data.text || ""),
      createdAt: new Date().toISOString()
    });
    write(KEYS.activity, items.slice(0, 200));
  }

  function getActivity() {
    return read(KEYS.activity, []).sort(function (a, b) {
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }

  function ensureDefaultUser() {
    let users = read(KEYS.users, null);
    if (!Array.isArray(users)) users = [];
    users = users.filter(function (user) {
      return user && typeof user === "object";
    });
    if (!users.some(function (user) {
      return String(user.id) === "default-admin" ||
        String(user.email).toLowerCase() === DEFAULT_ADMIN.email;
    })) {
      users.unshift({
        id: "default-admin",
        fullName: DEFAULT_ADMIN.fullName,
        username: "admin",
        email: DEFAULT_ADMIN.email,
        phone: "",
        address: "",
        // Demo passwords are intentionally plain text. A real backend must hash passwords.
        password: DEFAULT_ADMIN.password,
        role: "Admin",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      write(KEYS.users, users);
    }
  }

  function getUsers() {
    ensureDefaultUser();
    return read(KEYS.users, []);
  }

  function saveUsers(users) {
    write(KEYS.users, users);
  }

  function addUser(data) {
    data = data || {};
    ensureDefaultUser();
    const users = getUsers();
    const email = String(data.email || "").trim().toLowerCase();
    const username = String(data.username || "").trim();
    if (!String(data.fullName || "").trim() || !email || !String(data.password || "")) {
      return { ok: false, error: "Full name, email and password are required." };
    }
    if (users.some(function (user) {
      return String(user.username).toLowerCase() === username.toLowerCase() ||
        String(user.email).toLowerCase() === email;
    })) return { ok: false, error: "Username or email already exists." };
    const now = new Date().toISOString();
    const user = {
      id: uid("user"),
      fullName: String(data.fullName).trim(),
      username: username,
      email: email,
      phone: String(data.phone || "").trim(),
      address: String(data.address || "").trim(),
      // Demo passwords are intentionally plain text. A real backend must hash passwords.
      password: String(data.password),
      role: String(data.role || "Staff"),
      createdAt: now,
      updatedAt: now
    };
    users.push(user);
    saveUsers(users);
    addActivity({ type: "staff", productName: user.fullName, text: "Added staff account " + user.fullName });
    return { ok: true, user: clone(user) };
  }

  function updateUser(id, changes) {
    changes = changes || {};
    ensureDefaultUser();
    const users = getUsers();
    const index = users.findIndex(function (user) { return String(user.id) === String(id); });
    if (index === -1) return { ok: false, error: "User not found." };
    ["fullName", "username", "email", "phone", "address", "password", "role"].forEach(function (key) {
      if (changes[key] !== undefined) {
        users[index][key] = key === "email" ? String(changes[key]).trim().toLowerCase() : String(changes[key]).trim();
      }
    });
    const duplicate = users.some(function (user, otherIndex) {
      return otherIndex !== index && (
        (users[index].username && String(user.username).toLowerCase() === String(users[index].username).toLowerCase()) ||
        String(user.email).toLowerCase() === String(users[index].email).toLowerCase()
      );
    });
    if (duplicate) return { ok: false, error: "Username or email already exists." };
    users[index].updatedAt = new Date().toISOString();
    saveUsers(users);
    addActivity({ type: "staff", productName: users[index].fullName, text: "Updated account " + users[index].fullName });
    return { ok: true, user: clone(users[index]) };
  }

  function deleteUser(id) {
    ensureDefaultUser();
    const users = getUsers();
    const user = users.find(function (item) { return String(item.id) === String(id); });
    if (!user) return { ok: false, error: "User not found." };
    if (String(user.id) === "default-admin" || String(user.email).toLowerCase() === DEFAULT_ADMIN.email) {
      return { ok: false, error: "The default admin cannot be deleted." };
    }
    const activeUser = currentUser();
    if (activeUser && String(activeUser.id) === String(user.id)) {
      return { ok: false, error: "The currently logged-in user cannot be deleted." };
    }
    saveUsers(users.filter(function (item) { return String(item.id) !== String(id); }));
    addActivity({ type: "staff", productName: user.fullName, text: "Deleted staff account " + user.fullName });
    return { ok: true };
  }

  function login(username, password) {
    const user = getUsers().find(function (item) {
      return String(item.username || "").trim().toLowerCase() === String(username).trim().toLowerCase() &&
        String(item.password) === String(password);
    });
    if (!user) return null;
    write(KEYS.session, { userId: user.id });
    addActivity({ type: "auth", userName: user.fullName, text: "Logged in" });
    return clone(user);
  }

  function logout() {
    const user = currentUser();
    if (user) addActivity({ type: "auth", userName: user.fullName, text: "Logged out" });
    localStorage.removeItem(KEYS.session);
  }

  function currentUser() {
    const session = read(KEYS.session, null);
    if (!session) return null;
    return getUsers().find(function (user) { return String(user.id) === String(session.userId); }) || null;
  }

  function isLoggedIn() {
    return currentUser() !== null;
  }

  function periodRange(period) {
    const now = new Date();
    const start = new Date(now);
    if (period === "today") start.setHours(0, 0, 0, 0);
    else if (period === "week") {
      start.setDate(start.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (period === "month") {
      start.setMonth(start.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
    } else if (period === "year") {
      start.setFullYear(start.getFullYear() - 1);
      start.setHours(0, 0, 0, 0);
    } else start.setTime(0);
    return start;
  }

  function getSalesTotals(period) {
    const start = periodRange(period);
    const now = new Date();
    const orders = getOrders().filter(function (order) {
      const date = new Date(order.createdAt);
      return date >= start && date <= now;
    });
    return {
      totalSales: orders.reduce(function (sum, order) { return sum + (Number(order.total) || 0); }, 0),
      orderCount: orders.length,
      productSold: orders.reduce(function (sum, order) {
        const items = Array.isArray(order.items) ? order.items : [];
        return sum + items.reduce(function (itemsSum, item) {
          return itemsSum + (item ? (Number(item.quantity) || 0) : 0);
        }, 0);
      }, 0),
      orders: orders
    };
  }

  function getBestSellers(limit) {
    const totals = {};
    getOrders().forEach(function (order) {
      (Array.isArray(order.items) ? order.items : []).forEach(function (item) {
        if (!item) return;
        if (!totals[item.productId]) totals[item.productId] = { productId: item.productId, name: item.name, quantity: 0, sales: 0 };
        totals[item.productId].quantity += Number(item.quantity) || 0;
        totals[item.productId].sales += (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
      });
    });
    const result = Object.keys(totals).map(function (key) { return totals[key]; });
    result.sort(function (a, b) { return b.quantity - a.quantity || b.sales - a.sales; });
    return result.slice(0, limit || result.length);
  }

  function getLowStock() {
    return getProducts().filter(function (product) {
      return availability(product) === "Low stock" || availability(product) === "Out of stock";
    });
  }

  function getInventoryStats() {
    const products = getProducts();
    return {
      totalUnits: products.reduce(function (sum, product) { return sum + (Number(product.stock) || 0); }, 0),
      productCount: products.length,
      lowStockCount: products.filter(function (product) { return availability(product) === "Low stock"; }).length,
      outOfStockCount: products.filter(function (product) { return availability(product) === "Out of stock"; }).length
    };
  }

  function getProductDraft() {
    return read(KEYS.productDraft, null);
  }

  function saveProductDraft(draft) {
    if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
      return { ok: false, error: "Product details are invalid." };
    }
    if (!write(KEYS.productDraft, draft)) {
      return { ok: false, error: "Image storage is full. Please choose a smaller image." };
    }
    return { ok: true };
  }

  function clearProductDraft() {
    localStorage.removeItem(KEYS.productDraft);
  }

  function getPageState(name, fallback) {
    const state = read(KEYS.pageState, {});
    return Object.prototype.hasOwnProperty.call(state, name) ? state[name] : fallback;
  }

  function setPageState(name, value) {
    const state = read(KEYS.pageState, {});
    state[name] = value;
    write(KEYS.pageState, state);
  }

  function removePageState(name) {
    const state = read(KEYS.pageState, {});
    delete state[name];
    write(KEYS.pageState, state);
  }

  ensureDefaultUser();

  window.Store = {
    getProducts: getProducts,
    getProduct: getProduct,
    addProduct: addProduct,
    updateProduct: updateProduct,
    deleteProduct: deleteProduct,
    availability: availability,
    getOrders: getOrders,
    getOrder: getOrder,
    formatOrderId: formatOrderId,
    createOrder: createOrder,
    updateOrderStatus: updateOrderStatus,
    deleteOrder: deleteOrder,
    addActivity: addActivity,
    getActivity: getActivity,
    getUsers: getUsers,
    addUser: addUser,
    updateUser: updateUser,
    deleteUser: deleteUser,
    login: login,
    logout: logout,
    currentUser: currentUser,
    isLoggedIn: isLoggedIn,
    getSalesTotals: getSalesTotals,
    getBestSellers: getBestSellers,
    getLowStock: getLowStock,
    getInventoryStats: getInventoryStats,
    getProductDraft: getProductDraft,
    saveProductDraft: saveProductDraft,
    clearProductDraft: clearProductDraft,
    getPageState: getPageState,
    setPageState: setPageState,
    removePageState: removePageState,
  };
})();
