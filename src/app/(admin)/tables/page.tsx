"use client";

import { useState, useMemo } from "react";
import { useStore } from "@/context/StoreContext";
import { Modal, ConfirmDialog } from "@/components/Modal";
import type { Table, KitchenOrder, TableStatus } from "@/types";

interface StatusConfigEntry {
  label: string;
  bg: string;
  border: string;
  text: string;
  badge: string;
  dot: string;
}

const STATUS_CONFIG: Record<TableStatus, StatusConfigEntry> = {
  available: {
    label: "Available",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    text: "text-emerald-700",
    badge: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  occupied: {
    label: "Occupied",
    bg: "bg-blue-50",
    border: "border-blue-200",
    text: "text-blue-700",
    badge: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500",
  },
  reserved: {
    label: "Reserved",
    bg: "bg-amber-50",
    border: "border-amber-200",
    text: "text-amber-700",
    badge: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
  },
  order_placed: {
    label: "Order Placed",
    bg: "bg-purple-50",
    border: "border-purple-200",
    text: "text-purple-700",
    badge: "bg-purple-100 text-purple-700",
    dot: "bg-purple-500",
  },
};

function StatusLegend() {
  return (
    <div className="flex flex-wrap gap-3">
      {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
        <div key={key} className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
          <span className="text-xs text-gray-500">{cfg.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function TablesPage() {
  const {
    tables,
    kitchenOrders,
    addTable,
    editTable,
    deleteTable,
    reserveTable,
    releaseTable,
    completeTablePayment,
    hasPermission,
    showToast,
    currencySymbol,
  } = useStore();

  const canManage = hasPermission("manageTables");

  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ table: Table; action: string; label: string; message: string; danger?: boolean } | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTable, setEditingTable] = useState<Table | null>(null);

  const filtered = useMemo(() => {
    if (filterStatus === "all") return tables;
    return tables.filter((t) => t.status === filterStatus);
  }, [tables, filterStatus]);

  const summary = useMemo(() => ({
    total: tables.length,
    available: tables.filter((t) => t.status === "available").length,
    occupied: tables.filter((t) => t.status === "occupied").length,
    reserved: tables.filter((t) => t.status === "reserved").length,
    orderPlaced: tables.filter((t) => t.status === "order_placed").length,
  }), [tables]);

  const getTableOrder = (table: Table): KitchenOrder | null => {
    if (!table.orderId) return null;
    return kitchenOrders.find((o) => o.id === table.orderId) || null;
  };

  const handleAction = (table: Table, action: string) => {
    if (action === "reserve") {
      if (table.status !== "available") {
        showToast("Table is not available for reservation", "error");
        return;
      }
      setConfirmAction({ table, action, label: "Reserve", message: `Reserve Table ${table.number}?` });
    } else if (action === "release") {
      setConfirmAction({ table, action, label: "Release", message: `Release Table ${table.number}? This will clear any associated order.`, danger: true });
    } else if (action === "payment") {
      setConfirmAction({ table, action, label: "Complete Payment", message: `Complete payment for Table ${table.number}? The table will become available.` });
    } else if (action === "delete") {
      setConfirmAction({ table, action, label: "Delete", message: `Delete Table ${table.number}? This cannot be undone.`, danger: true });
    } else if (action === "edit") {
      setEditingTable(table);
    }
  };

  const executeAction = async () => {
    if (!confirmAction) return;
    const { table, action } = confirmAction;
    if (action === "reserve") reserveTable(table.id);
    else if (action === "release") releaseTable(table.id);
    else if (action === "payment") completeTablePayment(table.id);
    else if (action === "delete") await deleteTable(table.id);
    setConfirmAction(null);
  };

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{summary.total}</p>
          <p className="text-xs text-gray-400 mt-1">Total Tables</p>
        </div>
        <div className="bg-emerald-50 rounded-xl border border-emerald-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-700">{summary.available}</p>
          <p className="text-xs text-emerald-600 mt-1">Available</p>
        </div>
        <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 text-center">
          <p className="text-2xl font-bold text-blue-700">{summary.occupied}</p>
          <p className="text-xs text-blue-600 mt-1">Occupied</p>
        </div>
        <div className="bg-amber-50 rounded-xl border border-amber-200 p-4 text-center">
          <p className="text-2xl font-bold text-amber-700">{summary.reserved}</p>
          <p className="text-xs text-amber-600 mt-1">Reserved</p>
        </div>
        <div className="bg-purple-50 rounded-xl border border-purple-200 p-4 text-center col-span-2 sm:col-span-1">
          <p className="text-2xl font-bold text-purple-700">{summary.orderPlaced}</p>
          <p className="text-xs text-purple-600 mt-1">Order Placed</p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <StatusLegend />
        <div className="flex items-center gap-2">
          {canManage && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-xl transition-colors"
            >
              + Add Table
            </button>
          )}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Tables</option>
            <option value="available">Available</option>
            <option value="occupied">Occupied</option>
            <option value="reserved">Reserved</option>
            <option value="order_placed">Order Placed</option>
          </select>
        </div>
      </div>

      {/* Table grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {filtered.map((table) => {
          const cfg = STATUS_CONFIG[table.status] || STATUS_CONFIG.available;
          const order = getTableOrder(table);
          return (
            <div
              key={table.id}
              className={`${cfg.bg} border ${cfg.border} rounded-xl p-4 transition-shadow hover:shadow-md cursor-pointer`}
              onClick={() => setSelectedTable(table)}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-lg ${cfg.text} bg-white/70`}>
                    {table.number}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900">Table {table.number}</p>
                    <p className="text-[10px] text-gray-400">{table.seats} seats</p>
                  </div>
                </div>
                <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${cfg.badge}`}>
                {cfg.label}
              </span>
              {order && (
                <div className="mt-3 pt-3 border-t border-gray-200/50">
                  <p className="text-xs text-gray-500 font-medium">{order.orderNumber}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{order.items.length} item{order.items.length !== 1 ? "s" : ""} · {currencySymbol}{order.total.toFixed(2)}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400 text-sm">No tables match the selected filter</div>
      )}

      {/* Table detail modal */}
      <Modal
        open={!!selectedTable}
        onClose={() => setSelectedTable(null)}
        title={selectedTable ? `Table ${selectedTable.number}` : ""}
        wide
      >
        {selectedTable && (
          <TableDetail
            table={tables.find((t) => t.id === selectedTable.id) || selectedTable}
            order={getTableOrder(tables.find((t) => t.id === selectedTable.id) || selectedTable)}
            canManage={canManage}
            onAction={handleAction}
            onClose={() => setSelectedTable(null)}
          />
        )}
      </Modal>

      {/* Confirm dialog */}
      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeAction}
        title={confirmAction?.label || "Confirm"}
        message={confirmAction?.message || ""}
        confirmLabel={confirmAction?.label || "Confirm"}
        danger={confirmAction?.danger}
      />

      {/* Create table modal */}
      <Modal open={showCreateModal} onClose={() => setShowCreateModal(false)} title="Add New Table">
        <TableForm
          onSubmit={async (data) => {
            const result = await addTable(data);
            if (result) setShowCreateModal(false);
          }}
          onClose={() => setShowCreateModal(false)}
          existingNumbers={tables.map((t) => t.number)}
        />
      </Modal>

      {/* Edit table modal */}
      <Modal open={!!editingTable} onClose={() => setEditingTable(null)} title={editingTable ? `Edit Table ${editingTable.number}` : ""}>
        {editingTable && (
          <TableForm
            initial={editingTable}
            onSubmit={async (data) => {
              const ok = await editTable(editingTable.id, data);
              if (ok) setEditingTable(null);
            }}
            onClose={() => setEditingTable(null)}
            existingNumbers={tables.filter((t) => t.id !== editingTable.id).map((t) => t.number)}
          />
        )}
      </Modal>
    </div>
  );
}

interface TableDetailProps {
  table: Table;
  order: KitchenOrder | null;
  canManage: boolean;
  onAction: (table: Table, action: string) => void;
  onClose: () => void;
}

interface TableFormProps {
  initial?: Table;
  onSubmit: (data: { number: number; seats: number }) => Promise<void>;
  onClose: () => void;
  existingNumbers: number[];
}

function TableForm({ initial, onSubmit, onClose, existingNumbers }: TableFormProps) {
  const [number, setNumber] = useState(initial?.number?.toString() || "");
  const [seats, setSeats] = useState(initial?.seats?.toString() || "4");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(number, 10);
    const s = parseInt(seats, 10);
    if (!num || num < 1) { setError("Table number must be a positive integer"); return; }
    if (!s || s < 1) { setError("Seats must be a positive integer"); return; }
    if (existingNumbers.includes(num)) { setError(`Table number ${num} already exists`); return; }
    setError("");
    setLoading(true);
    await onSubmit({ number: num, seats: s });
    setLoading(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg p-2">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Table Number</label>
        <input
          type="number"
          min="1"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Seats</label>
        <input
          type="number"
          min="1"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>
      <div className="flex gap-2 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? "Saving..." : initial ? "Update Table" : "Create Table"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

function TableDetail({ table, order, canManage, onAction, onClose }: TableDetailProps) {
  const { currencySymbol } = useStore();
  const cfg = STATUS_CONFIG[table.status] || STATUS_CONFIG.available;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <div className={`w-16 h-16 rounded-xl flex items-center justify-center font-bold text-2xl ${cfg.text} ${cfg.bg}`}>
          {table.number}
        </div>
        <div>
          <p className="font-semibold text-gray-900 text-lg">Table {table.number}</p>
          <p className="text-sm text-gray-500">{table.seats} seats</p>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${cfg.badge} inline-block mt-1`}>
            {cfg.label}
          </span>
        </div>
      </div>

      {order && (
        <div className="bg-gray-50 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="font-medium text-gray-900 text-sm">{order.orderNumber}</p>
            <span className="text-xs text-gray-400">
              {new Date(order.createdAt).toLocaleTimeString()}
            </span>
          </div>
          <div className="divide-y divide-gray-200">
            {order.items.map((item, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs font-bold">{item.quantity}</span>
                  <span className="text-gray-700">{item.name}</span>
                </div>
                <span className="font-medium text-gray-900">{currencySymbol}{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>
          {order.specialInstructions && (
            <div className="bg-amber-50 rounded-lg p-2 text-xs text-amber-700">
              <span className="font-medium">Note:</span> {order.specialInstructions}
            </div>
          )}
          <div className="flex items-center justify-between pt-2 border-t border-gray-200">
            <span className="font-semibold text-gray-900">Total</span>
            <span className="font-bold text-gray-900 text-lg">{currencySymbol}{order.total.toFixed(2)}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">Kitchen Status:</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${
              order.status === "new" ? "bg-blue-100 text-blue-700" :
              order.status === "preparing" ? "bg-amber-100 text-amber-700" :
              order.status === "ready" ? "bg-emerald-100 text-emerald-700" :
              "bg-gray-100 text-gray-500"
            }`}>
              {order.status}
            </span>
          </div>
        </div>
      )}

      {!order && table.status === "available" && (
        <div className="bg-gray-50 rounded-xl p-6 text-center text-gray-400 text-sm">
          No active order. Place an order from the POS Terminal.
        </div>
      )}

      {canManage && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-200">
          {table.status === "available" && (
            <button
              onClick={() => { onAction(table, "reserve"); onClose(); }}
              className="flex-1 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition-colors"
            >
              Reserve
            </button>
          )}
          {(table.status === "reserved" || table.status === "occupied") && (
            <button
              onClick={() => { onAction(table, "release"); onClose(); }}
              className="flex-1 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              Release Table
            </button>
          )}
          {(table.status === "order_placed" || table.status === "occupied") && order && (
            <button
              onClick={() => { onAction(table, "payment"); onClose(); }}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
            >
              Complete Payment
            </button>
          )}
          {table.status !== "available" && (
            <button
              onClick={() => { onAction(table, "release"); onClose(); }}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Force Release
            </button>
          )}
          <button
            onClick={() => { onAction(table, "edit"); onClose(); }}
            className="px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
          >
            Edit
          </button>
          {table.status === "available" && (
            <button
              onClick={() => { onAction(table, "delete"); onClose(); }}
              className="px-4 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
            >
              Delete
            </button>
          )}
        </div>
      )}

      <div className="flex justify-end pt-2">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors">Close</button>
      </div>
    </div>
  );
}
