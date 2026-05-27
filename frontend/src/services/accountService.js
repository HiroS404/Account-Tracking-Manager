import axios from 'axios';

//expected api from backend are
// http://localhost/api/accounts  and http://localhost/api/accounts/{id}

//setup start here

const BASE_URL = 'http://localhost/api';

// Get the token once for this file
// 1. JWT Helper: Get the token from storage
// this is required for all APIs
const getAuthHeader = () => {
  const user = JSON.parse(localStorage.getItem("atm_user"));
  const token = user?.token;
  
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

/**
 * Fetch ALL accounts (for the table)
 */
export const getAccounts = async () => {
  try {
    const response = await axios.get(`${BASE_URL}/accounts`, { headers: getAuthHeader() });
    return response.data;
  } catch (error) {
    console.error("Error fetching all accounts:", error);
    throw error;
  }
};

/**
 * Fetch ONE specific account by ID
 * Usage: getAccountById(4)
 */
export const getAccountById = async (id) => {
  try {
    const response = await axios.get(`${BASE_URL}/accounts/${id}`, { headers: getAuthHeader() });
    // Usually, this returns just the single object: { account_id: 4, ... }
    return response.data;
  } catch (error) {
    console.error(`Error fetching account ${id}:`, error);
    throw error;
  }
};