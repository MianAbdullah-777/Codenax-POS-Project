"use client";

import { useState, useMemo, useEffect } from "react";
import { useStore } from "@/context/StoreContext";
import { Modal, ConfirmDialog } from "@/components/Modal";
import { api } from "@/lib/api";
import type { Customer, CustomerDetail } from "@/types";

interface CustomerForm {
  name: string;
  email: string;
  phone: string;
}

const EMPTY_FORM: CustomerForm = { name: "", email: "", phone: "" };

function validate(
  form: CustomerForm,
  customerList: Customer[],
  editingId: number | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Name is required";
  if (form.email.trim()) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      errors.email = "Invalid email format";
    else {
      const dup = customerList.find(
        (c) =>
          c.email &&
          c.email.toLowerCase() === form.email.trim().toLowerCase() &&
          c.id !== editingId,
      );
      if (dup) errors.email = "Email already in use";
    }
  }
  return errors;
}

export default function CustomersPage() {
  const {
    customerList,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    hasPermission,
    currencySymbol,
  } = useStore();

  if (!hasPermission("customers")) {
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

  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CustomerForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<CustomerDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const filtered = useMemo(() => {
    if (!search) return customerList;
    const q = search.toLowerCase();
    return customerList.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone && c.phone.toLowerCase().includes(q)),
    );
  }, [customerList, search]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (c: Customer) => {
    setEditingId(c.id);
    setForm({ name: c.name, email: c.email, phone: c.phone || "" });
    setErrors({});
    setModalOpen(true);
  };

  const openDetail = async (c: Customer) => {
    setLoadingDetail(true);
    setDetailCustomer(null);
    try {
      const detail = await api.customers.get(c.id) as unknown as CustomerDetail;
      setDetailCustomer(detail);
    } catch {
      setDetailCustomer({
        ...c,
        recentOrders: [],
      });
    }
    setLoadingDetail(false);
  };

  const handleSave = async () => {
    const errs = validate(form, customerList, editingId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    if (editingId) {
      await updateCustomer(editingId, {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
    } else {
      await addCustomer({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });
    }
    setSaving(false);
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteCustomer(confirmDelete.id);
    setConfirmDelete(null);
  };

  const set = (key: keyof CustomerForm, val: string) => {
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
        <div className="relative flex-1 w-full">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={openAdd}
          className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Customer
        </button>
      </div>

      <p className="text-xs text-gray-400">
        {filtered.length} customer{filtered.length !== 1 ? "s" : ""}
        {search && ` matching "${search}"`}
      </p>

      {/* Table */}
      {customerList.length === 0 && !search ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-gray-400">
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 00-3-3.87" />
              <path d="M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">No customers yet</h3>
          <p className="text-sm text-gray-500 mb-4">
            Add your first customer to start tracking purchase history and loyalty.
          </p>
          <button
            onClick={openAdd}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Add First Customer
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Email</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Phone</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500">Orders</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Total Spent</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Last Order</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 w-32">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((customer) => (
                  <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <span className="text-blue-600 font-semibold text-xs">
                            {customer.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <button
                            onClick={() => openDetail(customer)}
                            className="font-medium text-gray-900 truncate block hover:text-blue-600 transition-colors text-left"
                          >
                            {customer.name}
                          </button>
                          <span className="text-xs text-gray-400 sm:hidden">{customer.email || "—"}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="text-gray-600">{customer.email || "—"}</span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-gray-500">{customer.phone || "—"}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-xs font-semibold px-2 py-1 rounded-full bg-blue-50 text-blue-700">
                        {customer.orderCount}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right hidden sm:table-cell">
                      <span className="font-medium text-gray-900">
                        {currencySymbol}{Number(customer.lifetimeSpent || 0).toFixed(2)}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="text-xs text-gray-400">
                        {customer.lastOrderDate
                          ? new Date(customer.lastOrderDate).toLocaleDateString()
                          : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => openDetail(customer)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        </button>
                        <button
                          onClick={() => openEdit(customer)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => setConfirmDelete(customer)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400 text-sm">
              No customers match &quot;{search}&quot;
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Customer" : "Add Customer"}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              className={inputCls(errors.name)}
              placeholder="e.g. Jane Smith"
            />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
              className={inputCls(errors.email)}
              placeholder="Optional"
            />
            {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => set("phone", e.target.value)}
              className={inputCls()}
              placeholder="Optional"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
          <button
            onClick={() => setModalOpen(false)}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Save Changes" : "Add Customer"}
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete Customer"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        danger
      />

      {/* Customer Detail Modal */}
      <Modal
        open={!!detailCustomer || loadingDetail}
        onClose={() => { setDetailCustomer(null); setLoadingDetail(false); }}
        title={detailCustomer ? detailCustomer.name : "Loading..."}
        wide
      >
        {loadingDetail && !detailCustomer && (
          <div className="text-center py-8 text-gray-400 text-sm">Loading customer details...</div>
        )}
        {detailCustomer && (
          <CustomerDetailView
            customer={detailCustomer}
            currencySymbol={currencySymbol}
            onEdit={() => { setDetailCustomer(null); openEdit(detailCustomer); }}
            onClose={() => setDetailCustomer(null)}
          />
        )}
      </Modal>
    </div>
  );
}

interface CustomerDetailViewProps {
  customer: CustomerDetail;
  currencySymbol: string;
  onEdit: () => void;
  onClose: () => void;
}

function CustomerDetailView({ customer, currencySymbol, onEdit, onClose }: CustomerDetailViewProps) {
  return (
    <div className="space-y-5">
      {/* Profile header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
          <span className="text-blue-600 font-bold text-xl">
            {customer.name.charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 text-lg truncate">{customer.name}</h3>
          {customer.email ? (
            <p className="text-sm text-gray-500">{customer.email}</p>
          ) : (
            <p className="text-sm text-gray-400 italic">No email provided</p>
          )}
          {customer.phone && <p className="text-sm text-gray-400">{customer.phone}</p>}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-blue-50 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-blue-700">{customer.orderCount}</p>
          <p className="text-[10px] text-blue-600 mt-0.5">Total Orders</p>
        </div>
        <div className="bg-emerald-50 rounded-xl p-3 text-center">
          <p className="text-xl font-bold text-emerald-700">
            {currencySymbol}{Number(customer.lifetimeSpent || 0).toFixed(2)}
          </p>
          <p className="text-[10px] text-emerald-600 mt-0.5">Total Spent</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-3 text-center">
          <p className="text-sm font-bold text-gray-700">
            {customer.lastOrderDate
              ? new Date(customer.lastOrderDate).toLocaleDateString()
              : "—"}
          </p>
          <p className="text-[10px] text-gray-500 mt-0.5">Last Order</p>
        </div>
      </div>

      {/* Member since */}
      <p className="text-xs text-gray-400">
        Member since {new Date(customer.createdAt).toLocaleDateString()}
      </p>

      {/* Recent Orders */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-2">Recent Orders</h4>
        {(!customer.recentOrders || customer.recentOrders.length === 0) ? (
          <div className="bg-gray-50 rounded-xl p-6 text-center text-gray-400 text-sm">
            No orders yet
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left px-3 py-2 font-medium text-gray-500 text-xs">Invoice</th>
                    <th className="text-center px-3 py-2 font-medium text-gray-500 text-xs">Items</th>
                    <th className="text-right px-3 py-2 font-medium text-gray-500 text-xs">Total</th>
                    <th className="text-center px-3 py-2 font-medium text-gray-500 text-xs">Payment</th>
                    <th className="text-center px-3 py-2 font-medium text-gray-500 text-xs">Status</th>
                    <th className="text-left px-3 py-2 font-medium text-gray-500 text-xs">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {customer.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-medium text-gray-900 text-xs">{order.invoiceNumber}</td>
                      <td className="px-3 py-2 text-center text-gray-500 text-xs">{order.itemCount}</td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 text-xs">
                        {currencySymbol}{Number(order.total).toFixed(2)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className="text-xs capitalize text-gray-500">{order.paymentMethod}</span>
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize ${
                          order.status === "completed" ? "bg-emerald-100 text-emerald-700" :
                          order.status === "cancelled" ? "bg-red-100 text-red-700" :
                          "bg-gray-100 text-gray-500"
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-400">
                        {new Date(order.dateTime).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="flex justify-end gap-2 pt-2 border-t border-gray-200">
        <button
          onClick={onEdit}
          className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
        >
          Edit Customer
        </button>
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}
