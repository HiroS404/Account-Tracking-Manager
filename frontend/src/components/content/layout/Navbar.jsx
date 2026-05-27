import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { LogOut, User, ShieldCheck, ChevronDown } from "lucide-react";
import { ref, onValue, remove } from "firebase/database"; // Logic added
import { rtdb } from "../../../services/firebase"; // Logic added
import logoImg from "../../../assets/managemment.png";

export default function Navbar() {
   const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [atTop, setAtTop] = useState(true);

  // --- NEW LOGIC: AUTH DATA ---
  const userString = localStorage.getItem("atm_user");
  
  const user = useMemo(() => {
    try {
      return userString ? JSON.parse(userString) : null;
    } catch (e) {
      return null;
    }
  }, [userString]);

  const userName = user?.user_name || "User";
  const userRole = user?.access_level || "";

  // --- NEW LOGIC: KILL-SWITCH LISTENER ---
  useEffect(() => {
    const userId = user?.user_id?.toString();
    if (!userId) return;

    const logoutRef = ref(rtdb, `logouts/${userId}`);

    const unsubscribe = onValue(logoutRef, (snapshot) => {
      if (snapshot.exists()) {
        remove(logoutRef); 
        localStorage.removeItem("atm_user");
        window.location.href = "/login"; // Hard reset to clear memory
      }
    });

    return () => unsubscribe();
  }, [user?.user_id]);

  // --- EXISTING SCROLL LOGIC (UNTOUCHED) ---
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setAtTop(false);
      } else {
        setAtTop(true);
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("atm_user");
    navigate("/login");
  };

  // This tells the navbar: If I am on '/', I am effectively on '/analytics'
const isActive = (path) => {
   const current = location.pathname;
  if (path === '/analytics' && location.pathname === '/') return true;
   if (path === "/accounts" && current.startsWith("/calculator")) return true;
  return current === path;
};
  return (
    <nav 
      className={`fixed top-0 left-0 right-0 bg-white border-b border-gray-200 z-50 shadow-sm transition-all duration-500 ease-in-out ${
        atTop ? "translate-y-0 opacity-100" : "-translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      {/* Container with matching margins to content */}
      <div className="mx-4 md:mx-8 lg:mx-12 px-6 py-2">
        <div className="flex items-center justify-between">

          {/* LEFT — Logo & Brand */}
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 shrink-0">
              <img
                src={logoImg}
                alt="Logo"
                className="min-w h-12 object-contain"
              />
            </div>
            <h1 className="text-lg font-black text-[#13123F] leading-tight">
              Account <span className="text-black">Tracking System</span>
            </h1>
          </div>

          {/* CENTER — Navigation Links */}
          <div className="hidden md:flex gap-4">
            <Link 
              to="/analytics" 
              className={`nav-link font-bold text-sm transition-all px-4 py-2 rounded-lg ${
                isActive('/analytics') 
                  ? 'bg-red-600 text-white shadow-md' 
                  : 'text-gray-700 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              Analytics
            </Link>
            
            <Link 
              to="/accounts" 
              className={`nav-link font-bold text-sm transition-all px-4 py-2 rounded-lg ${
                isActive('/accounts') 
                  ? 'bg-red-600 text-white shadow-md' 
                  : 'text-gray-700 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              Accounts
            </Link>
            
            <Link 
              to="/talents" 
              className={`nav-link font-bold text-sm transition-all px-4 py-2 rounded-lg ${
                isActive('/talents') 
                  ? 'bg-red-600 text-white shadow-md' 
                  : 'text-gray-700 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              Talents
            </Link>
          </div>

          {/* RIGHT — User Dropdown */}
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

            {/* DROPDOWN */}
            {open && (
              <div className="absolute right-0 top-14 w-52 bg-white border rounded-xl shadow-lg overflow-hidden z-50">
                {userRole === "admin" && (
                  <Link
                    to="/admins"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-4 py-3 text-sm hover:bg-gray-100"
                  >
                    <ShieldCheck size={16} className="text-yellow-500" />
                    Admin Panel
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}