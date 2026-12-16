import { useStore } from "@/context/StoreContext";
import type { CartItem as CartItemType } from "@/types";

interface CartItemProps {
  item: CartItemType;
  onUpdateQuantity: (id: number, qty: number) => void;
  onRemove: (id: number) => void;
}

export default function CartItem({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  const { currencySymbol } = useStore();
  const lineTotal = item.price * item.quantity;
  const atMinQty = item.quantity <= 1;
  const atMaxStock = item.quantity >= item.stock;

  return (
    <div className="flex items-center gap-2 sm:gap-3 py-3 border-b border-gray-100 last:border-0">
      {/* Product info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {item.name}
        </p>
        <p className="text-xs text-gray-500">{currencySymbol}{item.price.toFixed(2)} each</p>
      </div>

      {/* Quantity controls */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onUpdateQuantity(item.id, item.quantity - 1)}
          disabled={atMinQty}
          className={`w-7 h-7 rounded-md flex items-center justify-center font-medium transition-colors ${
            atMinQty
              ? "bg-gray-100 text-gray-300 cursor-not-allowed"
              : "bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-gray-600 cursor-pointer"
          }`}
          aria-label="Decrease quantity"
        >
          −
        </button>
        <span className="w-8 text-center text-sm font-semibold text-gray-900 tabular-nums">
          {item.quantity}
        </span>
        <button
          onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
          disabled={atMaxStock}
          className={`w-7 h-7 rounded-md flex items-center justify-center font-medium transition-colors ${
            atMaxStock
              ? "bg-gray-100 text-gray-300 cursor-not-allowed"
              : "bg-gray-100 hover:bg-gray-200 active:bg-gray-300 text-gray-600 cursor-pointer"
          }`}
          aria-label="Increase quantity"
          title={atMaxStock ? `Max stock: ${item.stock}` : "Increase quantity"}
        >
          +
        </button>
      </div>

      {/* Line total */}
      <p className="text-sm font-semibold text-gray-900 w-16 text-right tabular-nums">
        {currencySymbol}{lineTotal.toFixed(2)}
      </p>

      {/* Remove button */}
      <button
        onClick={() => onRemove(item.id)}
        className="p-1 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
        aria-label={`Remove ${item.name}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
        </svg>
      </button>
    </div>
  );
}
