import { useState, useEffect } from "react";
import { getMonthlyReturns, getYearlyReturnsDetails } from "../api";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export default function ReturnDashboard({ products, selectedCompany }) {
  const [activeTab, setActiveTab] = useState("monthly"); // monthly or yearly
  const [tableData, setTableData] = useState([]);
  const [dates, setDates] = useState([]);
  const [totals, setTotals] = useState({});
  const [totalAmount, setTotalAmount] = useState({});
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());

  useEffect(() => {
    setTableData([]);
    setDates([]);
    setTotals({});
    setTotalAmount([]);
  }, [selectedCompany, activeTab, year]);

  // -------------------------------
  // Fetch Monthly Returns
  // -------------------------------
  const fetchMonthlyReturns = async () => {
    if (!selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    const now = new Date();
    const month = now.getMonth() + 1;

    setLoading(true);
    try {
      const res = await getMonthlyReturns(year, month, selectedCompany);
      buildMonthlyTable(res.data, year, month);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to load monthly return data");
    } finally {
      setLoading(false);
    }
  };

  const buildMonthlyTable = (returnsData, year, month) => {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0);
    const allDates = [];

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      allDates.push(new Date(d));
    }
    setDates(allDates);

    const grouped = {};
    const totalCount = {};
    const totalAmt = {};

    returnsData.forEach((r) => {
      const dateKey = new Date(r.date).toISOString().split("T")[0];
      if (!grouped[dateKey]) grouped[dateKey] = {};
      grouped[dateKey][r.productId._id] =
        (grouped[dateKey][r.productId._id] || 0) + r.quantity;

      totalCount[r.productId._id] =
        (totalCount[r.productId._id] || 0) + r.quantity;
    });

    products.forEach((p) => {
      totalAmt[p._id] = (totalCount[p._id] || 0) * p.price;
    });

    setTableData(grouped);
    setTotals(totalCount);
    setTotalAmount(totalAmt);
  };

  // -------------------------------
  // Fetch Yearly Returns
  // -------------------------------
  const fetchYearlyReturns = async () => {
    if (!selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    setLoading(true);
    try {
      const res = await getYearlyReturnsDetails(year, selectedCompany);
      buildYearlyTable(res.data);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to load yearly return data");
    } finally {
      setLoading(false);
    }
  };

  const buildYearlyTable = (data) => {
    const allMonths = data.monthlySummary.map((m) => m.month);
    setDates(allMonths);

    const grouped = {}; // month -> { productId: qty }
    const totalCount = {}; // productId -> total qty in year
    const totalAmt = {}; // productId -> total amount in year

    // initialize totals
    products.forEach((p) => {
      totalCount[p._id] = 0;
      totalAmt[p._id] = 0;
    });

    data.monthlySummary.forEach((m) => {
      grouped[m.month] = {};

      products.forEach((p) => {
        // find if this product exists in month
        const prodData = m.products.find((pr) => pr.productId === p._id);
        const qty = prodData ? prodData.quantity : 0;

        grouped[m.month][p._id] = qty;

        // add to yearly totals
        totalCount[p._id] += qty;
        totalAmt[p._id] += qty * p.price;
      });
    });

    setTableData(grouped);
    setTotals(totalCount);
    setTotalAmount(totalAmt);
  };

  // -------------------------------
  // Excel Download
  // -------------------------------
  const downloadExcel = () => {
    if (!dates.length) return;

    const wb = XLSX.utils.book_new();

    const wsData = [
      [
        activeTab === "monthly" ? "Date" : "Month",
        ...products.map((p) => p.name),
      ],
      ...dates.map((d) => {
        const key =
          activeTab === "monthly"
            ? d instanceof Date
              ? d.toISOString().split("T")[0]
              : d
            : d;

        return [key, ...products.map((p) => tableData[key]?.[p._id] || 0)];
      }),
      ["Total Qty", ...products.map((p) => totals[p._id] || 0)],
      ["Total Amount (₹)", ...products.map((p) => totalAmount[p._id] || 0)],
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      activeTab === "monthly" ? "Monthly Returns" : "Yearly Returns"
    );
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(
      new Blob([wbout], { type: "application/octet-stream" }),
      `${activeTab}_returns.xlsx`
    );
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3 text-center text-md-start">
        📊 {activeTab === "monthly" ? "Monthly" : "Yearly"} Returns
      </h2>

      {/* Tabs */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "monthly" ? "active" : ""}`}
            onClick={() => setActiveTab("monthly")}
          >
            Monthly
          </button>
        </li>
        <li className="nav-item">
          <button
            className={`nav-link ${activeTab === "yearly" ? "active" : ""}`}
            onClick={() => setActiveTab("yearly")}
          >
            Yearly
          </button>
        </li>
      </ul>

      {/* Button Section */}
      <div className="row g-2 align-items-center mb-3">
        <div className="col-12 col-md-auto">
          <button
            className="btn btn-primary w-100 w-md-auto"
            onClick={
              activeTab === "monthly" ? fetchMonthlyReturns : fetchYearlyReturns
            }
            disabled={loading}
          >
            {loading
              ? "Loading..."
              : activeTab === "monthly"
              ? "Load This Month"
              : "Load This Year"}
          </button>
        </div>

        {/* {selectedCompany && (
          <div className="col-12 col-md-auto">
            <span className="badge bg-info text-dark d-block text-center text-md-start py-2 px-3">
              Company: {selectedCompany.slice(0, 8)}
            </span>
          </div>
        )} */}

        {dates.length > 0 && (
          <div className="col-12 col-md-auto">
            <button
              className="btn btn-success w-100 w-md-auto"
              onClick={downloadExcel}
            >
              Download Excel
            </button>
          </div>
        )}
      </div>

      {/* Table Section */}
      {dates.length > 0 ? (
        <div className="table-responsive">
          <table className="table table-bordered table-striped align-middle text-center">
            <thead className="table-dark sticky-top">
              <tr>
                <th>{activeTab === "monthly" ? "Date" : "Month"}</th>
                {products.map((p) => (
                  <th key={p._id}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dates.map((d, i) => {
                const dateStr =
                  typeof d === "string" || typeof d === "number"
                    ? d
                    : d.toISOString().split("T")[0];

                return (
                  <tr key={i}>
                    <td>{dateStr}</td>
                    {products.map((p) => (
                      <td key={p._id}>{tableData[dateStr]?.[p._id] || 0}</td>
                    ))}
                  </tr>
                );
              })}

              {/* Totals */}
              <tr className="fw-bold table-secondary">
                <td>Total Qty</td>
                {products.map((p) => (
                  <td key={p._id}>{totals[p._id] || 0}</td>
                ))}
              </tr>

              <tr className="fw-bold table-success">
                <td>Total Amount (₹)</td>
                {products.map((p) => (
                  <td key={p._id}>{totalAmount[p._id] || 0}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-muted mt-3 text-center">
          No data loaded yet. Click "
          {activeTab === "monthly" ? "Load This Month" : "Load This Year"}".
        </p>
      )}
    </div>
  );
}
