import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import Product from "./models/Product.js";
import Sale from "./models/Sale.js";
import Company from "./models/Company.js";
import Return from "./models/Return.js";

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Connect
mongoose.connect("mongodb://127.0.0.1:27017/productdb", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// ======================
// COMPANY ROUTES
// ======================

// Get all companies
app.get("/companies", async (req, res) => {
  try {
    const companies = await Company.find();
    res.json(companies);
  } catch (err) {
    console.error("Error fetching companies:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Add new company
app.post("/companies", async (req, res) => {
  try {
    const company = new Company({ name: req.body.name });
    await company.save();
    res.json(company);
  } catch (err) {
    console.error("Error adding company:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ======================
// PRODUCT ROUTES
// ======================

// ➤ Add Product (linked to company)
app.post("/products", async (req, res) => {
  try {
    const { name, price, companyId } = req.body;
    if (!name || !price || !companyId) {
      return res
        .status(400)
        .json({ error: "name, price, and companyId are required" });
    }

    const product = new Product({ name, price, companyId });
    await product.save();
    res.json(product);
  } catch (err) {
    console.error("Error adding product:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ➤ Get Products for specific company
app.get("/products/:companyId", async (req, res) => {
  try {
    const products = await Product.find({ companyId: req.params.companyId });
    res.json(products);
  } catch (err) {
    console.error("Error fetching products:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ➤ Delete Product
app.delete("/products/:id", async (req, res) => {
  const { id } = req.params;

  try {
    await Product.findByIdAndDelete(id);
    await Sale.deleteMany({ productId: id }); // remove related sales
    res.json({ message: "Product deleted successfully" });
  } catch (err) {
    console.error(err);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

// ======================
// SALES ROUTES
// ======================

// ➤ Update Daily Quantity
app.post("/sales/update", async (req, res) => {
  try {
    const { productId, quantity, date, companyId } = req.body;

    if (!productId || !quantity || !companyId) {
      return res
        .status(400)
        .json({ error: "productId, quantity, and companyId required" });
    }

    const saleDate = date ? new Date(date) : new Date();
    if (isNaN(saleDate.getTime())) {
      return res.status(400).json({ error: "Invalid date" });
    }

    const start = new Date(saleDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const sale = await Sale.findOneAndUpdate(
      {
        productId: new mongoose.Types.ObjectId(productId),
        companyId: new mongoose.Types.ObjectId(companyId),
        date: { $gte: start, $lt: end },
      },
      { $inc: { quantity } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json(sale);
  } catch (err) {
    console.error("Error in /sales/update:", err);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

// ➤ Get Monthly Sales (by company)
app.get("/sales/monthly/:year/:month/:companyId", async (req, res) => {
  const { year, month, companyId } = req.params;

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  try {
    const sales = await Sale.find({
      companyId,
      date: { $gte: startDate, $lt: endDate },
    }).populate("productId");

    res.json(sales);
  } catch (err) {
    console.error("Error fetching monthly sales:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ➤ Monthly Sales for a Specific Product
app.get(
  "/sales/monthly/:year/:month/:productId/:companyId",
  async (req, res) => {
    const { year, month, productId, companyId } = req.params;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    try {
      const sales = await Sale.find({
        productId,
        companyId,
        date: { $gte: startDate, $lt: endDate },
      }).populate("productId");

      const totalQuantity = sales.reduce((sum, s) => sum + s.quantity, 0);
      const totalAmount = sales.reduce(
        (sum, s) => sum + s.quantity * s.productId.price,
        0
      );

      res.json({ totalQuantity, totalAmount, sales });
    } catch (err) {
      console.error(err);
      res
        .status(500)
        .json({ error: "Internal server error", details: err.message });
    }
  }
);

// ➤ Yearly Sales by Product (detailed per month)
app.get("/sales/yearly/:year/:companyId/details", async (req, res) => {
  const { year, companyId } = req.params;

  const startDate = new Date(year, 0, 1); // Jan 1
  const endDate = new Date(parseInt(year) + 1, 0, 1); // Next year's Jan 1

  try {
    const sales = await Sale.find({
      companyId,
      date: { $gte: startDate, $lt: endDate },
    }).populate("productId");

    // Initialize monthlySummary array for 12 months
    const monthlySummary = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      products: [],
    }));

    // Group sales by month and product
    sales.forEach((s) => {
      const month = s.date.getMonth(); // 0-11
      const productIndex = monthlySummary[month].products.findIndex(
        (p) => p.productId.toString() === s.productId._id.toString()
      );

      if (productIndex >= 0) {
        // If product already exists for the month, increment quantity
        monthlySummary[month].products[productIndex].quantity += s.quantity;
      } else {
        // Otherwise, add new product entry
        monthlySummary[month].products.push({
          productId: s.productId._id,
          name: s.productId.name,
          quantity: s.quantity,
        });
      }
    });

    res.json({
      year,
      companyId,
      monthlySummary,
    });
  } catch (err) {
    console.error("Error fetching yearly sales by product:", err);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

// ======================
// RETURN ROUTES
// ======================

// ➤ Update Daily Return Quantity
app.post("/returns/update", async (req, res) => {
  try {
    const { productId, quantity, date, companyId } = req.body;

    // ✅ Basic validation
    if (!productId || !quantity || !companyId) {
      return res
        .status(400)
        .json({ error: "productId, quantity, and companyId are required" });
    }

    // ✅ Parse date or use today
    const returnDate = date ? new Date(date) : new Date();
    if (isNaN(returnDate.getTime())) {
      return res.status(400).json({ error: "Invalid date" });
    }

    // ✅ Get start and end of day for daily uniqueness
    const start = new Date(returnDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    // ✅ Update or create daily record
    const returned = await Return.findOneAndUpdate(
      {
        productId: new mongoose.Types.ObjectId(productId),
        companyId: new mongoose.Types.ObjectId(companyId),
        date: { $gte: start, $lt: end },
      },
      { $inc: { quantity } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.json(returned);
  } catch (err) {
    console.error("Error in /returns/update:", err);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

// ➤ Get Monthly Returns (by company)
app.get("/returns/monthly/:year/:month/:companyId", async (req, res) => {
  const { year, month, companyId } = req.params;

  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 1);

  try {
    const returns = await Return.find({
      companyId,
      date: { $gte: startDate, $lt: endDate },
    }).populate("productId");

    res.json(returns);
  } catch (err) {
    console.error("Error fetching monthly returns:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// ➤ Monthly Returns for a Specific Product
app.get(
  "/returns/monthly/:year/:month/:productId/:companyId",
  async (req, res) => {
    const { year, month, productId, companyId } = req.params;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 1);

    try {
      // Fetch returns for the given product & company within the month
      const returns = await Return.find({
        productId,
        companyId,
        date: { $gte: startDate, $lt: endDate },
      }).populate("productId");

      // Calculate total quantity returned
      const totalQuantity = returns.reduce((sum, r) => sum + r.quantity, 0);

      res.json({ totalQuantity, returns });
    } catch (err) {
      console.error("Error fetching monthly returns for product:", err);
      res
        .status(500)
        .json({ error: "Internal server error", details: err.message });
    }
  }
);

// ➤ Yearly Returns by Product (detailed per month)
app.get("/returns/yearly/:year/:companyId/details", async (req, res) => {
  const { year, companyId } = req.params;

  const startDate = new Date(year, 0, 1); // Jan 1
  const endDate = new Date(parseInt(year) + 1, 0, 1); // Next year's Jan 1

  try {
    const returns = await Return.find({
      companyId,
      date: { $gte: startDate, $lt: endDate },
    }).populate("productId");

    // Initialize monthlySummary array for 12 months
    const monthlySummary = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      products: [],
    }));

    // Group returns by month and product
    returns.forEach((r) => {
      const month = r.date.getMonth(); // 0-11
      const productIndex = monthlySummary[month].products.findIndex(
        (p) => p.productId.toString() === r.productId._id.toString()
      );

      if (productIndex >= 0) {
        // If product already exists for the month, increment quantity
        monthlySummary[month].products[productIndex].quantity += r.quantity;
      } else {
        // Otherwise, add new product entry
        monthlySummary[month].products.push({
          productId: r.productId._id,
          name: r.productId.name,
          quantity: r.quantity,
        });
      }
    });

    res.json({
      year,
      companyId,
      monthlySummary,
    });
  } catch (err) {
    console.error("Error fetching yearly returns by product:", err);
    res
      .status(500)
      .json({ error: "Internal server error", details: err.message });
  }
});

// ======================
app.listen(5000, () =>
  console.log("✅ Backend running on http://localhost:5000")
);
