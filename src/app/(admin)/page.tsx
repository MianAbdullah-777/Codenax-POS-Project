"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import type { ReceiptData, Product, CategoryListItem } from "@/types";

interface SummaryCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  color: string;
}

function SummaryCard({ title, value, subtitle, icon, color }: SummaryCardProps) {
  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-600",
    violet: "bg-violet-50 text-violet-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && (
            <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
          )}
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorMap[color] || colorMap.blue}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

function RecentTransactions({ sales }: { sales: ReceiptData[] }) {
  const { currencySymbol } = useStore();
  const recent = [...sales].reverse().slice(0, 8);

  if (recent.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-gray-300 mb-3">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <p className="text-sm text-gray-500 font-medium">No transactions yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Complete a sale in the POS terminal to see it here
        </p>
        <Link
          href="/pos"
          className="mt-3 text-sm text-blue-600 hover:text-blue-700 font-medium"
        >
          Go to POS Terminal
        </Link>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {recent.map((sale, i) => {
        const date = new Date(sale.timestamp || sale.dateTime);
        return (
          <div key={sale.invoiceNumber || i} className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${sale.paymentMethod === "cash" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>
                {sale.paymentMethod === "cash" ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                    <line x1="12" y1="1" x2="12" y2="23" />
                    <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {sale.invoiceNumber}
                </p>
                <p className="text-xs text-gray-400">
                  {date.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  &middot; {sale.items.length}{" "}
                  {sale.items.length === 1 ? "item" : "items"}
                </p>
              </div>
            </div>
            <span className="text-sm font-semibold text-gray-900 tabular-nums shrink-0">
              {currencySymbol}{sale.total.toFixed(2)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function LowStockList({ lowStock, outOfStock }: { lowStock: Product[]; outOfStock: Product[] }) {
  const items = [...outOfStock, ...lowStock].slice(0, 8);

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="w-12 h-12 text-gray-300 mb-3">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
        <p className="text-sm text-gray-500 font-medium">All stock levels healthy</p>
        <p className="text-xs text-gray-400 mt-1">
          No products are running low on stock
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {items.map((product) => (
        <div key={product.id} className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                product.stock === 0
                  ? "bg-red-50 text-red-600"
                  : "bg-amber-50 text-amber-600"
              }`}
            >
              {product.stock === 0 ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                  <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {product.name}
              </p>
              <p className="text-xs text-gray-400">{product.category}</p>
            </div>
          </div>
          <span
            className={`text-xs font-semibold px-2 py-1 rounded-full shrink-0 ${
              product.stock === 0
                ? "bg-red-100 text-red-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {product.stock === 0 ? "Out of stock" : `${product.stock} left`}
          </span>
        </div>
      ))}
    </div>
  );
}

function CategoryBreakdown({ inventory, categoryList }: { inventory: Product[]; categoryList: CategoryListItem[] }) {
  const catData = categoryList
    .map((cat) => {
      const products = inventory.filter((p) => p.category === cat.name);
      const totalStock = products.reduce((sum, p) => sum + p.stock, 0);
      return { ...cat, count: products.length, totalStock };
    })
    .sort((a, b) => b.count - a.count);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
      {catData.map((cat) => (
        <div
          key={cat.name}
          className="bg-gray-50 rounded-lg p-3 text-center hover:bg-gray-100 transition-colors"
        >
          <span className="text-2xl">{cat.icon || "📦"}</span>
          <p className="text-sm font-medium text-gray-900 mt-1">{cat.name}</p>
          <p className="text-xs text-gray-400">
            {cat.count} products &middot; {cat.totalStock} units
          </p>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const {
    todayTotal,
    todayOrderCount,
    totalProducts,
    lowStockProducts,
    outOfStockProducts,
    salesHistory,
    inventory,
    categoryList,
    isHydrated,
    dbStatus,
    currencySymbol,
  } = useStore();

  if (!isHydrated) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      {/* DB Error Banner */}
      {dbStatus === "error" && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-red-600">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-red-800">Database Connection Error</p>
            <p className="text-xs text-red-600">Unable to connect to the database. Data shown below may be default values. Check your DATABASE_URL configuration.</p>
          </div>
        </div>
      )}

      {dbStatus === "demo" && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-amber-600">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="16" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-medium text-amber-800">Demo Mode</p>
            <p className="text-xs text-amber-600">No database configured. Using sample data stored in your browser. Configure DATABASE_URL for persistent storage.</p>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard
          title="Today's Sales"
          value={`${currencySymbol}${todayTotal.toFixed(2)}`}
          subtitle={`${todayOrderCount} ${todayOrderCount === 1 ? "transaction" : "transactions"} today`}
          color="blue"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <line x1="12" y1="1" x2="12" y2="23" />
              <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
            </svg>
          }
        />
        <SummaryCard
          title="Total Orders"
          value={todayOrderCount}
          subtitle="Completed today"
          color="emerald"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
            </svg>
          }
        />
        <SummaryCard
          title="Total Products"
          value={totalProducts}
          subtitle={`Across ${categoryList.length} categories`}
          color="violet"
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          }
        />
        <SummaryCard
          title="Low Stock"
          value={lowStockProducts.length}
          subtitle={`${outOfStockProducts.length} out of stock`}
          color={lowStockProducts.length > 0 || outOfStockProducts.length > 0 ? "amber" : "emerald"}
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          }
        />
      </div>

      {/* Recent Transactions & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">
              Recent Transactions
            </h3>
            {salesHistory.length > 0 && (
              <Link
                href="/sales"
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                View all
              </Link>
            )}
          </div>
          <RecentTransactions sales={salesHistory} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Low Stock Alert</h3>
            {(lowStockProducts.length > 0 ||
              outOfStockProducts.length > 0) && (
              <Link
                href="/inventory"
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                View inventory
              </Link>
            )}
          </div>
          <LowStockList
            lowStock={lowStockProducts}
            outOfStock={outOfStockProducts}
          />
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h3 className="font-semibold text-gray-900 mb-4">
          Categories Overview
        </h3>
        <CategoryBreakdown inventory={inventory} categoryList={categoryList} />
      </div>
    </div>
  );
}
