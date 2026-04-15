// ============================================================
// Pharmacy Management System - Backend Server
// Express.js server with in-memory data store
// ============================================================

const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

// ✅ FIX FOR DEPLOYMENT (IMPORTANT)
const PORT = process.env.PORT || 3000;

// --- Middleware ---
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// --- In-Memory Data Store ---
let medicines = [
  { name: "Paracetamol", quantity: 10, price: 5 },
  { name: "Ibuprofen", quantity: 3, price: 8 },
  { name: "Amoxicillin", quantity: 25, price: 12 },
  { name: "Aspirin", quantity: 2, price: 4 },
  { name: "Cetirizine", quantity: 50, price: 6 },
];

// ============================================================
// Helper: find a medicine by name (case-insensitive)
// ============================================================
function findMedicine(name) {
  return medicines.find(
    (m) => m.name.toLowerCase() === name.trim().toLowerCase()
  );
}

// ============================================================
// POST /add — Add a new medicine
// ============================================================
app.post("/add", (req, res) => {
  const { name, quantity, price } = req.body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: "Medicine name is required." });
  }
  if (quantity == null || isNaN(quantity) || Number(quantity) < 0) {
    return res.status(400).json({ success: false, message: "Quantity must be a non-negative number." });
  }
  if (price == null || isNaN(price) || Number(price) < 0) {
    return res.status(400).json({ success: false, message: "Price must be a non-negative number." });
  }

  if (findMedicine(name)) {
    return res.status(409).json({ success: false, message: "Medicine already exists in the list" });
  }

  const newMedicine = {
    name: name.trim(),
    quantity: Number(quantity),
    price: Number(price),
  };

  medicines.push(newMedicine);

  return res.status(201).json({
    success: true,
    message: `"${newMedicine.name}" added successfully.`,
    medicine: newMedicine,
  });
});

// ============================================================
// GET /medicines
// ============================================================
app.get("/medicines", (_req, res) => {
  return res.json({ success: true, medicines });
});

// ============================================================
// GET /search/:name
// ============================================================
app.get("/search/:name", (req, res) => {
  const medicine = findMedicine(req.params.name);

  if (!medicine) {
    return res.status(404).json({ success: false, message: "Not found" });
  }

  return res.json({ success: true, medicine });
});

// ============================================================
// POST /sell
// ============================================================
app.post("/sell", (req, res) => {
  const { name, quantity } = req.body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: "Medicine name is required." });
  }
  if (quantity == null || isNaN(quantity) || Number(quantity) <= 0) {
    return res.status(400).json({ success: false, message: "Quantity must be a positive number." });
  }

  const medicine = findMedicine(name);

  if (!medicine) {
    return res.status(404).json({ success: false, message: `Medicine "${name.trim()}" not found.` });
  }

  const sellQty = Number(quantity);

  if (sellQty > medicine.quantity) {
    return res.status(400).json({
      success: false,
      message: `Insufficient stock. Only ${medicine.quantity} available.`,
    });
  }

  medicine.quantity -= sellQty;

  return res.json({
    success: true,
    message: `Sold ${sellQty} unit(s) of "${medicine.name}". Remaining: ${medicine.quantity}`,
    medicine,
  });
});

// ============================================================
// POST /update
// ============================================================
app.post("/update", (req, res) => {
  const { name, quantity } = req.body;

  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ success: false, message: "Medicine name is required." });
  }
  if (quantity == null || isNaN(quantity) || Number(quantity) < 0) {
    return res.status(400).json({ success: false, message: "Quantity must be a non-negative number." });
  }

  const medicine = findMedicine(name);

  if (!medicine) {
    return res.status(404).json({ success: false, message: `Medicine "${name.trim()}" not found.` });
  }

  medicine.quantity = Number(quantity);

  return res.json({
    success: true,
    message: `"${medicine.name}" quantity updated to ${medicine.quantity}.`,
    medicine,
  });
});

// ============================================================
// GET /lowstock
// ============================================================
app.get("/lowstock", (_req, res) => {
  const lowStockMedicines = medicines.filter((m) => m.quantity < 5);
  return res.json({ success: true, medicines: lowStockMedicines });
});

// ============================================================
// ROOT ROUTE (IMPORTANT FOR DEPLOYMENT)
// ============================================================
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ============================================================
// START SERVER
// ============================================================
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});