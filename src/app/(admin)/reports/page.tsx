"use client";

import { useState, useEffect, useCallback } from "react";
import { useStore } from "@/context/StoreContext";
import { api } from "@/lib/api";

type DateRange = "today" | "week" | "month" | "all";

interface ReportData {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  topProducts: { name: string; quantity: number; revenue: number }[];
  salesByCategory: { category: string; categoryIcon: string | null; revenue: number; orderCount: number; itemsSold: number }[];
  salesByPaymentMethod: { method: string; count: number; total: number }[];
  dailySales: { date: string; total: number; count: number }[];
  lowStock: { id: number; name: string; sku: string; stock: number; minStock: number; category: string }[];
  topCustomers: { id: number; name: string; email: string; orderCount: number; totalSpent: number }[];
  staffPerformance: { staffId: number; staffName: string; role: string; shiftCount: number; totalSales: number; totalOrders: number }[];
}

export default function ReportsPage() {
  const { dbStatus, currencySymbol } = useStore();
  const [dateRange, setDateRange] = useState<DateRange>("all");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async (range: DateRange) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      const now = new Date();
      if (range === "today") {
        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        params.set("from", todayStr);
      } else if (range === "week") {
        const weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7);
        params.set("from", weekAgo.toISOString().slice(0, 10));
      } else if (range === "month") {
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
        params.set("from", monthAgo.toISOString().slice(0, 10));
      }
      const qs = params.toString();
      const data = await api.reports.summary(qs || undefined);
      setReport(data as unknown as ReportData);
    } catch {
      setReport(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (dbStatus === "connected") fetchReport(dateRange);
    else setLoading(false);
  }, [dateRange, dbStatus, fetchReport]);

  const dateOptions: { value: DateRange; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "all", label: "All Time" },
  ];

  if (dbStatus !== "connected") {
    return (
      <div className="flex-1 overflow-auto p-4 md:p-6">
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 text-center">
          <p className="text-sm font-medium text-amber-800">Reports require a database connection</p>
          <p className="text-xs text-amber-600 mt-1">Connect to PostgreSQL to view sales analytics</p>
        </div>
      </div>
    );
  }

  const cashTotal = report?.salesByPaymentMethod?.find((m) => m.method === "cash")?.total ?? 0;
  const cardTotal = report?.salesByPaymentMethod?.find((m) => m.method === "card")?.total ?? 0;
  const totalRevenue = report?.totalRevenue ?? 0;

  const dailySales = [...(report?.dailySales ?? [])].reverse();
  const maxDayTotal = Math.max(...dailySales.map((d) => d.total), 1);

  return (
    <div className="flex-1 overflow-auto p-4 md:p-6 space-y-6">
      {/* Date Filter */}
      <div className="flex items-center gap-2">
        {dateOptions.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setDateRange(opt.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === opt.value
                ? "bg-gray-800 text-white"
                : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : !report ? (
        <div className="text-center py-20 text-gray-400 text-sm">
          Failed to load report data
        </div>
      ) : (
        <>
          {/* Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-400 uppercase font-medium">Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {currencySymbol}{totalRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">{report.totalOrders} orders</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-400 uppercase font-medium">Avg Order Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {currencySymbol}{report.averageOrderValue.toFixed(2)}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-400 uppercase font-medium">Cash Revenue</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">
                {currencySymbol}{cashTotal.toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {report.salesByPaymentMethod?.find((m) => m.method === "cash")?.count ?? 0} orders
              </p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-400 uppercase font-medium">Card Revenue</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                {currencySymbol}{cardTotal.toFixed(2)}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {report.salesByPaymentMethod?.find((m) => m.method === "card")?.count ?? 0} orders
              </p>
            </div>
          </div>

          {/* Daily Sales Trend */}
          {dailySales.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">
                Daily Sales Trend
              </h3>
              <div className="space-y-3">
                <div className="flex items-end gap-2 h-40">
                  {dailySales.slice(-14).map((day) => (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-gray-900 tabular-nums">
                        {day.total > 0 ? `${currencySymbol}${Number(day.total).toFixed(0)}` : ""}
                      </span>
                      <div className="w-full flex justify-center">
                        <div
                          className="w-full max-w-[40px] bg-blue-500 rounded-t-md transition-all hover:bg-blue-600"
                          style={{
                            height: `${Math.max((Number(day.total) / maxDayTotal) * 120, day.total > 0 ? 8 : 2)}px`,
                          }}
                          title={`${day.date}: ${currencySymbol}${Number(day.total).toFixed(2)} (${day.count} orders)`}
                        />
                      </div>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {new Date(day.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-gray-100 pt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-400">
                    Period total: {currencySymbol}{dailySales.reduce((s, d) => s + Number(d.total), 0).toFixed(2)}
                  </span>
                  <span className="text-xs text-gray-400">
                    {dailySales.reduce((s, d) => s + d.count, 0)} orders
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Payment Breakdown */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Payment Breakdown</h3>
              {totalRevenue === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">No data available</p>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600 flex items-center gap-2">
                        <span className="w-3 h-3 bg-emerald-500 rounded-full" />
                        Cash
                      </span>
                      <span className="font-medium text-gray-900">
                        {currencySymbol}{cashTotal.toFixed(2)}{" "}
                        <span className="text-gray-400 text-xs">
                          ({totalRevenue > 0 ? ((cashTotal / totalRevenue) * 100).toFixed(0) : 0}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full transition-all"
                        style={{ width: `${totalRevenue > 0 ? (cashTotal / totalRevenue) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600 flex items-center gap-2">
                        <span className="w-3 h-3 bg-blue-500 rounded-full" />
                        Card
                      </span>
                      <span className="font-medium text-gray-900">
                        {currencySymbol}{cardTotal.toFixed(2)}{" "}
                        <span className="text-gray-400 text-xs">
                          ({totalRevenue > 0 ? ((cardTotal / totalRevenue) * 100).toFixed(0) : 0}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${totalRevenue > 0 ? (cardTotal / totalRevenue) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Top Products */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Top Selling Products</h3>
              {(report.topProducts?.length ?? 0) === 0 ? (
                <p className="text-sm text-gray-400 text-center py-8">No sales data yet</p>
              ) : (
                <div className="divide-y divide-gray-100">
                  {report.topProducts.slice(0, 5).map((p, i) => (
                    <div key={p.name} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center text-xs font-bold">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.quantity} units sold</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 tabular-nums">
                        {currencySymbol}{Number(p.revenue).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Category Sales */}
          {(report.salesByCategory?.length ?? 0) > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Sales by Category</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {report.salesByCategory.map((cat) => (
                  <div key={cat.category} className="bg-gray-50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg">{cat.categoryIcon || "📦"}</span>
                      <span className="text-sm font-medium text-gray-900">{cat.category}</span>
                    </div>
                    <p className="text-lg font-bold text-gray-900">
                      {currencySymbol}{Number(cat.revenue).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400">{cat.itemsSold} units · {cat.orderCount} orders</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Low Stock Alerts */}
            {(report.lowStock?.length ?? 0) > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Low Stock Products</h3>
                <div className="divide-y divide-gray-100">
                  {report.lowStock.map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400">{p.category} · SKU: {p.sku}</p>
                      </div>
                      <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                        p.stock === 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                      }`}>
                        {p.stock === 0 ? "Out" : `${p.stock}/${p.minStock}`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Top Customers */}
            {(report.topCustomers?.length ?? 0) > 0 && (
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-4">Top Customers</h3>
                <div className="divide-y divide-gray-100">
                  {report.topCustomers.slice(0, 5).map((c, i) => (
                    <div key={c.id} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-violet-50 text-violet-600 rounded-full flex items-center justify-center text-xs font-bold">
                          {i + 1}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{c.name}</p>
                          <p className="text-xs text-gray-400">{c.orderCount} orders</p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 tabular-nums">
                        {currencySymbol}{Number(c.totalSpent).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Staff Performance */}
          {(report.staffPerformance?.length ?? 0) > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-900 mb-4">Staff Performance</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left pb-2 font-medium text-gray-500">Staff</th>
                      <th className="text-center pb-2 font-medium text-gray-500">Role</th>
                      <th className="text-center pb-2 font-medium text-gray-500">Shifts</th>
                      <th className="text-center pb-2 font-medium text-gray-500">Orders</th>
                      <th className="text-right pb-2 font-medium text-gray-500">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {report.staffPerformance.map((s) => (
                      <tr key={s.staffId} className="hover:bg-gray-50">
                        <td className="py-2.5 font-medium text-gray-900">{s.staffName}</td>
                        <td className="py-2.5 text-center">
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 capitalize">
                            {s.role}
                          </span>
                        </td>
                        <td className="py-2.5 text-center text-gray-600">{s.shiftCount}</td>
                        <td className="py-2.5 text-center text-gray-600">{s.totalOrders}</td>
                        <td className="py-2.5 text-right tabular-nums font-semibold text-gray-900">
                          {currencySymbol}{Number(s.totalSales).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
