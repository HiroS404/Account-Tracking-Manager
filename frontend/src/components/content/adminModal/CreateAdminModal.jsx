import React, { useState } from 'react'; // Added useState
import { X, Eye, EyeOff } from "lucide-react"; // Added Eye icons

const CreateAdminModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  formData, 
  setFormData, 
  formError, 
  isSubmitting 
}) => {
  // 1. Create local state for visibility
  const [showPassword, setShowPassword] = useState(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-navy/90 backdrop-blur-sm flex items-center justify-center z-[100] p-6">
      <div className="bg-white w-full max-w-md rounded-none border-t-4 border-primary shadow-2xl p-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-xl font-black text-navy uppercase tracking-tight">Create New User</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-navy"><X size={24}/></button>
        </div>
        
        <form onSubmit={onSubmit} className="space-y-6">
          {formError && (
            <div className="flex items-center gap-2 bg-red-50 border-l-4 border-red-500 p-3 mb-6 animate-in fade-in slide-in-from-top-1">
              <p className="text-[11px] text-red-700 font-bold uppercase tracking-tight">{formError}</p>
            </div>
          )}
          
          <input required placeholder="Email" className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm" 
            value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
          
          <input required placeholder="Username" className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm" 
            value={formData.user_name} onChange={(e) => setFormData({...formData, user_name: e.target.value})} />
          
          {/* 2. Password Container with Toggle Button */}
          <div className="relative w-full">
            <input 
              required 
              type={showPassword ? "text" : "password"} // Dynamic type
              placeholder="Password" 
              className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm pr-10" 
              value={formData.password} 
              onChange={(e) => setFormData({...formData, password: e.target.value})} 
            />
            <button
              type="button" // Critical: prevents form submission on click
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 hover:text-navy transition-colors"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
          
          <select className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm bg-transparent"
            value={formData.access_level} onChange={(e) => setFormData({...formData, access_level: e.target.value})}>
            <option value="manager">ACCOUNT MANAGER</option>
            <option value="admin">ADMINISTRATOR</option>
          </select>

          <button type="submit" disabled={isSubmitting}
            className={`w-full py-4 font-black text-xs uppercase tracking-widest transition-all shadow-lg 
              ${isSubmitting ? 'bg-gray-400 cursor-not-allowed' : 'bg-primary text-white hover:opacity-90 shadow-primary/20'}`}>
            {isSubmitting ? "Verifying..." : "Confirm Registration"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateAdminModal;