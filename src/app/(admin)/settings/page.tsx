"use client";

import { useState, useEffect } from "react";
import { useStore } from "@/context/StoreContext";
import { ConfirmDialog } from "@/components/Modal";

export default function SettingsPage() {
  const { restaurantSettings, updateSettings, showToast, dbStatus } = useStore();
  const [form, setForm] = useState(restaurantSettings);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    setForm(restaurantSettings);
  }, [restaurantSettings]);

  const update = (field: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    if (!form.storeName.trim()) {
      showToast("Store name is required", "error");
      return;
    }
    if (form.taxRate < 0 || form.taxRate > 100) {
      showToast("Tax rate must be between 0 and 100", "error");
      return;
    }
    if (form.discountRate < 0 || form.discountRate > 100) {
      showToast("Discount rate must be between 0 and 100", "error");
      return;
    }
    updateSettings(form);
  };

  const handleClearData = () => {
    try {
      localStorage.removeItem("codenax_store");
    } catch {}
    window.location.reload();
  };

  const handleReset = () => {
    setForm(restaurantSettings);
    showToast("Form reset to saved values", "info");
  };

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(restaurantSettings);

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      <div className="max-w-2xl space-y-6">
        {/* Store Information */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-blue-600">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            Store Information
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Store Name *
              </label>
              <input
                type="text"
                value={form.storeName}
                onChange={(e) => update("storeName", e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                placeholder="123 Main Street, City, Country"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="+1 234 567 8900"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Logo URL
              </label>
              <input
                type="url"
                value={form.logoUrl}
                onChange={(e) => update("logoUrl", e.target.value)}
                placeholder="https://example.com/logo.png"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Financial Settings */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-emerald-600">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
            Financial Settings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Currency
              </label>
              <select
                value={form.currency}
                onChange={(e) => update("currency", e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (&euro;)</option>
                <option value="GBP">GBP (&pound;)</option>
                <option value="PKR">PKR (Rs)</option>
                <option value="INR">INR (&rupee;)</option>
                <option value="AED">AED (د.إ)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tax Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.taxRate}
                onChange={(e) => update("taxRate", parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Discount Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.discountRate}
                onChange={(e) => update("discountRate", parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-violet-600">
              <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
              <line x1="1" y1="10" x2="23" y2="10" />
            </svg>
            Payment Methods
          </h3>
          <div className="space-y-3">
            <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 bg-emerald-100 text-emerald-700 rounded-lg flex items-center justify-center text-sm font-bold">$</span>
                <div>
                  <p className="text-sm font-medium text-gray-900">Cash</p>
                  <p className="text-xs text-gray-400">Accept cash payments</p>
                </div>
              </div>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={form.enableCash}
                  onChange={(e) => update("enableCash", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 transition-colors" />
                <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow peer-checked:translate-x-5 transition-transform" />
              </div>
            </label>
            <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 bg-blue-100 text-blue-700 rounded-lg flex items-center justify-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-medium text-gray-900">Card</p>
                  <p className="text-xs text-gray-400">Accept card payments</p>
                </div>
              </div>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={form.enableCard}
                  onChange={(e) => update("enableCard", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-blue-600 transition-colors" />
                <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow peer-checked:translate-x-5 transition-transform" />
              </div>
            </label>
          </div>
        </div>

        {/* Receipt Settings */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-orange-600">
              <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            Receipt Preferences
          </h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Receipt Header Message
              </label>
              <input
                type="text"
                value={form.receiptHeader}
                onChange={(e) => update("receiptHeader", e.target.value)}
                placeholder="e.g. Thank you for your order!"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Receipt Footer Message
              </label>
              <input
                type="text"
                value={form.receiptFooter}
                onChange={(e) => update("receiptFooter", e.target.value)}
                placeholder="e.g. Visit us again soon!"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center gap-2">
            {isDirty && (
              <span className="flex items-center gap-1.5 text-xs text-amber-600 font-medium">
                <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
                Unsaved changes
              </span>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleReset}
              disabled={!isDirty}
              className="px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Save Changes
            </button>
          </div>
        </div>

        {/* Data Management */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-red-500">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
            Data Management
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            {dbStatus === "connected"
              ? "This POS system is connected to a PostgreSQL database. Clearing local data will only remove browser cache — your database data is preserved."
              : dbStatus === "demo"
                ? "Running in demo mode. All data is stored in your browser’s local storage. Clearing data will reset everything."
                : "Database connection error. Changes may not persist until the connection is restored."}
          </p>
          {dbStatus === "demo" && (
            <button
              onClick={() => setConfirmClear(true)}
              className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 text-sm font-medium rounded-lg transition-colors border border-red-200"
            >
              Clear Local Data
            </button>
          )}
        </div>

        {/* About */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-900 mb-2">About</h3>
          <div className="text-sm text-gray-500 space-y-1">
            <p>
              <span className="font-medium text-gray-700">System:</span>{" "}
              {restaurantSettings.storeName}
            </p>
            <p>
              <span className="font-medium text-gray-700">Version:</span> 1.0.0
            </p>
            <p>
              <span className="font-medium text-gray-700">Framework:</span>{" "}
              Next.js + React + Tailwind CSS
            </p>
            <p>
              <span className="font-medium text-gray-700">Storage:</span>{" "}
              {dbStatus === "connected" ? (
                <span className="text-emerald-600">PostgreSQL Database (Connected)</span>
              ) : dbStatus === "demo" ? (
                <span className="text-amber-600">Browser Local Storage (Demo Mode)</span>
              ) : dbStatus === "error" ? (
                <span className="text-red-600">Database Connection Error</span>
              ) : (
                "Checking..."
              )}
            </p>
            <p>
              <span className="font-medium text-gray-700">Tax Rate:</span>{" "}
              {restaurantSettings.taxRate}%
            </p>
            <p>
              <span className="font-medium text-gray-700">Discount Rate:</span>{" "}
              {restaurantSettings.discountRate}%
            </p>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={handleClearData}
        title="Clear All Data"
        message="This will permanently delete all sales history, products, categories, staff, shifts, and settings. Your POS will be reset to its default state. This action cannot be undone."
        confirmLabel="Clear Everything"
        danger
      />
    </div>
  );
}
