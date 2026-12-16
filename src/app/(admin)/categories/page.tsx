"use client";

import { useState, useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { categoryConfig } from "@/data/products";
import { Modal, ConfirmDialog } from "@/components/Modal";
import type { CategoryListItem, CategoryStyle, Product } from "@/types";

interface CategoryForm {
  name: string;
  description: string;
  image: string;
  status: "active" | "inactive";
}

interface FormErrors {
  name?: string;
}

interface EnrichedCategory extends CategoryListItem {
  productCount: number;
  totalStock: number;
  outOfStock: number;
  style: CategoryStyle | undefined;
}

const EMPTY_FORM: CategoryForm = {
  name: "",
  description: "",
  image: "",
  status: "active",
};

function validate(
  form: CategoryForm,
  categoryList: CategoryListItem[],
  editingId: number | null
): FormErrors {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = "Category name is required";
  const dup = categoryList.find(
    (c) =>
      c.name.toLowerCase() === form.name.trim().toLowerCase() &&
      c.id !== editingId
  );
  if (dup) errors.name = `Category "${dup.name}" already exists`;
  return errors;
}

export default function CategoriesPage() {
  const {
    inventory,
    categoryList,
    addCategory,
    updateCategory,
    deleteCategory,
    hasPermission,
    showToast,
  } = useStore();

  const canManage = hasPermission("manageCategories");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});

  const [confirmDelete, setConfirmDelete] = useState<CategoryListItem | null>(null);

  const enriched = useMemo<EnrichedCategory[]>(() => {
    return categoryList.map((cat) => {
      const products = inventory.filter((p: Product) => p.category === cat.name);
      const totalStock = products.reduce((sum: number, p: Product) => sum + p.stock, 0);
      const outOfStock = products.filter((p: Product) => p.stock === 0).length;
      const style = categoryConfig[cat.name];
      return { ...cat, productCount: products.length, totalStock, outOfStock, style };
    });
  }, [categoryList, inventory]);

  const filtered = useMemo<EnrichedCategory[]>(() => {
    let list = enriched;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q)
      );
    }
    if (filterStatus !== "all") {
      list = list.filter((c) => c.status === filterStatus);
    }
    return list;
  }, [enriched, search, filterStatus]);

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (cat: EnrichedCategory) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      description: cat.description || "",
      image: cat.image || "",
      status: cat.status || "active",
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = () => {
    const errs = validate(form, categoryList, editingId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const data = {
      name: form.name.trim(),
      description: form.description.trim(),
      image: form.image.trim(),
      status: form.status,
    };
    if (editingId) {
      updateCategory(editingId, data);
    } else {
      addCategory(data);
    }
    setModalOpen(false);
  };

  const handleDelete = (cat: EnrichedCategory) => {
    const count = inventory.filter((p: Product) => p.category === cat.name).length;
    if (count > 0) {
      showToast(`Cannot delete "${cat.name}" — ${count} product${count > 1 ? "s" : ""} assigned`, "error");
      return;
    }
    setConfirmDelete(cat);
  };

  const set = (key: keyof CategoryForm, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key as keyof FormErrors];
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
              placeholder="Search categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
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
            Add Category
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">{filtered.length} categor{filtered.length !== 1 ? "ies" : "y"}</p>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((cat) => (
          <div
            key={cat.id}
            className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 overflow-hidden ${cat.style?.bg || "bg-gray-50"}`}
                >
                  {cat.image ? (
                    <img src={cat.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    cat.icon || cat.name[0]
                  )}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{cat.name}</h3>
                  <p className="text-xs text-gray-400">
                    {cat.productCount} product{cat.productCount !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <span className={`text-[10px] font-semibold uppercase px-2 py-1 rounded-full ${cat.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                {cat.status}
              </span>
            </div>

            {cat.description && (
              <p className="text-xs text-gray-500 mb-4 line-clamp-2">{cat.description}</p>
            )}

            <div className="grid grid-cols-3 gap-3 text-center mb-4">
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-lg font-bold text-gray-900">{cat.productCount}</p>
                <p className="text-[10px] text-gray-400 uppercase font-medium">Products</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className="text-lg font-bold text-gray-900">{cat.totalStock}</p>
                <p className="text-[10px] text-gray-400 uppercase font-medium">Stock</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-2">
                <p className={`text-lg font-bold ${cat.outOfStock > 0 ? "text-red-600" : "text-emerald-600"}`}>
                  {cat.outOfStock}
                </p>
                <p className="text-[10px] text-gray-400 uppercase font-medium">Out</p>
              </div>
            </div>

            {canManage && (
              <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                <button
                  onClick={() => openEdit(cat)}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(cat)}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                  </svg>
                  Delete
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400 text-sm">No categories found</div>
      )}

      {/* Add / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Category" : "Add Category"}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category Name *</label>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls(errors.name)} placeholder="e.g. Beverages" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} className={inputCls()} placeholder="Optional description" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Image URL</label>
            <input value={form.image} onChange={(e) => set("image", e.target.value)} className={inputCls()} placeholder="https://..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select value={form.status} onChange={(e) => set("status", e.target.value as CategoryForm["status"])} className={inputCls()}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
          <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSave} className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
            {editingId ? "Save Changes" : "Add Category"}
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteCategory(confirmDelete!.id)}
        title="Delete Category"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
