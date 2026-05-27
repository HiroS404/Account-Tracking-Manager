import React, { useEffect, useState } from "react";
import { ref, set } from "firebase/database";
import { rtdb } from "../services/firebase";
import { getAdmins, createAdmin, deleteAdmin, updateAdmin } from "../services/api";
import { UserPlus, Search, Edit2, Trash2, ShieldCheck, Users, Briefcase, X } from "lucide-react";
import AdminNavbar from "../components/content/layout/AdminNavbar";
import CreateAdminModal from "../components/content/adminModal/CreateAdminModal";
import EditAdminModal from "../components/content/adminModal/EditAdminModal";
const ROLE_LABELS = {
  MANAGER: "General Manager",
  ACCOUNT_MANAGER: "manager",
  FINANCE: "Finance",
  OPERATION: "Operations",
  SALES_DIRECTOR: "Sales Director",
  ADMIN: "admin",
};

const AdminPage = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  //search
  const [searchTerm, setSearchTerm] = useState("");
  
  // Logic: Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ 
    email: "", 
    user_name: "", 
    password: "", 
    access_level: "manager" 
  });

  // confirmation modals
const [showSuccessModal, setShowSuccessModal] = useState(false);
const [successType, setSuccessType] = useState("create");
const [deleteConfirm, setDeleteConfirm] = useState({ show: false, id: null });
// edit modal
const [isEditModalOpen, setIsEditModalOpen] = useState(false);
const [editingAdmin, setEditingAdmin] = useState(null); // Stores the user being edited

const [formError, setFormError] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false)

  // Logic: Fetch Data
  const fetchAdmins = async () => {
  try {
    const data = await getAdmins();
    // Ensure data is an array before setting
    setAdmins(Array.isArray(data) ? data : []);
  } catch (err) { 
    console.error("Fetch error:", err); //error handlind
    setFormError("Connection to server failed.");
  } finally { 
    setLoading(false); 
  }
};

  useEffect(() => { fetchAdmins(); }, []);

  // Logic: Create users Handler
const handleCreate = async (e) => {
  e.preventDefault();
  setFormError("");      // Clear previous errors
  setIsSubmitting(true); // Start loading state

  try {
    await createAdmin(formData);
    setIsModalOpen(false);
    setFormData({ email: "", user_name: "", password: "", access_level: "manager" });
    await fetchAdmins();
    setSuccessType("create");
    setShowSuccessModal(true);
  } catch (err) {
    // Set the specific error message from C++ to our state
    setFormError(err.message);
  } finally {
    setIsSubmitting(false); // Stop loading regardless of outcome
  }
};

const handleEditClick = (admin) => {
  setEditingAdmin(admin);
  setFormData({
    email: admin.email,
    user_name: admin.user_name, // Changed from username
    password: "", 
    access_level: admin.access_level // Changed from role_type
  });
  setIsEditModalOpen(true);
};
// Logic: Update Handler with Self-Demotion Protection
const loggedInUser = JSON.parse(localStorage.getItem("atm_user"));

const handleUpdate = async (e) => {
  e.preventDefault();
  setFormError("");
  setIsSubmitting(true);

  const updatePayload = { ...formData };// Only send password if the field isn't empty
  if (!updatePayload.password) {
    delete updatePayload.password; // Don't overwrite with empty string
  }
if (editingAdmin.user_id === loggedInUser.user_id && formData.access_level !== "admin") {
    setFormError("You cannot demote yourself. Another Admin must change your role.");
    return;
  }
  try {
    // Changed: editingAdmin.id editingAdmin.user_id
    await updateAdmin(editingAdmin.user_id, updatePayload); 

     // --- ADD THIS FIREBASE PING ---
    // This creates a signal that the Navbar will see
    await set(ref(rtdb, `logouts/${editingAdmin.user_id}`), {
      updatedAt: Date.now(),
      action: "UPDATE"
    });
    // console.log("Firebase signal sent successfully!");
    // -------
    setIsEditModalOpen(false);
    await fetchAdmins();
    setSuccessType("edit");
    setShowSuccessModal(true);
  } catch (err) {
    setFormError(err.message); 
  } finally {
    setIsSubmitting(false);
  }
};
 // Logic: Delete Confirmation Trigger
const confirmDeletion = (id) => {
  setDeleteConfirm({ show: true, id });
};

// Logic: Final Delete Handler
// Logic: Final Delete Handler
const handleFinalDelete = async () => {
  const targetId = deleteConfirm.id; // Capture the ID clearly

  if (!targetId) return;

  try {
    // 1. Send Firebase Ping FIRST 
    // This ensures the signal is sent while the user still exists in the local state
    await set(ref(rtdb, `logouts/${targetId}`), {
      updatedAt: Date.now(),
      action: "DELETE"
    });

    // 2. Call the API to delete from your C++ backend
    await deleteAdmin(targetId);

    // 3. Update local UI state
    setAdmins(prevAdmins => prevAdmins.filter(a => a.user_id !== targetId));
    setDeleteConfirm({ show: false, id: null });

  } catch (err) { 
    console.error("Delete failed:", err);
    alert("Delete failed"); 
  }
};

//handle form clear
const handleOpenCreateModal = () => {
  // Clear the form data so placeholders show up
  setFormData({ 
    email: "", 
    user_name: "", 
    password: "", 
    access_level: "manager" 
  });
  setFormError(""); // Clear any old error messages
  setIsModalOpen(true); // Now open the modal
};

  const stats = [
  { 
    label: "Total Active Users", 
    count: admins.filter(a => a.is_active).length, 
    icon: <ShieldCheck className="w-5 h-5 text-primary" /> 
  },
  { 
    label: "Administrators", 
    count: admins.filter(a => a.access_level === 'admin').length, // Changed
    icon: <Users className="w-5 h-5 text-primary" /> 
  },
  {
    label: "Account Managers",
    count: admins.filter(a => a.access_level !== 'admin').length,
    icon: <Briefcase className="w-5 h-5 text-primary" />
  },
];

  if (loading) return (
    <div className="flex justify-center items-center h-screen bg-white">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-navy relative pt-[90px] px-8 md:px-16 pb-10">
      <AdminNavbar />

      <div>
          <header className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <h1 className="text-4xl font-black text-navy tracking-tight">Admin Control Panel</h1>
              <p className="text-gray-400 font-medium mt-1 uppercase text-xs tracking-widest">Company / User Management</p>
            </div>
            <button 
  onClick={handleOpenCreateModal}
  className="flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-sm hover:opacity-90 transition-all font-bold text-xs tracking-widest shadow-lg shadow-primary/20"
>
  <UserPlus size={16} /> CREATE NEW USER
</button>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {stats.map((stat, idx) => (
              <div key={idx} className="bg-white p-8 rounded-none border-l-4 border-primary shadow-sm flex flex-col gap-2">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-gray-400 tracking-[0.2em] uppercase">{stat.label}</span>
                  {stat.icon}
                </div>
                <span className="text-6xl font-black text-navy">{stat.count}</span>
              </div>
            ))}
          </div>

          <div className="bg-white shadow-xl rounded-sm overflow-hidden border border-gray-100">
            <div className="p-6 bg-navy flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-white text-sm font-black uppercase tracking-widest">Existing Accounts</h2>
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input type="text" placeholder="Search Accounts..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-sm text-white text-xs focus:bg-white focus:text-navy outline-none transition-all placeholder:text-gray-500"/>

              </div>
            </div>

           <div className="overflow-x-auto">
  <table className="w-full text-left">
    <thead>
      <tr className="text-[10px] uppercase tracking-[0.15em] text-gray-400 border-b border-gray-100 bg-gray-50/50">
        <th className="px-8 py-5 font-bold">Accounts</th>
        <th className="px-8 py-5 font-bold text-center">Current Role</th>
        <th className="px-8 py-5 font-bold text-center">Access Status</th> 
        <th className="px-8 py-5 font-bold text-right">Management Actions</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-gray-100">
  {admins
    .filter((admin) => {
  const term = searchTerm.toLowerCase();
  return (
    admin.email?.toLowerCase().includes(term) ||
    admin.user_name?.toLowerCase().includes(term) || // Changed
    admin.access_level?.toLowerCase().includes(term) || // Changed
    admin.user_id.toString().includes(term) // Changed
  );
})
    .map((admin) => (
  <tr key={admin.user_id} className="hover:bg-gray-50 transition-colors group"> 
    <td className="px-8 py-6">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-navy rounded-sm flex items-center justify-center text-white font-bold text-lg">
         
          {admin.user_name?.charAt(0).toUpperCase()} 
        </div>
        <div>
          
          <div className="font-bold text-navy text-sm">{admin.user_name}</div> 
          <div className="text-[10px] text-gray-400 font-mono tracking-tighter">
            UID:{admin.user_id} 
          </div>
        </div>
      </div>
    </td>

    <td className="px-8 py-6 text-center">
      <span className="px-4 py-1.5 border-2 border-navy text-navy text-[10px] font-black rounded-sm uppercase inline-block min-w-[100px]">
        {ROLE_LABELS[admin.access_level] || admin.access_level}
      </span>
    </td>

    <td className="px-8 py-6 text-center">
  <div className="flex flex-col items-center justify-center gap-1">
    <div className="flex items-center gap-2">
      {/* Green dot only if accessed in the last 10 minutes, otherwise gray */}
      <span className={`w-2 h-2 rounded-full ${
        (new Date() - new Date(admin.last_access)) < 600000 
        ? 'bg-green-500 animate-pulse' 
        : 'bg-slate-300'
      }`}></span>
      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
        Last Access
      </span>
    </div>
    <span className="text-xs font-medium text-slate-700">
      {admin.last_access ? new Date(admin.last_access).toLocaleString() : 'Never'}
    </span>
  </div>
</td>

    <td className="px-8 py-6">
      <div className="flex justify-end gap-3">
        <button
          onClick={() => handleEditClick(admin)}
          disabled={admin.user_id === loggedInUser.user_id}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-navy text-[10px] font-black rounded-sm hover:bg-navy hover:text-white  uppercase disabled:opacity-30 disabled:cursor-not-allowed transition-colors "
        >
          <Edit2 size={12} /> Edit
        </button>
        <button 
  onClick={() => confirmDeletion(admin.user_id)}
  disabled={admin.user_id === loggedInUser.user_id}
  className="flex items-center gap-2 text-xs font-semibold text-red-600 hover:text-red-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
>
  <Trash2 size={14} /> 
  <span>Delete</span>
</button>
      </div>
    </td>
  </tr>
))}
    
 
  {admins.length > 0 && admins.filter(a => 
      a.email?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      a.user_name?.toLowerCase().includes(searchTerm.toLowerCase())
    ).length === 0 && (
    <tr>
      <td colSpan="4" className="py-20 text-center">
        <p className="text-gray-400 font-bold uppercase text-[10px] tracking-[0.2em]">No accounts match "{searchTerm}"</p>
      </td>
    </tr>
  )}
</tbody>
  </table>
</div>
          </div>
        </div>

      <CreateAdminModal 
  isOpen={isModalOpen}
  onClose={() => setIsModalOpen(false)}
  onSubmit={handleCreate}
  formData={formData}
  setFormData={setFormData}
  formError={formError}
  isSubmitting={isSubmitting}
/>

       
{showSuccessModal && (
  <div className="fixed inset-0 bg-navy/90 backdrop-blur-sm flex items-center justify-center z-[110] p-6">
    <div className="bg-white w-full max-w-sm text-center p-10 border-t-4 border-green-500 shadow-2xl">
      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <ShieldCheck size={32} />
      </div>
      <h2 className="text-2xl font-black text-navy uppercase mb-2">{successType === "edit" ? "Update Successful" : "Registration Successful"}</h2>
      <p className="text-gray-500 text-sm mb-8 font-medium">{successType === "edit" ? "User's credentials have been updated." : "New user has been authorized and added to the system."}</p>
      <button 
        onClick={() => setShowSuccessModal(false)}
        className="w-full bg-navy text-white py-3 font-black text-xs uppercase tracking-widest hover:bg-primary transition-all"
      >
        Continue
      </button>
    </div>
  </div>
)}

{deleteConfirm.show && (
  <div className="fixed inset-0 bg-navy/90 backdrop-blur-sm flex items-center justify-center z-[110] p-6">
    <div className="bg-white w-full max-w-sm p-10 border-t-4 border-primary shadow-2xl">
      <h2 className="text-xl font-black text-navy uppercase mb-4 tracking-tight">Security Alert</h2>
      <p className="text-gray-500 text-sm mb-8 leading-relaxed font-medium">
        You are about to <span className="text-primary font-bold underline text-xs">TERMINATE</span> system access for UID: <span className="font-mono text-navy font-bold">{deleteConfirm.id}</span>. This action is recorded in the audit logs.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <button 
          onClick={() => setDeleteConfirm({ show: false, id: null })}
          className="bg-gray-100 text-navy py-3 font-black text-xs uppercase tracking-widest hover:bg-gray-200 transition-all"
        >
          Cancel
        </button>
        <button 
          onClick={handleFinalDelete}
          className="bg-primary text-white py-3 font-black text-xs uppercase tracking-widest hover:opacity-90 transition-all shadow-lg shadow-primary/20"
        >
          Continue
        </button>
      </div>
    </div>
  </div>
)}
<EditAdminModal 
  isOpen={isEditModalOpen}
  onClose={() => {
    setIsEditModalOpen(false);
    setFormError(""); // Reset error on close
  }}
  onSubmit={handleUpdate}
  formData={formData}
  setFormData={setFormData}
  editingAdmin={editingAdmin}
  formError={formError}      // Passing the state from AdminPage
  isSubmitting={isSubmitting} // Passing the state from AdminPage
/>
    </div>
  );
};

export default AdminPage;