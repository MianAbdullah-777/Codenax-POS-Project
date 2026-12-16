"use client";

import { useState, useCallback } from "react";
import { useStore } from "@/context/StoreContext";
import { Modal } from "@/components/Modal";
import { api } from "@/lib/api";

interface ShiftSalesData {
  totalSales: number;
  totalOrders: number;
  cashSales: number;
  cardSales: number;
}

export default function ShiftsPage() {
  const { shifts, activeShift, startShift, endShift, currentUser, staffList, showToast, currencySymbol } = useStore();
  const [showStartModal, setShowStartModal] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [openingCash, setOpeningCash] = useState("");
  const [closingCash, setClosingCash] = useState("");
  const [endNotes, setEndNotes] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState<number>(currentUser.id);
  const [shiftSales, setShiftSales] = useState<ShiftSalesData | null>(null);
  const [loadingSales, setLoadingSales] = useState(false);

  const activeStaff = staffList.filter((s) => s.status === "active");

  const openEndShiftModal = useCallback(async () => {
    setShowEndModal(true);
    setShiftSales(null);
    if (activeShift) {
      setLoadingSales(true);
      try {
        const data = await api.shifts.get(activeShift.id);
        if (data && typeof data === "object" && "shiftSales" in data) {
          setShiftSales(data.shiftSales as unknown as ShiftSalesData);
        }
      } catch {
        // Shift sales not available — will fall back to no breakdown
      }
      setLoadingSales(false);
    }
  }, [activeShift]);

  const handleStartShift = () => {
    const amount = parseFloat(openingCash);
    if (isNaN(amount) || amount < 0) {
      showToast("Please enter a valid opening cash amount", "error");
      return;
    }
    startShift(amount, selectedStaffId);
    setShowStartModal(false);
    setOpeningCash("");
    setSelectedStaffId(currentUser.id);
  };

  const handleEndShift = () => {
    const amount = parseFloat(closingCash);
    if (isNaN(amount) || amount < 0) {
      showToast("Please enter a valid closing cash amount", "error");
      return;
    }
    endShift(amount, endNotes);
    setShowEndModal(false);
    setClosingCash("");
    setEndNotes("");
  };

  const completedShifts = [...shifts]
    .filter((s) => s.status === "completed")
    .reverse();

  const formatDuration = (start: string, end: string) => {
    const ms = new Date(end).getTime() - new Date(start).getTime();
    const hours = Math.floor(ms / 3600000);
    const mins = Math.floor((ms % 3600000) / 60000);
    return `${hours}h ${mins}m`;
  };

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      {/* Active Shift Banner */}
      {activeShift ? (
        <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 rounded-xl p-5 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-pulse" />
                <span className="text-emerald-100 text-xs font-semibold uppercase tracking-wider">
                  Active Shift
                </span>
              </div>
              <p className="text-xl font-bold">{activeShift.staffName}</p>
              <div className="flex flex-wrap gap-4 mt-3 text-sm text-emerald-100">
                <span>
                  Started:{" "}
                  {new Date(activeShift.startTime).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span>Opening Cash: {currencySymbol}{activeShift.openingCash.toFixed(2)}</span>
              </div>
            </div>
            <button
              onClick={openEndShiftModal}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white text-sm font-medium rounded-lg transition-colors backdrop-blur-sm border border-white/20"
            >
              End Shift
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border-2 border-dashed border-gray-300 p-8 text-center">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-gray-300 mx-auto mb-3">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <p className="text-sm font-medium text-gray-600 mb-1">
            No Active Shift
          </p>
          <p className="text-xs text-gray-400 mb-4">
            Start a new shift to begin tracking sales and cash flow
          </p>
          <button
            onClick={() => setShowStartModal(true)}
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="16" />
              <line x1="8" y1="12" x2="16" y2="12" />
            </svg>
            Start New Shift
          </button>
        </div>
      )}

      {/* Shift Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-gray-900">{shifts.length}</p>
          <p className="text-xs text-gray-400 mt-1">Total Shifts</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-emerald-600">
            {currencySymbol}{completedShifts.reduce((s, sh) => s + sh.totalSales, 0).toFixed(2)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Total Sales</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className="text-2xl font-bold text-blue-600">
            {completedShifts.reduce((s, sh) => s + sh.totalOrders, 0)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Total Orders</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
          <p className={`text-2xl font-bold ${
            completedShifts.length > 0
              ? (completedShifts.reduce((s, sh) => s + (sh.cashDifference || 0), 0) >= 0
                ? "text-emerald-600"
                : "text-red-600")
              : "text-gray-900"
          }`}>
            {completedShifts.length > 0
              ? `${currencySymbol}${completedShifts.reduce((s, sh) => s + (sh.cashDifference || 0), 0).toFixed(2)}`
              : `${currencySymbol}0.00`}
          </p>
          <p className="text-xs text-gray-400 mt-1">Cash Variance</p>
        </div>
      </div>

      {/* Shift History */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h3 className="font-semibold text-gray-900">Shift History</h3>
        </div>
        {completedShifts.length === 0 ? (
          <div className="text-center py-12">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-gray-300 mx-auto mb-3">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <p className="text-sm text-gray-500 font-medium">
              No completed shifts yet
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Start and end a shift to see history here
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-500">Staff</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Date</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Duration</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">Sales</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-500 hidden sm:table-cell">Orders</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Opening</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500 hidden md:table-cell">Closing</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-500">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {completedShifts.map((shift) => (
                  <tr key={shift.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900">
                        {shift.staffName}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell text-gray-600">
                      {new Date(shift.startTime).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-center hidden md:table-cell text-gray-600">
                      {shift.endTime
                        ? formatDuration(shift.startTime, shift.endTime)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-gray-900">
                      {currencySymbol}{shift.totalSales.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-center hidden sm:table-cell text-gray-600">
                      {shift.totalOrders}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-600 hidden md:table-cell">
                      {currencySymbol}{shift.openingCash.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-gray-600 hidden md:table-cell">
                      {shift.closingCash != null ? `${currencySymbol}${shift.closingCash.toFixed(2)}` : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {shift.cashDifference !== null ? (
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            shift.cashDifference >= 0
                              ? "text-emerald-600"
                              : "text-red-600"
                          }`}
                        >
                          {shift.cashDifference >= 0 ? "+" : ""}
                          {currencySymbol}{shift.cashDifference.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Start Shift Modal */}
      <Modal
        open={showStartModal}
        onClose={() => setShowStartModal(false)}
        title="Start New Shift"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Staff Member
            </label>
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(Number(e.target.value))}
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {activeStaff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-400 mt-1">
              Select the staff member starting this shift
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Opening Cash Amount ({currencySymbol.trim()})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              placeholder="0.00"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter") handleStartShift(); }}
            />
            <p className="text-xs text-gray-400 mt-1">
              Count and enter the cash in the drawer before starting
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setShowStartModal(false)}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleStartShift}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Start Shift
            </button>
          </div>
        </div>
      </Modal>

      {/* End Shift Modal */}
      <Modal
        open={showEndModal}
        onClose={() => setShowEndModal(false)}
        title="End Shift"
      >
        {activeShift && (
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Staff</span>
                <span className="font-medium text-gray-900">{activeShift.staffName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Started</span>
                <span className="font-medium text-gray-900">
                  {new Date(activeShift.startTime).toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Opening Cash</span>
                <span className="font-medium text-gray-900">
                  {currencySymbol}{activeShift.openingCash.toFixed(2)}
                </span>
              </div>
            </div>

            {loadingSales ? (
              <div className="bg-blue-50 rounded-lg p-3 text-center">
                <p className="text-xs text-blue-500">Loading shift sales data...</p>
              </div>
            ) : shiftSales && (
              <div className="bg-blue-50 rounded-lg p-3 space-y-2 text-sm">
                <p className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">
                  Shift Summary
                </p>
                <div className="flex justify-between">
                  <span className="text-blue-600">Total Sales</span>
                  <span className="font-medium text-blue-900">
                    {currencySymbol}{shiftSales.totalSales.toFixed(2)}
                    <span className="text-blue-400 text-xs ml-1">({shiftSales.totalOrders} orders)</span>
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Cash Sales</span>
                  <span className="font-medium text-emerald-700">
                    {currencySymbol}{shiftSales.cashSales.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-600">Card Sales</span>
                  <span className="font-medium text-blue-900">
                    {currencySymbol}{shiftSales.cardSales.toFixed(2)}
                  </span>
                </div>
                <div className="border-t border-blue-200 pt-2 flex justify-between">
                  <span className="text-blue-700 font-medium">Expected Cash</span>
                  <span className="font-bold text-blue-900">
                    {currencySymbol}{(activeShift.openingCash + shiftSales.cashSales).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Closing Cash Amount ({currencySymbol.trim()})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={closingCash}
                onChange={(e) => setClosingCash(e.target.value)}
                placeholder="0.00"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                autoFocus
              />
              {closingCash && shiftSales && (
                <p className={`text-xs mt-1 font-medium ${
                  parseFloat(closingCash) - (activeShift.openingCash + shiftSales.cashSales) >= 0
                    ? "text-emerald-600" : "text-red-600"
                }`}>
                  Variance: {parseFloat(closingCash) - (activeShift.openingCash + shiftSales.cashSales) >= 0 ? "+" : ""}
                  {currencySymbol}{(parseFloat(closingCash) - (activeShift.openingCash + shiftSales.cashSales)).toFixed(2)}
                </p>
              )}
              {!shiftSales && (
                <p className="text-xs text-gray-400 mt-1">
                  Count and enter the actual cash in the drawer
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes (Optional)
              </label>
              <textarea
                value={endNotes}
                onChange={(e) => setEndNotes(e.target.value)}
                placeholder="Any notes about this shift..."
                rows={2}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowEndModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleEndShift}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
              >
                End Shift
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
