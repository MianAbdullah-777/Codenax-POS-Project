import type { ReactNode } from "react";

// ── Product & Category ──

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  stock: number;
  image: string;
  sku: string;
  purchasePrice: number;
  minStock: number;
  description: string;
  status: "active" | "inactive";
}

export interface Category {
  name: string;
  icon: string;
}

export interface CategoryListItem {
  id: number;
  name: string;
  icon: string;
  description: string;
  image: string;
  status: "active" | "inactive";
}

export interface CategoryStyle {
  bg: string;
  text: string;
  badge: string;
}

export type CategoryConfig = Record<string, CategoryStyle>;

export interface PriceRange {
  label: string;
  min: number;
  max: number;
}

// ── Cart ──

export interface CartItem extends Product {
  quantity: number;
}

// ── Billing ──

export interface BillingResult {
  subtotal: number;
  discount: number;
  taxableAmount: number;
  tax: number;
  total: number;
}

// ── Receipt ──

export type PaymentMethod = "cash" | "card";

export interface ReceiptItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category?: string;
}

export type OrderStatus = "completed" | "cancelled" | "pending" | "refunded";

export interface ReceiptData {
  orderId?: number;
  invoiceNumber: string;
  dateTime: Date;
  items: ReceiptItem[];
  subtotal: number;
  discount: number;
  discountRate: number;
  tax: number;
  taxRate: number;
  total: number;
  paymentMethod: PaymentMethod;
  cashReceived: number | null;
  changeDue: number | null;
  tableNumber?: number;
  timestamp?: string;
  status?: OrderStatus;
  staffName?: string;
}

// ── Staff & Roles ──

export type StaffRole = "admin" | "manager" | "cashier" | "waiter" | "chef" | "host" | "security";
export type StaffStatus = "active" | "inactive";

export interface Role {
  id: number;
  name: StaffRole;
  description: string;
  permissions: Record<PermissionKey, boolean>;
  createdAt: string;
}

export interface StaffMember {
  id: number;
  name: string;
  email: string;
  role: StaffRole;
  roleId: number | null;
  authId: string | null;
  phone: string;
  status: StaffStatus;
  createdAt: string;
  roleName?: string;
  roleDescription?: string;
  permissions?: Record<PermissionKey, boolean>;
}

export type PermissionKey =
  | "dashboard"
  | "pos"
  | "products"
  | "categories"
  | "inventory"
  | "customers"
  | "sales"
  | "reports"
  | "settings"
  | "staff"
  | "tables"
  | "kitchen"
  | "manageProducts"
  | "manageCategories"
  | "manageStaff"
  | "manageSettings"
  | "manageTables"
  | "shifts";

export type RolePermissions = Record<StaffRole, Record<PermissionKey, boolean>>;

// ── Customers ──

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  totalSpent: number;
  totalOrders: number;
  createdAt: string;
  orderCount: number;
  lifetimeSpent: number;
  lastOrderDate: string | null;
}

export interface CustomerDetail extends Customer {
  recentOrders: {
    id: number;
    invoiceNumber: string;
    total: number;
    paymentMethod: string;
    status: string;
    dateTime: string;
    itemCount: number;
  }[];
}

// ── Tables ──

export type TableStatus = "available" | "occupied" | "reserved" | "order_placed";

export interface Table {
  id: number;
  number: number;
  seats: number;
  status: TableStatus;
  orderId: number | null;
}

// ── Kitchen Orders ──

export type KitchenOrderStatus = "new" | "preparing" | "ready" | "completed";

export interface KitchenOrderItem {
  id: number;
  name: string;
  quantity: number;
  price: number;
}

export interface KitchenOrder {
  id: number;
  orderNumber: string;
  tableId: number;
  tableNumber: number;
  items: KitchenOrderItem[];
  specialInstructions: string;
  total: number;
  invoiceNumber: string;
  status: KitchenOrderStatus;
  createdAt: string;
  updatedAt: string;
}

// ── Shift Management ──

export type ShiftStatus = "active" | "completed";

export interface Shift {
  id: number;
  staffId: number;
  staffName: string;
  startTime: string;
  endTime: string | null;
  openingCash: number;
  closingCash: number | null;
  expectedCash: number | null;
  cashDifference: number | null;
  totalSales: number;
  totalOrders: number;
  notes: string;
  status: ShiftStatus;
}

// ── Restaurant Settings ──

export interface RestaurantSettings {
  storeName: string;
  address: string;
  phone: string;
  logoUrl: string;
  currency: string;
  taxRate: number;
  discountRate: number;
  receiptHeader: string;
  receiptFooter: string;
  enableCash: boolean;
  enableCard: boolean;
}

// ── Database Status ──

export type DbStatus = "checking" | "connected" | "demo" | "error";

// ── Toast ──

export type ToastType = "success" | "error" | "info";

export interface ToastData {
  message: string;
  type: ToastType;
  id: number;
}

// ── Store Context ──

export interface StoreContextValue {
  inventory: Product[];
  categoryList: CategoryListItem[];
  staffList: StaffMember[];
  salesHistory: ReceiptData[];
  currentUser: StaffMember;
  isHydrated: boolean;
  dbStatus: DbStatus;
  toast: ToastData | null;
  setToast: (toast: ToastData | null) => void;
  activeCategories: Category[];
  activeCategoryConfig: CategoryConfig;
  todayTotal: number;
  todayOrderCount: number;
  totalProducts: number;
  lowStockProducts: Product[];
  outOfStockProducts: Product[];
  hasPermission: (perm: PermissionKey) => boolean;
  switchUser: (id: number) => void;
  addProduct: (product: Partial<Product>) => Product;
  updateProduct: (id: number, updates: Partial<Product>) => void;
  adjustStock: (productId: number, payload: { stock?: number; adjustment?: number }) => Promise<boolean>;
  deleteProduct: (id: number) => void;
  addCategory: (category: Partial<CategoryListItem>) => CategoryListItem;
  updateCategory: (id: number, updates: Partial<CategoryListItem>) => void;
  deleteCategory: (id: number) => boolean;
  addStaff: (member: Partial<StaffMember>) => StaffMember;
  updateStaff: (id: number, updates: Partial<StaffMember>) => void;
  deleteStaff: (id: number) => boolean;
  customerList: Customer[];
  addCustomer: (data: Partial<Customer>) => Promise<Customer | null>;
  updateCustomer: (id: number, updates: Partial<Customer>) => Promise<boolean>;
  deleteCustomer: (id: number) => Promise<boolean>;
  completeSale: (receipt: ReceiptData) => Promise<boolean>;
  cancelOrder: (invoiceNumber: string, reason?: string) => Promise<boolean>;
  tables: Table[];
  addTable: (data: { number: number; seats?: number }) => Promise<Table | null>;
  editTable: (id: number, data: { number?: number; seats?: number }) => Promise<boolean>;
  deleteTable: (id: number) => Promise<boolean>;
  updateTableStatus: (tableId: number, status: TableStatus, orderId?: number | null) => void;
  reserveTable: (tableId: number) => void;
  releaseTable: (tableId: number) => void;
  placeTableOrder: (tableId: number, receipt: ReceiptData, specialInstructions?: string) => KitchenOrder | null;
  completeTablePayment: (tableId: number) => void;
  kitchenOrders: KitchenOrder[];
  createKitchenOrder: (order: Partial<KitchenOrder>) => KitchenOrder;
  updateKitchenOrderStatus: (orderId: number, status: KitchenOrderStatus) => void;
  showToast: (message: string, type?: ToastType) => void;
  shifts: Shift[];
  activeShift: Shift | null;
  startShift: (openingCash: number, staffId?: number) => Shift;
  endShift: (closingCash: number, notes: string) => void;
  restaurantSettings: RestaurantSettings;
  updateSettings: (settings: Partial<RestaurantSettings>) => void;
  currencySymbol: string;
}
