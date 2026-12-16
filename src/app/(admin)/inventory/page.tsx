"use client";

import { useState, useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { categoryConfig } from "@/data/products";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";
import type { Product } from "@/types";

interface StockTransaction {
  id: number;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  notes: string;
  createdAt: string;
  invoiceNumber: string | null;
}

interface StockHistoryData {
  product: { id: number; name: string; sku: string; stock: number };
  transactions: StockTransaction[];
  stats: { totalSold: number; totalRestocked: number; totalAdjusted: number; totalReturned: number; transactionCount: number };
}

export default function InventoryPage() {
  const { inventory, lowStockProducts, outOfStockProducts, adjustStock, showToast, currencySymbol, dbStatus } = useStore();
  const [filter, setFilter] = useState<"all" | "low" | "out" | "in">("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "stock" | "value">("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [stockInput, setStockInput] = useState("");
  const [adjustMode, setAdjustMode] = useState<"set" | "add" | "subtract">("set");
  const [historyData, setHistoryData] = useState<StockHistoryData | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const filtered = useMemo(() => {
    const list = inventory.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      if (!matchSearch) return false;
      if (filter === "low") return p.stock > 0 && p.stock <= (p.minStock || 10);
      if (filter === "out") return p.stock === 0;
      if (filter === "in") return p.stock > (p.minStock || 10);
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "name") cmp = a.name.localeCompare(b.name);
      else if (sortBy === "stock") cmp = a.stock - b.stock;
      else cmp = a.price * a.stock - b.price * b.stock;
      return sortDir === "asc" ? cmp : -cmp;
    });

    return list;
  }, [inventory, search, filter, sortBy, sortDir]);

  const totalUnits = inventory.reduce((sum, p) => sum + p.stock, 0);
  const totalValue = inventory.reduce((sum, p) => sum + p.price * p.stock, 0);

  const handleSort = (col: "name" | "stock" | "value") => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
  };

  const openStockModal = (product: Product) => {
    setEditingProduct(product);
    setStockInput("");
    setAdjustMode("set");
  };

  const openHistory = async (product: Product) => {
    if (dbStatus !== "connected") {
      showToast("Stock history requires a database connection", "info");
      return;
    }
    setHistoryLoading(true);
    try {
      const data = await api.inventory.history(product.id);
      setHistoryData(data as unknown as StockHistoryData);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load stock history", "error");
    }
    setHistoryLoading(false);
  };

  const handleStockUpdate = () => {
    if (!editingProduct) return;
    const val = parseInt(stockInput, 10);
    if (isNaN(val) || val < 0) {
      showToast("Please enter a valid number", "error");
      return;
    }

    let payload: { stock?: number; adjustment?: number };
    if (adjustMode === "set") {
      payload = { stock: val };
    } else if (adjustMode === "add") {
      payload = { adjustment: val };
    } else {
      payload = { adjustment: -val };
    }

    adjustStock(editingProduct.id, payload);
    setEditingProduct(null);
  };

  const sortIcon = (col: string) => {
    if (sortBy !== col) return null;
    return sortDir === "asc" ? " ↑" : " ↓";
  };

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{inventory.length}</p>
          <p className="text-xs text-gray-400 mt-1">Products</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">{totalUnits}</p>
          <p className="text-xs text-gray-400 mt-1">Total Units</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">
            {inventory.filter((p) => p.stock > (p.minStock || 10)).length}
          </p>
          <p className="text-xs text-gray-400 mt-1">In Stock</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-amber-600">
            {lowStockProducts.length}
          </p>
          <p className="text-xs text-gray-400 mt-1">Low Stock</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-red-600">
            {outOfStockProducts.length}
          </p>
          <p className="text-xs text-gray-400 mt-1">Out of Stock</p>
        </div>
      </div>

      {/* Inventory Value Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-blue-100 text-xs font-medium uppercase tracking-wider">
            Total Inventory Value
          </p>
          <p className="text-white text-2xl font-bold mt-0.5">
            {currencySymbol}{totalValue.toFixed(2)}
          </p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="w-10 h-10 text-blue-300 opacity-50">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        </svg>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {([
            { key: "all", label: "All" },
            { key: "in", label: "In Stock" },
            { key: "low", label: "Low Stock" },
            { key: "out", label: "Out of Stock" },
          ] as const).map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f.key
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th
                  className="text-left px-4 py-3 font-medium text-gray-500 cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("name")}
                >
                  Product{sortIcon("name")}
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">
                  SKU
                </th>
                <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">
                  Category
                </th>
                <th
                  className="text-right px-4 py-3 font-medium text-gray-500 cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("stock")}
                >
                  Stock{sortIcon("stock")}
                </th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">
                  Status
                </th>
                <th
                  className="text-right px-4 py-3 font-medium text-gray-500 hidden md:table-cell cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("value")}
                >
                  Value{sortIcon("value")}
                </th>
                <th className="text-center px-4 py-3 font-medium text-gray-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((product) => {
                const style = categoryConfig[product.category];
                const stockValue = product.price * product.stock;
                return (
                  <tr
                    key={product.id}
                    className={`hover:bg-gray-50 transition-colors ${product.stock === 0 ? "opacity-60" : ""}`}
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900">
                        {product.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="font-mono text-xs text-gray-500">
                        {product.sku}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full ${style?.badge || "bg-gray-100 text-gray-700"}`}
                      >
                        {product.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">
                      <span
                        className={
                          product.stock === 0
                            ? "text-red-600"
                            : product.stock <= (product.minStock || 10)
                              ? "text-amber-600"
                              : "text-gray-900"
                        }
                      >
                        {product.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {product.stock === 0 ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-red-100 text-red-700">
                          Out of Stock
                        </span>
                      ) : product.stock <= (product.minStock || 10) ? (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-amber-100 text-amber-700">
                          Low
                        </span>
                      ) : (
                        <span className="text-xs font-semibold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                          OK
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-600 hidden md:table-cell">
                      {currencySymbol}{stockValue.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openStockModal(product)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                          Update
                        </button>
                        {dbStatus === "connected" && (
                          <button
                            onClick={() => openHistory(product)}
                            disabled={historyLoading}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-colors"
                            title="View stock history"
                          >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                              <circle cx="12" cy="12" r="10" />
                              <polyline points="12 6 12 12 16 14" />
                            </svg>
                            History
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm">
            No products match the current filter
          </div>
        )}
      </div>

      {/* Stock History Modal */}
      <Modal
        open={!!historyData}
        onClose={() => setHistoryData(null)}
        title={`Stock History — ${historyData?.product?.name || ""}`}
      >
        {historyData && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-2">
              <div className="bg-blue-50 rounded-lg p-2 text-center">
                <p className="text-lg font-bold text-blue-700">{historyData.stats.totalSold}</p>
                <p className="text-[10px] text-blue-500">Sold</p>
              </div>
              <div className="bg-emerald-50 rounded-lg p-2 text-center">
                <p className="text-lg font-bold text-emerald-700">{historyData.stats.totalRestocked}</p>
                <p className="text-[10px] text-emerald-500">Restocked</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-2 text-center">
                <p className="text-lg font-bold text-amber-700">{historyData.stats.totalAdjusted}</p>
                <p className="text-[10px] text-amber-500">Adjusted</p>
              </div>
              <div className="bg-violet-50 rounded-lg p-2 text-center">
                <p className="text-lg font-bold text-violet-700">{historyData.stats.totalReturned}</p>
                <p className="text-[10px] text-violet-500">Returned</p>
              </div>
            </div>

            {historyData.transactions.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No stock transactions recorded yet.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-100">
                {historyData.transactions.map((tx) => {
                  const typeColors: Record<string, string> = {
                    sale: "text-red-600 bg-red-50",
                    restock: "text-emerald-600 bg-emerald-50",
                    adjustment: "text-amber-600 bg-amber-50",
                    return: "text-blue-600 bg-blue-50",
                    initial: "text-gray-600 bg-gray-50",
                  };
                  return (
                    <div key={tx.id} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded capitalize ${typeColors[tx.type] || typeColors.adjustment}`}>
                          {tx.type}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs text-gray-500 truncate">
                            {tx.notes || tx.invoiceNumber || "Stock change"}
                          </p>
                          <p className="text-[10px] text-gray-400">
                            {new Date(tx.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`text-xs font-semibold ${tx.quantity > 0 ? "text-emerald-600" : "text-red-600"}`}>
                          {tx.quantity > 0 ? "+" : ""}{tx.quantity}
                        </p>
                        <p className="text-[10px] text-gray-400">{tx.previousStock} → {tx.newStock}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button onClick={() => setHistoryData(null)} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Stock Update Modal */}
      <Modal
        open={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        title={`Update Stock — ${editingProduct?.name || ""}`}
      >
        {editingProduct && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
              <span className="text-sm text-gray-500">Current Stock</span>
              <span className={`text-lg font-bold ${editingProduct.stock === 0 ? "text-red-600" : editingProduct.stock <= (editingProduct.minStock || 10) ? "text-amber-600" : "text-gray-900"}`}>
                {editingProduct.stock} units
              </span>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Adjustment Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: "set", label: "Set To" },
                  { key: "add", label: "Add" },
                  { key: "subtract", label: "Subtract" },
                ] as const).map((m) => (
                  <button
                    key={m.key}
                    onClick={() => setAdjustMode(m.key)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      adjustMode === m.key
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {adjustMode === "set" ? "New Stock Quantity" : adjustMode === "add" ? "Units to Add" : "Units to Subtract"}
              </label>
              <input
                type="number"
                min="0"
                value={stockInput}
                onChange={(e) => setStockInput(e.target.value)}
                placeholder="Enter quantity..."
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
                onKeyDown={(e) => { if (e.key === "Enter") handleStockUpdate(); }}
              />
              {stockInput && !isNaN(parseInt(stockInput, 10)) && (
                <p className="text-xs text-gray-400 mt-1">
                  New stock will be:{" "}
                  <span className="font-semibold text-gray-700">
                    {adjustMode === "set"
                      ? parseInt(stockInput, 10)
                      : adjustMode === "add"
                        ? editingProduct.stock + parseInt(stockInput, 10)
                        : Math.max(0, editingProduct.stock - parseInt(stockInput, 10))}
                  </span>
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setEditingProduct(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleStockUpdate}
                disabled={!stockInput || isNaN(parseInt(stockInput, 10))}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                Update Stock
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
