"use client";

import { useStore } from "@/context/StoreContext";
import type { DbStatus } from "@/types";

const statusConfig: Record<DbStatus, { dot: string; bg: string; text: string; label: string }> = {
  checking: {
    dot: "bg-gray-400 animate-pulse",
    bg: "bg-gray-50 border-gray-200",
    text: "text-gray-500",
    label: "Checking...",
  },
  connected: {
    dot: "bg-emerald-500",
    bg: "bg-emerald-50 border-emerald-200",
    text: "text-emerald-700",
    label: "Connected",
  },
  demo: {
    dot: "bg-amber-500",
    bg: "bg-amber-50 border-amber-200",
    text: "text-amber-700",
    label: "Demo Mode",
  },
  error: {
    dot: "bg-red-500",
    bg: "bg-red-50 border-red-200",
    text: "text-red-700",
    label: "DB Error",
  },
};

export default function ConnectionBadge() {
  const { dbStatus } = useStore();
  const cfg = statusConfig[dbStatus];

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${cfg.bg} ${cfg.text}`}
      title={
        dbStatus === "connected"
          ? "Connected to PostgreSQL database"
          : dbStatus === "demo"
            ? "No database configured — using local sample data"
            : dbStatus === "error"
              ? "Database connection failed — data may not be saved"
              : "Checking database connection..."
      }
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </div>
  );
}
