import { useState } from "react";
import { updateReturn } from "../api";

export default function DailyReturnUpdate({ selectedCompany, products }) {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState("");
  const [message, setMessage] = useState(""); // For success/error messages

  const handleSubmit = async () => {
    if (!selectedProduct || !quantity || !selectedCompany) {
      alert("⚠️ Please select company, product and enter quantity");
      return;
    }

    try {
      await updateReturn({
        PRODUCT_ID: selectedProduct,
        QUANTITY: parseInt(quantity),
        date: date || undefined,
        companyId: selectedCompany,
      });

      //  Show success message
      setMessage("✅ Return quantity updated successfully!");

      // Clear inputs
      setSelectedProduct("");
      setQuantity("");
      setDate("");

      // Remove message after 3 seconds
      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Error updating return:", err);
      setMessage("❌ Failed to update return quantity");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3">📦 Update Daily Return Quantity</h2>

      {message && (
        <div className="alert alert-info" role="alert">
          {message}
        </div>
      )}

      <div className="row g-3 align-items-end">
        <div className="col-md-4">
          <label className="form-label">Select Product</label>
          <select
            className="form-select"
            value={selectedProduct}
            onChange={(e) => setSelectedProduct(e.target.value)}
          >
            <option value="">Select Product</option>
            {products.map((p) => (
              <option key={p.p_id} value={p.p_id}>
                {p.product_name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-2">
          <label className="form-label">Quantity</label>
          <input
            type="number"
            className="form-control"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Enter quantity"
          />
        </div>

        <div className="col-md-3">
          <label className="form-label">Date</label>
          <input
            type="date"
            className="form-control"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="col-md-2">
          <button className="btn btn-primary w-100" onClick={handleSubmit}>
            Update
          </button>
        </div>
      </div>
    </div>
  );
}
