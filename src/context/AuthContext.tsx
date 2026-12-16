"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase/client";
import type { StaffMember } from "@/types";

interface AuthContextValue {
  user: StaffMember | null;
  loading: boolean;
  isAuthenticated: boolean;
  isConfigured: boolean;
  login: (email: string, password: string) => Promise<{ error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function checkConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  if (url.includes("YOUR_PROJECT_REF") || key === "your-anon-key-here") return false;
  return true;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<StaffMember | null>(null);
  const [loading, setLoading] = useState(true);
  const isConfigured = checkConfigured();

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    const supabase = getSupabaseBrowser();

    async function loadSession() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const res = await fetch("/api/auth/me", {
            headers: { Authorization: `Bearer ${session.access_token}` },
          });
          if (res.ok) {
            const staff = await res.json();
            setUser(staff as StaffMember);
            localStorage.setItem("codenax_auth_user", JSON.stringify(staff));
          } else {
            setUser(null);
            localStorage.removeItem("codenax_auth_user");
          }
        } else {
          setUser(null);
          localStorage.removeItem("codenax_auth_user");
        }
      } catch {
        const cached = localStorage.getItem("codenax_auth_user");
        if (cached) {
          try { setUser(JSON.parse(cached)); } catch { /* ignore */ }
        }
      }
      setLoading(false);
    }

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      async (event: string, session: any) => {
        if (event === "SIGNED_OUT" || !session) {
          setUser(null);
          localStorage.removeItem("codenax_auth_user");
          return;
        }
        if (event === "TOKEN_REFRESHED" || event === "SIGNED_IN") {
          try {
            const res = await fetch("/api/auth/me", {
              headers: { Authorization: `Bearer ${session.access_token}` },
            });
            if (res.ok) {
              const staff = await res.json();
              setUser(staff as StaffMember);
              localStorage.setItem("codenax_auth_user", JSON.stringify(staff));
            }
          } catch { /* keep existing user */ }
        }
      },
    );

    return () => subscription.unsubscribe();
  }, [isConfigured]);

  const login = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      if (!isConfigured) {
        return { error: "Supabase is not configured. Please set up your .env.local file." };
      }

      const supabase = getSupabaseBrowser();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) {
        return { error: authError.message };
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        return { error: "Login failed — no session created" };
      }

      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        await supabase.auth.signOut();
        return { error: body.error || "No staff profile linked to this account" };
      }

      const staff = await res.json();
      setUser(staff as StaffMember);
      localStorage.setItem("codenax_auth_user", JSON.stringify(staff));
      localStorage.setItem("codenax_store", JSON.stringify({
        ...JSON.parse(localStorage.getItem("codenax_store") || "{}"),
        currentUserId: staff.id,
      }));
      return {};
    },
    [isConfigured],
  );

  const logout = useCallback(async () => {
    if (isConfigured) {
      const supabase = getSupabaseBrowser();
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem("codenax_auth_user");
    router.push("/login");
  }, [isConfigured, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        isConfigured,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
