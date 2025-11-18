import { useState } from "react";
import { addSale } from "../api";

export default function UpdateQuantity({ products, selectedCompany }) {
  const [selectedProduct, setSelectedProduct] = useState("");
  const [QUANTITY, setQuantity] = useState("");
  const [message, setMessage] = useState("");

  console.log("products jxbaj", products);
  const updateQuantity = async () => {
    if (!selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    if (!selectedProduct || !QUANTITY) return;

    const res = await addSale({
      companyId: selectedCompany,
      PRODUCT_ID: selectedProduct,
      QUANTITY: Number(QUANTITY),
      date: new Date().toISOString().split("T")[0],
    });

    console.log("res of addLog  ", res.data.product_name);

    setMessage(
      `Total ${res.data.quantity} quantity for ${res.data.product_name}`
    );
    setQuantity("");
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3">📦 Update Daily Quantity</h2>
      <div className="row g-3 align-items-end">
        <div className="col-md-5">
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

        <div className="col-md-3">
          <label className="form-label">Quantity</label>
          <input
            type="number"
            className="form-control"
            placeholder="Enter quantity"
            value={QUANTITY}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </div>

        <div className="col-md-2">
          <button className="btn btn-primary w-100" onClick={updateQuantity}>
            Update
          </button>
        </div>
      </div>

      {message && (
        <div className="alert alert-success mt-3" role="alert">
          {message}
        </div>
      )}
    </div>
  );
}
