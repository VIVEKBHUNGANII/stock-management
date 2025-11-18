import axios from "axios";

const API = axios.create({
  // baseURL: "http://localhost:5000",
  baseURL: "https://oracleapex.com/ords/xxmanagesale/PSM",
});

//  Companies
export const getCompanies = () => API.get("/company");
export const addCompany = (data) => API.post("/company", data);

//  Products (company-wise)
export const getProductsByCompany = (companyId) =>
  API.get(`/product/${companyId}`);

export const addProduct = (data) => API.post("/product", data);

export const deleteProduct = (productId) =>
  API.delete(`/product/delete/${productId}`);

//  Sales (with company support)
export const addSale = (data) => API.post("/sale", data);

export const getMonthlySalesByProduct = (companyId, year, month, productId) =>
  API.get(`/sales/monthly/${year}/${month}/${productId}/${companyId}`);

export const getMonthlySales = (companyId) =>
  // API.get(`/monthly/sale/${companyId}`);
  API.get(`/monthly/sale/NOV 2025/121`);

export const getYearlySales = (year, companyId) =>
  API.get(`/sales/yearly/${year}/${companyId}/details`);

//  Returns (with company support)
export const updateReturn = (data) => API.post("/return", data);

export const getMonthlyReturns = (year, month, companyId) =>
  API.get(`/returns/monthly/${year}/${month}/${companyId}`);

export const getMonthlyReturnsByProduct = (year, month, productId, companyId) =>
  API.get(`/returns/monthly/${year}/${month}/${productId}/${companyId}`);

export const getYearlyReturnsDetails = (year, companyId) =>
  API.get(`/returns/yearly/${year}/${companyId}/details`);

// my backend apis

// export const getCompanies = () => API.get("/companies");

// export const addCompany = (data) => API.post("/companies", data);

// export const getProductsByCompany = (companyId) =>
//   API.get(`/products/${companyId}`);

// export const addProduct = (data) => API.post("/products", data);

// export const deleteProduct = (productId) =>
//   API.delete(`/products/${productId}`);

// export const addSale = (data) => API.post("/sales/update", data);

// export const getMonthlySalesByProduct = (companyId, year, month, productId) =>
//   API.get(`/sales/monthly/${year}/${month}/${productId}/${companyId}`);

// export const getMonthlySales = (year, month, companyId) =>
//   API.get(`/sales/monthly/${year}/${month}/${companyId}/`);

// export const getYearlySales = (year, companyId) =>
//   API.get(`/sales/yearly/${year}/${companyId}/details`);

// //  Returns (with company support)
// export const updateReturn = (data) => API.post("/returns/update", data);

// export const getMonthlyReturns = (year, month, companyId) =>
//   API.get(`/returns/monthly/${year}/${month}/${companyId}`);

// export const getMonthlyReturnsByProduct = (year, month, productId, companyId) =>
//   API.get(`/returns/monthly/${year}/${month}/${productId}/${companyId}`);

// export const getYearlyReturnsDetails = (year, companyId) =>
//   API.get(`/returns/yearly/${year}/${companyId}/details`);
