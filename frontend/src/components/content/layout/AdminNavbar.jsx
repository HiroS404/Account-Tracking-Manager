import React, { useState, useEffect, useMemo } from "react"; // Added useState and useMemo here
import { ref, onValue, remove } from "firebase/database";
import { rtdb } from "../../../services/firebase";
import { useNavigate, Link } from "react-router-dom";
import { LogOut, User, LayoutDashboard, ChevronDown } from "lucide-react";
import logoImg from "../../../assets/managemment.png"; // Updated logo path

const AdminNavbar = () => {
  const navigate = useNavigate();
  
  // 1. ADD THIS BACK: Needed for the dropdown menu UI
  const [open, setOpen] = useState(false); 

  const userString = localStorage.getItem("atm_user");

  // 2. Optimized Parse logic
  const user = useMemo(() => {
    try {
      return userString ? JSON.parse(userString) : null;
    } catch (e) {
      return null;
    }
  }, [userString]);

  // 3. Keep both variables for the UI
  const userName = user?.user_name || "Administrator";
  const userRole = user?.access_level || ""; // Added this back from the merge

  // 4. Your Firebase Kill-switch logic
  useEffect(() => {
    const userId = user?.user_id?.toString(); 
    if (!userId) return;

    const logoutRef = ref(rtdb, `logouts/${userId}`);

    const unsubscribe = onValue(logoutRef, (snapshot) => {
      if (snapshot.exists()) {
        remove(logoutRef); 
        localStorage.removeItem("atm_user");
        window.location.href = "/login";
      }
    }, (error) => {
      console.error("Firebase Security Error:", error.message);
    });

    return () => unsubscribe();
  }, [user?.user_id, navigate]);

  const handleLogout = () => {
    localStorage.removeItem("atm_user"); 
    navigate("/login"); 
  };
  return (
    <nav className="fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-1 flex justify-between items-center">

        {/* Left Section */}
        <div className="flex items-center gap-3">
          <div className="w-[80px] h-[80px] flex items-center justify-center overflow-hidden shrink-0">
            <img src={logoImg} alt=" Logo" className="min-w h-12   object-contain" />
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xl font-black tracking-tighter uppercase border-r border-gray-300 pr-4 leading-none text-slate-800">
              Admin Dashboard
            </span>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-6">

          <Link
            to="/"
            className="flex items-center gap-2 text-[10px] font-bold text-gray-500 hover:text-blue-600 hover:bg-blue-50 transition-all border border-gray-200 px-3 py-2 rounded uppercase tracking-wider"
          >
            <LayoutDashboard size={14} />
            Account Tracking System
          </Link>

          {/* User Dropdown */}
          <div className="relative">
            <button
              onClick={() => setOpen(!open)}
              className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              <User size={16} className="text-red-600" />
              <div className="text-right">
                <p className="text-sm font-bold">{userName.toUpperCase()}</p>
                <p className="text-[10px] text-gray-400 uppercase tracking-widest">
                  {userRole.replace("_", " ")}
                </p>
              </div>
              <ChevronDown size={16} />
            </button>

            {open && (
              <div className="absolute right-0 top-14 w-52 bg-white border rounded-xl shadow-lg overflow-hidden z-50">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;