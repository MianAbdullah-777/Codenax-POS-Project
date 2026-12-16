"use client";

import { useState, useMemo, useCallback } from "react";
import { useStore } from "@/context/StoreContext";
import Receipt from "@/components/Receipt";
import type { ReceiptData, OrderStatus } from "@/types";

type DateFilter = "all" | "today" | "week" | "month";
type PaymentFilter = "all" | "cash" | "card";
type StatusFilter = "all" | OrderStatus;

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: "bg-emerald-100", text: "text-emerald-700", label: "Completed" },
  cancelled: { bg: "bg-red-100", text: "text-red-700", label: "Cancelled" },
  pending: { bg: "bg-amber-100", text: "text-amber-700", label: "Pending" },
  refunded: { bg: "bg-violet-100", text: "text-violet-700", label: "Refunded" },
};

export default function SalesPage() {
  const { salesHistory, todayTotal, todayOrderCount, currencySymbol, cancelOrder, hasPermission, showToast } = useStore();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [selectedOrder, setSelectedOrder] = useState<ReceiptData | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  const now = new Date();
  const todayStr = now.toDateString();
  const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
  const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());

  const filtered = useMemo<ReceiptData[]>(() => {
    const reversed = [...salesHistory].reverse();
    return reversed.filter((s) => {
      if (search) {
        const q = search.toLowerCase();
        const matchesSearch =
          (s.invoiceNumber || "").toLowerCase().includes(q) ||
          s.items.some((item) => item.name.toLowerCase().includes(q));
        if (!matchesSearch) return false;
      }

      if (paymentFilter !== "all" && s.paymentMethod !== paymentFilter) return false;

      if (statusFilter !== "all" && (s.status || "completed") !== statusFilter) return false;

      if (dateFilter !== "all") {
        const saleDate = new Date(s.timestamp || s.dateTime);
        if (dateFilter === "today" && saleDate.toDateString() !== todayStr) return false;
        if (dateFilter === "week" && saleDate < weekAgo) return false;
        if (dateFilter === "month" && saleDate < monthAgo) return false;
      }

      return true;
    });
  }, [salesHistory, search, dateFilter, paymentFilter, statusFilter, todayStr, weekAgo, monthAgo]);

  const allTimeTotal = salesHistory.reduce((sum, s) => sum + s.total, 0);
  const filteredTotal = filtered.reduce((sum, s) => sum + s.total, 0);

  const dateOptions: { value: DateFilter; label: string }[] = [
    { value: "all", label: "All Time" },
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
  ];

  const paymentOptions: { value: PaymentFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "cash", label: "Cash" },
    { value: "card", label: "Card" },
  ];

  const statusOptions: { value: StatusFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
  ];

  const openDetail = useCallback((order: ReceiptData) => {
    setSelectedOrder(order);
    setShowDetail(true);
  }, []);

  const closeDetail = () => {
    setShowDetail(false);
    setSelectedOrder(null);
  };

  const handleCancelClick = (invoiceNumber: string) => {
    setConfirmCancel(invoiceNumber);
    setCancelReason("");
  };

  const handleConfirmCancel = async () => {
    if (!confirmCancel) return;
    setIsCancelling(true);
    const success = await cancelOrder(confirmCancel, cancelReason || undefined);
    setIsCancelling(false);
    if (success) {
      setConfirmCancel(null);
      if (selectedOrder?.invoiceNumber === confirmCancel) {
        setSelectedOrder((prev) => prev ? { ...prev, status: "cancelled" } : null);
      }
    }
  };

  const canCancelOrders = hasPermission("sales") || hasPermission("manageSettings");

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">
            {currencySymbol}{todayTotal.toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Today&apos;s Sales</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">
            {todayOrderCount}
          </p>
          <p className="text-xs text-gray-400 mt-1">Today&apos;s Orders</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">
            {currencySymbol}{allTimeTotal.toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            All Time ({salesHistory.length} orders)
          </p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-violet-600">
            {currencySymbol}{filteredTotal.toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Filtered ({filtered.length} orders)
          </p>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search by invoice or product name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Date filter pills */}
        <div className="flex items-center gap-1.5">
          {dateOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setDateFilter(opt.value)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                dateFilter === opt.value
                  ? "bg-gray-800 text-white"
                  : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Payment filter pills */}
        <div className="flex items-center gap-1.5">
          {paymentOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setPaymentFilter(opt.value)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                paymentFilter === opt.value
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Status filter pills */}
        <div className="flex items-center gap-1.5">
          {statusOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setStatusFilter(opt.value)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                statusFilter === opt.value
                  ? "bg-violet-600 text-white"
                  : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-gray-300 mx-auto mb-3">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <p className="text-sm text-gray-500 font-medium">
              {salesHistory.length === 0
                ? "No sales yet"
                : "No matching transactions"}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {salesHistory.length === 0
                ? "Complete a sale in the POS terminal"
                : "Try a different search term or filter"}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">
                    Invoice
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden md:table-cell">
                    Date & Time
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden lg:table-cell">
                    Products
                  </th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500">
                    Items
                  </th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">
                    Payment
                  </th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">
                    Status
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((sale, i) => {
                  const date = new Date(sale.timestamp || sale.dateTime);
                  const productNames = sale.items
                    .map((item) => item.name)
                    .slice(0, 2)
                    .join(", ");
                  const moreCount = sale.items.length - 2;
                  const status = sale.status || "completed";
                  const statusStyle = STATUS_STYLES[status] || STATUS_STYLES.completed;
                  return (
                    <tr
                      key={sale.invoiceNumber || i}
                      onClick={() => openDetail(sale)}
                      className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                    >
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-medium text-gray-900">
                          {sale.invoiceNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-gray-600">
                        {date.toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}{" "}
                        {date.toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="text-gray-600 text-xs">
                          {productNames}
                          {moreCount > 0 && (
                            <span className="text-gray-400"> +{moreCount} more</span>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center text-gray-600 tabular-nums">
                        {sale.items.length}
                      </td>
                      <td className="px-4 py-3 text-center hidden sm:table-cell">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            sale.paymentMethod === "cash"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {sale.paymentMethod === "cash" ? "Cash" : "Card"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center hidden sm:table-cell">
                        <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusStyle.bg} ${statusStyle.text}`}>
                          {statusStyle.label}
                        </span>
                      </td>
                      <td className={`px-4 py-3 text-right tabular-nums font-semibold ${status === "cancelled" ? "text-gray-400 line-through" : "text-gray-900"}`}>
                        {currencySymbol}{sale.total.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {showDetail && selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          currencySymbol={currencySymbol}
          canCancel={canCancelOrders && (selectedOrder.status || "completed") === "completed"}
          onCancel={() => handleCancelClick(selectedOrder.invoiceNumber)}
          onClose={closeDetail}
        />
      )}

      {/* Cancel Confirmation Dialog */}
      {confirmCancel && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => !isCancelling && setConfirmCancel(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
            <div className="text-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-red-600">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Cancel Order?</h3>
              <p className="text-sm text-gray-500 mt-1">
                This will cancel order <span className="font-mono font-medium">{confirmCancel}</span>, refund the payment, and restore inventory.
              </p>
            </div>
            <div className="mb-4">
              <label className="text-xs text-gray-500 font-medium">Reason (optional)</label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                rows={2}
                className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                placeholder="e.g. Customer changed their mind"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmCancel(null)}
                disabled={isCancelling}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm disabled:opacity-50"
              >
                Keep Order
              </button>
              <button
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm disabled:opacity-50"
              >
                {isCancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OrderDetailModal({
  order,
  currencySymbol,
  canCancel,
  onCancel,
  onClose,
}: {
  order: ReceiptData;
  currencySymbol: string;
  canCancel: boolean;
  onCancel: () => void;
  onClose: () => void;
}) {
  const formatDateTime = (date: Date | string) =>
    new Date(date).toLocaleString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  const status = order.status || "completed";
  const statusStyle = STATUS_STYLES[status] || STATUS_STYLES.completed;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Store header */}
          <div className="text-center mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl mx-auto mb-3 flex items-center justify-center">
              <span className="text-white font-bold text-lg">C</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">CODENAX POS</h2>
            <p className="text-sm text-gray-500">Order Details</p>
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Invoice details */}
          <div className="text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Invoice</span>
              <span className="font-mono font-medium text-gray-900">
                {order.invoiceNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Date & Time</span>
              <span className="text-gray-900">
                {formatDateTime(order.dateTime)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Status</span>
              <span className={`text-xs font-medium px-2 py-1 rounded-full ${statusStyle.bg} ${statusStyle.text}`}>
                {statusStyle.label}
              </span>
            </div>
            {order.staffName && (
              <div className="flex justify-between">
                <span className="text-gray-500">Processed by</span>
                <span className="text-gray-900">{order.staffName}</span>
              </div>
            )}
            {order.tableNumber && (
              <div className="flex justify-between">
                <span className="text-gray-500">Table</span>
                <span className="text-gray-900">#{order.tableNumber}</span>
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Items table */}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b border-gray-200">
                <th className="text-left pb-2 font-medium">Item</th>
                <th className="text-center pb-2 font-medium w-10">Qty</th>
                <th className="text-right pb-2 font-medium">Price</th>
                <th className="text-right pb-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="py-2 pr-2 text-gray-900">{item.name}</td>
                  <td className="py-2 text-center tabular-nums text-gray-600">
                    {item.quantity}
                  </td>
                  <td className="py-2 text-right tabular-nums text-gray-600">
                    {currencySymbol}{item.price.toFixed(2)}
                  </td>
                  <td className="py-2 text-right tabular-nums font-medium text-gray-900">
                    {currencySymbol}{(item.price * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Billing summary */}
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {currencySymbol}{order.subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-600">
              <span>
                Discount ({(order.discountRate * 100).toFixed(0)}%)
              </span>
              <span className="tabular-nums">
                -{currencySymbol}{order.discount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({(order.taxRate * 100).toFixed(0)}%)</span>
              <span className="tabular-nums">{currencySymbol}{order.tax.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t-2 border-gray-900 my-3" />

          <div className={`flex justify-between font-bold text-lg ${status === "cancelled" ? "text-gray-400 line-through" : "text-gray-900"}`}>
            <span>GRAND TOTAL</span>
            <span className="tabular-nums">{currencySymbol}{order.total.toFixed(2)}</span>
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Payment details */}
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Method</span>
              <span className="font-medium text-gray-900 capitalize">
                {order.paymentMethod === "cash" ? "Cash" : "Card"}
              </span>
            </div>
            {order.paymentMethod === "cash" &&
              order.cashReceived != null && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Amount Received</span>
                    <span className="tabular-nums text-gray-900">
                      {currencySymbol}{order.cashReceived.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium text-emerald-600">
                    <span>Change Due</span>
                    <span className="tabular-nums">
                      {currencySymbol}{order.changeDue!.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            {status === "cancelled" && (
              <div className="flex justify-between text-red-600">
                <span>Payment Status</span>
                <span className="font-medium">Refunded</span>
              </div>
            )}
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          <p className="text-center text-gray-400 text-sm">
            {status === "cancelled" ? "This order has been cancelled." : "Thank you for your purchase!"}
          </p>

          {/* Action buttons */}
          <div className="flex gap-3 mt-6">
            {canCancel && (
              <button
                onClick={onCancel}
                className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
              >
                Cancel Order
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              Print
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
