"use client";

import type { ReactNode } from "react";
import { useState, useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { categoryConfig } from "@/data/products";
import { Modal, ConfirmDialog } from "@/components/Modal";
import type { Product, CategoryStyle } from "@/types";

const ITEMS_PER_PAGE = 15;

interface ProductForm {
  name: string;
  sku: string;
  category: string;
  price: string;
  purchasePrice: string;
  stock: string;
  minStock: string;
  description: string;
  image: string;
  status: "active" | "inactive";
}

const EMPTY_FORM: ProductForm = {
  name: "",
  sku: "",
  category: "",
  price: "",
  purchasePrice: "",
  stock: "",
  minStock: "5",
  description: "",
  image: "",
  status: "active",
};

function validate(form: ProductForm, inventory: Product[], editingId: number | null): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!form.name.trim()) errors.name = "Product name is required";
  if (!form.category) errors.category = "Category is required";
  if (!form.price || parseFloat(form.price) <= 0) errors.price = "Valid selling price is required";
  if (form.purchasePrice && parseFloat(form.purchasePrice) < 0) errors.purchasePrice = "Cannot be negative";
  if (form.stock === "" || parseInt(form.stock) < 0) errors.stock = "Valid stock quantity is required";
  if (form.minStock === "" || parseInt(form.minStock) < 0) errors.minStock = "Cannot be negative";
  if (form.sku) {
    const dup = inventory.find(
      (p) => p.sku === form.sku.trim() && p.id !== editingId
    );
    if (dup) errors.sku = `SKU already used by "${dup.name}"`;
  }
  const dupName = inventory.find(
    (p) =>
      p.name.toLowerCase() === form.name.trim().toLowerCase() &&
      p.id !== editingId
  );
  if (dupName) errors.name = `Product "${dupName.name}" already exists`;
  return errors;
}

function FormField({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </div>
  );
}

export default function ProductsPage() {
  const {
    inventory,
    categoryList,
    addProduct,
    updateProduct,
    deleteProduct,
    hasPermission,
    currencySymbol,
  } = useStore();

  const canManage = hasPermission("manageProducts");

  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterStock, setFilterStock] = useState("all");
  const [sortBy, setSortBy] = useState("name-asc");
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);

  const activeCategories = categoryList.filter((c) => c.status === "active");

  const filtered = useMemo(() => {
    let list = [...inventory];

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.sku || "").toLowerCase().includes(q)
      );
    }
    if (filterCategory !== "All") {
      list = list.filter((p) => p.category === filterCategory);
    }
    if (filterStock === "in") list = list.filter((p) => p.stock > (p.minStock || 10));
    if (filterStock === "low") list = list.filter((p) => p.stock > 0 && p.stock <= (p.minStock || 10));
    if (filterStock === "out") list = list.filter((p) => p.stock === 0);

    const [key, dir] = sortBy.split("-");
    list.sort((a, b) => {
      let va: string | number = (a as unknown as Record<string, string | number>)[key];
      let vb: string | number = (b as unknown as Record<string, string | number>)[key];
      if (key === "name") { va = (va as string).toLowerCase(); vb = (vb as string).toLowerCase(); }
      if (va < vb) return dir === "asc" ? -1 : 1;
      if (va > vb) return dir === "asc" ? 1 : -1;
      return 0;
    });

    return list;
  }, [inventory, search, filterCategory, filterStock, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, category: activeCategories[0]?.name || "" });
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku || "",
      category: product.category,
      price: String(product.price),
      purchasePrice: String(product.purchasePrice || ""),
      stock: String(product.stock),
      minStock: String(product.minStock ?? 5),
      description: product.description || "",
      image: product.image || "",
      status: product.status || "active",
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleSave = () => {
    const errs = validate(form, inventory, editingId);
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const data = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      category: form.category,
      price: parseFloat(form.price),
      purchasePrice: form.purchasePrice ? parseFloat(form.purchasePrice) : 0,
      stock: parseInt(form.stock),
      minStock: parseInt(form.minStock) || 5,
      description: form.description.trim(),
      image: form.image.trim(),
      status: form.status as "active" | "inactive",
    };
    if (editingId) {
      updateProduct(editingId, data);
    } else {
      addProduct(data);
    }
    setModalOpen(false);
  };

  const handleDelete = (product: Product) => {
    setConfirmDelete(product);
  };

  const set = (key: keyof ProductForm, val: string) => {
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
              placeholder="Search by name or SKU..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }} className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="All">All Categories</option>
            {activeCategories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
          <select value={filterStock} onChange={(e) => { setFilterStock(e.target.value); setPage(1); }} className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="all">All Stock</option>
            <option value="in">In Stock</option>
            <option value="low">Low Stock</option>
            <option value="out">Out of Stock</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="name-asc">Name A-Z</option>
            <option value="name-desc">Name Z-A</option>
            <option value="price-asc">Price Low-High</option>
            <option value="price-desc">Price High-Low</option>
            <option value="stock-asc">Stock Low-High</option>
            <option value="stock-desc">Stock High-Low</option>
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
            Add Product
          </button>
        )}
      </div>

      <p className="text-xs text-gray-400">{filtered.length} product{filtered.length !== 1 ? "s" : ""}</p>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="text-left px-4 py-3 font-medium text-gray-500">Product</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">SKU</th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Category</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Price</th>
                <th className="text-right px-4 py-3 font-medium text-gray-500">Stock</th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">Status</th>
                {canManage && <th className="text-center px-4 py-3 font-medium text-gray-500 w-24">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {pageItems.map((product) => {
                const style: CategoryStyle | undefined = categoryConfig[product.category];
                const isLow = product.stock > 0 && product.stock <= (product.minStock || 10);
                return (
                  <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${style?.bg || "bg-gray-50"} ${style?.text || "text-gray-400"} overflow-hidden`}>
                          {product.image ? (
                            <img src={product.image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            product.name[0]
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-gray-900 truncate block">{product.name}</span>
                          <span className="text-xs text-gray-400 sm:hidden">{product.category}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <span className="font-mono text-xs text-gray-500">{product.sku}</span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${style?.badge || "bg-gray-100 text-gray-700"}`}>{product.category}</span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-900 font-medium">{currencySymbol}{product.price.toFixed(2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={product.stock === 0 ? "text-red-600 font-semibold" : isLow ? "text-amber-600 font-semibold" : "text-gray-600"}>
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {product.stock === 0 ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-700">Out of Stock</span>
                      ) : isLow ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">Low Stock</span>
                      ) : product.status === "inactive" ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-gray-100 text-gray-500">Inactive</span>
                      ) : (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">In Stock</span>
                      )}
                    </td>
                    {canManage && (
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button onClick={() => openEdit(product)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button onClick={() => handleDelete(product)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                            </svg>
                          </button>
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
          <div className="text-center py-12 text-gray-400 text-sm">No products found</div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400">
            Showing {(safePage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(safePage * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage <= 1} className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors">Prev</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let p: number;
              if (totalPages <= 5) p = i + 1;
              else if (safePage <= 3) p = i + 1;
              else if (safePage >= totalPages - 2) p = totalPages - 4 + i;
              else p = safePage - 2 + i;
              return (
                <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 text-sm rounded-lg transition-colors ${p === safePage ? "bg-blue-600 text-white" : "hover:bg-gray-100 text-gray-600"}`}>{p}</button>
              );
            })}
            <button onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage >= totalPages} className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50 transition-colors">Next</button>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Product" : "Add Product"} wide>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Product Name *" error={errors.name}>
            <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputCls(errors.name)} placeholder="e.g. Espresso Coffee" />
          </FormField>
          <FormField label="SKU" error={errors.sku}>
            <input value={form.sku} onChange={(e) => set("sku", e.target.value)} className={inputCls(errors.sku)} placeholder="Auto-generated if empty" />
          </FormField>
          <FormField label="Category *" error={errors.category}>
            <select value={form.category} onChange={(e) => set("category", e.target.value)} className={inputCls(errors.category)}>
              <option value="">Select category</option>
              {activeCategories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </FormField>
          <FormField label="Status">
            <select value={form.status} onChange={(e) => set("status", e.target.value)} className={inputCls()}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </FormField>
          <FormField label="Selling Price *" error={errors.price}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => set("price", e.target.value)} className={`${inputCls(errors.price)} pl-7`} placeholder="0.00" />
            </div>
          </FormField>
          <FormField label="Purchase Price" error={errors.purchasePrice}>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">$</span>
              <input type="number" min="0" step="0.01" value={form.purchasePrice} onChange={(e) => set("purchasePrice", e.target.value)} className={`${inputCls(errors.purchasePrice)} pl-7`} placeholder="0.00" />
            </div>
          </FormField>
          <FormField label="Stock Quantity *" error={errors.stock}>
            <input type="number" min="0" value={form.stock} onChange={(e) => set("stock", e.target.value)} className={inputCls(errors.stock)} placeholder="0" />
          </FormField>
          <FormField label="Min Stock Level" error={errors.minStock}>
            <input type="number" min="0" value={form.minStock} onChange={(e) => set("minStock", e.target.value)} className={inputCls(errors.minStock)} placeholder="5" />
          </FormField>
          <div className="sm:col-span-2">
            <FormField label="Image URL">
              <input value={form.image} onChange={(e) => set("image", e.target.value)} className={inputCls()} placeholder="https://..." />
            </FormField>
          </div>
          <div className="sm:col-span-2">
            <FormField label="Description">
              <textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} className={inputCls()} placeholder="Optional product description" />
            </FormField>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
          <button onClick={() => setModalOpen(false)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Cancel</button>
          <button onClick={handleSave} className="px-5 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors">
            {editingId ? "Save Changes" : "Add Product"}
          </button>
        </div>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => deleteProduct(confirmDelete!.id)}
        title="Delete Product"
        message={`Are you sure you want to delete "${confirmDelete?.name}"? This action cannot be undone. Historical sales records will be preserved.`}
        confirmLabel="Delete"
        danger
      />
    </div>
  );
}
