"use client";

import { useState, useMemo, useEffect } from "react";
import { useStore } from "@/context/StoreContext";
import { ConfirmDialog } from "@/components/Modal";
import type { KitchenOrder, KitchenOrderStatus } from "@/types";

interface StatusColumn {
  key: KitchenOrderStatus;
  label: string;
  color: string;
  icon: string;
}

const STATUS_COLUMNS: StatusColumn[] = [
  { key: "new", label: "New Orders", color: "blue", icon: "📥" },
  { key: "preparing", label: "Preparing", color: "amber", icon: "🍳" },
  { key: "ready", label: "Ready", color: "emerald", icon: "✅" },
  { key: "completed", label: "Completed", color: "gray", icon: "📦" },
];

interface StatusColorEntry {
  bg: string;
  border: string;
  header: string;
  badge: string;
  btn: string | null;
  btnLabel: string | null;
  nextStatus: KitchenOrderStatus | null;
}

const STATUS_COLORS: Record<KitchenOrderStatus, StatusColorEntry> = {
  new: {
    bg: "bg-blue-50",
    border: "border-blue-200",
    header: "bg-blue-100 text-blue-800",
    badge: "bg-blue-600",
    btn: "bg-amber-500 hover:bg-amber-600 text-white",
    btnLabel: "Start Preparing",
    nextStatus: "preparing",
  },
  preparing: {
    bg: "bg-amber-50",
    border: "border-amber-200",
    header: "bg-amber-100 text-amber-800",
    badge: "bg-amber-500",
    btn: "bg-emerald-500 hover:bg-emerald-600 text-white",
    btnLabel: "Mark Ready",
    nextStatus: "ready",
  },
  ready: {
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    header: "bg-emerald-100 text-emerald-800",
    badge: "bg-emerald-500",
    btn: "bg-gray-500 hover:bg-gray-600 text-white",
    btnLabel: "Complete",
    nextStatus: "completed",
  },
  completed: {
    bg: "bg-gray-50",
    border: "border-gray-200",
    header: "bg-gray-100 text-gray-600",
    badge: "bg-gray-400",
    btn: null,
    btnLabel: null,
    nextStatus: null,
  },
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

interface OrderCardProps {
  order: KitchenOrder;
  onStatusChange: (orderId: number, status: KitchenOrderStatus) => void;
}

function OrderCard({ order, onStatusChange }: OrderCardProps) {
  const cfg = STATUS_COLORS[order.status] || STATUS_COLORS.new;
  const isUrgent = order.status === "new" && (Date.now() - new Date(order.createdAt).getTime()) > 600000;

  return (
    <div className={`${cfg.bg} border ${cfg.border} rounded-xl overflow-hidden transition-shadow hover:shadow-md ${isUrgent ? "ring-2 ring-red-400 animate-pulse" : ""}`}>
      {/* Header */}
      <div className={`${cfg.header} px-4 py-2.5 flex items-center justify-between`}>
        <div className="flex items-center gap-2">
          <span className="font-bold text-sm">{order.orderNumber}</span>
          {order.tableNumber && (
            <span className="text-xs font-medium px-1.5 py-0.5 bg-white/50 rounded">T{order.tableNumber}</span>
          )}
        </div>
        <span className="text-xs font-medium opacity-75">{timeAgo(order.createdAt)}</span>
      </div>

      {/* Items */}
      <div className="px-4 py-3 space-y-1.5">
        {order.items.map((item, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="w-6 h-6 bg-white rounded-full flex items-center justify-center text-xs font-bold text-gray-700 shrink-0 shadow-sm">
              {item.quantity}
            </span>
            <span className="text-gray-800 font-medium">{item.name}</span>
          </div>
        ))}
      </div>

      {/* Special instructions */}
      {order.specialInstructions && (
        <div className="mx-4 mb-3 bg-amber-50 border border-amber-200 rounded-lg p-2 text-xs text-amber-800">
          <span className="font-semibold">Note: </span>{order.specialInstructions}
        </div>
      )}

      {/* Footer */}
      <div className="px-4 pb-3">
        {cfg.nextStatus && cfg.btn && cfg.btnLabel && (
          <button
            onClick={(e) => { e.stopPropagation(); onStatusChange(order.id, cfg.nextStatus!); }}
            className={`w-full py-2 text-sm font-semibold rounded-lg transition-colors ${cfg.btn}`}
          >
            {cfg.btnLabel}
          </button>
        )}
        {order.status === "completed" && (
          <p className="text-xs text-gray-400 text-center">
            Completed {timeAgo(order.updatedAt)}
          </p>
        )}
      </div>
    </div>
  );
}

export default function KitchenPage() {
  const {
    kitchenOrders,
    updateKitchenOrderStatus,
    hasPermission,
  } = useStore();

  const [view, setView] = useState<"board" | "list">("board");
  const [showCompleted, setShowCompleted] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const grouped = useMemo((): Record<KitchenOrderStatus, KitchenOrder[]> => {
    const groups: Record<KitchenOrderStatus, KitchenOrder[]> = { new: [], preparing: [], ready: [], completed: [] };
    const sorted = [...kitchenOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    sorted.forEach((o) => {
      if (groups[o.status]) groups[o.status].push(o);
    });
    if (!showCompleted) {
      groups.completed = groups.completed.slice(0, 5);
    }
    return groups;
  }, [kitchenOrders, showCompleted, now]);

  const activeCount = useMemo(
    () => kitchenOrders.filter((o) => o.status !== "completed").length,
    [kitchenOrders]
  );

  const handleStatusChange = (orderId: number, newStatus: KitchenOrderStatus) => {
    updateKitchenOrderStatus(orderId, newStatus);
  };

  if (!hasPermission("kitchen")) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🔒</div>
          <h2 className="text-lg font-semibold text-gray-900 mb-1">Access Denied</h2>
          <p className="text-sm text-gray-500">You do not have permission to view the kitchen display.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
      {/* Top bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Active Orders:</span>
            <span className="text-sm font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">{activeCount}</span>
          </div>
          <div className="flex items-center gap-2">
            {STATUS_COLUMNS.filter((c) => c.key !== "completed").map((col) => (
              <div key={col.key} className="flex items-center gap-1">
                <span className={`w-2 h-2 rounded-full ${STATUS_COLORS[col.key].badge}`} />
                <span className="text-xs text-gray-500">{grouped[col.key].length}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("board")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${view === "board" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            Board View
          </button>
          <button
            onClick={() => setView("list")}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${view === "list" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            List View
          </button>
        </div>
      </div>

      {view === "board" ? (
        /* Board View — Kanban columns */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STATUS_COLUMNS.map((col) => {
            const cfg = STATUS_COLORS[col.key];
            const orders = grouped[col.key];
            return (
              <div key={col.key} className="flex flex-col">
                <div className={`${cfg.header} rounded-t-xl px-4 py-2.5 flex items-center justify-between`}>
                  <div className="flex items-center gap-2">
                    <span>{col.icon}</span>
                    <span className="font-semibold text-sm">{col.label}</span>
                  </div>
                  <span className={`w-6 h-6 rounded-full ${cfg.badge} text-white text-xs font-bold flex items-center justify-center`}>
                    {orders.length}
                  </span>
                </div>
                <div className={`flex-1 ${cfg.bg} rounded-b-xl border ${cfg.border} border-t-0 p-3 space-y-3 min-h-[200px]`}>
                  {orders.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-8">No orders</p>
                  ) : (
                    orders.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        onStatusChange={handleStatusChange}
                      />
                    ))
                  )}
                  {col.key === "completed" && kitchenOrders.filter((o) => o.status === "completed").length > 5 && !showCompleted && (
                    <button
                      onClick={() => setShowCompleted(true)}
                      className="w-full text-xs text-gray-500 hover:text-gray-700 text-center py-2"
                    >
                      Show all completed orders
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Order</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Table</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Items</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">Time</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 w-36">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...kitchenOrders]
                  .filter((o) => showCompleted || o.status !== "completed" || grouped.completed.includes(o))
                  .sort((a, b) => {
                    const statusOrder: Record<KitchenOrderStatus, number> = { new: 0, preparing: 1, ready: 2, completed: 3 };
                    if (statusOrder[a.status] !== statusOrder[b.status])
                      return statusOrder[a.status] - statusOrder[b.status];
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                  })
                  .map((order) => {
                    const cfg = STATUS_COLORS[order.status];
                    return (
                      <tr key={order.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-gray-900">{order.orderNumber}</span>
                        </td>
                        <td className="px-4 py-3">
                          {order.tableNumber ? (
                            <span className="text-xs font-medium px-2 py-1 bg-blue-50 text-blue-700 rounded-full">T{order.tableNumber}</span>
                          ) : (
                            <span className="text-gray-400">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <div className="flex flex-wrap gap-1">
                            {order.items.map((item, i) => (
                              <span key={i} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                                {item.quantity}× {item.name}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full capitalize ${
                            order.status === "new" ? "bg-blue-100 text-blue-700" :
                            order.status === "preparing" ? "bg-amber-100 text-amber-700" :
                            order.status === "ready" ? "bg-emerald-100 text-emerald-700" :
                            "bg-gray-100 text-gray-500"
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <span className="text-xs text-gray-400">{timeAgo(order.createdAt)}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {cfg.nextStatus && cfg.btn && cfg.btnLabel && (
                            <button
                              onClick={() => handleStatusChange(order.id, cfg.nextStatus!)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${cfg.btn}`}
                            >
                              {cfg.btnLabel}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
          {kitchenOrders.length === 0 && (
            <div className="text-center py-16 text-gray-400 text-sm">
              No orders yet. Orders placed from the POS Terminal will appear here.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
