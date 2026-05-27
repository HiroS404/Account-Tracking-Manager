import { useState, useEffect} from "react";
import { useNavigate } from "react-router-dom"; // 1. Added for navigation
import { loginUser } from "../services/api";    // 2. Import your API service

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(""); // 3. Added for error feedback

  const navigate = useNavigate(); // Hook for redirection
useEffect(() => {
  const userString = localStorage.getItem("atm_user");
  if (userString) {
    try {
      const user = JSON.parse(userString);
      // Ensure the token exists before auto-navigating
      if (user && user.token) {
        if (user.access_level === "admin") {
          navigate("/admins", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }
    } catch (e) {
      localStorage.removeItem("atm_user"); // Clear corrupted data
    }
  }
}, [navigate]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(""); // Clear previous errors

    try {
      // 4. Call the real C++ backend
      const userData = await loginUser({ email, password });

      if (userData && userData.token) {
        // 5. Store user session
        localStorage.setItem("atm_user", JSON.stringify(userData));

        // 6. Role-Based Redirect Logic
        if (userData.access_level === "admin") {
          // console.log("Welcome, Administrator.");
          navigate("/admins"); // Redirect to Admin Page
        } else {
          // console.log("Accessing Tracking System...");
          navigate("/"); // Redirect to Tracking System
        }
      }
    } catch (err) {
      console.error("Login Error:", err);
      setError("Error: Invalid email or password."); // User-friendly error message
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Background and Ambient Effects remain the same... */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/background.png')",
          filter: "blur(2px)",
          transform: "scale(1.05)",
        }}
      />
      <div className="absolute inset-0 bg-black/30" />

      <div className="relative z-10 flex h-full w-full items-center justify-center">
        <div className="w-full max-w-md px-4">
          <div className="bg-white rounded-2xl shadow-2xl shadow-black overflow-hidden animate-fadeIn">
            <div className="h-2.5 bg-navy" />

            <div className="p-8 sm:p-10">
              {/* Logo Section */}
              <div className="text-center mb-8 animate-slideDown">
                <div className="w-20 h-20 mx-auto mb-6 rounded-2xl shadow-lg shadow-primary overflow-hidden transform transition-transform hover:scale-105">
                  <img src="/managemment.png" alt="Logo" className="w-full h-full object-cover" />
                </div>
                <h1 className="text-3xl font-bold text-navy">Account Tracker</h1>
                <p className="text-xs text-navy/60 tracking-widest mt-1">ACCESS PORTAL</p>
              </div>

              {/* 7. Error Message Display */}
              {error && (
                <div className="mb-6 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 text-xs font-bold uppercase animate-fadeIn">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6 animate-slideUp">
                <div>
                  <label className="block text-xs font-semibold text-navy/70 mb-2 uppercase">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full px-4 py-3 bg-navy/5 border-2 border-navy/10 rounded-lg focus:border-primary focus:bg-white focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy/70 mb-2 uppercase">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 bg-navy/5 border-2 border-navy/10 rounded-lg focus:border-primary focus:bg-white focus:outline-none transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-navy/40 hover:text-primary"
                    >
                      {showPassword ? "HIDE" : "SHOW"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-4 bg-navy text-white font-bold rounded-lg hover:bg-primary/90 transition disabled:opacity-50"
                >
                  {isLoading ? "AUTHENTICATING..." : "LOG IN"}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-navy/50">
                Authorized access only. Contact IT for support.
                
              </p>
              <p className="mt-6 text-center text-xs text-navy/50">
                DEV by Hiro
              </p>
            </div>
          </div>
        </div>
      </div>
     
    </div>
  );
}
