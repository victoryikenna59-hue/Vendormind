import { ShoppingCart, Check, Eye, PackageOpen } from "lucide-react";
import { Product, formatNaira } from "@/data/products";

interface Props {
  products?: Product[];
  onBuyClick?: (product: Product) => void;
  storeName?: string;
}

export function ProductCatalog({ products: catalog = [], onBuyClick, storeName = "Product Catalog" }: Props) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg shadow-slate-200/50">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4">
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">{storeName}</h3>
        </div>
        <span className="rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-medium text-emerald-400">
          {catalog.length} {catalog.length === 1 ? "Item" : "Items"}
        </span>
      </div>

      {/* Product grid */}
      <div className="flex-1 overflow-y-auto bg-slate-50 p-4">
        {catalog.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <PackageOpen className="mb-3 h-12 w-12 text-slate-300" />
            <p className="text-sm font-medium text-slate-500">No products available yet</p>
            <p className="mt-1 text-xs text-slate-400">The store owner hasn't added any products. Check back soon!</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {catalog.map((product) => (
                <div
                  key={product.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:shadow-lg hover:shadow-slate-200/60 hover:border-emerald-200"
                >
                  {/* Image */}
                  <div className="relative aspect-square overflow-hidden bg-slate-100">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <ShoppingCart className="h-10 w-10 text-slate-300" />
                      </div>
                    )}
                    <div className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-semibold text-slate-700 backdrop-blur-sm">
                      {product.category}
                    </div>
                    {product.stock <= 5 && (
                      <div className="absolute top-2 right-2 rounded-full bg-amber-500/90 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        Only {product.stock} left
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex flex-1 flex-col p-4">
                    <h4 className="text-sm font-bold leading-snug text-slate-800">{product.name}</h4>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{product.description}</p>

                    {/* Specs */}
                    {product.specs.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {product.specs.slice(0, 3).map((spec) => (
                          <span
                            key={spec}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Price + CTA */}
                    <div className="mt-auto flex items-end justify-between pt-4">
                      <div>
                        <p className="text-xs text-slate-400">Price</p>
                        <p className="text-lg font-extrabold text-emerald-600">{formatNaira(product.price)}</p>
                      </div>
                      <button
                        onClick={() => onBuyClick?.(product)}
                        className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition-all hover:bg-emerald-600 active:scale-95"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Info note */}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3">
              <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
              <p className="text-xs leading-relaxed text-emerald-700">
                Negotiate with the AI agent on the left for the best deals on any product!
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
