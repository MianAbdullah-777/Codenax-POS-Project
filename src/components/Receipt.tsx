import { useStore } from "@/context/StoreContext";
import type { ReceiptData } from "@/types";

interface ReceiptProps {
  receipt: ReceiptData;
  onClose: () => void;
}

export default function Receipt({ receipt, onClose }: ReceiptProps) {
  const { currencySymbol } = useStore();
  const formatDateTime = (date: Date | string) =>
    new Date(date).toLocaleString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Store header */}
          <div className="text-center mb-4">
            <div className="w-12 h-12 bg-blue-600 rounded-xl mx-auto mb-3 flex items-center justify-center">
              <span className="text-white font-bold text-lg">C</span>
            </div>
            <h2 className="text-xl font-bold text-gray-900">CODENAX POS</h2>
            <p className="text-sm text-gray-500">Point of Sale System</p>
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Invoice details */}
          <div className="text-sm space-y-1">
            <div className="flex justify-between">
              <span className="text-gray-500">Invoice</span>
              <span className="font-mono font-medium text-gray-900">
                {receipt.invoiceNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Date & Time</span>
              <span className="text-gray-900">
                {formatDateTime(receipt.dateTime)}
              </span>
            </div>
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Items table */}
          <table className="w-full text-sm">
            <thead>
              <tr className="text-gray-500 border-b border-gray-200">
                <th className="text-left pb-2 font-medium">Item</th>
                <th className="text-center pb-2 font-medium w-10">Qty</th>
                <th className="text-right pb-2 font-medium">Price</th>
                <th className="text-right pb-2 font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {receipt.items.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="py-2 pr-2 text-gray-900">{item.name}</td>
                  <td className="py-2 text-center tabular-nums text-gray-600">
                    {item.quantity}
                  </td>
                  <td className="py-2 text-right tabular-nums text-gray-600">
                    {currencySymbol}{item.price.toFixed(2)}
                  </td>
                  <td className="py-2 text-right tabular-nums font-medium text-gray-900">
                    {currencySymbol}{(item.price * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Billing summary */}
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between text-gray-600">
              <span>Subtotal</span>
              <span className="tabular-nums">
                {currencySymbol}{receipt.subtotal.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-600">
              <span>
                Discount ({(receipt.discountRate * 100).toFixed(0)}%)
              </span>
              <span className="tabular-nums">
                -{currencySymbol}{receipt.discount.toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Tax ({(receipt.taxRate * 100).toFixed(0)}%)</span>
              <span className="tabular-nums">{currencySymbol}{receipt.tax.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t-2 border-gray-900 my-3" />

          <div className="flex justify-between font-bold text-lg text-gray-900">
            <span>GRAND TOTAL</span>
            <span className="tabular-nums">{currencySymbol}{receipt.total.toFixed(2)}</span>
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          {/* Payment details */}
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-500">Payment Method</span>
              <span className="font-medium text-gray-900 capitalize">
                {receipt.paymentMethod === "cash" ? "Cash" : "Card"}
              </span>
            </div>
            {receipt.paymentMethod === "cash" &&
              receipt.cashReceived != null && (
                <>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Amount Received</span>
                    <span className="tabular-nums text-gray-900">
                      {currencySymbol}{receipt.cashReceived.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between font-medium text-emerald-600">
                    <span>Change Due</span>
                    <span className="tabular-nums">
                      {currencySymbol}{receipt.changeDue!.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
          </div>

          <div className="border-t border-dashed border-gray-300 my-4" />

          <p className="text-center text-gray-400 text-sm">
            Thank you for your purchase!
          </p>

          {/* Action buttons */}
          <div className="flex gap-3 mt-6">
            <button
              onClick={() => window.print()}
              className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              Print Receipt
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl transition-colors cursor-pointer text-sm"
            >
              New Sale
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
