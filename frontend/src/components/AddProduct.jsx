import { useState } from "react";
import { addProduct } from "../api";

export default function AddProduct({ selectedCompany, onAdd }) {
  const [PRODUCT_NAME, setName] = useState("");
  const [PRICE, setPrice] = useState("");

  const handleSubmit = async () => {
    if (!PRODUCT_NAME || !PRICE || !selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    const res = await addProduct({
      PRODUCT_NAME,
      PRICE,
      COMPANY_ID: selectedCompany,
    });

    onAdd(res.data);
    setName("");
    setPrice("");
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3">➕ Add Product</h2>
      <div className="row g-3 align-items-end">
        <div className="col-md-5">
          <label className="form-label">Product Name</label>
          <input
            type="text"
            className="form-control"
            value={PRODUCT_NAME}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter product name"
          />
        </div>

        <div className="col-md-3">
          <label className="form-label">Price (₹)</label>
          <input
            type="number"
            className="form-control"
            value={PRICE}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Enter price"
          />
        </div>

        <div className="col-md-2">
          <button className="btn btn-success w-100" onClick={handleSubmit}>
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
