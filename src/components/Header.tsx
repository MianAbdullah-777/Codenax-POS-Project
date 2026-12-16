"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/context/StoreContext";
import ConnectionBadge from "@/components/ConnectionBadge";

const pageMeta: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Dashboard", subtitle: "Overview & Analytics" },
  "/pos": { title: "POS Terminal", subtitle: "Codenax Point of Sale" },
  "/tables": { title: "Tables", subtitle: "Table Management" },
  "/kitchen": { title: "Kitchen", subtitle: "Kitchen Display Screen" },
  "/products": { title: "Products", subtitle: "Product Management" },
  "/categories": { title: "Categories", subtitle: "Category Management" },
  "/inventory": { title: "Inventory", subtitle: "Stock Management" },
  "/customers": { title: "Customers", subtitle: "Customer Management" },
  "/sales": { title: "Sales History", subtitle: "Transaction Records" },
  "/reports": { title: "Reports", subtitle: "Business Reports" },
  "/staff": { title: "Staff", subtitle: "Staff Management" },
  "/settings": { title: "Settings", subtitle: "System Configuration" },
};

function UserBadge() {
  const { currentUser } = useStore();
  const initial = currentUser.name ? currentUser.name.charAt(0).toUpperCase() : "U";
  return (
    <div className="flex items-center gap-2 pl-3 sm:pl-4 border-l border-gray-200">
      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
        <span className="text-blue-600 font-semibold text-sm">{initial}</span>
      </div>
      <div className="hidden sm:block">
        <p className="text-sm font-medium text-gray-700">{currentUser.name}</p>
        <p className="text-xs text-gray-500 capitalize">{currentUser.role}</p>
      </div>
    </div>
  );
}

interface HeaderProps {
  onMenuToggle: () => void;
  cartCount?: number;
  onCartToggle?: () => void;
}

export default function Header({ onMenuToggle, cartCount = 0, onCartToggle }: HeaderProps) {
  const [now, setNow] = useState<Date | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const update = () => setNow(new Date());
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  const timeStr = now
    ? now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  const dateStr = now
    ? now.toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  const page = pageMeta[pathname] || { title: "Codenax POS", subtitle: "" };

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 shrink-0">
      {/* Left */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="md:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
          aria-label="Toggle menu"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
        <div>
          <h1 className="font-semibold text-gray-900 text-sm sm:text-base">
            {page.title}
          </h1>
          <p className="text-xs text-gray-500 hidden sm:block">
            {page.subtitle}
          </p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Connection Status */}
        <div className="hidden sm:block">
          <ConnectionBadge />
        </div>

        {/* Date & Time */}
        {now && (
          <div className="hidden sm:block text-right">
            <p className="text-sm font-medium text-gray-700">{timeStr}</p>
            <p className="text-xs text-gray-500">{dateStr}</p>
          </div>
        )}

        {/* Mobile cart toggle — only shown when onCartToggle is provided (POS page) */}
        {onCartToggle && (
          <button
            onClick={onCartToggle}
            className="md:hidden relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg"
            aria-label="Toggle cart"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </button>
        )}

        {/* User profile */}
        <UserBadge />
      </div>
    </header>
  );
}
