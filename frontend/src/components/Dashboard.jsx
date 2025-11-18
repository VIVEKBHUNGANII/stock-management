import { useState, useEffect } from "react";
import { getMonthlySales, getYearlySales } from "../api";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

export default function Dashboard({ products, selectedCompany }) {
  const [activeTab, setActiveTab] = useState("monthly"); // monthly or yearly
  const [tableData, setTableData] = useState({});
  const [dates, setDates] = useState([]);
  const [totals, setTotals] = useState({});
  const [totalAmount, setTotalAmount] = useState({});
  const [loading, setLoading] = useState(false);
  const [year, setYear] = useState(new Date().getFullYear());

  // Clear data when company or tab changes
  useEffect(() => {
    setTableData({});
    setDates([]);
    setTotals({});
    setTotalAmount({});
  }, [selectedCompany, activeTab, year]);

  // -------------------------------
  // Helpers
  // -------------------------------
  // detect frontend product id (prioritize p.p_id)
  const getFrontendId = (p) => {
    if (!p) return "";
    if (p.p_id !== undefined && p.p_id !== null) return p.p_id; // <-- your backend field
    if (p._id !== undefined && p._id !== null) return p._id;
    if (p.id !== undefined && p.id !== null) return p.id;
    if (p.productId !== undefined && p.productId !== null) return p.productId;
    if (p.product_id !== undefined && p.product_id !== null)
      return p.product_id;

    // mongoose-like nested
    if (p._id && typeof p._id === "object") {
      if (p._id.$oid) return p._id.$oid;
      if (p._id.id) return p._id.id;
    }

    if (p.key !== undefined && p.key !== null) return p.key;
    if (p.sku !== undefined && p.sku !== null) return p.sku;

    return "";
  };

  const getFrontendName = (p) => {
    if (!p) return "";
    return p.name ?? p.productName ?? p.title ?? p.product_name ?? "";
  };

  const normalizeId = (id) => {
    if (id === null || id === undefined) return "";
    return String(id).trim();
  };

  // -------------------------------
  // Fetch Monthly Sales (APEX aware)
  // -------------------------------
  const fetchMonthlySales = async () => {
    if (!selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    setLoading(true);
    try {
      const res = await getMonthlySales(selectedCompany);
      console.log("res monthly (raw):", res);

      const item = res?.data?.items?.[0];
      if (!item) {
        console.warn("No items in response");
        buildMonthlyTable(null);
        return;
      }

      let parsed = null;
      try {
        parsed =
          typeof item.monthly_sales_json === "string"
            ? JSON.parse(item.monthly_sales_json)
            : item.monthly_sales_json;
      } catch (err) {
        console.error(
          "Failed to parse monthly_sales_json:",
          err,
          item.monthly_sales_json
        );
        parsed = null;
      }

      console.log("parsed monthly_sales_json:", parsed);
      buildMonthlyTable(parsed);
    } catch (err) {
      console.error("fetchMonthlySales error:", err);
      alert("❌ Failed to load monthly sales data");
    } finally {
      setLoading(false);
    }
  };

  // -------------------------------
  // Build Monthly Table (uses p.p_id as primary frontend id)
  // -------------------------------
  const buildMonthlyTable = (salesObj) => {
    // Clear if no data
    if (
      !salesObj ||
      !Array.isArray(salesObj.products) ||
      salesObj.products.length === 0
    ) {
      console.warn("No sales data found in salesObj:", salesObj);
      setDates([]);
      setTableData({});
      setTotals({});
      setTotalAmount({});
      return;
    }

    // Debug: frontend products shape
    console.log(
      "Products (mapped ids):",
      products.map((p) => ({
        raw: p,
        id: getFrontendId(p),
        name: getFrontendName(p),
      }))
    );

    // Use the dates array from the first product (APEX provides full month per product)
    const allDates = (salesObj.products[0].dates || []).map((d) => d.date);
    setDates(allDates);

    // prepare grouped object keyed by date string
    const grouped = {};
    allDates.forEach((d) => (grouped[d] = {}));

    const totalCount = {};
    const totalAmt = {};

    // make an index of API products by normalized id and by name for fallback
    const apiById = {};
    const apiByName = {};
    salesObj.products.forEach((apiP) => {
      const nid = normalizeId(apiP.productId);
      apiById[nid] = apiP;
      apiByName[(apiP.productName || "").toString().trim()] = apiP;
    });

    // For debug: show api index
    console.log("apiById keys:", Object.keys(apiById));
    console.log("apiByName keys:", Object.keys(apiByName));

    // Fill data for each frontend product
    products.forEach((p, idx) => {
      const frontendRawId = getFrontendId(p); // will pick p.p_id if present
      const pIdNorm = normalizeId(frontendRawId);

      // try match by id first (api uses numeric ids like 41,61)
      let apiP = apiById[pIdNorm] || apiById[String(Number(pIdNorm))] || null;

      // fallback match by name
      if (!apiP) {
        const nameKey = getFrontendName(p).toString().trim();
        apiP =
          apiByName[nameKey] ||
          apiByName[nameKey.toLowerCase()] ||
          salesObj.products.find(
            (x) =>
              (x.productName || "").toString().toLowerCase() ===
              nameKey.toLowerCase()
          ) ||
          null;
      }

      // choose a stable frontend key for storing values in grouped/totals:
      // prefer the exact frontendRawId (so rendering can use same), else product name, else fallback index-based key
      const frontendKeyForThisProduct =
        (frontendRawId !== "" ? String(frontendRawId) : null) ||
        getFrontendName(p) ||
        `prod_${idx}`;

      totalCount[frontendKeyForThisProduct] = 0;
      totalAmt[frontendKeyForThisProduct] = 0;

      // build date->qty map if apiP exists
      const dateMap = {};
      if (apiP && Array.isArray(apiP.dates)) {
        apiP.dates.forEach((dObj) => {
          dateMap[dObj.date] = Number(dObj.quantity) || 0;
        });
      }

      // populate grouped and totals
      allDates.forEach((d) => {
        const q = dateMap[d] || 0;
        grouped[d][frontendKeyForThisProduct] = q;
        totalCount[frontendKeyForThisProduct] =
          (totalCount[frontendKeyForThisProduct] || 0) + q;
        const priceNum = Number(p.price ?? apiP?.price ?? 0) || 0;
        totalAmt[frontendKeyForThisProduct] =
          (totalAmt[frontendKeyForThisProduct] || 0) + q * priceNum;
      });

      // debug per product
      console.log("product mapped:", {
        frontendKeyForThisProduct,
        matchedApiProduct: apiP ? apiP.productId : null,
        totalQty: totalCount[frontendKeyForThisProduct],
      });
    });

    setTableData(grouped);
    setTotals(totalCount);
    setTotalAmount(totalAmt);
  };

  // -------------------------------
  // Fetch Yearly Sales
  // -------------------------------
  const fetchYearlySales = async () => {
    if (!selectedCompany) {
      alert("⚠️ Please select a company first");
      return;
    }

    setLoading(true);
    try {
      const res = await getYearlySales(year, selectedCompany);
      // If APEX yearly shape differs, we'll need similar parsing; for now try existing shape
      console.log("res yearly (raw):", res);
      buildYearlyTable(res.data);
    } catch (err) {
      console.error(err);
      alert("❌ Failed to load yearly sales data");
    } finally {
      setLoading(false);
    }
  };

  const buildYearlyTable = (data) => {
    // For yearly, each month is a row
    if (!data || !Array.isArray(data.monthlySummary)) {
      console.warn("Yearly data shape unexpected:", data);
      setDates([]);
      setTableData({});
      setTotals({});
      setTotalAmount({});
      return;
    }

    const allDates = data.monthlySummary.map((m) => m.month);
    setDates(allDates);

    const grouped = {};
    const totalCount = {};
    const totalAmt = {};

    data.monthlySummary.forEach((m) => {
      grouped[m.month] = {};

      products.forEach((p, idx) => {
        const frontendRawId = getFrontendId(p);
        const frontendKeyForThisProduct =
          (frontendRawId !== "" ? String(frontendRawId) : null) ||
          getFrontendName(p) ||
          `prod_${idx}`;

        // Find this product in the month (API yearly uses productId)
        const productData = m.products?.find(
          (prod) =>
            String(prod.productId) === String(frontendRawId) ||
            String(prod.productId) === String(Number(frontendRawId)) ||
            (prod.productName || "").toString().toLowerCase() ===
              getFrontendName(p).toString().toLowerCase()
        );

        const qty = productData ? productData.quantity : 0;
        const amt = qty * Number(p.price ?? productData?.price ?? 0);

        grouped[m.month][frontendKeyForThisProduct] = qty;
        totalCount[frontendKeyForThisProduct] =
          (totalCount[frontendKeyForThisProduct] || 0) + qty;
        totalAmt[frontendKeyForThisProduct] =
          (totalAmt[frontendKeyForThisProduct] || 0) + amt;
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

    // header labels using frontend name or id
    const headerLabels = products.map((p, idx) => {
      const fid = getFrontendId(p);
      return getFrontendName(p) || (fid !== "" ? String(fid) : `prod_${idx}`);
    });

    const wsData = [
      [activeTab === "monthly" ? "Date" : "Month", ...headerLabels],
      ...dates.map((d) => {
        const key =
          activeTab === "monthly"
            ? d instanceof Date
              ? d.toISOString().split("T")[0]
              : d
            : d;

        return [
          key,
          ...products.map((p, idx) => {
            const fid = getFrontendId(p);
            const frontendKey =
              fid !== "" ? String(fid) : getFrontendName(p) || `prod_${idx}`;
            return tableData[key]?.[frontendKey] || 0;
          }),
        ];
      }),
      [
        "Total Qty",
        ...products.map((p, idx) => {
          const fid = getFrontendId(p);
          const frontendKey =
            fid !== "" ? String(fid) : getFrontendName(p) || `prod_${idx}`;
          return totals[frontendKey] || 0;
        }),
      ],
      [
        "Total Amount (₹)",
        ...products.map((p, idx) => {
          const fid = getFrontendId(p);
          const frontendKey =
            fid !== "" ? String(fid) : getFrontendName(p) || `prod_${idx}`;
          return totalAmount[frontendKey] || 0;
        }),
      ],
    ];

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      activeTab === "monthly" ? "Monthly Sales" : "Yearly Sales"
    );
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(
      new Blob([wbout], { type: "application/octet-stream" }),
      `${activeTab}_sales.xlsx`
    );
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-3 text-center text-md-start">
        📊 {activeTab === "monthly" ? "Monthly" : "Yearly"} Sales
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
              activeTab === "monthly" ? fetchMonthlySales : fetchYearlySales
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
                {products.map((p, idx) => {
                  const fid = getFrontendId(p);
                  const headerKey =
                    getFrontendName(p) ||
                    (fid !== "" ? String(fid) : `prod_${idx}`);
                  return <th key={headerKey}>{headerKey}</th>;
                })}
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
                    {products.map((p, idx) => {
                      const fid = getFrontendId(p);
                      const frontendKey =
                        fid !== ""
                          ? String(fid)
                          : getFrontendName(p) || `prod_${idx}`;
                      return (
                        <td key={frontendKey}>
                          {tableData[dateStr]?.[frontendKey] || 0}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}

              {/* Totals */}
              <tr className="fw-bold table-secondary">
                <td>Total Qty</td>
                {products.map((p, idx) => {
                  const fid = getFrontendId(p);
                  const frontendKey =
                    fid !== ""
                      ? String(fid)
                      : getFrontendName(p) || `prod_${idx}`;
                  return <td key={frontendKey}>{totals[frontendKey] || 0}</td>;
                })}
              </tr>

              <tr className="fw-bold table-success">
                <td>Total Amount (₹)</td>
                {products.map((p, idx) => {
                  const fid = getFrontendId(p);
                  const frontendKey =
                    fid !== ""
                      ? String(fid)
                      : getFrontendName(p) || `prod_${idx}`;
                  return (
                    <td key={frontendKey}>{totalAmount[frontendKey] || 0}</td>
                  );
                })}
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
