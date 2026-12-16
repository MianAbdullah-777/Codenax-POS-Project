import CartItem from "./CartItem";
import { computeBilling } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import type { CartItem as CartItemType, Table, PaymentMethod } from "@/types";

interface CartProps {
  items: CartItemType[];
  onUpdateQuantity: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onClose?: () => void;
  paymentMethod: PaymentMethod | null;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cashReceived: string;
  onCashReceivedChange: (val: string) => void;
  onCheckout: () => void;
  isProcessing: boolean;
  selectedTable: string;
  onTableChange: (val: string) => void;
  availableTables: Table[];
  specialInstructions: string;
  onSpecialInstructionsChange: (val: string) => void;
}

export default function Cart({
  items,
  onUpdateQuantity,
  onRemove,
  onClear,
  onClose,
  paymentMethod,
  onPaymentMethodChange,
  cashReceived,
  onCashReceivedChange,
  onCheckout,
  isProcessing,
  selectedTable,
  onTableChange,
  availableTables,
  specialInstructions,
  onSpecialInstructionsChange,
}: CartProps) {
  const { currencySymbol, restaurantSettings } = useStore();
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const discountRate = restaurantSettings.discountRate / 100;
  const taxRate = restaurantSettings.taxRate / 100;
  const { subtotal, discount, tax, total } = computeBilling(items, discountRate, taxRate);

  const cashAmount = parseFloat(cashReceived) || 0;
  const changeDue = cashAmount - total;
  const canCheckout =
    items.length > 0 &&
    !isProcessing &&
    paymentMethod &&
    (paymentMethod === "card" ||
      (paymentMethod === "cash" && cashAmount >= total));

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header — fixed at top */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <h2 className="font-semibold text-gray-900">Shopping Cart</h2>
          <span className="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full tabular-nums">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="w-5 h-5"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>

      {/* Scrollable body — items + billing all scroll together */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {/* Items list */}
        <div className="px-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-12">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-16 h-16 text-gray-300 mb-4"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
              </svg>
              <p className="text-gray-500 font-medium">Your cart is empty</p>
              <p className="text-gray-400 text-sm mt-1">
                Add products to get started
              </p>
            </div>
          ) : (
            items.map((item) => (
              <CartItem
                key={item.id}
                item={item}
                onUpdateQuantity={onUpdateQuantity}
                onRemove={onRemove}
              />
            ))
          )}
        </div>

        {/* Billing + Payment section */}
        <div className="border-t border-gray-200 p-4 bg-gray-50/80">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="tabular-nums">{currencySymbol}{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Discount ({(discountRate * 100).toFixed(0)}%)</span>
              <span className="tabular-nums text-emerald-600">
                −{currencySymbol}{discount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({(taxRate * 100).toFixed(0)}%)</span>
              <span className="tabular-nums">{currencySymbol}{tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-bold text-base text-gray-900 pt-2 border-t border-gray-200">
              <span>Total</span>
              <span className="tabular-nums">{currencySymbol}{total.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment method selection */}
          {items.length > 0 && (
            <div className="mt-4 pt-3 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Payment Method
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => onPaymentMethodChange("cash")}
                  className={`p-2.5 rounded-lg border-2 text-sm font-medium transition-all cursor-pointer ${
                    paymentMethod === "cash"
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  Cash
                </button>
                <button
                  onClick={() => onPaymentMethodChange("card")}
                  className={`p-2.5 rounded-lg border-2 text-sm font-medium transition-all cursor-pointer ${
                    paymentMethod === "card"
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  Card
                </button>
              </div>

              {/* Cash payment details */}
              {paymentMethod === "cash" && (
                <div className="mt-3 space-y-2">
                  <div>
                    <label className="text-xs text-gray-500 font-medium">
                      Amount Received
                    </label>
                    <div className="relative mt-1">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                        {currencySymbol}
                      </span>
                      <input
                        type="number"
                        value={cashReceived}
                        onChange={(e) => onCashReceivedChange(e.target.value)}
                        className="w-full pl-7 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                      />
                    </div>
                  </div>
                  {cashAmount > 0 && cashAmount >= total && (
                    <div className="flex justify-between text-sm font-medium text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg">
                      <span>Change Due</span>
                      <span className="tabular-nums">
                        {currencySymbol}{changeDue.toFixed(2)}
                      </span>
                    </div>
                  )}
                  {cashReceived && cashAmount < total && (
                    <p className="text-xs text-red-500">
                      Insufficient amount. Need {currencySymbol}{total.toFixed(2)}
                    </p>
                  )}
                </div>
              )}

              {/* Card payment details */}
              {paymentMethod === "card" && (
                <div className="mt-3 bg-blue-50 rounded-lg p-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-600">Card Payment</span>
                    <span className="font-semibold text-blue-700">
                      {currencySymbol}{total.toFixed(2)}
                    </span>
                  </div>
                  <p className="text-xs text-blue-500 mt-1">
                    Payment will be processed at checkout
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Table selection & kitchen instructions */}
          {items.length > 0 && availableTables && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Dine-in Table (Optional)
              </p>
              <select
                value={selectedTable || ""}
                onChange={(e) => onTableChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">No table (takeaway)</option>
                {availableTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Table {t.number} ({t.seats} seats) — {t.status === "reserved" ? "Reserved" : "Available"}
                  </option>
                ))}
              </select>
              {selectedTable && (
                <div className="mt-2">
                  <label className="text-xs text-gray-500 font-medium">Special Instructions</label>
                  <textarea
                    value={specialInstructions || ""}
                    onChange={(e) => onSpecialInstructionsChange(e.target.value)}
                    rows={2}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                    placeholder="e.g. No onions, extra spicy..."
                  />
                </div>
              )}
            </div>
          )}

          {/* Checkout button */}
          <button
            onClick={onCheckout}
            disabled={!canCheckout}
            className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors cursor-pointer"
          >
            {isProcessing
              ? "Processing..."
              : items.length === 0
                ? "Cart is Empty"
                : !paymentMethod
                  ? "Select Payment Method"
                  : paymentMethod === "cash" && cashAmount < total
                    ? "Enter Cash Amount"
                    : `Checkout — ${currencySymbol}${total.toFixed(2)}`}
          </button>

          {items.length > 0 && (
            <button
              onClick={onClear}
              className="mt-2 w-full text-gray-500 hover:text-red-600 text-sm font-medium py-2 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
            >
              Clear Cart
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
