"use client";

import { useState, useMemo } from "react";
import { useStore, ROLE_PERMISSIONS } from "@/context/StoreContext";
import { Modal, ConfirmDialog } from "@/components/Modal";
import type { StaffMember, StaffRole, PermissionKey } from "@/types";

const ROLES: StaffRole[] = ["admin", "manager", "cashier", "waiter", "chef", "host", "security"];

interface StaffForm {
  name: string;
  email: string;
  phone: string;
  role: StaffRole;
  password: string;
  status: "active" | "inactive";
}

const EMPTY_FORM: StaffForm = {
  name: "",
  email: "",
  phone: "",
  role: "cashier",
  password: "",
  status: "active",
};

function validate(form: StaffForm, staffList: StaffMember[], editingId: number | null): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (!form.email.trim()) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    errors.email = "Invalid email format";
  const dup = staffList.find(
    (s) =>
      s.email.toLowerCase() === form.email.trim().toLowerCase() &&
      s.id !== editingId
  );
  if (dup) errors.email = "Email already in use";
  if (!editingId && !form.password) errors.password = "Password is required for new staff";
  if (form.password && form.password.length < 6)
    errors.password = "Minimum 6 characters";
  if (!ROLES.includes(form.role)) errors.role = "Invalid role";
  return errors;
}

function RoleBadge({ role }: { role: StaffRole }) {
  const colors: Record<StaffRole, string> = {
    admin: "bg-purple-100 text-purple-700",
    manager: "bg-blue-100 text-blue-700",
    cashier: "bg-gray-100 text-gray-600",
    waiter: "bg-emerald-100 text-emerald-700",
    chef: "bg-amber-100 text-amber-700",
    host: "bg-cyan-100 text-cyan-700",
    security: "bg-red-100 text-red-700",
  };
  return (
    <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${colors[role] || colors.cashier}`}>
      {role}
    </span>
  );
}

function PermissionsList({ role }: { role: StaffRole }) {
  const perms = ROLE_PERMISSIONS[role] || {};
  const granted = Object.entries(perms)
    .filter(([, v]) => v)
    .map(([k]) => k);
  return (
    <div className="flex flex-wrap gap-1">
      {granted.map((p) => (
        <span key={p} className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded capitalize">
          {p.replace(/([A-Z])/g, " $1").trim()}
        </span>
      ))}
    </div>
  );
}

export default function StaffPage() {
  const {
    staffList,
    addStaff,
    updateStaff,
    deleteStaff,
    currentUser,
    hasPermission,
  } = useStore();

  if (!hasPermission("staff")) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Access Denied</h2>
          <p className="text-sm text-gray-500">You do not have permission to view this page.</p>
        </div>
      </div>
    );
  }

  const canManage = hasPermission("manageStaff");

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<StaffForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirmDelete, setConfirmDelete] = useState<StaffMember | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{ staff: StaffMember; newStatus: "active" | "inactive" } | null>(null);
  const [viewPerms, setViewPerms] = useState<StaffMember | null>(null);

  const filtered = useMemo(() => {
    let list = [...staffList];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      );
    }
    if (filterRole !== "all") list = list.filter((s) => s.role === filterRole);
    if (filterStatus !== "all") list = list.filter((s) => s.status === filterStatus);
    return list;
  }, [staffList, search, filterRole, filterStatus]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (staff: StaffMember) => {
    setEditingId(staff.id);
    setForm({
      name: staff.name,
      email: staff.email,
      phone: staff.phone || "",
      role: staff.role,
      password: "",
      status: staff.status || "active",
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = () => {
    const errs = validate(form, staffList, editingId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const data: Partial<StaffMember> & { password?: string; createdAt?: string } = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      role: form.role,
      status: form.status,
    };
    if (form.password) {
      data.password = form.password;
    }
    if (editingId) {
      updateStaff(editingId, data);
    } else {
      data.createdAt = new Date().toISOString();
      addStaff(data);
    }
    setModalOpen(false);
  };

  const handleToggleStatus = (staff: StaffMember) => {
    const newStatus: "active" | "inactive" = staff.status === "active" ? "inactive" : "active";
    setConfirmToggle({ staff, newStatus });
  };

  const set = (key: keyof StaffForm, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const inputCls = (err?: string) =>
    `w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow ${
      err ? "border-red-300 bg-red-50" : "border-gray-200"
    }`;

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1 w-full">
          <div className="relative flex-1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select value={filterRole} onChange={(e) => setFilterRole(e.target.value)} className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All Roles</option>
            {ROLES.map((r) => <option key={r} value={r} className="capitalize">{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        {canManage && (
          <button
            onClick={openAdd}
            className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            Add Staff
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">{filtered.length} staff member{filtered.length !== 1 ? "s" : ""}</p>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Phone</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Role</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Created</th>
                {canManage && <th className="text-center px-4 py-3 font-medium text-gray-500 w-32">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((staff) => {
                const isSelf = staff.id === currentUser.id;
                return (
                  <tr key={staff.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <span className="text-blue-600 font-semibold text-xs">{staff.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-gray-900 truncate block">
                            {staff.name}
                            {isSelf && <span className="text-[10px] text-blue-500 ml-1">(You)</span>}
                          </span>
                          <span className="text-xs text-gray-400 sm:hidden">{staff.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="text-gray-600">{staff.email}</span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-gray-500">{staff.phone || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <RoleBadge role={staff.role} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${staff.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {staff.status === "active" ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-xs text-gray-400">
                        {staff.createdAt ? new Date(staff.createdAt).toLocaleDateString() : "—"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => setViewPerms(staff)} className="p-1.5 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors" title="View Permissions">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                          </button>
                          <button onClick={() => openEdit(staff)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          {!isSelf && (
                            <>
                              <button onClick={() => handleToggleStatus(staff)} className={`p-1.5 rounded-lg transition-colors ${staff.status === "active" ? "text-gray-400 hover:text-amber-600 hover:bg-amber-50" : "text-gray-400 hover:text-emerald-600 hover:bg-emerald-50"}`} title={staff.status === "active" ? "Deactivate" : "Activate"}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                  {staff.status === "active" ? (
                                    <><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></>
                                  ) : (
                                    <><path d="M22 11.08V12a10 10 0 11-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></>
                                  )}
                                </svg>
                              </button>
                              <button onClick={() => setConfirmDelete(staff)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">No staff members found</div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Staff Member" : "Add Staff Member"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls(errors.name)} placeholder="e.g. John Doe" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
            <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputCls(errors.email)} placeholder="e.g. john@codenax.com" />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputCls()} placeholder="Optional" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Role *</label>
            <select value={form.role} onChange={(e) => set("role", e.target.value)} className={inputCls(errors.role)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>
              ))}
            </select>
            {errors.role && <p className="text-xs text-red-500 mt-1">{errors.role}</p>}
            <div className="mt-2 p-2 bg-gray-50 rounded-lg">
              <p className="text-[10px] text-gray-400 uppercase font-medium mb-1">Permissions for {form.role}</p>
              <PermissionsList role={form.role} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {editingId ? "New Password (leave blank to keep current)" : "Password *"}
            </label>
            <input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} className={inputCls(errors.password)} placeholder={editingId ? "Leave blank to keep current" : "Min 6 characters"} />
            {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select value={form.status} onChange={(e) => set("status", e.target.value)} className={inputCls()}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
          <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSave} className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
            {editingId ? "Save Changes" : "Add Staff"}
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && deleteStaff(confirmDelete.id)}
        title="Delete Staff Member"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
      />

      {/* Toggle Status Confirmation */}
      <ConfirmDialog
        open={!!confirmToggle}
        onClose={() => setConfirmToggle(null)}
        onConfirm={() => {
          if (confirmToggle) updateStaff(confirmToggle.staff.id, { status: confirmToggle.newStatus });
        }}
        title={confirmToggle?.newStatus === "active" ? "Activate Account" : "Deactivate Account"}
        message={`Are you sure you want to ${confirmToggle?.newStatus === "active" ? "activate" : "deactivate"} "${confirmToggle?.staff?.name}"?${confirmToggle?.newStatus === "inactive" ? " They will not be able to log in." : ""}`}
        confirmLabel={confirmToggle?.newStatus === "active" ? "Activate" : "Deactivate"}
        danger={confirmToggle?.newStatus === "inactive"}
      />

      {/* View Permissions Modal */}
      <Modal open={!!viewPerms} onClose={() => setViewPerms(null)} title={`Permissions: ${viewPerms?.name || ""}`}>
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-4">
            <RoleBadge role={viewPerms?.role || "cashier"} />
            <span className="text-sm text-gray-500">{viewPerms?.email}</span>
            {viewPerms?.permissions && (
              <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded">From Database</span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {viewPerms && Object.entries(viewPerms.permissions || ROLE_PERMISSIONS[viewPerms.role] || {}).map(([perm, granted]) => (
              <div key={perm} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs ${granted ? "bg-emerald-50 text-emerald-700" : "bg-gray-50 text-gray-400"}`}>
                <span className={`w-4 h-4 flex items-center justify-center rounded-full text-[10px] ${granted ? "bg-emerald-200" : "bg-gray-200"}`}>
                  {granted ? "✓" : "×"}
                </span>
                <span className="capitalize">{perm.replace(/([A-Z])/g, " $1").trim()}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex justify-end mt-6 pt-4 border-t border-gray-200">
          <button onClick={() => setViewPerms(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Close</button>
        </div>
      </Modal>
    </div>
  );
}
