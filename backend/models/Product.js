import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  companyId: { type: mongoose.Schema.Types.ObjectId, ref: "Company" }, // 🔹 Link to company
});

export default mongoose.model("Product", productSchema);
