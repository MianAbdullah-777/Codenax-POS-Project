"use client";

import { useState, useEffect } from "react";
import { categoryConfig } from "@/data/products";
import { useStore } from "@/context/StoreContext";
import type { Product, CategoryStyle } from "@/types";

interface ProductCardProps {
  product: Product;
  onAdd: (product: Product) => void;
  cartQuantity?: number;
}

export default function ProductCard({ product, onAdd, cartQuantity = 0 }: ProductCardProps) {
  const { currencySymbol } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);
  const style: CategoryStyle = categoryConfig[product.category] || { bg: "bg-gray-50", text: "text-gray-400", badge: "bg-gray-100 text-gray-700" };
  const isOutOfStock = product.stock === 0;
  const isMaxInCart = cartQuantity >= product.stock && product.stock > 0;
  const disabled = isOutOfStock || isMaxInCart;

  useEffect(() => {
    if (!justAdded) return;
    const timer = setTimeout(() => setJustAdded(false), 800);
    return () => clearTimeout(timer);
  }, [justAdded]);

  const handleAdd = () => {
    if (disabled) return;
    onAdd(product);
    setJustAdded(true);
  };

  let buttonText = "+ Add to Cart";
  let buttonClass =
    "bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white";

  if (justAdded) {
    buttonText = "Added!";
    buttonClass = "bg-emerald-500 text-white";
  } else if (isOutOfStock) {
    buttonText = "Out of Stock";
    buttonClass = "bg-gray-200 text-gray-400";
  } else if (isMaxInCart) {
    buttonText = "Max Qty Reached";
    buttonClass = "bg-gray-200 text-gray-400";
  }

  return (
    <div
      className={`bg-white rounded-xl shadow-sm border overflow-hidden transition-all ${
        isOutOfStock
          ? "border-gray-200 opacity-60"
          : "border-gray-100 hover:shadow-md"
      }`}
    >
      {/* Image area */}
      <div
        className={`h-28 sm:h-32 ${style.bg} flex items-center justify-center relative overflow-hidden`}
      >
        {product.image && !imgError ? (
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setImgError(true)}
          />
        ) : (
          <span
            className={`text-5xl font-bold ${style.text} opacity-25 select-none`}
          >
            {product.name[0]}
          </span>
        )}

        {/* Category badge */}
        <span
          className={`absolute top-2 right-2 text-[10px] sm:text-xs font-medium px-2 py-0.5 rounded-full ${style.badge}`}
        >
          {product.category}
        </span>

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-white/50 flex items-center justify-center">
            <span className="bg-red-100 text-red-700 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wide">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="font-medium text-gray-900 text-sm truncate">
          {product.name}
        </h3>

        <div className="flex items-center justify-between mt-1">
          <p className="text-lg font-bold text-gray-900">
            {currencySymbol}{product.price.toFixed(2)}
          </p>
          <span
            className={`text-[11px] font-medium ${
              isOutOfStock
                ? "text-red-500"
                : product.stock <= 10
                  ? "text-amber-600"
                  : "text-gray-400"
            }`}
          >
            {isOutOfStock ? "No stock" : `${product.stock} in stock`}
          </span>
        </div>

        <button
          onClick={handleAdd}
          disabled={disabled}
          className={`mt-2 w-full text-sm font-medium py-2 rounded-lg transition-all disabled:cursor-not-allowed cursor-pointer ${buttonClass}`}
        >
          {buttonText}
        </button>
      </div>
    </div>
  );
}
