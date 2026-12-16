import { getSupabaseBrowser } from "@/lib/supabase/client";

const BASE = "/api";

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return false;
  if (url.includes("YOUR_PROJECT_REF") || key === "your-anon-key-here") return false;
  return true;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!isSupabaseConfigured()) return headers;
  try {
    const supabase = getSupabaseBrowser();
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers["Authorization"] = `Bearer ${session.access_token}`;
    }
  } catch {
    // Supabase not available — proceed without token
  }
  return headers;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const existingHeaders = options?.headers as Record<string, string> | undefined;
  const res = await fetch(`${BASE}${url}`, {
    ...options,
    headers: { ...headers, ...existingHeaders },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

function get<T>(url: string) {
  return request<T>(url);
}

function post<T>(url: string, body: unknown) {
  return request<T>(url, { method: "POST", body: JSON.stringify(body) });
}

function put<T>(url: string, body: unknown) {
  return request<T>(url, { method: "PUT", body: JSON.stringify(body) });
}

function patch<T>(url: string, body: unknown) {
  return request<T>(url, { method: "PATCH", body: JSON.stringify(body) });
}

function del<T>(url: string) {
  return request<T>(url, { method: "DELETE" });
}

export const api = {
  health: {
    check: () => get<{ status: string; message: string }>("/health"),
  },
  products: {
    list: () => get<{ products: Product[] }>("/products"),
    get: (id: number) => get<Product>(`/products/${id}`),
    create: (data: Partial<Product>) => post<Product>("/products", data),
    update: (id: number, data: Partial<Product>) => put<Product>(`/products/${id}`, data),
    delete: (id: number) => del<{ success: boolean }>(`/products/${id}`),
  },
  categories: {
    list: () => get<{ categories: CategoryListItem[] }>("/categories"),
    create: (data: Partial<CategoryListItem>) => post<CategoryListItem>("/categories", data),
    update: (id: number, data: Partial<CategoryListItem>) => put<CategoryListItem>(`/categories/${id}`, data),
    delete: (id: number) => del<{ success: boolean }>(`/categories/${id}`),
  },
  staff: {
    list: () => get<{ staff: StaffMember[] }>("/staff"),
    get: (id: number) => get<StaffMember>(`/staff/${id}`),
    create: (data: Partial<StaffMember> & { password?: string }) => post<StaffMember>("/staff", data),
    update: (id: number, data: Partial<StaffMember> & { password?: string }) => put<StaffMember>(`/staff/${id}`, data),
    delete: (id: number) => del<{ success: boolean }>(`/staff/${id}`),
  },
  roles: {
    list: () => get<{ roles: RoleRecord[] }>("/roles"),
  },
  auth: {
    login: (email: string, password: string) => post<AuthResponse>("/auth/login", { email, password }),
    signup: (data: { name: string; email: string; password: string; role?: string; phone?: string }) => post<StaffMember>("/auth/signup", data),
    me: (token: string) => request<StaffMember>("/auth/me", { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }),
  },
  orders: {
    list: (params?: { search?: string; status?: string }) => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set("search", params.search);
      if (params?.status) qs.set("status", params.status);
      const q = qs.toString();
      return get<{ orders: OrderRecord[] }>(`/orders${q ? `?${q}` : ""}`);
    },
    get: (id: number | string) => get<OrderRecord>(`/orders/${id}`),
    create: (data: CreateOrderPayload) => post<OrderRecord>("/orders", data),
    cancel: (id: number, data: { cancelledBy?: number; reason?: string }) =>
      patch<OrderRecord>(`/orders/${id}`, { action: "cancel", ...data }),
  },
  tables: {
    list: () => get<{ tables: TableRecord[] }>("/tables"),
    get: (id: number) => get<TableRecord>(`/tables/${id}`),
    create: (data: { number: number; seats?: number }) => post<TableRecord>("/tables", data),
    update: (id: number, data: Partial<TableRecord>) => patch<TableRecord>(`/tables/${id}`, data),
    edit: (id: number, data: { number?: number; seats?: number }) => put<TableRecord>(`/tables/${id}`, data),
    delete: (id: number) => del<{ success: boolean }>(`/tables/${id}`),
  },
  kitchen: {
    list: () => get<{ orders: KitchenOrderRecord[] }>("/kitchen"),
    create: (data: CreateKitchenOrderPayload) => post<KitchenOrderRecord>("/kitchen", data),
    updateStatus: (id: number, status: string) => patch<KitchenOrderRecord>(`/kitchen/${id}`, { status }),
  },
  shifts: {
    list: () => get<{ shifts: ShiftRecord[] }>("/shifts"),
    get: (id: number) => get<ShiftRecord & { shiftSales?: ShiftSalesData }>(`/shifts/${id}`),
    start: (data: StartShiftPayload) => post<ShiftRecord>("/shifts", data),
    end: (id: number, data: EndShiftPayload) => patch<ShiftRecord>(`/shifts/${id}`, data),
  },
  settings: {
    get: () => get<SettingsRecord>("/settings"),
    update: (data: Partial<SettingsRecord>) => put<SettingsRecord>("/settings", data),
  },
  customers: {
    list: () => get<{ customers: CustomerRecord[] }>("/customers"),
    get: (id: number) => get<CustomerDetail>(`/customers/${id}`),
    create: (data: Partial<CustomerRecord>) => post<CustomerRecord>("/customers", data),
    update: (id: number, data: Partial<CustomerRecord>) => put<CustomerRecord>(`/customers/${id}`, data),
    delete: (id: number) => del<{ success: boolean }>(`/customers/${id}`),
  },
  inventory: {
    list: () => get<{ products: InventoryRecord[] }>("/inventory"),
    update: (id: number, data: { stock?: number; adjustment?: number }) => patch<Product>(`/inventory/${id}`, data),
    history: (id: number) => get<StockHistoryResponse>(`/inventory/${id}/history`),
  },
  reports: {
    summary: (params?: string) => get<ReportSummary>(`/reports${params ? `?${params}` : ""}`),
  },
};

// Types used by the API client
interface Product {
  id: number; name: string; price: number; category: string; stock: number;
  image: string; sku: string; purchasePrice: number; minStock: number;
  description: string; status: string;
  categoryId: number | null; categoryIcon: string | null; categoryStatus: string | null;
}
interface CategoryListItem {
  id: number; name: string; icon: string; description: string; image: string; status: string;
}
interface StaffMember {
  id: number; name: string; email: string; role: string; phone: string;
  status: string; createdAt: string;
  roleId: number | null; authId: string | null;
  roleName: string | null; roleDescription: string | null;
  permissions: Record<string, boolean> | null;
}
interface RoleRecord {
  id: number; name: string; description: string;
  permissions: Record<string, boolean>; createdAt: string;
}
interface AuthResponse {
  user: StaffMember;
  session: { accessToken: string; refreshToken: string; expiresAt: number };
}
interface OrderRecord {
  id: number; invoiceNumber: string; dateTime: string; subtotal: number;
  discount: number; discountRate: number; tax: number; taxRate: number;
  total: number; paymentMethod: string; cashReceived: number | null;
  changeDue: number | null; tableNumber: number | null;
  staffId: number | null; staffName: string | null; currency: string; notes: string;
  status: string;
  customerId: number | null; customerName: string | null;
  customerEmail: string | null; customerPhone: string | null;
  items: { id: number; productId: number; name: string; price: number; quantity: number; category: string; lineTotal: number | null; productSku?: string; productImage?: string }[];
  payments: { id: number; orderId: number; method: string; amount: number; cashReceived: number | null; changeDue: number | null; status: string; transactionReference: string | null; paymentDate: string }[];
}
interface CreateOrderPayload {
  invoiceNumber: string; subtotal: number; discount: number; discountRate: number;
  tax: number; taxRate: number; total: number; paymentMethod: string;
  cashReceived: number | null; changeDue: number | null; tableNumber?: number | null;
  staffId?: number | null; currency?: string; notes?: string;
  items: { productId: number; name: string; price: number; quantity: number; category?: string }[];
}
interface TableRecord {
  id: number; number: number; seats: number; status: string; orderId: number | null;
  orderInvoice: string | null; orderTotal: number | null; orderStatus: string | null;
}
interface KitchenOrderRecord {
  id: number; orderNumber: string; tableId: number; tableNumber: number;
  specialInstructions: string; total: number; invoiceNumber: string;
  status: string; orderId: number | null; createdAt: string; updatedAt: string;
  items: { id: number; name: string; quantity: number; price: number }[];
}
interface CreateKitchenOrderPayload {
  orderNumber: string; tableId: number; tableNumber: number;
  specialInstructions?: string; total: number; invoiceNumber: string;
  orderId?: number;
  items: { productId: number; name: string; quantity: number; price: number }[];
}
interface ShiftRecord {
  id: number; staffId: number; staffName: string; startTime: string;
  endTime: string | null; openingCash: number; closingCash: number | null;
  expectedCash: number | null; cashDifference: number | null;
  totalSales: number; totalOrders: number; notes: string; status: string;
  staffEmail: string | null; staffRole: string | null;
}
interface StartShiftPayload {
  staffId: number; staffName: string; openingCash: number;
}
interface EndShiftPayload {
  closingCash: number; notes: string;
}
interface ShiftSalesData {
  totalSales: number; totalOrders: number; cashSales: number; cardSales: number;
}
interface SettingsRecord {
  storeName: string; address: string; phone: string; logoUrl: string;
  currency: string; taxRate: number; discountRate: number;
  receiptHeader: string; receiptFooter: string;
  enableCash: boolean; enableCard: boolean;
}
interface CustomerRecord {
  id: number; name: string; email: string; phone: string;
  totalSpent: number; totalOrders: number; createdAt: string;
  orderCount: number; lifetimeSpent: number; lastOrderDate: string | null;
}
interface CustomerDetail extends CustomerRecord {
  recentOrders: {
    id: number; invoiceNumber: string; total: number; paymentMethod: string;
    status: string; dateTime: string; itemCount: number;
  }[];
}
interface InventoryRecord {
  id: number; name: string; category: string; stock: number; minStock: number;
  sku: string; price: number; status: string; categoryId: number | null;
  categoryIcon: string | null; lastRestock: string | null; totalSold: number;
}
interface StockTransaction {
  id: number; productId: number; orderId: number | null; type: string;
  quantity: number; previousStock: number; newStock: number; notes: string;
  createdAt: string; invoiceNumber: string | null; orderDate: string | null;
}
interface StockHistoryResponse {
  product: { id: number; name: string; sku: string; stock: number; minStock: number; category: string; categoryIcon: string | null };
  transactions: StockTransaction[];
  stats: { totalSold: number; totalRestocked: number; totalAdjusted: number; totalReturned: number; transactionCount: number };
}
interface ReportSummary {
  totalRevenue: number; totalOrders: number; averageOrderValue: number;
  minOrderValue: number; maxOrderValue: number;
  topProducts: { name: string; productId: number; productSku: string | null; productImage: string | null; quantity: number; revenue: number; avgPrice: number }[];
  salesByCategory: { category: string; categoryIcon: string | null; revenue: number; orderCount: number; itemsSold: number }[];
  salesByPaymentMethod: { method: string; count: number; total: number }[];
  dailySales: { date: string; total: number; count: number }[];
  lowStock: { id: number; name: string; sku: string; stock: number; minStock: number; category: string; categoryIcon: string | null }[];
  topCustomers: { id: number; name: string; email: string; orderCount: number; totalSpent: number; lastOrder: string | null }[];
  staffPerformance: { staffId: number; staffName: string; role: string; shiftCount: number; totalSales: number; totalOrders: number }[];
  categoryInventory: { categoryId: number; categoryName: string; icon: string; productCount: number; totalStock: number; avgPrice: number }[];
  productSalesOverview: { productName: string; productId: number | null; currentStock: number | null; currentPrice: number | null; timesSold: number; totalRevenue: number }[];
}
