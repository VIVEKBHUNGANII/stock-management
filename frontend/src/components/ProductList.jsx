import { useState } from "react";
import {
  deleteProduct,
  getMonthlySalesByProduct,
  getMonthlyReturnsByProduct,
} from "../api";

export default function ProductList({
  products,
  refreshProducts,
  selectedCompany,
}) {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [monthlyData, setMonthlyData] = useState(null);

  const handleProductClick = async (product) => {
    if (selectedProduct === product._id) {
      // Collapse if clicked again
      setSelectedProduct(null);
      setMonthlyData(null);
      return;
    }

    setSelectedProduct(product.p_id);

    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth() + 1;

    try {
      const [salesRes, returnsRes] = await Promise.all([
        getMonthlySalesByProduct(selectedCompany, year, month, product._id),
        getMonthlyReturnsByProduct(year, month, product._id, selectedCompany),
      ]);

      setMonthlyData({
        productId: product._id,
        sales: salesRes.data,
        returns: returnsRes.data,
      });
    } catch (err) {
      console.error("Error fetching monthly data:", err);
      alert("❌ Failed to fetch monthly data");
    }
  };

  const handleDelete = async () => {
    const product = products.find((p) => p.p_id === selectedProduct);
    if (!product) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.product_name}"?`
    );
    if (!confirmed) return;

    try {
      await deleteProduct(selectedProduct);
      setSelectedProduct(null);
      setMonthlyData(null);
      refreshProducts();
    } catch (err) {
      console.error(err);
      alert("❌ Failed to delete product");
    }
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3">🛍 Products</h2>

      <div className="row g-3">
        {products.map((p) => {
          const isSelected = selectedProduct === p.p_id;
          const data = monthlyData?.productId === p.p_id ? monthlyData : null;

          return (
            <div className="col-md-6" key={p.p_id}>
              <div
                className={`product-card card shadow-sm p-3 mb-3 ${
                  isSelected ? "border-primary open" : ""
                }`}
                onClick={() => handleProductClick(p)}
              >
                {/* Header */}
                <div className="d-flex justify-content-between align-items-center">
                  <div>
                    <h5 className="card-title mb-1">{p.product_name}</h5>
                    <p className="card-text text-muted mb-0">
                      Price: ₹{p.price}
                    </p>
                  </div>

                  {isSelected && (
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete();
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>

                {/* Expandable summary */}
                <div className={`expandable ${isSelected ? "open" : ""}`}>
                  {isSelected && data && (
                    <div className="summary mt-3">
                      <h6>📊 Monthly Summary</h6>

                      {/* Sales Info */}
                      {data.sales && (
                        <>
                          <p className="mb-1 fw-bold">Sales:</p>
                          <ul>
                            <li>
                              Total Quantity Sold:{" "}
                              {data.sales.totalQuantity ?? 0}
                            </li>
                            <li>
                              Total Amount: ₹{data.sales.totalAmount ?? 0}
                            </li>
                          </ul>
                        </>
                      )}

                      {/* Returns Info */}
                      {data.returns && (
                        <>
                          <p className="mb-1 fw-bold">Returns:</p>
                          <ul>
                            <li>
                              Total Quantity Returned:{" "}
                              {data.returns.totalQuantity ?? 0}
                            </li>
                            <li>
                              Total Return Entries:{" "}
                              {data.returns.returns?.length ?? 0}
                            </li>
                          </ul>

                          {data.returns.returns?.length > 0 && (
                            <div
                              className="return-table-wrapper mt-2"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <table className="table table-sm table-bordered mb-0">
                                <thead>
                                  <tr>
                                    <th>Date</th>
                                    <th>Quantity</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {data.returns.returns.map((r) => (
                                    <tr key={r._id}>
                                      <td>
                                        {new Date(r.date).toLocaleDateString()}
                                      </td>
                                      <td>{r.quantity}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
