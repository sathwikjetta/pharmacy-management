// ============================================================
// Pharmacy Management System — Frontend Logic
// Handles all API calls and DOM manipulation
// ============================================================

const API = ""; // Same origin — no prefix needed

// ============================================================
// DOM Element References
// ============================================================
const $ = (sel) => document.querySelector(sel);

// Forms
const addForm    = $("#add-form");
const searchForm = $("#search-form");
const sellForm   = $("#sell-form");
const updateForm = $("#update-form");

// Inputs — Add
const addNameInput  = $("#add-name");
const addQtyInput   = $("#add-qty");
const addPriceInput = $("#add-price");

// Inputs — Search
const searchNameInput = $("#search-name");

// Inputs — Sell
const sellNameInput = $("#sell-name");
const sellQtyInput  = $("#sell-qty");

// Inputs — Update
const updateNameInput = $("#update-name");
const updateQtyInput  = $("#update-qty");

// Table
const medicineTbody = $("#medicine-tbody");
const tableCount    = $("#table-count");
const emptyState    = $("#empty-state");

// Search result
const searchResultEl = $("#search-result");

// Low stock
const lowStockContainer = $("#low-stock-container");
const noLowStock        = $("#no-low-stock");

// Stats
const statTotal = $("#stat-total");
const statUnits = $("#stat-units");
const statLow   = $("#stat-low");
const statValue = $("#stat-value");

// Toast container
const toastContainer = $("#toast-container");


// ============================================================
// Toast Notification System
// ============================================================
function showToast(message, type = "info") {
  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  // Auto-dismiss after 4 seconds
  setTimeout(() => {
    toast.classList.add("exiting");
    toast.addEventListener("animationend", () => toast.remove());
  }, 4000);
}


// ============================================================
// API Helper — Generic fetch wrapper
// ============================================================
async function api(url, options = {}) {
  try {
    const res = await fetch(API + url, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    const data = await res.json();
    return data;
  } catch (err) {
    showToast("Network error. Is the server running?", "error");
    console.error(err);
    return null;
  }
}


// ============================================================
// Refresh: Fetch all medicines and update the table + stats
// ============================================================
async function refreshData() {
  // Fetch all medicines
  const allData = await api("/medicines");
  if (!allData) return;

  const medicines = allData.medicines;

  // --- Update Table ---
  medicineTbody.innerHTML = "";

  if (medicines.length === 0) {
    emptyState.style.display = "block";
    $("#medicine-table").querySelector("thead").style.display = "none";
  } else {
    emptyState.style.display = "none";
    $("#medicine-table").querySelector("thead").style.display = "";

    medicines.forEach((med, i) => {
      const isLow = med.quantity < 5;
      const row = document.createElement("tr");
      row.innerHTML = `
        <td>${i + 1}</td>
        <td style="font-weight:600;">${escapeHtml(med.name)}</td>
        <td>${med.quantity}</td>
        <td>₹${med.price.toFixed(2)}</td>
        <td>
          <span class="badge ${isLow ? "badge-low" : "badge-ok"}">
            ${isLow ? "⚠ Low" : "● In Stock"}
          </span>
        </td>
      `;
      medicineTbody.appendChild(row);
    });
  }

  tableCount.textContent = `(${medicines.length} item${medicines.length !== 1 ? "s" : ""})`;

  // --- Update Stats ---
  const totalUnits = medicines.reduce((sum, m) => sum + m.quantity, 0);
  const lowCount = medicines.filter((m) => m.quantity < 5).length;
  const totalValue = medicines.reduce((sum, m) => sum + m.quantity * m.price, 0);

  animateCounter(statTotal, parseInt(statTotal.textContent) || 0, medicines.length);
  animateCounter(statUnits, parseInt(statUnits.textContent) || 0, totalUnits);
  animateCounter(statLow, parseInt(statLow.textContent) || 0, lowCount);
  statValue.textContent = `₹${totalValue.toFixed(0)}`;

  // --- Update Low Stock Section ---
  refreshLowStock();
}


// ============================================================
// Refresh Low Stock Alerts
// ============================================================
async function refreshLowStock() {
  const data = await api("/lowstock");
  if (!data) return;

  const meds = data.medicines;
  lowStockContainer.innerHTML = "";

  if (meds.length === 0) {
    noLowStock.style.display = "block";
    lowStockContainer.style.display = "none";
  } else {
    noLowStock.style.display = "none";
    lowStockContainer.style.display = "";

    meds.forEach((med) => {
      const item = document.createElement("div");
      item.className = "low-stock-item";
      item.innerHTML = `
        <span style="font-size:1.4rem;">⚠️</span>
        <div>
          <div class="name">${escapeHtml(med.name)}</div>
          <div class="qty">Only ${med.quantity} left</div>
        </div>
      `;
      lowStockContainer.appendChild(item);
    });
  }
}


// ============================================================
// Animated Counter
// ============================================================
function animateCounter(el, from, to) {
  if (from === to) return;
  const duration = 400;
  const start = performance.now();

  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const value = Math.round(from + (to - from) * easeOut(progress));
    el.textContent = value;
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

function easeOut(t) {
  return 1 - Math.pow(1 - t, 3);
}


// ============================================================
// HTML Escaping (prevent XSS)
// ============================================================
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}


// ============================================================
// Form Handlers
// ============================================================

// --- Add Medicine ---
addForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name     = addNameInput.value.trim();
  const quantity = parseInt(addQtyInput.value, 10);
  const price    = parseFloat(addPriceInput.value);

  // Client-side validation
  if (!name) return showToast("Please enter a medicine name.", "error");
  if (isNaN(quantity) || quantity < 0) return showToast("Quantity must be 0 or more.", "error");
  if (isNaN(price) || price < 0) return showToast("Price must be 0 or more.", "error");

  const data = await api("/add", {
    method: "POST",
    body: JSON.stringify({ name, quantity, price }),
  });

  if (!data) return;

  if (data.success) {
    showToast(data.message, "success");
    addForm.reset();
    addNameInput.focus();
    refreshData();
  } else {
    showToast(data.message, "error");
  }
});

// --- Search Medicine ---
searchForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = searchNameInput.value.trim();
  if (!name) return showToast("Please enter a medicine name to search.", "error");

  const data = await api(`/search/${encodeURIComponent(name)}`);
  if (!data) return;

  if (data.success) {
    const med = data.medicine;
    $("#res-name").textContent  = med.name;
    $("#res-qty").textContent   = med.quantity;
    $("#res-price").textContent = `₹${med.price.toFixed(2)}`;
    searchResultEl.classList.add("visible");
    showToast(`Found "${med.name}" in inventory.`, "success");
  } else {
    searchResultEl.classList.remove("visible");
    showToast(data.message || "Not found", "error");
  }
});

// --- Sell Medicine ---
sellForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name     = sellNameInput.value.trim();
  const quantity = parseInt(sellQtyInput.value, 10);

  if (!name) return showToast("Please enter a medicine name.", "error");
  if (isNaN(quantity) || quantity <= 0) return showToast("Enter a valid quantity to sell.", "error");

  const data = await api("/sell", {
    method: "POST",
    body: JSON.stringify({ name, quantity }),
  });

  if (!data) return;

  if (data.success) {
    showToast(data.message, "success");
    sellForm.reset();
    sellNameInput.focus();
    refreshData();
  } else {
    showToast(data.message, "error");
  }
});

// --- Update Quantity ---
updateForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name     = updateNameInput.value.trim();
  const quantity = parseInt(updateQtyInput.value, 10);

  if (!name) return showToast("Please enter a medicine name.", "error");
  if (isNaN(quantity) || quantity < 0) return showToast("Quantity must be 0 or more.", "error");

  const data = await api("/update", {
    method: "POST",
    body: JSON.stringify({ name, quantity }),
  });

  if (!data) return;

  if (data.success) {
    showToast(data.message, "success");
    updateForm.reset();
    updateNameInput.focus();
    refreshData();
  } else {
    showToast(data.message, "error");
  }
});


// ============================================================
// Initial Load
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  refreshData();
});
