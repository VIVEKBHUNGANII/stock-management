import { useEffect, useState } from "react";
import { getCompanies, addCompany, getProductsByCompany } from "./api";
import AddProduct from "./components/AddProduct";
import ProductList from "./components/ProductList";
import Dashboard from "./components/Dashboard";
import UpdateQuantity from "./components/UpdateQuantity";
import DailyReturnUpdate from "./components/ReturnProduct";
import ReturnDashboard from "./components/ReturnDashboard";
import "./App.css"; // 👈 we'll add small responsive tweaks here

function App() {
  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState("");
  const [products, setProducts] = useState([]);
  console.log("companies", companies); // for debuggin
  console.log("selectedCompany", selectedCompany);

  // 🔹 Fetch all companies on load
  useEffect(() => {
    (async () => {
      try {
        const res = await getCompanies();
        console.log("company respobnse ", res.data);
        setCompanies(res.data.items);
        if (res.data.items.length > 0)
          setSelectedCompany(res.data.items[0].c_id);
      } catch (err) {
        console.error("❌ Failed to load companies", err);
      }
    })();
  }, []);

  // 🔹 Fetch products when company changes
  useEffect(() => {
    if (selectedCompany) refreshProducts();
  }, [selectedCompany]);

  // 🔹 Refresh products list
  const refreshProducts = async () => {
    try {
      const res = await getProductsByCompany(selectedCompany);
      console.log("products response", res.data.items);
      setProducts(res.data.items);
    } catch (err) {
      console.error("❌ Failed to fetch products", err);
    }
  };

  // 🔹 Add new company
  const handleAddCompany = async () => {
    const COMPANY_NAME = prompt("Enter new company name:");
    if (!COMPANY_NAME) return;

    try {
      const res = await addCompany({ COMPANY_NAME });
      if (res.data.status == "success") {
        alert("✅ Company added successfully");
      }
      // console.log("added company", res.data);
      // setCompanies((prev) => [...prev, res.data]);
      // setSelectedCompany(res.data._id);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to add company");
    }
  };

  return (
    <div className="container mt-4 mb-5">
      <h1 className="mb-4 text-center app-title">
        🏷️ Product Stack Management
      </h1>

      {/* 🔹 Company Selector */}
      <div className="row g-3 align-items-center justify-content-between mb-4 company-select-row">
        <div className="col-12 col-md-8 d-flex flex-column flex-md-row align-items-start align-items-md-center gap-2">
          <label htmlFor="companySelect" className="fw-bold mb-1 mb-md-0">
            Select Company:
          </label>
          <select
            id="companySelect"
            className="form-select"
            value={selectedCompany}
            onChange={(e) => setSelectedCompany(e.target.value)}
          >
            {companies.map((c) => (
              <option key={c.c_id} value={c.c_id}>
                {c.company_name}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12 col-md-auto text-md-end">
          <button
            className="btn btn-success w-100 w-md-auto"
            onClick={handleAddCompany}
          >
            + Add Company
          </button>
        </div>
      </div>

      {/* 🔹 Main Layout Sections */}
      <div className="row g-4">
        {/* Update Daily Quantity */}
        <div className="col-lg-6 col-12">
          <div className="card h-100 shadow-sm responsive-card">
            <div className="card-body">
              <UpdateQuantity
                products={products}
                selectedCompany={selectedCompany}
              />
            </div>
          </div>
        </div>

        {/* Add Product */}
        <div className="col-lg-6 col-12">
          <div className="card h-100 shadow-sm responsive-card">
            <div className="card-body">
              <AddProduct
                selectedCompany={selectedCompany}
                onAdd={refreshProducts}
              />
            </div>
          </div>
        </div>

        {/* Product List */}
        <div className="col-12">
          <div className="card shadow-sm responsive-card">
            <div className="card-body">
              <ProductList
                products={products}
                refreshProducts={refreshProducts}
                selectedCompany={selectedCompany}
              />
            </div>
          </div>
        </div>

        {/* Return Product */}
        <div className="col-lg-6 col-12">
          <div className="card h-100 shadow-sm responsive-card">
            <div className="card-body">
              <DailyReturnUpdate
                selectedCompany={selectedCompany}
                products={products}
              />
            </div>
          </div>
        </div>

        {/* Monthly Sale Dashboard */}
        <div className="col-12">
          <div className="card shadow-sm responsive-card">
            <div className="card-body">
              <Dashboard
                products={products}
                selectedCompany={selectedCompany}
              />
            </div>
          </div>
        </div>

        {/* Monthly Return Dashboard */}
        <div className="col-12">
          <div className="card shadow-sm responsive-card">
            <div className="card-body">
              <ReturnDashboard
                products={products}
                selectedCompany={selectedCompany}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
