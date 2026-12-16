import ProductCard from "./ProductCard";
import type { Product, Category, PriceRange } from "@/types";

interface ProductGridProps {
  products: Product[];
  categories: Category[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  selectedCategory: string;
  onCategoryChange: (val: string) => void;
  priceRanges: PriceRange[];
  selectedPrice: string;
  onPriceChange: (val: string) => void;
  onAddToCart: (product: Product) => void;
  cartQuantities: Record<number, number>;
}

export default function ProductGrid({
  products,
  categories,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  priceRanges,
  selectedPrice,
  onPriceChange,
  onAddToCart,
  cartQuantities,
}: ProductGridProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Search and filters — sticky top */}
      <div className="p-4 space-y-3 shrink-0">
        {/* Search bar */}
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              aria-label="Clear search"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-4 h-4">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
        </div>

        {/* Category filters */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => onCategoryChange(cat.name)}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.name
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <span className="text-sm sm:text-base leading-none">
                {cat.icon}
              </span>
              <span>{cat.name}</span>
            </button>
          ))}
        </div>

        {/* Price filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <span className="text-xs text-gray-500 font-medium shrink-0">
            Price:
          </span>
          {priceRanges.map((range) => (
            <button
              key={range.label}
              onClick={() => onPriceChange(range.label)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedPrice === range.label
                  ? "bg-gray-800 text-white shadow-sm"
                  : "bg-white text-gray-500 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>

        {/* Result count */}
        <p className="text-xs text-gray-400 px-0.5">
          {products.length} {products.length === 1 ? "product" : "products"}
          {searchQuery ? ` matching "${searchQuery}"` : ""}
          {selectedCategory !== "All Products"
            ? ` in ${selectedCategory}`
            : ""}
          {selectedPrice !== "All Prices" ? ` · ${selectedPrice}` : ""}
        </p>
      </div>

      {/* Product grid — scrollable */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        {products.length > 0 ? (
          <div className="grid grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3 sm:gap-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={onAddToCart}
                cartQuantity={cartQuantities[product.id] || 0}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-64 text-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="w-16 h-16 text-gray-300 mb-4">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <p className="text-gray-500 font-medium">No products found</p>
            <p className="text-gray-400 text-sm mt-1">
              Try a different search or category
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
