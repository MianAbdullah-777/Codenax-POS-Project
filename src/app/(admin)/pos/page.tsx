"use client";

import { useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import Cart from "@/components/Cart";
import Receipt from "@/components/Receipt";
import { useStore } from "@/context/StoreContext";
import { priceRanges, computeBilling } from "@/data/products";
import type { Product, CartItem, ReceiptData, PaymentMethod } from "@/types";

export default function POSPage() {
  const {
    inventory,
    completeSale,
    activeCategories,
    tables,
    placeTableOrder,
    showToast,
    restaurantSettings,
  } = useStore();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Products");
  const [selectedPrice, setSelectedPrice] = useState("All Prices");
  const [cartOpen, setCartOpen] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [cashReceived, setCashReceived] = useState("");
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [selectedTable, setSelectedTable] = useState("");
  const [specialInstructions, setSpecialInstructions] = useState("");

  const availableTables = tables.filter(
    (t) => t.status === "available" || t.status === "reserved"
  );

  const filteredProducts = inventory.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All Products" ||
      product.category === selectedCategory;
    const range = priceRanges.find((r) => r.label === selectedPrice);
    const matchesPrice =
      !range || (product.price >= range.min && product.price <= range.max);
    return matchesSearch && matchesCategory && matchesPrice;
  });

  const addToCart = (product: Product) => {
    const currentProduct = inventory.find((p) => p.id === product.id);
    if (!currentProduct) return;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      if (currentQty >= currentProduct.stock) return prev;
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { ...currentProduct, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    const currentProduct = inventory.find((p) => p.id === productId);
    setCartItems((prev) =>
      prev.map((item) => {
        if (item.id !== productId) return item;
        const maxStock = currentProduct ? currentProduct.stock : item.stock;
        return { ...item, quantity: Math.min(newQuantity, maxStock) };
      })
    );
  };

  const removeFromCart = (productId: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
    setPaymentMethod(null);
    setCashReceived("");
    setSelectedTable("");
    setSpecialInstructions("");
  };

  const handleCheckout = async () => {
    if (cartItems.length === 0 || !paymentMethod || isProcessing) return;

    const discountRate = restaurantSettings.discountRate / 100;
    const taxRate = restaurantSettings.taxRate / 100;
    const { subtotal, discount, tax, total } = computeBilling(cartItems, discountRate, taxRate);
    const cashAmount =
      paymentMethod === "cash" ? parseFloat(cashReceived) || 0 : null;

    if (paymentMethod === "cash" && cashAmount !== null && cashAmount < total) return;

    setIsProcessing(true);

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const random = Math.floor(1000 + Math.random() * 9000);

    const receiptData: ReceiptData = {
      invoiceNumber: `INV-${dateStr}-${random}`,
      dateTime: new Date(),
      items: cartItems.map((item) => ({ ...item })),
      subtotal,
      discount,
      discountRate,
      tax,
      taxRate,
      total,
      paymentMethod,
      cashReceived: cashAmount,
      changeDue: cashAmount !== null ? cashAmount - total : null,
    };

    const tableId = selectedTable ? parseInt(selectedTable) : null;
    if (tableId) {
      receiptData.tableNumber = tables.find((t) => t.id === tableId)?.number;
    }

    const success = await completeSale(receiptData);

    if (success) {
      if (tableId) {
        placeTableOrder(tableId, receiptData, specialInstructions);
      }
      setReceipt(receiptData);
      setCartItems([]);
      setPaymentMethod(null);
      setCashReceived("");
      setSelectedTable("");
      setSpecialInstructions("");
      setCartOpen(false);
    }

    setIsProcessing(false);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const cartQuantities: Record<number, number> = {};
  cartItems.forEach((item) => {
    cartQuantities[item.id] = item.quantity;
  });

  const cartProps = {
    items: cartItems,
    onUpdateQuantity: updateQuantity,
    onRemove: removeFromCart,
    onClear: clearCart,
    paymentMethod,
    onPaymentMethodChange: setPaymentMethod,
    cashReceived,
    onCashReceivedChange: setCashReceived,
    onCheckout: handleCheckout,
    isProcessing,
    selectedTable,
    onTableChange: setSelectedTable,
    availableTables,
    specialInstructions,
    onSpecialInstructionsChange: setSpecialInstructions,
  };

  return (
    <>
      <div className="flex-1 flex overflow-hidden">
        {/* Product grid */}
        <main className="flex-1 min-w-0">
          <ProductGrid
            products={filteredProducts}
            categories={activeCategories}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            priceRanges={priceRanges}
            selectedPrice={selectedPrice}
            onPriceChange={setSelectedPrice}
            onAddToCart={addToCart}
            cartQuantities={cartQuantities}
          />
        </main>

        {/* Desktop/Tablet cart panel */}
        <aside className="hidden md:flex flex-col w-72 lg:w-80 xl:w-96 border-l border-gray-200 bg-white shrink-0">
          <Cart {...cartProps} />
        </aside>
      </div>

      {/* Mobile floating cart button */}
      <button
        onClick={() => setCartOpen(true)}
        className="md:hidden fixed bottom-6 right-6 z-40 bg-blue-600 hover:bg-blue-700 text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
        aria-label="Open cart"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
        </svg>
        {cartCount > 0 && (
          <span className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {cartCount > 99 ? "99+" : cartCount}
          </span>
        )}
      </button>

      {/* Mobile cart overlay */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setCartOpen(false)}
          />
          <div className="absolute bottom-0 inset-x-0 bg-white rounded-t-2xl max-h-[85vh] flex flex-col shadow-2xl">
            <Cart {...cartProps} onClose={() => setCartOpen(false)} />
          </div>
        </div>
      )}

      {/* Receipt modal */}
      {receipt && (
        <Receipt receipt={receipt} onClose={() => setReceipt(null)} />
      )}
    </>
  );
}
