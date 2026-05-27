import React from 'react';
import { X } from "lucide-react";

const EditAdminModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  formData, 
  setFormData, 
  editingAdmin,
  formError,      
  isSubmitting    
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-navy/90 backdrop-blur-sm flex items-center justify-center z-[100] p-6">
      <div className="bg-white w-full max-w-md rounded-none border-t-4 border-navy shadow-2xl p-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-xl font-black text-navy uppercase tracking-tight">Modify Access: {editingAdmin?.user_name}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-navy"><X size={24}/></button>
        </div>
        
        <form onSubmit={onSubmit} className="space-y-6">
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Email (Read Only)</p>
          <input disabled className="w-full border-b-2 border-gray-100 py-2 text-gray-400 font-bold text-sm bg-gray-50 cursor-not-allowed" value={formData.email} />
          {/* ADD THIS ERROR BLOCK HERE TOO */}
         {formError && (
  <div className="bg-red-50 border-l-4 border-red-500 p-3 mb-6">
    <p className="text-[11px] text-red-700 font-bold uppercase tracking-tight">
      {formError}
    </p>
  </div>
)}
          <input required placeholder="Username" className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm" 
            value={formData.user_name} onChange={(e) => setFormData({...formData, user_name: e.target.value})} />
          
          <input placeholder="New Password (Leave blank to keep current)" type="password" className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm" 
            value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
          
          <select className="w-full border-b-2 border-gray-100 py-2 outline-none focus:border-navy text-navy font-bold text-sm bg-transparent" 
            value={formData.access_level} onChange={(e) => setFormData({...formData, access_level: e.target.value})}>
            <option value="manager">ACCOUNT MANAGER</option>
            <option value="admin">ADMINISTRATOR</option>
          </select>

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-navy text-white py-4 font-black text-xs uppercase tracking-widest hover:bg-primary transition-all disabled:bg-gray-400"
          >
            {isSubmitting ? "Updating..." : "Update Credentials"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EditAdminModal;