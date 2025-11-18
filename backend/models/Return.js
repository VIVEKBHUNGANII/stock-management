import mongoose from "mongoose";

const returnSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
  quantity: Number,
  date: { type: Date, default: Date.now },
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" }, // 🔹 Link to company
});

// 1 product + 1 date per company = unique record
returnSchema.index({ companyId: 1, productId: 1, date: 1 }, { unique: true });

export default mongoose.model("Return", returnSchema);
