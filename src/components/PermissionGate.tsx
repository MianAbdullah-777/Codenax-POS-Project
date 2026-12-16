"use client";

import { useStore } from "@/context/StoreContext";
import type { PermissionKey } from "@/types";
import type { ReactNode } from "react";

interface PermissionGateProps {
  permission: PermissionKey;
  children: ReactNode;
}

export default function PermissionGate({ permission, children }: PermissionGateProps) {
  const { hasPermission, currentUser } = useStore();

  if (!hasPermission(permission)) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-8 h-8 text-red-500">
              <circle cx="12" cy="12" r="10" />
              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-slate-800 mb-2">Access Denied</h2>
          <p className="text-slate-500 mb-4">
            Your role ({currentUser.role}) does not have permission to access this page.
          </p>
          <p className="text-sm text-slate-400">
            Contact an administrator if you need access.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
