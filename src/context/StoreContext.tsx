"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import {
  products as initialProducts,
  categories as initialCategoriesRaw,
  categoryConfig as initialCategoryConfig,
} from "@/data/products";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import type {
  Product,
  CategoryListItem,
  StaffMember,
  Customer,
  ReceiptData,
  Table,
  KitchenOrder,
  KitchenOrderStatus,
  ToastData,
  ToastType,
  StoreContextValue,
  Category,
  CategoryConfig,
  PermissionKey,
  RolePermissions,
  TableStatus,
  Shift,
  RestaurantSettings,
  DbStatus,
} from "@/types";

const StoreContext = createContext<StoreContextValue | null>(null);

const LOW_STOCK_THRESHOLD = 10;

const DEFAULT_TABLES: Table[] = Array.from({ length: 12 }, (_, i) => ({
  id: i + 1,
  number: i + 1,
  seats: [2, 4, 4, 6, 2, 4, 8, 4, 2, 6, 4, 2][i],
  status: "available" as TableStatus,
  orderId: null,
}));

const DEFAULT_CATEGORIES: CategoryListItem[] = initialCategoriesRaw
  .filter((c) => c.name !== "All Products")
  .map((c, i) => ({
    id: i + 1,
    name: c.name,
    icon: c.icon,
    description: "",
    image: "",
    status: "active" as const,
  }));

const DEFAULT_PRODUCTS: Product[] = initialProducts.map((p) => ({
  ...p,
  sku: `SKU-${String(p.id).padStart(4, "0")}`,
  purchasePrice: +(p.price * 0.6).toFixed(2),
  minStock: 5,
  description: "",
  status: "active" as const,
}));

const DEFAULT_STAFF: StaffMember[] = [
  {
    id: 1,
    name: "Admin User",
    email: "admin@codenax.com",
    role: "admin",
    roleId: null,
    authId: null,
    phone: "",
    status: "active",
    createdAt: "2026-01-01T00:00:00.000Z",
  },
];

const ROLE_PERMISSIONS: RolePermissions = {
  admin: {
    dashboard: true,
    pos: true,
    products: true,
    categories: true,
    inventory: true,
    customers: true,
    sales: true,
    reports: true,
    settings: true,
    staff: true,
    tables: true,
    kitchen: true,
    manageProducts: true,
    manageCategories: true,
    manageStaff: true,
    manageSettings: true,
    manageTables: true,
    shifts: true,
  },
  manager: {
    dashboard: true,
    pos: true,
    products: true,
    categories: true,
    inventory: true,
    customers: true,
    sales: true,
    reports: true,
    settings: false,
    staff: false,
    tables: true,
    kitchen: true,
    manageProducts: true,
    manageCategories: true,
    manageStaff: false,
    manageSettings: false,
    manageTables: true,
    shifts: true,
  },
  cashier: {
    dashboard: true,
    pos: true,
    products: false,
    categories: false,
    inventory: false,
    customers: false,
    sales: true,
    reports: false,
    settings: false,
    staff: false,
    tables: true,
    kitchen: true,
    manageProducts: false,
    manageCategories: false,
    manageStaff: false,
    manageSettings: false,
    manageTables: false,
    shifts: true,
  },
  waiter: {
    dashboard: true,
    pos: true,
    products: false,
    categories: false,
    inventory: false,
    customers: false,
    sales: false,
    reports: false,
    settings: false,
    staff: false,
    tables: true,
    kitchen: true,
    manageProducts: false,
    manageCategories: false,
    manageStaff: false,
    manageSettings: false,
    manageTables: false,
    shifts: true,
  },
  chef: {
    dashboard: true,
    pos: false,
    products: false,
    categories: false,
    inventory: true,
    customers: false,
    sales: false,
    reports: false,
    settings: false,
    staff: false,
    tables: false,
    kitchen: true,
    manageProducts: false,
    manageCategories: false,
    manageStaff: false,
    manageSettings: false,
    manageTables: false,
    shifts: true,
  },
  host: {
    dashboard: true,
    pos: false,
    products: false,
    categories: false,
    inventory: false,
    customers: true,
    sales: false,
    reports: false,
    settings: false,
    staff: false,
    tables: true,
    kitchen: true,
    manageProducts: false,
    manageCategories: false,
    manageStaff: false,
    manageSettings: false,
    manageTables: true,
    shifts: true,
  },
  security: {
    dashboard: true,
    pos: false,
    products: false,
    categories: false,
    inventory: false,
    customers: false,
    sales: false,
    reports: false,
    settings: false,
    staff: false,
    tables: false,
    kitchen: false,
    manageProducts: false,
    manageCategories: false,
    manageStaff: false,
    manageSettings: false,
    manageTables: false,
    shifts: true,
  },
};

const DEFAULT_SETTINGS: RestaurantSettings = {
  storeName: "Codenax POS",
  address: "",
  phone: "",
  logoUrl: "",
  currency: "USD",
  taxRate: 5,
  discountRate: 4,
  receiptHeader: "Thank you for your order!",
  receiptFooter: "Visit us again soon!",
  enableCash: true,
  enableCard: true,
};

function generateId(list: Array<{ id: number }>): number {
  return list.length === 0 ? 1 : Math.max(...list.map((i) => i.id)) + 1;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user: authUser } = useAuth();
  const [inventory, setInventory] = useState<Product[]>(() =>
    DEFAULT_PRODUCTS.map((p) => ({ ...p }))
  );
  const [categoryList, setCategoryList] = useState<CategoryListItem[]>(() =>
    DEFAULT_CATEGORIES.map((c) => ({ ...c }))
  );
  const [staffList, setStaffList] = useState<StaffMember[]>(() =>
    DEFAULT_STAFF.map((s) => ({ ...s }))
  );
  const [salesHistory, setSalesHistory] = useState<ReceiptData[]>([]);
  const [tables, setTables] = useState<Table[]>(() =>
    DEFAULT_TABLES.map((t) => ({ ...t }))
  );
  const [customerList, setCustomerList] = useState<Customer[]>([]);
  const [kitchenOrders, setKitchenOrders] = useState<KitchenOrder[]>([]);
  const [currentUser, setCurrentUser] = useState<StaffMember>(() => ({ ...DEFAULT_STAFF[0] }));
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [restaurantSettings, setRestaurantSettings] = useState<RestaurantSettings>(() => ({ ...DEFAULT_SETTINGS }));
  const [isHydrated, setIsHydrated] = useState(false);
  const [dbStatus, setDbStatus] = useState<DbStatus>("checking");
  const [toast, setToast] = useState<ToastData | null>(null);

  const dbSynced = useRef(false);

  // ── Hydrate: check DB health first, then load data accordingly ──
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      let status: DbStatus = "demo";
      try {
        const res = await fetch("/api/health");
        const data = await res.json();
        status = data.status as DbStatus;
      } catch {
        status = "error";
      }

      if (cancelled) return;
      setDbStatus(status);

      if (status === "connected") {
        try {
          const [productsRes, categoriesRes, staffRes, ordersRes, tablesRes, kitchenRes, shiftsRes, settingsRes, customersRes] = await Promise.all([
            api.products.list(),
            api.categories.list(),
            api.staff.list(),
            api.orders.list(),
            api.tables.list(),
            api.kitchen.list(),
            api.shifts.list(),
            api.settings.get(),
            api.customers.list(),
          ]);
          if (cancelled) return;

          if (productsRes.products?.length) setInventory(productsRes.products as Product[]);
          if (categoriesRes.categories?.length) setCategoryList(categoriesRes.categories as CategoryListItem[]);
          if (staffRes.staff?.length) {
            setStaffList(staffRes.staff as StaffMember[]);
            const savedUserId = (() => { try { const d = JSON.parse(localStorage.getItem("codenax_store") || "{}"); return d.currentUserId; } catch { return null; } })();
            if (savedUserId) {
              const user = (staffRes.staff as StaffMember[]).find(s => s.id === savedUserId);
              if (user) setCurrentUser(user);
            }
          }
          if (ordersRes.orders?.length) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setSalesHistory(ordersRes.orders.map((o: any) => ({
              orderId: o.id,
              invoiceNumber: o.invoiceNumber,
              dateTime: new Date(o.dateTime),
              items: (o.items || []).map((i: any) => ({
                id: i.productId || i.id,
                name: i.name,
                price: i.price,
                quantity: i.quantity,
                category: i.category,
              })),
              subtotal: o.subtotal,
              discount: o.discount,
              discountRate: o.discountRate,
              tax: o.tax,
              taxRate: o.taxRate,
              total: o.total,
              paymentMethod: o.paymentMethod,
              cashReceived: o.cashReceived,
              changeDue: o.changeDue,
              tableNumber: o.tableNumber,
              timestamp: o.dateTime,
              status: o.status || "completed",
              staffName: o.staffName,
            })));
          }
          if (tablesRes.tables?.length) setTables(tablesRes.tables as Table[]);
          if (kitchenRes.orders?.length) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setKitchenOrders(kitchenRes.orders.map((o: any) => ({
              id: o.id,
              orderNumber: o.orderNumber,
              tableId: o.tableId,
              tableNumber: o.tableNumber,
              items: (o.items || []).map((i: any) => ({
                id: i.productId || i.id,
                name: i.name,
                quantity: i.quantity,
                price: i.price,
              })),
              specialInstructions: o.specialInstructions,
              total: o.total,
              invoiceNumber: o.invoiceNumber,
              status: o.status,
              createdAt: o.createdAt,
              updatedAt: o.updatedAt,
            })));
          }
          if (shiftsRes.shifts?.length) setShifts(shiftsRes.shifts as Shift[]);
          if (customersRes.customers) setCustomerList(customersRes.customers as Customer[]);
          setRestaurantSettings({ ...DEFAULT_SETTINGS, ...settingsRes as RestaurantSettings });
          dbSynced.current = true;
        } catch (err) {
          if (!cancelled) {
            setDbStatus("error");
            console.error("[db] Failed to load data from database:", err);
          }
        }
      } else if (status === "demo") {
        try {
          const saved = localStorage.getItem("codenax_store");
          if (saved) {
            const data = JSON.parse(saved);
            if (data.inventory) setInventory(data.inventory);
            if (data.categories) setCategoryList(data.categories);
            if (data.staff) setStaffList(data.staff);
            if (data.sales) setSalesHistory(data.sales);
            if (data.tables) setTables(data.tables);
            if (data.kitchenOrders) setKitchenOrders(data.kitchenOrders);
            if (data.shifts) setShifts(data.shifts);
            if (data.restaurantSettings) setRestaurantSettings({ ...DEFAULT_SETTINGS, ...data.restaurantSettings });
            if (data.currentUserId) {
              const user = (data.staff || DEFAULT_STAFF).find(
                (s: StaffMember) => s.id === data.currentUserId
              );
              if (user) setCurrentUser(user);
            }
          }
        } catch {}
      }
      // status === "error": keep defaults, the UI will show the error state

      if (!cancelled) setIsHydrated(true);
    }

    hydrate();
    return () => { cancelled = true; };
  }, []);

  // ── Persist to localStorage only in demo mode ──
  useEffect(() => {
    if (!isHydrated || dbStatus !== "demo") return;
    try {
      localStorage.setItem(
        "codenax_store",
        JSON.stringify({
          inventory,
          categories: categoryList,
          staff: staffList,
          sales: salesHistory,
          tables,
          kitchenOrders,
          shifts,
          restaurantSettings,
          currentUserId: currentUser.id,
        })
      );
    } catch {}
  }, [inventory, categoryList, staffList, salesHistory, tables, kitchenOrders, shifts, restaurantSettings, currentUser, isHydrated, dbStatus]);

  // ── Sync auth user to currentUser ──
  useEffect(() => {
    if (authUser) {
      setCurrentUser(authUser);
      setStaffList((prev) => {
        const exists = prev.some((s) => s.id === authUser.id);
        if (exists) return prev.map((s) => (s.id === authUser.id ? authUser : s));
        return [...prev, authUser];
      });
    }
  }, [authUser]);

  // ── Toast helper ──
  const showToast = useCallback((message: string, type: ToastType = "success") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  // ── Permissions ──
  const hasPermission = useCallback(
    (perm: PermissionKey) => {
      if (currentUser.permissions) {
        return !!currentUser.permissions[perm];
      }
      const perms = ROLE_PERMISSIONS[currentUser.role];
      return perms ? !!perms[perm] : false;
    },
    [currentUser.role, currentUser.permissions]
  );

  // ── Sales ──
  const completeSale = useCallback(async (receipt: ReceiptData): Promise<boolean> => {
    const updateLocalState = () => {
      setInventory((prev) =>
        prev.map((p) => {
          const sold = receipt.items.find((i) => i.id === p.id);
          return sold
            ? { ...p, stock: Math.max(0, p.stock - sold.quantity) }
            : p;
        })
      );
      setSalesHistory((prev) => [
        ...prev,
        { ...receipt, timestamp: new Date().toISOString() },
      ]);
    };

    try {
      await api.orders.create({
        invoiceNumber: receipt.invoiceNumber,
        subtotal: receipt.subtotal,
        discount: receipt.discount,
        discountRate: receipt.discountRate,
        tax: receipt.tax,
        taxRate: receipt.taxRate,
        total: receipt.total,
        paymentMethod: receipt.paymentMethod,
        cashReceived: receipt.cashReceived,
        changeDue: receipt.changeDue,
        tableNumber: receipt.tableNumber ?? null,
        staffId: currentUser.id,
        currency: restaurantSettings.currency,
        items: receipt.items.map(i => ({
          productId: i.id,
          name: i.name,
          price: i.price,
          quantity: i.quantity,
          category: i.category || "",
        })),
      });
      updateLocalState();
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to save order";
      if (dbStatus === "demo") {
        updateLocalState();
        return true;
      }
      showToast(msg, "error");
      return false;
    }
  }, [currentUser.id, restaurantSettings.currency, showToast, dbStatus]);

  const cancelOrder = useCallback(async (invoiceNumber: string, reason?: string): Promise<boolean> => {
    const order = salesHistory.find((s) => s.invoiceNumber === invoiceNumber);
    if (!order) {
      showToast("Order not found", "error");
      return false;
    }
    if (order.status === "cancelled") {
      showToast("Order is already cancelled", "error");
      return false;
    }
    if (!order.orderId) {
      showToast("Cannot cancel — order has no database ID", "error");
      return false;
    }

    try {
      await api.orders.cancel(order.orderId, {
        cancelledBy: currentUser.id,
        reason,
      });
      setSalesHistory((prev) =>
        prev.map((s) =>
          s.invoiceNumber === invoiceNumber
            ? { ...s, status: "cancelled" as const }
            : s
        )
      );
      setInventory((prev) =>
        prev.map((p) => {
          const item = order.items.find((i) => i.id === p.id);
          return item ? { ...p, stock: p.stock + item.quantity } : p;
        })
      );
      showToast("Order cancelled successfully", "info");
      return true;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to cancel order";
      showToast(msg, "error");
      return false;
    }
  }, [salesHistory, currentUser.id, showToast]);

  // ── Product CRUD ──
  const addProduct = useCallback(
    (product: Partial<Product>) => {
      const id = generateId(inventory);
      const newProduct: Product = {
        id,
        name: product.name || "",
        price: product.price || 0,
        category: product.category || "",
        stock: product.stock || 0,
        image: product.image || "",
        sku: product.sku || `SKU-${String(id).padStart(4, "0")}`,
        purchasePrice: product.purchasePrice || 0,
        minStock: product.minStock || 5,
        description: product.description || "",
        status: product.status || "active",
      };
      setInventory((prev) => [...prev, newProduct]);
      showToast(`"${product.name}" added successfully`);
      api.products.create(newProduct).then(p => {
        if (p && typeof p === "object" && "id" in p) {
          setInventory(prev => prev.map(x => x.id === newProduct.id ? { ...x, ...p as Product } : x));
        }
      }).catch((err) => {
        setInventory(prev => prev.filter(x => x.id !== newProduct.id));
        showToast(err?.message || "Failed to save product", "error");
      });
      return newProduct;
    },
    [inventory, showToast]
  );

  const updateProduct = useCallback(
    (id: number, updates: Partial<Product>) => {
      const snapshot = inventory.find(p => p.id === id);
      setInventory((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...updates } : p))
      );
      showToast("Product updated successfully");
      api.products.update(id, updates).catch((err) => {
        if (snapshot) setInventory(prev => prev.map(p => p.id === id ? snapshot : p));
        showToast(err?.message || "Failed to update product", "error");
      });
    },
    [inventory, showToast]
  );

  const adjustStock = useCallback(
    async (productId: number, payload: { stock?: number; adjustment?: number }): Promise<boolean> => {
      const product = inventory.find((p) => p.id === productId);
      if (!product) { showToast("Product not found", "error"); return false; }
      const previousStock = product.stock;
      const expectedNew = payload.stock !== undefined
        ? payload.stock
        : Math.max(0, previousStock + (payload.adjustment ?? 0));
      setInventory((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, stock: expectedNew } : p))
      );
      try {
        const result = await api.inventory.update(productId, payload);
        if (result && typeof result === "object" && "stock" in result) {
          setInventory((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, stock: (result as { stock: number }).stock } : p))
          );
        }
        showToast("Stock updated successfully");
        return true;
      } catch (err: unknown) {
        setInventory((prev) =>
          prev.map((p) => (p.id === productId ? { ...p, stock: previousStock } : p))
        );
        showToast(err instanceof Error ? err.message : "Failed to update stock", "error");
        return false;
      }
    },
    [inventory, showToast]
  );

  const deleteProduct = useCallback(
    (id: number) => {
      const product = inventory.find((p) => p.id === id);
      setInventory((prev) => prev.filter((p) => p.id !== id));
      showToast(`"${product?.name}" deleted`, "info");
      api.products.delete(id).catch((err) => {
        if (product) setInventory(prev => [...prev, product]);
        showToast(err?.message || "Failed to delete product", "error");
      });
    },
    [inventory, showToast]
  );

  // ── Category CRUD ──
  const addCategory = useCallback(
    (category: Partial<CategoryListItem>) => {
      const id = generateId(categoryList);
      const newCat: CategoryListItem = {
        id,
        name: category.name || "",
        icon: category.icon || "",
        description: category.description || "",
        image: category.image || "",
        status: category.status || "active",
      };
      setCategoryList((prev) => [...prev, newCat]);
      showToast(`Category "${category.name}" added`);
      api.categories.create(newCat).then(c => {
        if (c && typeof c === "object" && "id" in c) {
          setCategoryList(prev => prev.map(x => x.id === newCat.id ? { ...x, ...c as CategoryListItem } : x));
        }
      }).catch((err) => {
        setCategoryList(prev => prev.filter(x => x.id !== newCat.id));
        showToast(err?.message || "Failed to save category", "error");
      });
      return newCat;
    },
    [categoryList, showToast]
  );

  const updateCategory = useCallback(
    (id: number, updates: Partial<CategoryListItem>) => {
      let oldCatName: string | undefined;
      const catSnapshot = categoryList.find(c => c.id === id);
      const invSnapshot = [...inventory];
      setCategoryList((prev) => {
        const oldCat = prev.find((c) => c.id === id);
        oldCatName = oldCat?.name;
        const updated = prev.map((c) =>
          c.id === id ? { ...c, ...updates } : c
        );
        if (oldCat && updates.name && updates.name !== oldCat.name) {
          setInventory((inv) =>
            inv.map((p) =>
              p.category === oldCat.name
                ? { ...p, category: updates.name! }
                : p
            )
          );
        }
        return updated;
      });
      showToast("Category updated successfully");
      api.categories.update(id, updates).catch((err) => {
        if (catSnapshot) {
          setCategoryList(prev => prev.map(c => c.id === id ? catSnapshot : c));
          setInventory(invSnapshot);
        }
        showToast(err?.message || "Failed to update category", "error");
      });
    },
    [categoryList, inventory, showToast]
  );

  const deleteCategory = useCallback(
    (id: number) => {
      const cat = categoryList.find((c) => c.id === id);
      const productsInCat = inventory.filter(
        (p) => p.category === cat?.name
      ).length;
      if (productsInCat > 0) {
        showToast(
          `Cannot delete "${cat?.name}" — ${productsInCat} products assigned`,
          "error"
        );
        return false;
      }
      setCategoryList((prev) => prev.filter((c) => c.id !== id));
      showToast(`Category "${cat?.name}" deleted`, "info");
      api.categories.delete(id).catch((err) => {
        if (cat) setCategoryList(prev => [...prev, cat]);
        showToast(err?.message || "Failed to delete category", "error");
      });
      return true;
    },
    [categoryList, inventory, showToast]
  );

  // ── Staff CRUD ──
  const addStaff = useCallback(
    (member: Partial<StaffMember>) => {
      const id = generateId(staffList);
      const newMember: StaffMember = {
        id,
        name: member.name || "",
        email: member.email || "",
        role: member.role || "cashier",
        roleId: member.roleId ?? null,
        authId: member.authId ?? null,
        phone: member.phone || "",
        status: "active",
        createdAt: new Date().toISOString(),
        ...member,
      };
      setStaffList((prev) => [...prev, newMember]);
      showToast(`Staff "${member.name}" added`);
      api.staff.create(member).then(s => {
        if (s && typeof s === "object" && "id" in s) {
          setStaffList(prev => prev.map(x => x.id === newMember.id ? { ...x, ...s as StaffMember } : x));
        }
      }).catch((err) => {
        setStaffList(prev => prev.filter(x => x.id !== newMember.id));
        showToast(err?.message || "Failed to add staff member", "error");
      });
      return newMember;
    },
    [staffList, showToast]
  );

  const updateStaff = useCallback(
    (id: number, updates: Partial<StaffMember>) => {
      const previous = staffList.find((s) => s.id === id);
      setStaffList((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...updates } : s))
      );
      if (id === currentUser.id) {
        setCurrentUser((prev) => ({ ...prev, ...updates }));
      }
      showToast("Staff member updated");
      api.staff.update(id, updates).catch((err) => {
        if (previous) {
          setStaffList((prev) =>
            prev.map((s) => (s.id === id ? previous : s))
          );
          if (id === currentUser.id) {
            setCurrentUser(previous);
          }
        }
        showToast(err?.message || "Failed to update staff member", "error");
      });
    },
    [currentUser.id, staffList, showToast]
  );

  const deleteStaff = useCallback(
    (id: number) => {
      if (id === currentUser.id) {
        showToast("Cannot delete the currently logged-in user", "error");
        return false;
      }
      const member = staffList.find((s) => s.id === id);
      setStaffList((prev) => prev.filter((s) => s.id !== id));
      showToast(`Staff "${member?.name}" removed`, "info");
      api.staff.delete(id).catch((err) => {
        if (member) setStaffList(prev => [...prev, member]);
        showToast(err?.message || "Failed to delete staff member", "error");
      });
      return true;
    },
    [currentUser.id, staffList, showToast]
  );

  const switchUser = useCallback(
    (id: number) => {
      const user = staffList.find((s) => s.id === id && s.status === "active");
      if (user) {
        setCurrentUser(user);
        showToast(`Switched to ${user.name} (${user.role})`);
      }
    },
    [staffList, showToast]
  );

  // ── Shift Management ──
  const activeShift = useMemo(() => shifts.find((s) => s.status === "active") || null, [shifts]);

  const startShift = useCallback(
    (openingCash: number, staffId?: number) => {
      if (activeShift) {
        showToast("A shift is already active. End it before starting a new one.", "error");
        return activeShift;
      }
      const staff = staffId
        ? staffList.find((s) => s.id === staffId) || currentUser
        : currentUser;
      const id = shifts.length === 0 ? 1 : Math.max(...shifts.map((s) => s.id)) + 1;
      const newShift: Shift = {
        id,
        staffId: staff.id,
        staffName: staff.name,
        startTime: new Date().toISOString(),
        endTime: null,
        openingCash,
        closingCash: null,
        expectedCash: null,
        cashDifference: null,
        totalSales: 0,
        totalOrders: 0,
        notes: "",
        status: "active",
      };
      setShifts((prev) => [...prev, newShift]);
      showToast("Shift started successfully");
      api.shifts.start({ staffId: staff.id, staffName: staff.name, openingCash }).then(s => {
        if (s && typeof s === "object" && "id" in s && s.id !== newShift.id) {
          setShifts(prev => prev.map(x => x.id === newShift.id ? { ...x, id: s.id as number } : x));
        }
      }).catch((err) => {
        if (dbSynced.current) showToast(err?.message || "Failed to save shift", "error");
      });
      return newShift;
    },
    [activeShift, shifts, staffList, currentUser, showToast]
  );

  const endShift = useCallback(
    (closingCash: number, notes: string) => {
      if (!activeShift) {
        showToast("No active shift to end", "error");
        return;
      }

      setShifts((prev) =>
        prev.map((s) =>
          s.id === activeShift.id
            ? { ...s, status: "completed" as const, endTime: new Date().toISOString(), closingCash, notes }
            : s
        )
      );

      api.shifts.end(activeShift.id, { closingCash, notes }).then((result) => {
        if (result && typeof result === "object") {
          const r = result as unknown as Record<string, unknown>;
          setShifts((prev) =>
            prev.map((s) =>
              s.id === activeShift.id
                ? {
                    ...s,
                    endTime: (r.endTime as string) || new Date().toISOString(),
                    closingCash,
                    expectedCash: (r.expectedCash as number) ?? null,
                    cashDifference: (r.cashDifference as number) ?? null,
                    totalSales: (r.totalSales as number) ?? 0,
                    totalOrders: (r.totalOrders as number) ?? 0,
                    notes,
                    status: "completed" as const,
                  }
                : s
            )
          );
        }
        showToast("Shift ended successfully");
      }).catch((err) => {
        setShifts((prev) =>
          prev.map((s) =>
            s.id === activeShift.id
              ? { ...s, status: "active" as const, endTime: null, closingCash: null }
              : s
          )
        );
        showToast(err?.message || "Failed to end shift", "error");
      });
    },
    [activeShift, showToast]
  );

  // ── Restaurant Settings ──
  const CURRENCY_SYMBOLS: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    PKR: "Rs ",
    INR: "₹",
    AED: "د.إ",
  };

  const currencySymbol = useMemo(
    () => CURRENCY_SYMBOLS[restaurantSettings.currency] || "$",
    [restaurantSettings.currency]
  );

  const updateSettings = useCallback(
    (updates: Partial<RestaurantSettings>) => {
      const previous = { ...restaurantSettings };
      setRestaurantSettings((prev) => ({ ...prev, ...updates }));
      showToast("Settings saved successfully");
      api.settings.update(updates).catch((err) => {
        setRestaurantSettings(previous);
        if (dbSynced.current) showToast(err?.message || "Failed to save settings to database", "error");
      });
    },
    [restaurantSettings, showToast]
  );

  // ── Customer CRUD ──
  const addCustomer = useCallback(
    async (data: Partial<Customer>): Promise<Customer | null> => {
      try {
        const result = await api.customers.create(data);
        const newCustomer: Customer = {
          id: (result as unknown as Record<string, unknown>).id as number,
          name: data.name || "",
          email: data.email || "",
          phone: data.phone || "",
          totalSpent: 0,
          totalOrders: 0,
          createdAt: (result as unknown as Record<string, unknown>).createdAt as string || new Date().toISOString(),
          orderCount: 0,
          lifetimeSpent: 0,
          lastOrderDate: null,
        };
        setCustomerList((prev) => [newCustomer, ...prev]);
        showToast(`Customer "${data.name}" added`);
        return newCustomer;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to add customer";
        showToast(msg, "error");
        return null;
      }
    },
    [showToast]
  );

  const updateCustomer = useCallback(
    async (id: number, updates: Partial<Customer>): Promise<boolean> => {
      const previous = customerList.find((c) => c.id === id);
      if (!previous) { showToast("Customer not found", "error"); return false; }
      setCustomerList((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...updates } : c))
      );
      try {
        await api.customers.update(id, updates);
        showToast("Customer updated");
        return true;
      } catch (err: unknown) {
        setCustomerList((prev) => prev.map((c) => (c.id === id ? previous : c)));
        const msg = err instanceof Error ? err.message : "Failed to update customer";
        showToast(msg, "error");
        return false;
      }
    },
    [customerList, showToast]
  );

  const deleteCustomer = useCallback(
    async (id: number): Promise<boolean> => {
      const previous = customerList.find((c) => c.id === id);
      if (!previous) { showToast("Customer not found", "error"); return false; }
      setCustomerList((prev) => prev.filter((c) => c.id !== id));
      try {
        await api.customers.delete(id);
        showToast(`Customer "${previous.name}" deleted`);
        return true;
      } catch (err: unknown) {
        setCustomerList((prev) => [previous, ...prev]);
        const msg = err instanceof Error ? err.message : "Failed to delete customer";
        showToast(msg, "error");
        return false;
      }
    },
    [customerList, showToast]
  );

  // ── Table Management ──
  const addTable = useCallback(
    async (data: { number: number; seats?: number }): Promise<Table | null> => {
      try {
        const result = await api.tables.create(data);
        const newTable: Table = {
          id: (result as unknown as Record<string, unknown>).id as number,
          number: data.number,
          seats: data.seats ?? 4,
          status: "available" as TableStatus,
          orderId: null,
        };
        setTables((prev) => [...prev, newTable].sort((a, b) => a.number - b.number));
        showToast(`Table ${data.number} created`);
        return newTable;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to create table";
        showToast(msg, "error");
        return null;
      }
    },
    [showToast]
  );

  const editTable = useCallback(
    async (id: number, data: { number?: number; seats?: number }): Promise<boolean> => {
      const prev = tables.find((t) => t.id === id);
      if (!prev) { showToast("Table not found", "error"); return false; }
      setTables((list) =>
        list.map((t) =>
          t.id === id ? { ...t, ...(data.number !== undefined ? { number: data.number } : {}), ...(data.seats !== undefined ? { seats: data.seats } : {}) } : t
        ).sort((a, b) => a.number - b.number)
      );
      try {
        await api.tables.edit(id, data);
        showToast(`Table updated`);
        return true;
      } catch (err: unknown) {
        setTables((list) => list.map((t) => (t.id === id ? prev : t)));
        const msg = err instanceof Error ? err.message : "Failed to update table";
        showToast(msg, "error");
        return false;
      }
    },
    [tables, showToast]
  );

  const deleteTable = useCallback(
    async (id: number): Promise<boolean> => {
      const prev = tables.find((t) => t.id === id);
      if (!prev) { showToast("Table not found", "error"); return false; }
      if (prev.status !== "available") { showToast("Cannot delete a table that is not available", "error"); return false; }
      setTables((list) => list.filter((t) => t.id !== id));
      try {
        await api.tables.delete(id);
        showToast(`Table ${prev.number} deleted`);
        return true;
      } catch (err: unknown) {
        setTables((list) => [...list, prev].sort((a, b) => a.number - b.number));
        const msg = err instanceof Error ? err.message : "Failed to delete table";
        showToast(msg, "error");
        return false;
      }
    },
    [tables, showToast]
  );

  const updateTableStatus = useCallback(
    (tableId: number, status: TableStatus, orderId: number | null = null) => {
      const snapshot = tables.find((t) => t.id === tableId);
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId ? { ...t, status, orderId: orderId ?? t.orderId } : t
        )
      );
      api.tables.update(tableId, { status, orderId }).catch((err) => {
        if (snapshot) setTables((prev) => prev.map((t) => (t.id === tableId ? snapshot : t)));
        if (dbSynced.current) showToast(err?.message || "Failed to update table", "error");
      });
    },
    [tables, showToast]
  );

  const reserveTable = useCallback(
    (tableId: number) => {
      const snapshot = tables.find((t) => t.id === tableId);
      if (!snapshot || snapshot.status !== "available") {
        showToast("Table is not available for reservation", "error");
        return;
      }
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId ? { ...t, status: "reserved" as TableStatus } : t
        )
      );
      showToast("Table reserved");
      api.tables.update(tableId, { status: "reserved" }).catch((err) => {
        setTables((prev) => prev.map((t) => (t.id === tableId ? snapshot : t)));
        if (dbSynced.current) showToast(err?.message || "Failed to reserve table", "error");
      });
    },
    [tables, showToast]
  );

  const releaseTable = useCallback(
    (tableId: number) => {
      const snapshot = tables.find((t) => t.id === tableId);
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? { ...t, status: "available" as TableStatus, orderId: null }
            : t
        )
      );
      showToast("Table released");
      api.tables.update(tableId, { status: "available", orderId: null }).catch((err) => {
        if (snapshot) setTables((prev) => prev.map((t) => (t.id === tableId ? snapshot : t)));
        if (dbSynced.current) showToast(err?.message || "Failed to release table", "error");
      });
    },
    [tables, showToast]
  );

  // ── Kitchen Order Management ──
  const createKitchenOrder = useCallback(
    (order: Partial<KitchenOrder>) => {
      const id = kitchenOrders.length === 0
        ? 1
        : Math.max(...kitchenOrders.map((o) => o.id)) + 1;
      const newOrder: KitchenOrder = {
        id,
        orderNumber: `ORD-${String(id).padStart(4, "0")}`,
        tableId: order.tableId || 0,
        tableNumber: order.tableNumber || 0,
        items: order.items || [],
        specialInstructions: order.specialInstructions || "",
        total: order.total || 0,
        invoiceNumber: order.invoiceNumber || "",
        status: "new",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setKitchenOrders((prev) => [...prev, newOrder]);
      api.kitchen.create({
        orderNumber: newOrder.orderNumber,
        tableId: newOrder.tableId,
        tableNumber: newOrder.tableNumber,
        specialInstructions: newOrder.specialInstructions,
        total: newOrder.total,
        invoiceNumber: newOrder.invoiceNumber,
        items: newOrder.items.map(i => ({
          productId: i.id,
          name: i.name,
          quantity: i.quantity,
          price: i.price,
        })),
      }).then(ko => {
        if (ko && typeof ko === "object" && "id" in ko && ko.id !== newOrder.id) {
          setKitchenOrders(prev => prev.map(x => x.id === newOrder.id ? { ...x, id: ko.id as number } : x));
        }
      }).catch((err) => {
        if (dbSynced.current) showToast(err?.message || "Failed to save kitchen order", "error");
      });
      return newOrder;
    },
    [kitchenOrders, showToast]
  );

  const updateKitchenOrderStatus = useCallback(
    (orderId: number, status: KitchenOrderStatus) => {
      const orderSnapshot = kitchenOrders.find((o) => o.id === orderId);
      const tableSnapshot = orderSnapshot?.tableId
        ? tables.find((t) => t.id === orderSnapshot.tableId)
        : null;

      setKitchenOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status, updatedAt: new Date().toISOString() }
            : o
        )
      );
      if (status === "completed" && orderSnapshot?.tableId) {
        setTables((prev) =>
          prev.map((t) =>
            t.id === orderSnapshot.tableId ? { ...t, status: "occupied" as TableStatus } : t
          )
        );
        api.tables.update(orderSnapshot.tableId, { status: "occupied" }).catch(() => {});
      }
      api.kitchen.updateStatus(orderId, status).catch((err) => {
        if (orderSnapshot) {
          setKitchenOrders((prev) => prev.map((o) => (o.id === orderId ? orderSnapshot : o)));
        }
        if (tableSnapshot) {
          setTables((prev) => prev.map((t) => (t.id === tableSnapshot.id ? tableSnapshot : t)));
        }
        if (dbSynced.current) showToast(err?.message || "Failed to update kitchen order", "error");
      });
    },
    [kitchenOrders, tables, showToast]
  );

  const placeTableOrder = useCallback(
    (tableId: number, receipt: ReceiptData, specialInstructions: string = "") => {
      const table = tables.find((t) => t.id === tableId);
      if (!table || (table.status !== "available" && table.status !== "reserved")) {
        showToast("Table is not available for new orders", "error");
        return null;
      }
      const kitchenOrder = createKitchenOrder({
        tableId,
        tableNumber: table.number,
        items: receipt.items.map((i) => ({
          id: i.id,
          name: i.name,
          quantity: i.quantity,
          price: i.price,
        })),
        specialInstructions,
        total: receipt.total,
        invoiceNumber: receipt.invoiceNumber,
      });
      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? { ...t, status: "order_placed" as TableStatus, orderId: kitchenOrder.id }
            : t
        )
      );
      showToast(`Order placed for Table ${table.number}`);
      api.tables.update(tableId, { status: "order_placed", orderId: kitchenOrder.id }).catch((err) => {
        if (dbSynced.current) showToast(err?.message || "Failed to update table", "error");
      });
      return kitchenOrder;
    },
    [tables, createKitchenOrder, showToast]
  );

  const completeTablePayment = useCallback(
    (tableId: number) => {
      const tableSnapshot = tables.find((t) => t.id === tableId);
      if (!tableSnapshot) return;
      const orderSnapshot = tableSnapshot.orderId
        ? kitchenOrders.find((o) => o.id === tableSnapshot.orderId)
        : null;

      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId
            ? { ...t, status: "available" as TableStatus, orderId: null }
            : t
        )
      );
      if (tableSnapshot.orderId && orderSnapshot) {
        setKitchenOrders((prev) =>
          prev.map((o) =>
            o.id === tableSnapshot.orderId && o.status !== "completed"
              ? { ...o, status: "completed" as KitchenOrderStatus, updatedAt: new Date().toISOString() }
              : o
          )
        );
      }
      showToast(`Table ${tableSnapshot.number} payment completed`);

      const rollback = () => {
        setTables((prev) => prev.map((t) => (t.id === tableId ? tableSnapshot : t)));
        if (orderSnapshot) {
          setKitchenOrders((prev) => prev.map((o) => (o.id === orderSnapshot.id ? orderSnapshot : o)));
        }
      };

      api.tables.update(tableId, { status: "available", orderId: null }).catch((err) => {
        rollback();
        if (dbSynced.current) showToast(err?.message || "Failed to update table", "error");
      });
      if (tableSnapshot.orderId) {
        api.kitchen.updateStatus(tableSnapshot.orderId, "completed").catch(() => {});
      }
    },
    [tables, kitchenOrders, showToast]
  );

  // ── Derived categories for POS (active only, with "All Products") ──
  const activeCategories = useMemo<Category[]>(() => {
    const active = categoryList
      .filter((c) => c.status === "active")
      .map((c) => ({ name: c.name, icon: c.icon }));
    return [{ name: "All Products", icon: "🛍️" }, ...active];
  }, [categoryList]);

  const activeCategoryConfig = useMemo<CategoryConfig>(() => {
    const config: CategoryConfig = { ...initialCategoryConfig };
    categoryList.forEach((c) => {
      if (!config[c.name]) {
        config[c.name] = {
          bg: "bg-gray-50",
          text: "text-gray-500",
          badge: "bg-gray-100 text-gray-700",
        };
      }
    });
    return config;
  }, [categoryList]);

  // ── Metrics ──
  const metrics = useMemo(() => {
    const today = new Date().toDateString();
    const todaySales = salesHistory.filter(
      (s) => new Date(s.timestamp || s.dateTime).toDateString() === today
    );
    const activeInv = inventory.filter((p) => p.status === "active");
    return {
      todayTotal: todaySales.reduce((sum, s) => sum + s.total, 0),
      todayOrderCount: todaySales.length,
      totalProducts: activeInv.length,
      lowStockProducts: activeInv.filter(
        (p) => p.stock > 0 && p.stock <= (p.minStock || LOW_STOCK_THRESHOLD)
      ),
      outOfStockProducts: activeInv.filter((p) => p.stock === 0),
    };
  }, [salesHistory, inventory]);

  return (
    <StoreContext.Provider
      value={{
        // Data
        inventory,
        categoryList,
        staffList,
        salesHistory,
        currentUser,
        isHydrated,
        dbStatus,
        toast,
        setToast,
        // Derived
        activeCategories,
        activeCategoryConfig,
        ...metrics,
        // Auth
        hasPermission,
        switchUser,
        // Product CRUD
        addProduct,
        updateProduct,
        adjustStock,
        deleteProduct,
        // Category CRUD
        addCategory,
        updateCategory,
        deleteCategory,
        // Staff CRUD
        addStaff,
        updateStaff,
        deleteStaff,
        // Customers
        customerList,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        // Sales
        completeSale,
        cancelOrder,
        // Tables
        tables,
        addTable,
        editTable,
        deleteTable,
        updateTableStatus,
        reserveTable,
        releaseTable,
        placeTableOrder,
        completeTablePayment,
        // Kitchen
        kitchenOrders,
        createKitchenOrder,
        updateKitchenOrderStatus,
        showToast,
        // Shifts
        shifts,
        activeShift,
        startShift,
        endShift,
        // Restaurant Settings
        restaurantSettings,
        updateSettings,
        currencySymbol,
      }}
    >
      {children}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </StoreContext.Provider>
  );
}

function Toast({ toast, onDismiss }: { toast: ToastData; onDismiss: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const colors: Record<ToastType, string> = {
    success: "bg-emerald-600",
    error: "bg-red-600",
    info: "bg-blue-600",
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] animate-[slideUp_0.3s_ease-out]">
      <div
        className={`${colors[toast.type] || colors.success} text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2`}
      >
        {toast.type === "success" && (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        )}
        {toast.type === "error" && (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
        )}
        {toast.type === "info" && (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
        )}
        {toast.message}
        <button onClick={onDismiss} className="ml-2 opacity-70 hover:opacity-100">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-3.5 h-3.5">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export { ROLE_PERMISSIONS };
