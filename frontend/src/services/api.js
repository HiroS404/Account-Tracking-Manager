const BASE_URL = "http://localhost/api";

// 1. JWT Helper: Get the token from storage
// this is required for all APIs
export const getAuthHeaders = () => {
  const user = JSON.parse(localStorage.getItem("atm_user"));
  const token = user?.token;
  
  const headers = { "Content-Type": "application/json" };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

// 2. Fetch Admins
export const getAdmins = async () => {
  const headers = getAuthHeaders();
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/87d4872d-e96a-4267-8f7d-53d479a36718',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api.js:getAdmins',message:'before fetch',data:{hasAuth:!!headers['Authorization']},timestamp:Date.now(),hypothesisId:'H2'})}).catch(()=>{});
  // #endregion
  const response = await fetch(`${BASE_URL}/admins`, {
    headers,
  });
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/87d4872d-e96a-4267-8f7d-53d479a36718',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api.js:getAdmins',message:'after fetch',data:{status:response.status},timestamp:Date.now(),hypothesisId:'H4'})}).catch(()=>{});
  // #endregion
  if (response.status === 401) handleAuthError();
  if (!response.ok) throw new Error("Failed to fetch admins");
  return await response.json();
};

// 3. Create Admin
export const createAdmin = async (adminData) => {
  const response = await fetch(`${BASE_URL}/admins`, {
    method: "POST",
    headers: getAuthHeaders(), // Now uses JWT instead of just ID
    body: JSON.stringify(adminData),
  });

  if (response.status === 401) handleAuthError();
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Failed to create admin");
  }
  return await response.json();
};

// 4. Delete Admin
export const deleteAdmin = async (id) => {
  const response = await fetch(`${BASE_URL}/admins/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  if (response.status === 401) handleAuthError();
  if (!response.ok) throw new Error("Failed to delete admin");
  return true;
};

// 5. Update Admin
export const updateAdmin = async (id, adminData) => {
  const response = await fetch(`${BASE_URL}/admins/${id}`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(adminData),
  });

  if (response.status === 401) handleAuthError();
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || "Update failed");
  }
  return response.json();
};

// 6. Login (No token needed yet, as we are asking for one)
export const loginUser = async (credentials) => {
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/87d4872d-e96a-4267-8f7d-53d479a36718',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api.js:loginUser',message:'login request start',data:{url:`${BASE_URL}/login`},timestamp:Date.now(),hypothesisId:'A',runId:'login-504'})}).catch(()=>{});
  // #endregion
  const response = await fetch(`${BASE_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials)
  });

  if (!response.ok) {
    const errorData = await response.text();
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/87d4872d-e96a-4267-8f7d-53d479a36718',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api.js:loginUser',message:'login request failed',data:{status:response.status,statusText:response.statusText,bodySnippet:errorData?.slice(0,200)},timestamp:Date.now(),hypothesisId:'B',runId:'login-504'})}).catch(()=>{});
    // #endregion
    throw new Error(errorData || 'Login failed');
  }

  return await response.json();
};

// Helper to handle expired tokens
const handleAuthError = () => {
  localStorage.removeItem("atm_user");
  window.location.href = "/login";
};