import React from "react";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";


// Pages
import AccountsPage from "./pages/accountpage"; // Check spelling: acountpage vs accountspage
import LoginPage from "./pages/loginpage";
import AnalyticsPage from "./pages/analyticspage";
import AdminPage from "./pages/adminpage";
import HomePage from "./pages/Home";
import TalentsPage from "./pages/talentspage";
// Components
import Navbar from "./components/content/layout/Navbar"; //sensitive case
import PayrollCalculator  from "./pages/PayrollCalculator";

// --- SECURITY COMPONENT ---
const ProtectedRoute = ({ allowedRoles, children }) => {
  // use this for dev mode same with backend
  
  // --- UPDATED BYPASS START ---
  // if (import.meta.env.DEV) {
  //   const devUser = {
  //     user_name: "USER (Developer Mode)",
  //     access_level: "ADMIN", // Give the dev full access
  //     email: "dev@local.test"
  //   };
    
  //   if (!localStorage.getItem("atm_user")) {
  //     localStorage.setItem("atm_user", JSON.stringify(devUser));
  //   }

  //   return children;
  // }
  // --- BYPASS END ---


  const userString = localStorage.getItem("atm_user");
  const user = userString ? JSON.parse(userString) : null;

  //  If not logged in, go to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  //  Check Role 
  const userRole = user.access_level?.toUpperCase();
  const roles = allowedRoles.map(role => role.toUpperCase());

  if (allowedRoles && !roles.includes(userRole)) {
    // If not authorized, send them back to Home 
    return <Navigate to={userRole === "ADMIN" ? "/admins" : "/"} replace />;
  }

  return children;
};

// --- GENERAL LAYOUT (Includes Standard Navbar) ---
function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="pt-20">
        <Outlet />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* PUBLIC: Login Page */}
        <Route path="/login" element={<LoginPage />} />

        {/* PROTECTED: Admin-Only (AdminNavbar is inside AdminPage) */}
        <Route 
          path="/admins" 
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]}>
              <AdminPage />
            </ProtectedRoute>
          } 
        />

        {/* PROTECTED: General Pages (Includes Admin for "System View") */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute allowedRoles={["ADMIN", "MANAGER", "ACCOUNT_MANAGER", "FINANCE", "OPERATION", "SALES_DIRECTOR"]}>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AnalyticsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="talents" element={<TalentsPage />} />
          <Route path="calculator" element={<PayrollCalculator />} />
        </Route>

        {/* Catch-all: Redirect to Login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}