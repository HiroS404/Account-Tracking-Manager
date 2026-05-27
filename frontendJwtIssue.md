# JWT Authentication Fix Documentation

## Problem Summary

API requests were returning 401 Unauthorized errors despite users being logged in. The issue affected multiple endpoints including `/api/roles`, `/api/accounts`, and metrics endpoints.

## Root Cause

The 401 errors were **not** caused by Docker/nginx stripping headers. Instead, certain frontend components were **failing to include the JWT Authorization header** in their API requests.

### Evidence from Log Analysis

**Working Request (`/api/accounts/getAdmins`):**
- Frontend sent token: `hasAuth: true`
- Backend received token: `authLen: 184`, `prefix: "Bearer "`
- Response: `200 OK`

**Failing Requests (401 responses):**
- Backend received no Authorization header: `hasAuth: false`, `authLen: 0`, `prefix: "empty"`
- This confirmed the frontend was not sending the JWT for these specific requests

## Issues and Fixes

### 1. `/api/roles` (talentspage.jsx)

**Problem:**
```javascript
fetch('/api/roles', { 
  method: 'GET', 
  credentials: 'include' 
})
```
- No `Authorization` header was included in the fetch options

**Fix:**
```javascript
import { getAuthHeaders } from './api';

fetch('/api/roles', { 
  method: 'GET', 
  credentials: 'include',
  headers: getAuthHeaders()
})
```

### 2. `/api/accounts` (accountService.js)

**Problem:**
```javascript
axios.get(url, getAuthHeader())
```
- Axios expects the second argument to be a **config object**
- Headers must be nested under `config.headers`
- Passing the headers object directly meant the Authorization header was never sent

**Fix:**
```javascript
// For both getAccounts and getAccountById
axios.get(url, { headers: getAuthHeader() })
```

### 3. `/api/accounts` (useAccountMetrics.js)

**Problem:**
```javascript
fetch(currentUrl)
fetch(previousUrl)
```
- Both fetch calls had no headers at all

**Fix:**
```javascript
import { getAuthHeaders } from './api';

fetch(currentUrl, { headers: getAuthHeaders() })
fetch(previousUrl, { headers: getAuthHeaders() })
```

### 4. TestPage.jsx

**Problem:**
```javascript
fetch('/api/health')
fetch('/api/accounts')
```
- Test page requests were made without authentication
- This prevented the test page from working when logged in

**Fix:**
```javascript
import { getAuthHeaders } from './api';

fetch('/api/health', { headers: getAuthHeaders() })
fetch('/api/accounts', { headers: getAuthHeaders() })
```

### 5. api.js (Shared Utility)

**Change:**
- Exported `getAuthHeaders()` function so it can be imported and reused across components
- This ensures consistent authentication header formatting throughout the application

## Verification Steps

1. **Rebuild and run with Docker:**
   ```bash
   docker compose build frontend && docker compose up -d
   ```

2. **Test the fixes:**
   - Open http://localhost
   - Log in with valid credentials
   - Navigate to the Talents page (tests `/api/roles`)
   - Navigate to pages that use accounts or account metrics (tests `/api/accounts`)
   - Confirm there are no 401 errors
   - Verify data loads correctly

3. **Optional - Verify backend logs:**
   - Check debug logs to confirm `hasAuth: true` for all authenticated requests
   - Once confirmed, remove instrumentation/debug logging

## Debug Instrumentation

Debug logging has been added to both frontend and backend (via `DEBUG_LOG_PATH`) to trace authentication header presence. After verifying all fixes work correctly, this instrumentation can be removed.

## Key Takeaways

1. **Always include auth headers**: Any authenticated API request must include `headers: getAuthHeaders()`
2. **Axios config structure**: Remember that Axios requires `{ headers: {...} }` not just the headers object
3. **Consistent utilities**: Using shared functions like `getAuthHeaders()` prevents inconsistencies
4. **Test thoroughly**: Check all API calls, including test pages and utility components

## Files Modified

- `frontend/src/pages/talentspage.jsx`
- `frontend/src/services/accountService.js`
- `frontend/src/hooks/useAccountMetrics.js`
- `frontend/src/pages/TestPage.jsx`
- `frontend/src/api.js` (exported getAuthHeaders)