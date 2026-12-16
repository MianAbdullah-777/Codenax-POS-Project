"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { StoreProvider } from "@/context/StoreContext";
import PermissionGate from "@/components/PermissionGate";
import type { PermissionKey } from "@/types";

const ROUTE_PERMISSIONS: Record<string, PermissionKey> = {
  "/": "dashboard",
  "/pos": "pos",
  "/tables": "tables",
  "/kitchen": "kitchen",
  "/products": "products",
  "/categories": "categories",
  "/inventory": "inventory",
  "/customers": "customers",
  "/sales": "sales",
  "/reports": "reports",
  "/staff": "staff",
  "/shifts": "shifts",
  "/settings": "settings",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { loading, isAuthenticated, isConfigured } = useAuth();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-100 font-[family-name:var(--font-geist-sans)]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (isConfigured && !isAuthenticated) {
    return null;
  }

  return (
    <StoreProvider>
      <div className="flex h-screen overflow-hidden bg-gray-100 font-[family-name:var(--font-geist-sans)]">
        {/* Mobile sidebar backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 md:w-16 lg:w-64 md:static md:z-auto bg-slate-800 flex flex-col shrink-0 transition-transform duration-300 ease-in-out ${
            sidebarOpen
              ? "translate-x-0"
              : "-translate-x-full md:translate-x-0"
          }`}
        >
          <Sidebar onClose={() => setSidebarOpen(false)} />
        </aside>

        {/* Main area */}
        <div className="flex-1 flex flex-col min-w-0">
          <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
          {(() => {
            const requiredPerm = ROUTE_PERMISSIONS[pathname];
            if (requiredPerm) {
              return <PermissionGate permission={requiredPerm}>{children}</PermissionGate>;
            }
            return children;
          })()}
        </div>
      </div>
    </StoreProvider>
  );
}
