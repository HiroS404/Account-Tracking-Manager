import React from "react";
import { useNavigate } from "react-router-dom";
import { Users, ShieldCheck, BarChart3, LogIn, ArrowRight } from "lucide-react";

const HomePage = () => {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: "User Accounts",
      path: "/accounts",
      icon: <Users size={24} />,
      desc: "Manage client profiles and account status.",
      color: "bg-navy"
    },
   
    {
      title: "Data Analytics",
      path: "/analytics",
      icon: <BarChart3 size={24} />,
      desc: "Review system performance and logs.",
      color: "bg-navy"
    },
    {
      title: "System Login",
      path: "/login",
      icon: <LogIn size={24} />,
      desc: "Access secure administrative portal.",
      color: "bg-black"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-navy">
      {/* Hero Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="text-center mb-12 max-w-4xl">
          <h2 className="text-primary font-black tracking-[0.3em] uppercase text-xs mb-3">Central Command</h2>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-navy tracking-tighter leading-tight mb-4">
            Welcome, <span className="text-black">Administrator</span>
          </h1>
          <p className="text-gray-400 font-bold text-sm md:text-base max-w-xl mx-auto uppercase tracking-wide">
            this page is for testing links and pages not the final homepage. for smooth testing of pages
          </p>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-7xl">
          {menuItems.map((item, idx) => (
            <div
              key={idx}
              onClick={() => navigate(item.path)}
              className="group cursor-pointer relative bg-white p-8 border border-gray-100 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all duration-300 overflow-hidden"
            >
              <div className={`absolute top-0 right-0 w-16 h-16 ${item.color} opacity-5 -mr-4 -mt-4 rounded-full group-hover:scale-[12] transition-transform duration-700`} />
              
              <div className={`${item.color} text-white w-12 h-12 flex items-center justify-center mb-6 shadow-md relative z-10`}>
                {item.icon}
              </div>
              
              <h3 className="text-lg font-black text-navy mb-3 uppercase tracking-tight relative z-10">
                {item.title}
              </h3>
              
              <p className="text-xs text-gray-500 font-medium mb-6 leading-relaxed relative z-10">
                {item.desc}
              </p>

              <div className="flex items-center gap-2 text-primary font-black text-[10px] uppercase tracking-[0.2em] relative z-10">
                Enter Module <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-gray-100 bg-white">
        <p className="text-[9px] font-black text-gray-400 tracking-[0.4em] uppercase">
        </p>
      </footer>
    </div>
  );
};

export default HomePage;